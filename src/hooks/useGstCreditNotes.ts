import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/lib/supabase";
import type { GstCreditNote, CreditNoteReason, CreditNoteStatus } from "@/types/gst";
import { getCurrentFY, getFYDateRange } from "@/lib/gst/gstUtils";
import { sanitizePostgrestSearchTerm } from "@/utils/security";
import { toast } from "sonner";

export interface GstCreditNoteRow {
  id: string;
  cn_number: string;
  fy: string;
  created_at: string;
  invoice_id: string;
  invoice_number: string;
  order_id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  reason: CreditNoteReason;
  taxable_value: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  total: number;
  status: CreditNoteStatus;
  raw_credit_note: GstCreditNote;
}

export interface UseGstCreditNotesParams {
  page?: number;
  limit?: number;
  search?: string;
  reason?: string; // 'all' | 'order_cancelled' | 'rto_return' | 'customer_return' | 'price_correction'
  dateRange?: "all" | "today" | "7days" | "30days" | "this_fy" | "custom";
  startDate?: string;
  endDate?: string;
  sortField?: string;
  sortDirection?: "asc" | "desc";
  onNewCnRealtime?: (cn: GstCreditNoteRow) => void;
}

export interface GstCreditNotesQueryResult {
  rows: GstCreditNoteRow[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  aggregations: {
    totalTaxable: number;
    totalCgst: number;
    totalSgst: number;
    totalIgst: number;
    totalAmount: number;
    count: number;
  };
}

export const GST_CREDIT_NOTES_QUERY_KEY = ["gst", "credit_notes"] as const;

export function mapDatabaseCnToRow(item: any): GstCreditNoteRow {
  const invoice = item.gst_invoices || {};
  const order = item.orders || {};
  const buyer = invoice.buyer_snapshot || {};
  const shippingAddr = order.shipping_address || buyer.shipping_address || {};

  return {
    id: item.id,
    cn_number: item.cn_number || "CN/2526/000000",
    fy: item.fy || getCurrentFY(),
    created_at: item.created_at,
    invoice_id: item.invoice_id,
    invoice_number: invoice.invoice_number || "INV-DRAFT",
    order_id: item.order_id,
    order_number: order.order_number || `ORD-${(item.order_id || "").slice(0, 8)}`,
    customer_name: buyer.name || shippingAddr.full_name || "Customer",
    customer_phone: buyer.phone || order.phone || "-",
    customer_email: buyer.email || order.email || "-",
    reason: item.reason as CreditNoteReason,
    taxable_value: Number(item.taxable_value) || 0,
    cgst_amount: Number(item.cgst_amount) || 0,
    sgst_amount: Number(item.sgst_amount) || 0,
    igst_amount: Number(item.igst_amount) || 0,
    total: Number(item.total) || 0,
    status: item.status as CreditNoteStatus,
    raw_credit_note: item,
  };
}

/**
 * Primary React Query hook to fetch paginated Credit Notes with Realtime support
 */
export function useGstCreditNotes({
  page = 1,
  limit = 200,
  search = "",
  reason = "all",
  dateRange = "all",
  startDate,
  endDate,
  sortField = "created_at",
  sortDirection = "desc",
  onNewCnRealtime,
}: UseGstCreditNotesParams = {}) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: [
      ...GST_CREDIT_NOTES_QUERY_KEY,
      { page, limit, search, reason, dateRange, startDate, endDate, sortField, sortDirection },
    ],
    queryFn: async (): Promise<GstCreditNotesQueryResult> => {
      try {
        let dbQuery = supabase
          .from("gst_credit_notes")
          .select(
            `
            *,
            gst_invoices (
              id,
              invoice_number,
              invoice_date,
              status,
              supply_type,
              taxable_value,
              cgst_amount,
              sgst_amount,
              igst_amount,
              invoice_total,
              buyer_snapshot
            ),
            orders (
              id,
              order_number,
              created_at,
              status,
              shipping_address
            )
          `,
            { count: "exact" }
          );

        // Reason filter
        if (reason && reason !== "all") {
          dbQuery = dbQuery.eq("reason", reason as CreditNoteReason);
        }

        // Date Presets
        const now = new Date();
        if (dateRange === "today") {
          const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
          dbQuery = dbQuery.gte("created_at", startOfToday);
        } else if (dateRange === "7days") {
          const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
          dbQuery = dbQuery.gte("created_at", sevenDaysAgo);
        } else if (dateRange === "30days") {
          const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
          dbQuery = dbQuery.gte("created_at", thirtyDaysAgo);
        } else if (dateRange === "this_fy") {
          const currentFY = getCurrentFY();
          const { startDate: start, endDate: end } = getFYDateRange(currentFY);
          dbQuery = dbQuery.gte("created_at", start).lte("created_at", end);
        } else if (dateRange === "custom" && startDate) {
          dbQuery = dbQuery.gte("created_at", `${startDate}T00:00:00Z`);
          if (endDate) {
            dbQuery = dbQuery.lte("created_at", `${endDate}T23:59:59Z`);
          }
        }

        // Search
        if (search && search.trim() !== "") {
          const q = sanitizePostgrestSearchTerm(search);
          if (q) {
            dbQuery = dbQuery.or(`cn_number.ilike.%${q}%,reason.ilike.%${q}%`);
          }
        }

        // Sort & Pagination
        const ascending = sortDirection === "asc";
        dbQuery = dbQuery.order(sortField, { ascending });

        const from = (page - 1) * limit;
        const to = from + limit - 1;
        dbQuery = dbQuery.range(from, to);

        const { data, count, error } = await dbQuery;

        if (error) {
          throw new Error(error.message);
        }

        const rawList = data || [];
        const rows: GstCreditNoteRow[] = rawList.map(mapDatabaseCnToRow);
        const totalCount = count || rows.length;
        const totalPages = Math.ceil(totalCount / limit) || 1;

        // Compute aggregations
        let totalTaxable = 0;
        let totalCgst = 0;
        let totalSgst = 0;
        let totalIgst = 0;
        let totalAmount = 0;

        rows.forEach((r) => {
          totalTaxable += r.taxable_value;
          totalCgst += r.cgst_amount;
          totalSgst += r.sgst_amount;
          totalIgst += r.igst_amount;
          totalAmount += r.total;
        });

        return {
          rows,
          totalCount,
          page,
          pageSize: limit,
          totalPages,
          aggregations: {
            totalTaxable,
            totalCgst,
            totalSgst,
            totalIgst,
            totalAmount,
            count: rows.length,
          },
        };
      } catch (err: any) {
        console.warn("[useGstCreditNotes] Query failed:", err.message);
        return {
          rows: [],
          totalCount: 0,
          page: 1,
          pageSize: limit,
          totalPages: 1,
          aggregations: {
            totalTaxable: 0,
            totalCgst: 0,
            totalSgst: 0,
            totalIgst: 0,
            totalAmount: 0,
            count: 0,
          },
        };
      }
    },
    staleTime: 1000 * 30, // 30s cache
  });

  // Supabase Realtime Subscription on `gst_credit_notes`
  useEffect(() => {
    const channelId = `gst_cn_realtime_${Math.random().toString(36).slice(2, 9)}`;
    const channel = supabase
      .channel(channelId)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "gst_credit_notes" },
        (payload) => {
          queryClient.invalidateQueries({ queryKey: GST_CREDIT_NOTES_QUERY_KEY });
          queryClient.invalidateQueries({ queryKey: ["gst", "invoices"] });

          if (payload.eventType === "INSERT" && onNewCnRealtime) {
            const mapped = mapDatabaseCnToRow(payload.new);
            onNewCnRealtime(mapped);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient, onNewCnRealtime]);

  return query;
}

