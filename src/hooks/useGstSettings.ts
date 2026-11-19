import { useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { GstSettings } from "@/types/gst";

export const DEFAULT_GST_SETTINGS: GstSettings = {
  id: "00000000-0000-0000-0000-000000000001",
  enabled: false,
  gstin: "",
  legal_name: "",
  trade_name: "",
  reg_address: {
    address_line_1: "",
    address_line_2: "",
    city: "",
    state: "",
    state_code: "",
    pin_code: "",
    country: "India",
  },
  state_code: "27",
  state_name: "Maharashtra",
  tax_model: "inclusive",
  default_gst_rate: 18,
  hsn_digits: 4,
  shipping_taxable: true,
  shipping_gst_rate: 18,
  rounding_mode: "round",
  invoice_prefix: "INV",
  cn_prefix: "CN",
  fy_auto_reset: true,
  current_fy: "",
  invoice_counter: 0,
  cn_counter: 0,
  invoice_trigger: "on_order_confirm",
  place_of_supply_source: "shipping",
  collect_buyer_gstin: true,
  footer_notes: "Thank you for your business. For customer care, email support@netrava.in",
  terms: "Goods once sold are subject to store return & warranty policy.",
  signature_url: null,
  updated_at: new Date().toISOString(),
};

export const GST_SETTINGS_QUERY_KEY = ["gst", "settings"] as const;
export const GST_EXCEPTIONS_COUNT_QUERY_KEY = ["gst", "exceptions", "count"] as const;

/**
 * Universal hook to fetch the single GST settings row from Supabase.
 */
export function useGstSettings() {
  return useQuery<GstSettings, Error>({
    queryKey: GST_SETTINGS_QUERY_KEY,
    queryFn: async (): Promise<GstSettings> => {
      try {
        const { data, error } = await supabase
          .from("gst_settings")
          .select("*")
          .limit(1)
          .maybeSingle();

        if (error) {
          console.warn("[useGstSettings] Error fetching gst_settings:", error.message);
          return DEFAULT_GST_SETTINGS;
        }

        if (!data) {
          return DEFAULT_GST_SETTINGS;
        }

        const raw = data as any;
        return {
          ...DEFAULT_GST_SETTINGS,
          ...raw,
          reg_address: raw.reg_address || DEFAULT_GST_SETTINGS.reg_address,
          default_gst_rate: Number(raw.default_gst_rate ?? 18),
          shipping_gst_rate: Number(raw.shipping_gst_rate ?? 18),
          invoice_counter: Number(raw.invoice_counter ?? 0),
          cn_counter: Number(raw.cn_counter ?? 0),
          hsn_digits: (Number(raw.hsn_digits) === 6 ? 6 : 4) as 4 | 6,
        };
      } catch (err) {
        console.warn("[useGstSettings] Network exception:", err);
        return DEFAULT_GST_SETTINGS;
      }
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    placeholderData: DEFAULT_GST_SETTINGS,
  });
}

/**
 * Mutation hook to update GST settings with optimistic cache update & rollback.
 */
export function useUpdateGstSettings() {
  const queryClient = useQueryClient();

  return useMutation<GstSettings, Error, Partial<GstSettings>>({
    mutationFn: async (updatedFields: Partial<GstSettings>): Promise<GstSettings> => {
      // 1. Get existing row ID or default
      const current = queryClient.getQueryData<GstSettings>(GST_SETTINGS_QUERY_KEY) || DEFAULT_GST_SETTINGS;
      const targetId = current.id || DEFAULT_GST_SETTINGS.id;

      const payload = {
        ...updatedFields,
        updated_at: new Date().toISOString(),
      };

      // 2. Upsert single row into gst_settings
      const { data, error } = await (supabase
        .from("gst_settings") as any)
        .upsert(
          {
            id: targetId,
            ...payload,
          },
          { onConflict: "id" }
        )
        .select()
        .single();

      if (error) {
        throw new Error(error.message || "Failed to update GST settings");
      }

      // 3. Optional audit log entry
      try {
        await (supabase.from("gst_audit_log") as any).insert({
          entity: "gst_settings",
          entity_id: targetId,
          action: "update",
          before: current as any,
          after: data as any,
        });
      } catch (auditErr) {
        // Non-blocking
        console.warn("[useUpdateGstSettings] Audit log error:", auditErr);
      }

      return data as GstSettings;
    },
    onMutate: async (newFields) => {
      await queryClient.cancelQueries({ queryKey: GST_SETTINGS_QUERY_KEY });
      const previous = queryClient.getQueryData<GstSettings>(GST_SETTINGS_QUERY_KEY);

      if (previous) {
        queryClient.setQueryData<GstSettings>(GST_SETTINGS_QUERY_KEY, {
          ...previous,
          ...newFields,
        });
      }

      return { previous };
    },
    onError: (_err, _newFields, context: any) => {
      if (context?.previous) {
        queryClient.setQueryData(GST_SETTINGS_QUERY_KEY, context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: GST_SETTINGS_QUERY_KEY });
    },
  });
}

/**
 * Hook to count unresolved exceptions for the sidebar badge and subnav.
 * Includes Realtime postgres_changes subscription for instantaneous badge updates.
 */
export function useGstExceptionsCount() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const channelId = `gst_exc_cnt_${Math.random().toString(36).slice(2, 9)}`;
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
          queryClient.invalidateQueries({ queryKey: GST_EXCEPTIONS_COUNT_QUERY_KEY });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return useQuery<number, Error>({
    queryKey: GST_EXCEPTIONS_COUNT_QUERY_KEY,
    queryFn: async (): Promise<number> => {
      try {
        const { count, error } = await supabase
          .from("gst_exceptions")
          .select("*", { count: "exact", head: true })
          .eq("resolved", false);

        if (error) return 0;
        return count || 0;
      } catch {
        return 0;
      }
    },
    staleTime: 15 * 1000,
    refetchInterval: 30 * 1000,
  });
}
