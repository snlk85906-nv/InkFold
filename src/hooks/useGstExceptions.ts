import { useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { GST_EXCEPTIONS_COUNT_QUERY_KEY } from "./useGstSettings";

export interface GstExceptionItem {
  id: string;
  order_id: string;
  order_number?: string;
  order_total?: number;
  customer_name?: string;
  reason_code: "missing_gstin" | "unmapped_state" | "missing_hsn" | string;
  detail: string;
  resolved: boolean;
  created_at: string;
}

export interface UseGstExceptionsParams {
  search?: string;
  reasonCode?: string;
  showResolved?: boolean;
}

export const GST_EXCEPTIONS_QUERY_KEY = ["gst", "exceptions"] as const;

export function useGstExceptions({
  search = "",
  reasonCode = "all",
  showResolved = false,
}: UseGstExceptionsParams = {}) {
  const queryClient = useQueryClient();

  // Realtime subscription on gst_exceptions
  useEffect(() => {
    const channelId = `gst_exc_live_${Math.random().toString(36).slice(2, 9)}`;
    const channel = supabase
      .channel(channelId)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "gst_exceptions",
        },
        () => {
          queryClient.invalidateQueries({ queryKey: GST_EXCEPTIONS_QUERY_KEY });
          queryClient.invalidateQueries({ queryKey: GST_EXCEPTIONS_COUNT_QUERY_KEY });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return useQuery<GstExceptionItem[]>({
    queryKey: [...GST_EXCEPTIONS_QUERY_KEY, { search, reasonCode, showResolved }],
    queryFn: async (): Promise<GstExceptionItem[]> => {
      let query = supabase
        .from("gst_exceptions")
        .select(`
          id,
          order_id,
          reason_code,
          detail,
          resolved,
          created_at,
          orders (
            order_number,
            total,
            shipping_address
          )
        `)
        .order("created_at", { ascending: false });

      if (!showResolved) {
        query = query.eq("resolved", false);
      }

      if (reasonCode && reasonCode !== "all") {
        query = query.eq("reason_code", reasonCode);
      }

      const { data, error } = await query;

      if (error) {
        console.warn("[useGstExceptions] Error fetching exceptions:", error.message);
        return [];
      }

      let items: GstExceptionItem[] = (data || []).map((row: any) => {
        const order = row.orders;
        const name =
          order?.shipping_address?.full_name ||
          order?.shipping_address?.name ||
          "Customer";

        return {
          id: row.id,
          order_id: row.order_id,
          order_number: order?.order_number || `#ORD-${row.order_id.slice(0, 6)}`,
          order_total: Number(order?.total || 0),
          customer_name: name,
          reason_code: row.reason_code,
          detail: row.detail,
          resolved: row.resolved,
          created_at: row.created_at,
        };
      });

      if (search.trim()) {
        const q = search.toLowerCase();
        items = items.filter(
          (i) =>
            i.order_number?.toLowerCase().includes(q) ||
            i.detail?.toLowerCase().includes(q) ||
            i.customer_name?.toLowerCase().includes(q) ||
            i.reason_code?.toLowerCase().includes(q)
        );
      }

      return items;
    },
    staleTime: 10 * 1000,
  });
}

/**
 * Mutation to retry a single exception via Postgres RPC fn_retry_gst_exception
 */
export function useRetryGstException() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (exceptionId: string) => {
      const { data, error } = await (supabase as any).rpc("fn_retry_gst_exception", {
        p_exception_id: exceptionId,
      });

      if (error) {
        throw new Error(error.message);
      }

      const res = data as { success: boolean; error?: string; invoice_id?: string; invoice_number?: string };
      if (!res.success) {
        throw new Error(res.error || "Retry failed to generate invoice");
      }

      return res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: GST_EXCEPTIONS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: GST_EXCEPTIONS_COUNT_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["gst", "invoices"] });
      queryClient.invalidateQueries({ queryKey: ["gst", "audit_log"] });
    },
  });
}

/**
 * Mutation to retry all unresolved exceptions via Postgres RPC fn_retry_all_gst_exceptions
 */
export function useRetryAllGstExceptions() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const { data, error } = await (supabase as any).rpc("fn_retry_all_gst_exceptions");

      if (error) {
        throw new Error(error.message);
      }

      return data as { total: number; resolved: number; failed: number };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: GST_EXCEPTIONS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: GST_EXCEPTIONS_COUNT_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["gst", "invoices"] });
      queryClient.invalidateQueries({ queryKey: ["gst", "audit_log"] });
    },
  });
}