/**
 * Mutation to manually create a credit note for an invoice
 */
export function useCreateManualCreditNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      invoiceId,
      reason,
    }: {
      invoiceId: string;
      reason: CreditNoteReason;
    }) => {
      // 1. Try invoking PostgreSQL function fn_create_credit_note
      const { data, error } = await (supabase.rpc as any)("fn_create_credit_note", {
        p_invoice_id: invoiceId,
        p_reason: reason,
      });

      if (error) {
        // Fallback: manual insert if RPC is missing
        const { data: inv, error: invError } = await (supabase
          .from("gst_invoices") as any)
          .select("*")
          .eq("id", invoiceId)
          .single();

        if (invError || !inv) throw new Error(invError?.message || "Invoice not found");

        const curYear = new Date().getFullYear();
        const curMonth = new Date().getMonth() + 1;
        const fy = curMonth >= 4
          ? `${(curYear % 100).toString().padStart(2, "0")}${((curYear + 1) % 100).toString().padStart(2, "0")}`
          : `${((curYear - 1) % 100).toString().padStart(2, "0")}${(curYear % 100).toString().padStart(2, "0")}`;

        const cnNumber = `CN/${fy}/${Math.floor(100000 + Math.random() * 900000)}`;

        const { data: createdCn, error: insertError } = await (supabase
          .from("gst_credit_notes") as any)
          .insert({
            cn_number: cnNumber,
            fy,
            invoice_id: invoiceId,
            order_id: inv.order_id,
            reason,
            taxable_value: inv.taxable_value,
            cgst_amount: inv.cgst_amount,
            sgst_amount: inv.sgst_amount,
            igst_amount: inv.igst_amount,
            total: inv.invoice_total,
            status: "issued",
          })
          .select()
          .single();

        if (insertError) throw new Error(insertError.message);

        // Update invoice status
        const nextStatus = reason === "order_cancelled" ? "cancelled" : "credited";
        await (supabase.from("gst_invoices") as any).update({ status: nextStatus }).eq("id", invoiceId);

        return createdCn;
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: GST_CREDIT_NOTES_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["gst", "invoices"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
      toast.success("Credit note issued successfully!");
    },
    onError: (err: any) => {
      toast.error(`Failed to issue credit note: ${err.message}`);
    },
  });
}

/**
 * Hook to search invoices available for issuing a credit note
 */
export function useInvoicesForCreditNote(searchQuery: string) {
  return useQuery({
    queryKey: ["gst", "invoices_for_cn", searchQuery],
    queryFn: async () => {
      let q = supabase
        .from("gst_invoices")
        .select(`
          id,
          invoice_number,
          invoice_date,
          status,
          invoice_total,
          taxable_value,
          buyer_snapshot,
          orders (
            id,
            order_number,
            shipping_address
          )
        `)
        .eq("status", "issued")
        .order("invoice_date", { ascending: false })
        .limit(20);

      if (searchQuery && searchQuery.trim().length > 1) {
        const safeSearch = sanitizePostgrestSearchTerm(searchQuery);
        if (safeSearch) {
          q = q.or(`invoice_number.ilike.%${safeSearch}%`);
        }
      }

      const { data, error } = await q;
      if (error) throw error;
      return data || [];
    },
    enabled: true,
    staleTime: 1000 * 10,
  });
}
