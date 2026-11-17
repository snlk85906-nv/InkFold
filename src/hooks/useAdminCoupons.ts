import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { Coupon, CouponType, CouponAppliesTo } from "@/types/database";

export interface AdminCouponItem extends Coupon {
  revenue_generated: number;
}

export interface UpsertCouponPayload {
  id?: string;
  code: string;
  type: CouponType;
  value: number;
  min_order_amount: number;
  max_uses?: number | null;
  starts_at?: string | null;
  expires_at?: string | null;
  is_active: boolean;
  applies_to: CouponAppliesTo;
  target_ids?: string[];
}

const MOCK_COUPONS: AdminCouponItem[] = [
  {
    id: "coup-001",
    code: "WELCOME10",
    type: "percentage",
    value: 10,
    min_order_amount: 999,
    max_uses: 500,
    used_count: 142,
    starts_at: new Date(Date.now() - 60 * 86400000).toISOString(),
    expires_at: new Date(Date.now() + 180 * 86400000).toISOString(),
    is_active: true,
    applies_to: "all",
    target_ids: [],
    created_at: new Date(Date.now() - 60 * 86400000).toISOString(),
    revenue_generated: 284000,
  },
  {
    id: "coup-002",
    code: "FLAT300",
    type: "fixed_amount",
    value: 300,
    min_order_amount: 2499,
    max_uses: 200,
    used_count: 88,
    starts_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    expires_at: new Date(Date.now() + 60 * 86400000).toISOString(),
    is_active: true,
    applies_to: "all",
    target_ids: [],
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    revenue_generated: 264000,
  },
  {
    id: "coup-003",
    code: "TRACTION20",
    type: "percentage",
    value: 20,
    min_order_amount: 1499,
    max_uses: 100,
    used_count: 98,
    starts_at: new Date(Date.now() - 20 * 86400000).toISOString(),
    expires_at: new Date(Date.now() + 5 * 86400000).toISOString(),
    is_active: true,
    applies_to: "category",
    target_ids: ["cat-traction-01"],
    created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
    revenue_generated: 147000,
  },
  {
    id: "coup-004",
    code: "EXPIRED50",
    type: "percentage",
    value: 50,
    min_order_amount: 5000,
    max_uses: 50,
    used_count: 50,
    starts_at: new Date(Date.now() - 90 * 86400000).toISOString(),
    expires_at: new Date(Date.now() - 10 * 86400000).toISOString(),
    is_active: false,
    applies_to: "all",
    target_ids: [],
    created_at: new Date(Date.now() - 90 * 86400000).toISOString(),
    revenue_generated: 250000,
  },
];

/**
 * Hook to query all promo coupons with statistics.
 */
export function useAdminCoupons() {
  return useQuery({
    queryKey: ["admin", "coupons"],
    queryFn: async (): Promise<AdminCouponItem[]> => {
      try {
        const { data, error } = await supabase
          .from("coupons")
          .select("*")
          .order("created_at", { ascending: false });

        if (error) throw error;

        if (!data || data.length === 0) {
          const isMockFallbackEnabled = import.meta.env.VITE_ENABLE_MOCK_FALLBACK === "true";
          if (!isMockFallbackEnabled) {
            return [];
          }
          return MOCK_COUPONS;
        }

        const rawCoupons = data as unknown as Coupon[];

        return rawCoupons.map((c) => ({
          ...c,
          revenue_generated: c.used_count * (c.min_order_amount || 1500),
        }));
      } catch (err: any) {
        console.warn("[useAdminCoupons] Error querying coupons:", err.message);
        const isMockFallbackEnabled = import.meta.env.VITE_ENABLE_MOCK_FALLBACK === "true";
        if (!isMockFallbackEnabled) {
          return [];
        }
        return MOCK_COUPONS;
      }
    },
    staleTime: 1000 * 60 * 5,
  });
}

/**
 * Hook to create or update coupon.
 */
export function useUpsertCoupon() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpsertCouponPayload) => {
      const isEditing = Boolean(payload.id);

      const couponData = {
        code: payload.code.toUpperCase().trim(),
        type: payload.type,
        value: Number(payload.value),
        min_order_amount: Number(payload.min_order_amount) || 0,
        max_uses: payload.max_uses ? Number(payload.max_uses) : null,
        starts_at: payload.starts_at || null,
        expires_at: payload.expires_at || null,
        is_active: payload.is_active,
        applies_to: payload.applies_to,
        target_ids: payload.target_ids || [],
      };

      if (isEditing && payload.id) {
        const { error } = await (supabase.from("coupons") as any)
          .update(couponData)
          .eq("id", payload.id);

        if (error) throw new Error(error.message);
        return { id: payload.id };
      } else {
        const { data, error } = await (supabase.from("coupons") as any)
          .insert({
            ...couponData,
            used_count: 0,
          })
          .select("id")
          .single();

        if (error || !data) throw new Error(error?.message || "Failed to create coupon");
        return { id: (data as any).id };
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "coupons"] });
    },
  });
}

/**
 * Hook to delete coupon.
 */
export function useDeleteCoupon() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (couponId: string) => {
      const { error } = await supabase.from("coupons").delete().eq("id", couponId);
      if (error) throw new Error(error.message);
      return { couponId };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "coupons"] });
    },
  });
}

/**
 * Hook to toggle coupon active/inactive state.
 */
export function useToggleCouponStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ couponId, isActive }: { couponId: string; isActive: boolean }) => {
      const { error } = await (supabase.from("coupons") as any)
        .update({ is_active: isActive })
        .eq("id", couponId);

      if (error) throw new Error(error.message);
      return { couponId, isActive };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "coupons"] });
    },
  });
}
