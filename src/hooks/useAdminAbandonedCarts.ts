import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { sanitizePostgrestSearchTerm } from "@/utils/security";
import type {
  AbandonedCart,
  AbandonedCartItem,
  AbandonedCartStatus,
  OrderAddressJson,
} from "@/types/database";

export interface UseAdminAbandonedCartsOptions {
  search?: string;
  status?: "all_unrecovered" | "all" | AbandonedCartStatus;
  dateRange?: "all" | "today" | "7days" | "30days";
  sortField?: string;
  sortDirection?: "asc" | "desc";
  page?: number;
  limit?: number;
}

export interface AbandonedCartMetrics {
  unrecoveredCount: number;
  potentialRevenue: number;
  cancelledCount: number;
  failedCount: number;
  initiatedCount: number;
  recoveredCount: number;
  recoveryRate: number;
}

export function useAbandonedCartCount() {
  return useQuery({
    queryKey: ["admin", "abandoned-carts", "count"],
    queryFn: async (): Promise<number> => {
      try {
        const { count, error } = await supabase
          .from("abandoned_carts")
          .select("id", { count: "exact", head: true })
          .in("status", [
            "checkout_started",
            "payment_initiated",
            "payment_cancelled",
            "payment_failed",
          ]);

        if (error) return 0;
        return count || 0;
      } catch {
        return 0;
      }
    },
    staleTime: 1000 * 60 * 2,
  });
}

export function useAdminAbandonedCarts(options: UseAdminAbandonedCartsOptions = {}) {
  const {
    search = "",
    status = "all_unrecovered",
    dateRange = "all",
    sortField = "abandoned_at",
    sortDirection = "desc",
    page = 1,
    limit = 25,
  } = options;

  return useQuery({
    queryKey: [
      "admin",
      "abandoned-carts",
      { search, status, dateRange, sortField, sortDirection, page, limit },
    ],
    queryFn: async () => {
      try {
        let query = supabase
          .from("abandoned_carts")
          .select("*", { count: "exact" });

        if (status === "all_unrecovered") {
          query = query.in("status", [
            "checkout_started",
            "payment_initiated",
            "payment_cancelled",
            "payment_failed",
          ]);
        } else if (status !== "all") {
          query = query.eq("status", status);
        }

        if (dateRange && dateRange !== "all") {
          const now = new Date();
          const sinceDate = new Date();
          if (dateRange === "today") {
            sinceDate.setHours(0, 0, 0, 0);
          } else if (dateRange === "7days") {
            sinceDate.setDate(now.getDate() - 7);
          } else if (dateRange === "30days") {
            sinceDate.setDate(now.getDate() - 30);
          }
          query = query.gte("abandoned_at", sinceDate.toISOString());
        }

        if (search.trim()) {
          const term = sanitizePostgrestSearchTerm(search);
          if (term) {
            query = query.or(
              `customer_name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%,session_token.ilike.%${term}%`
            );
          }
        }

        query = query.order(sortField, { ascending: sortDirection === "asc" });

        const from = (page - 1) * limit;
        const to = from + limit - 1;
        query = query.range(from, to);

        const [{ data, count, error }, { data: allStatsRows }] = await Promise.all([
          query,
          supabase
            .from("abandoned_carts")
            .select("status, total"),
        ]);

        if (error) throw error;

        const carts: AbandonedCart[] = (data || []).map((row: any) => ({
          ...row,
          items: Array.isArray(row.items) ? row.items : [],
          shipping_address: (row.shipping_address || {}) as OrderAddressJson,
          subtotal: Number(row.subtotal || 0),
          discount_amount: Number(row.discount_amount || 0),
          shipping_amount: Number(row.shipping_amount || 0),
          tax_amount: Number(row.tax_amount || 0),
          total: Number(row.total || 0),
        }));

        const statsList = (allStatsRows || []) as Array<{ status: string; total: number }>;
        const unrecoveredStatuses = new Set([
          "checkout_started",
          "payment_initiated",
          "payment_cancelled",
          "payment_failed",
        ]);
        const unrecoveredRows = statsList.filter((r) => unrecoveredStatuses.has(r.status));
        const recoveredRows = statsList.filter((r) => r.status === "recovered");
        const totalRelevant = unrecoveredRows.length + recoveredRows.length;

        const metrics: AbandonedCartMetrics = {
          unrecoveredCount: unrecoveredRows.length,
          potentialRevenue: unrecoveredRows.reduce((s, r) => s + Number(r.total || 0), 0),
          cancelledCount: statsList.filter((r) => r.status === "payment_cancelled").length,
          failedCount: statsList.filter((r) => r.status === "payment_failed").length,
          initiatedCount: statsList.filter((r) => r.status === "payment_initiated").length,
          recoveredCount: recoveredRows.length,
          recoveryRate:
            totalRelevant > 0
              ? Math.round((recoveredRows.length / totalRelevant) * 1000) / 10
              : 0,
        };

        const totalCount = count || carts.length;
        const totalPages = Math.ceil(totalCount / limit) || 1;

        return {
          carts,
          totalCount,
          totalPages,
          metrics,
        };
      } catch (err: any) {
        console.warn("[useAdminAbandonedCarts] Error querying abandoned carts:", err.message);
        return {
          carts: [] as AbandonedCart[],
          totalCount: 0,
          totalPages: 1,
          metrics: {
            unrecoveredCount: 0,
            potentialRevenue: 0,
            cancelledCount: 0,
            failedCount: 0,
            initiatedCount: 0,
            recoveredCount: 0,
            recoveryRate: 0,
          } as AbandonedCartMetrics,
        };
      }
    },
    staleTime: 1000 * 60 * 2,
  });
}

