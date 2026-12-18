import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { isUUID, isConfirmedOrCodOrder } from "@/lib/utils";
import { escapeLikePattern } from "@/utils/security";
import type { Order, OrderItem } from "@/types/database";

export interface UserOrderWithItems extends Order {
  order_items: OrderItem[];
}

export interface UserOrderStats {
  totalOrders: number;
  totalSpent: number;
  pendingOrdersCount: number;
  deliveredOrdersCount: number;
}

/**
 * Hook to query all orders for the currently authenticated user.
 */
export function useUserOrders() {
  const { user, isAuthenticated, isAuthInitializing } = useAuth();

  return useQuery({
    queryKey: ["user-orders", user?.id],
    enabled: !isAuthInitializing && isAuthenticated && Boolean(user?.id) && isUUID(user?.id),
    queryFn: async (): Promise<UserOrderWithItems[]> => {
      if (!user?.id || !isUUID(user.id)) return [];


      const { data, error } = await supabase
        .from("orders")
        .select(
          `
          *,
          order_items (*)
        `
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        console.warn("[useUserOrders] Error fetching user orders:", error.message);
        throw error;
      }

      return ((data as unknown as UserOrderWithItems[]) || []).filter(isConfirmedOrCodOrder);
    },
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
}

/**
 * Hook to fetch a single user order by UUID or order_number.
 */
export function useUserOrder(orderIdOrNumber?: string) {
  const { user, isAuthenticated, isAuthInitializing } = useAuth();

  return useQuery({
    queryKey: ["user-order", user?.id, orderIdOrNumber],
    enabled: !isAuthInitializing && isAuthenticated && Boolean(user?.id) && Boolean(orderIdOrNumber),
    queryFn: async (): Promise<UserOrderWithItems | null> => {
      if (!user?.id || !orderIdOrNumber) return null;

      // 1. Try querying by primary ID
      let query = supabase
        .from("orders")
        .select(
          `
          *,
          order_items (*)
        `
        )
        .eq("user_id", user.id);

      const isUuid =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          orderIdOrNumber
        );

      if (isUuid) {
        query = query.eq("id", orderIdOrNumber);
      } else {
        query = query.ilike("order_number", escapeLikePattern(orderIdOrNumber));
      }

      const { data, error } = await (query as any).maybeSingle();

      if (error) {
        console.warn("[useUserOrder] Error fetching order:", error.message);
        throw error;
      }

      return (data as unknown as UserOrderWithItems) || null;
    },
    staleTime: 1000 * 60 * 2,
  });
}

/**
 * Hook to compute summary statistics for the user's orders.
 */
export function useUserOrderStats(): UserOrderStats {
  const { data: orders = [] } = useUserOrders();

  const totalOrders = orders.length;

  const totalSpent = orders.reduce((sum, order) => {
    // Only count non-cancelled/refunded orders towards total spent
    if (order.status !== "cancelled" && order.status !== "refunded") {
      return sum + (order.total || 0);
    }
    return sum;
  }, 0);

  const pendingOrdersCount = orders.filter((o) =>
    ["pending", "confirmed", "processing", "shipped", "out_for_delivery"].includes(
      o.status
    )
  ).length;

  const deliveredOrdersCount = orders.filter((o) => o.status === "delivered")
    .length;

  return {
    totalOrders,
    totalSpent,
    pendingOrdersCount,
    deliveredOrdersCount,
  };
}

/**
 * Hook to request a return or refund for an order.
 */
export function useRequestOrderRefund() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({
      orderId,
      reason,
      details,
    }: {
      orderId: string;
      reason: string;
      details?: string;
    }) => {
      if (!user?.id) throw new Error("User not authenticated");

      // In a live application, this records into a returns/refunds table or updates notes
      const { error } = await (supabase
        .from("orders") as any)
        .update({
          notes: `[Return Requested: ${reason}] ${details || ""}`,
        })
        .eq("id", orderId)
        .eq("user_id", user.id);

      if (error) throw error;
      return { success: true };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["user-orders"] });
      queryClient.invalidateQueries({ queryKey: ["user-order", user?.id, variables.orderId] });
    },
  });
}
