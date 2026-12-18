import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import type { GstInvoice, InvoiceStatus, SupplyType } from "@/types/gst";
import { getCurrentFY, getFYDateRange } from "@/lib/gst/gstUtils";
import { sanitizePostgrestSearchTerm } from "@/utils/security";
import { toast } from "sonner";

export interface GstRegisterRow {
  id: string;
  order_id: string;
  invoice_number: string;
  invoice_date: string;
  order_number: string;
  order_date: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  buyer_gstin: string | null;
  billing_state: string;
  place_of_supply_state: string;
  place_of_supply_code: string;
  supply_type: SupplyType;
  items_summary: string;
  total_qty: number;
  hsn_summary: string;
  taxable_value: number;
  gst_rate_display: string;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  cess_amount: number;
  round_off: number;
  total_tax: number;
  invoice_total: number;
  payment_method: string;
  payment_status: string;
  order_status: string;
  credit_note_number: string | null;
  notes: string | null;
  status: InvoiceStatus;
  is_b2b: boolean;
  raw_invoice: GstInvoice;
}

export interface UseGstInvoicesParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string; // 'all' | 'issued' | 'cancelled' | 'credited'
  supplyType?: string; // 'all' | 'intra' | 'inter'
  dateRange?: "all" | "today" | "7days" | "30days" | "this_fy" | "custom";
  startDate?: string;
  endDate?: string;
  sortField?: string;
  sortDirection?: "asc" | "desc";
  onNewInvoiceRealtime?: (invoice: GstRegisterRow) => void;
}