export function useSendAbandonedCartRecoveryEmail() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (cart: AbandonedCart) => {
      const { error: fnError } = await supabase.functions.invoke("send-order-email", {
        body: {
          template_type: "abandoned_cart",
          to: cart.email,
          data: {
            customer_name: cart.customer_name || cart.shipping_address?.full_name || "Customer",
            email: cart.email,
            items: cart.items,
            total: cart.total,
            coupon_code: cart.coupon_code,
            checkout_url:
              typeof window !== "undefined" ? `${window.location.origin}/checkout` : "/checkout",
          },
        },
      });

      if (fnError) {
        throw new Error(fnError.message || "Failed to send recovery email.");
      }

      await (supabase.from("abandoned_carts") as any)
        .update({
          recovery_email_sent_at: new Date().toISOString(),
          recovery_attempts: (cart.recovery_attempts || 0) + 1,
          updated_at: new Date().toISOString(),
        })
        .eq("id", cart.id);

      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "abandoned-carts"] });
    },
  });
}

export function useConvertAbandonedCartToOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (cart: AbandonedCart) => {
      const reservedNum = (cart as any).reserved_order_number?.trim();

      const { data: createdOrder, error: orderErr } = await (supabase
        .from("orders") as any)
        .insert({
          user_id: cart.user_id || null,
          ...(reservedNum ? { order_number: reservedNum } : {}),
          email: cart.email,
          phone: cart.phone,
          status: "confirmed",
          payment_status: "pending",
          payment_method: "cod",
          subtotal: cart.subtotal,
          discount_amount: cart.discount_amount,
          shipping_amount: cart.shipping_amount,
          tax_amount: cart.tax_amount,
          total: cart.total,
          currency: cart.currency || "INR",
          coupon_code: cart.coupon_code,
          shipping_address: cart.shipping_address,
          billing_address: cart.billing_address || cart.shipping_address,
          order_source: "admin",
          notes: `Converted from abandoned cart (${cart.session_token}) to COD order.`,
        })
        .select()
        .single();

      if (orderErr || !createdOrder?.id) {
        throw orderErr || new Error("Failed to create COD order from abandoned cart.");
      }

      const items: AbandonedCartItem[] = Array.isArray(cart.items) ? cart.items : [];
      if (items.length > 0) {
        await (supabase.from("order_items") as any).insert(
          items.map((item) => ({
            order_id: createdOrder.id,
            product_id: item.product_id || null,
            variant_id: item.variant_id || null,
            product_name: item.product_name,
            variant_name: item.variant_name || null,
            sku: item.sku || null,
            quantity: item.quantity,
            unit_price: item.unit_price,
            total_price: item.total_price,
            image_url: item.image_url || null,
          }))
        );
      }

      await (supabase.from("abandoned_carts") as any)
        .update({
          status: "recovered",
          recovered_order_id: createdOrder.id,
          updated_at: new Date().toISOString(),
        })
        .eq("id", cart.id);

      return createdOrder;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "abandoned-carts"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
    },
  });
}

export function useDeleteAbandonedCart() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (cartId: string) => {
      const { error } = await supabase
        .from("abandoned_carts")
        .delete()
        .eq("id", cartId);
      if (error) throw error;
      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "abandoned-carts"] });
    },
  });
}

export function useBulkDeleteAbandonedCarts() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (cartIds: string[]) => {
      const { error } = await supabase
        .from("abandoned_carts")
        .delete()
        .in("id", cartIds);
      if (error) throw error;
      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "abandoned-carts"] });
    },
  });
}