export interface GstInvoicesQueryResult {
  rows: GstRegisterRow[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  aggregations: {
    totalTaxable: number;
    totalCgst: number;
    totalSgst: number;
    totalIgst: number;
    totalTax: number;
    totalInvoiceAmount: number;
    count: number;
  };
}

export const GST_INVOICES_QUERY_KEY = ["gst", "invoices"] as const;

/**
 * Parses and maps joined database objects into a flat, spreadsheet-ready GstRegisterRow.
 */
export function mapDatabaseInvoiceToRow(item: any): GstRegisterRow {
  const buyer = item.buyer_snapshot || {};
  const order = item.orders || {};
  const shippingAddr = order.shipping_address || buyer.shipping_address || {};
  const billingAddr = order.billing_address || buyer.billing_address || shippingAddr;

  // Aggregate items summary
  const items = Array.isArray(item.items) ? item.items : [];
  const itemsSummary = items.length > 0
    ? items.map((i: any) => `${i.title || "Item"} (×${i.qty || 1})`).join(", ")
    : "Standard Orthopedic Order";

  const totalQty = items.length > 0
    ? items.reduce((acc: number, curr: any) => acc + (Number(curr.qty) || 0), 0)
    : 1;

  const hsns = Array.from(new Set(items.map((i: any) => i.hsn_code).filter(Boolean)));
  const hsnSummary = hsns.length > 0 ? hsns.join(", ") : "90211000";

  const rates = Array.from(new Set(items.map((i: any) => `${Number(i.gst_rate) || 18}%`)));
  const gstRateDisplay = rates.length > 0 ? rates.join(", ") : "18%";

  // Check credit notes
  const creditNotes = Array.isArray(item.credit_notes) ? item.credit_notes : [];
  const activeCn = creditNotes.find((cn: any) => cn.status !== "cancelled");
  const creditNoteNumber = activeCn?.cn_number || null;

  return {
    id: item.id,
    order_id: item.order_id,
    invoice_number: item.invoice_number || "INV-DRAFT",
    invoice_date: item.invoice_date || new Date().toISOString().split("T")[0],
    order_number: order.order_number || `ORD-${(item.order_id || "").slice(0, 8)}`,
    order_date: order.created_at || item.created_at,
    customer_name: buyer.name || shippingAddr.full_name || "Guest Customer",
    customer_phone: buyer.phone || order.phone || shippingAddr.phone || "-",
    customer_email: buyer.email || order.email || "-",
    buyer_gstin: buyer.gstin || order.buyer_gstin || null,
    billing_state: billingAddr.state || shippingAddr.state || "Maharashtra",
    place_of_supply_state: item.place_of_supply_state || shippingAddr.state || "Maharashtra",
    place_of_supply_code: item.place_of_supply_code || "27",
    supply_type: (item.supply_type as SupplyType) || "intra",
    items_summary: itemsSummary,
    total_qty: totalQty,
    hsn_summary: hsnSummary,
    taxable_value: Number(item.taxable_value) || 0,
    gst_rate_display: gstRateDisplay,
    cgst_amount: Number(item.cgst_amount) || 0,
    sgst_amount: Number(item.sgst_amount) || 0,
    igst_amount: Number(item.igst_amount) || 0,
    cess_amount: Number(item.cess_amount) || 0,
    round_off: Number(item.round_off) || 0,
    total_tax: Number(item.total_tax) || 0,
    invoice_total: Number(item.invoice_total) || 0,
    payment_method: (order.payment_method || item.payment_method || "cod").toLowerCase(),
    payment_status: order.payment_status || "paid",
    order_status: order.status || "confirmed",
    credit_note_number: creditNoteNumber,
    notes: item.notes || null,
    status: (item.status as InvoiceStatus) || "issued",
    is_b2b: Boolean(item.is_b2b),
    raw_invoice: item as GstInvoice,
  };
}

/**
 * Universal TanStack Query hook to fetch paginated GST invoices with rich relations.
 */
export function useGstInvoices(params: UseGstInvoicesParams = {}) {
  const queryClient = useQueryClient();
  const {
    page = 1,
    limit = 200,
    search = "",
    status = "all",
    supplyType = "all",
    dateRange = "all",
    startDate,
    endDate,
    sortField = "invoice_date",
    sortDirection = "desc",
    onNewInvoiceRealtime,
  } = params;

  // Compute date bounds based on preset
  let computedStart = startDate;
  let computedEnd = endDate;

  if (dateRange === "today") {
    const today = new Date().toISOString().split("T")[0];
    computedStart = today;
    computedEnd = today;
  } else if (dateRange === "7days") {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    computedStart = d.toISOString().split("T")[0];
  } else if (dateRange === "30days") {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    computedStart = d.toISOString().split("T")[0];
  } else if (dateRange === "this_fy") {
    const fyBounds = getFYDateRange(getCurrentFY());
    computedStart = fyBounds.startDate;
    computedEnd = fyBounds.endDate;
  }

  const queryKey = [
    ...GST_INVOICES_QUERY_KEY,
    {
      page,
      limit,
      search,
      status,
      supplyType,
      dateRange,
      computedStart,
      computedEnd,
      sortField,
      sortDirection,
    },
  ];

  const queryResult = useQuery<GstInvoicesQueryResult, Error>({
    queryKey,
    queryFn: async (): Promise<GstInvoicesQueryResult> => {
      const from = (page - 1) * limit;
      const to = from + limit - 1;

      // Base query joining orders, invoice items, and credit notes
      let query = supabase
        .from("gst_invoices")
        .select(
          `
          *,
          orders:order_id (
            id,
            order_number,
            created_at,
            status,
            payment_status,
            payment_method,
            phone,
            email,
            shipping_address,
            billing_address,
            buyer_gstin
          ),
          items:gst_invoice_items (
            title,
            qty,
            hsn_code,
            gst_rate
          ),
          credit_notes:gst_credit_notes (
            cn_number,
            reason,
            status
          )
        `,
          { count: "exact" }
        );

      // Filters
      if (status !== "all") {
        query = query.eq("status", status as InvoiceStatus);
      }
      if (supplyType !== "all") {
        query = query.eq("supply_type", supplyType as SupplyType);
      }
      if (computedStart) {
        query = query.gte("invoice_date", computedStart);
      }
      if (computedEnd) {
        query = query.lte("invoice_date", computedEnd);
      }
      if (search.trim()) {
        const clean = sanitizePostgrestSearchTerm(search);
        if (clean) {
          query = query.or(
            `invoice_number.ilike.%${clean}%,notes.ilike.%${clean}%,place_of_supply_state.ilike.%${clean}%`
          );
        }
      }

      // Sort
      const ascending = sortDirection === "asc";
      if (sortField === "invoice_number") {
        query = query.order("invoice_number", { ascending });
      } else if (sortField === "invoice_total") {
        query = query.order("invoice_total", { ascending });
      } else {
        query = query
          .order("invoice_date", { ascending })
          .order("created_at", { ascending });
      }

      query = query.range(from, to);

      const { data, count, error } = await query;

      if (error) {
        console.warn("[useGstInvoices] Fetch error:", error.message);
        throw new Error(error.message || "Failed to load GST invoices");
      }

      const rows: GstRegisterRow[] = (data || []).map(mapDatabaseInvoiceToRow);

      // Compute aggregations across rows
      const aggregations = rows.reduce(
        (acc, row) => ({
          totalTaxable: acc.totalTaxable + row.taxable_value,
          totalCgst: acc.totalCgst + row.cgst_amount,
          totalSgst: acc.totalSgst + row.sgst_amount,
          totalIgst: acc.totalIgst + row.igst_amount,
          totalTax: acc.totalTax + row.total_tax,
          totalInvoiceAmount: acc.totalInvoiceAmount + row.invoice_total,
          count: acc.count + 1,
        }),
        {
          totalTaxable: 0,
          totalCgst: 0,
          totalSgst: 0,
          totalIgst: 0,
          totalTax: 0,
          totalInvoiceAmount: 0,
          count: 0,
        }
      );

      const totalCount = count || rows.length;
      const totalPages = Math.max(1, Math.ceil(totalCount / limit));

      return {
        rows,
        totalCount,
        page,
        pageSize: limit,
        totalPages,
        aggregations,
      };
    },
    staleTime: 60 * 1000,
    gcTime: 10 * 60 * 1000,
    placeholderData: (previousData) => previousData,
  });

  // ── REALTIME SUBSCRIPTION ON gst_invoices ──
  const cbRef = useRef(onNewInvoiceRealtime);
  cbRef.current = onNewInvoiceRealtime;

  useEffect(() => {
    const channelId = `gst_inv_changes_${Math.random().toString(36).slice(2, 9)}`;
    const channel = supabase
      .channel(channelId)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "gst_invoices",
        },
        async (payload) => {
          const newId = payload.new?.id;
          if (!newId) return;

          // Fetch full joined row for the new invoice
          try {
            const { data, error } = await supabase
              .from("gst_invoices")
              .select(
                `
                *,
                orders:order_id (
                  id,
                  order_number,
                  created_at,
                  status,
                  payment_status,
                  payment_method,
                  phone,
                  email,
                  shipping_address,
                  billing_address,
                  buyer_gstin
                ),
                items:gst_invoice_items (
                  title,
                  qty,
                  hsn_code,
                  gst_rate
                ),
                credit_notes:gst_credit_notes (
                  cn_number,
                  reason,
                  status
                )
              `
              )
              .eq("id", newId)
              .maybeSingle();

            if (!error && data) {
              const mappedRow = mapDatabaseInvoiceToRow(data);

              // 1. Fire callback to notify page of new arrival (for floating pill / flash)
              if (cbRef.current) {
                cbRef.current(mappedRow);
              }

              // 2. Fire toast notification
              toast.success(
                `Invoice ${mappedRow.invoice_number} created for ${mappedRow.order_number}`,
                {
                  description: `Total: ₹${mappedRow.invoice_total.toLocaleString("en-IN")} • ${mappedRow.supply_type.toUpperCase()} (${mappedRow.place_of_supply_state})`,
                }
              );

              // 3. Optimistically patch queries in TanStack Query
              queryClient.setQueriesData<GstInvoicesQueryResult>(
                { queryKey: GST_INVOICES_QUERY_KEY },
                (old) => {
                  if (!old) return old;
                  // Avoid duplicate if already in rows
                  if (old.rows.some((r) => r.id === mappedRow.id)) {
                    return old;
                  }
                  return {
                    ...old,
                    rows: [mappedRow, ...old.rows],
                    totalCount: old.totalCount + 1,
                  };
                }
              );
            }
          } catch (err) {
            console.warn("[Realtime Invoice] Insert handler error:", err);
            // Fallback: invalidate cache to fetch fresh
            queryClient.invalidateQueries({ queryKey: GST_INVOICES_QUERY_KEY });
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "gst_invoices",
        },
        (payload) => {
          const updatedId = payload.new?.id;
          if (!updatedId) return;

          queryClient.setQueriesData<GstInvoicesQueryResult>(
            { queryKey: GST_INVOICES_QUERY_KEY },
            (old) => {
              if (!old) return old;
              return {
                ...old,
                rows: old.rows.map((row) =>
                  row.id === updatedId
                    ? {
                        ...row,
                        status: (payload.new.status as InvoiceStatus) || row.status,
                        notes: payload.new.notes !== undefined ? payload.new.notes : row.notes,
                        invoice_total: Number(payload.new.invoice_total ?? row.invoice_total),
                      }
                    : row
                ),
              };
            }
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return queryResult;
}

/**
 * Mutation to inline-edit notes on gst_invoices with optimistic update.
 */
export function useUpdateInvoiceNotes() {
  const queryClient = useQueryClient();

  return useMutation<void, Error, { invoiceId: string; notes: string }>({
    mutationFn: async ({ invoiceId, notes }) => {
      const { error } = await (supabase.from("gst_invoices") as any)
        .update({ notes, updated_at: new Date().toISOString() })
        .eq("id", invoiceId);

      if (error) {
        throw new Error(error.message || "Failed to update invoice notes");
      }
    },
    onMutate: async ({ invoiceId, notes }) => {
      await queryClient.cancelQueries({ queryKey: GST_INVOICES_QUERY_KEY });

      queryClient.setQueriesData<GstInvoicesQueryResult>(
        { queryKey: GST_INVOICES_QUERY_KEY },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            rows: old.rows.map((row) =>
              row.id === invoiceId ? { ...row, notes } : row
            ),
          };
        }
      );
    },
    onSuccess: () => {
      toast.success("Note updated.");
    },
    onError: (err) => {
      toast.error(err.message || "Failed to update note.");
      queryClient.invalidateQueries({ queryKey: GST_INVOICES_QUERY_KEY });
    },
  });
}

// ─── Rule 46 Invoice Detail Query Hook ───────────────────────────────────────

export interface GstInvoiceItemDetail {
  id: string;
  line_no: number;
  title: string;
  sku?: string;
  hsn_code?: string;
  qty: number;
  unit_price: number;
  discount: number;
  taxable_value: number;
  gst_rate: number;
  cgst_rate: number;
  cgst_amount: number;
  sgst_rate: number;
  sgst_amount: number;
  igst_rate: number;
  igst_amount: number;
  line_total: number;
}

export interface GstInvoiceDetailData {
  id: string;
  order_id: string;
  invoice_number: string;
  fy: string;
  invoice_date: string;
  status: InvoiceStatus;
  supply_type: SupplyType;
  place_of_supply_state: string;
  place_of_supply_code: string;
  seller_snapshot: any;
  buyer_snapshot: any;
  is_b2b: boolean;
  taxable_value: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  cess_amount: number;
  total_tax: number;
  round_off: number;
  invoice_total: number;
  payment_method?: string;
  notes?: string;
  created_at: string;
  items: GstInvoiceItemDetail[];
  credit_notes?: {
    id: string;
    cn_number: string;
    created_at: string;
    reason: string;
    total: number;
    status: string;
  }[];
  order?: {
    id: string;
    order_number: string;
    created_at: string;
    status: string;
    payment_status: string;
    payment_method: string;
  };
}

export function useGstInvoiceDetail(invoiceId: string | undefined) {
  return useQuery<GstInvoiceDetailData | null>({
    queryKey: ["gst", "invoices", "detail", invoiceId],
    queryFn: async (): Promise<GstInvoiceDetailData | null> => {
      if (!invoiceId) return null;

      const { data, error } = await supabase
        .from("gst_invoices")
        .select(`
          *,
          items:gst_invoice_items (*),
          credit_notes:gst_credit_notes (*),
          order:orders (
            id,
            order_number,
            created_at,
            status,
            payment_status,
            payment_method
          )
        `)
        .eq("id", invoiceId)
        .maybeSingle();

      if (error) {
        console.warn("[useGstInvoiceDetail] Error fetching invoice:", error.message);
        throw new Error(error.message);
      }

      if (!data) return null;

      const raw = data as any;
      const sortedItems = (raw.items || []).sort(
        (a: any, b: any) => (a.line_no || 0) - (b.line_no || 0)
      );

      return {
        ...raw,
        items: sortedItems,
        order: raw.order,
        credit_notes: raw.credit_notes || [],
      } as GstInvoiceDetailData;
    },
    enabled: !!invoiceId,
    staleTime: 30 * 1000,
  });
}
