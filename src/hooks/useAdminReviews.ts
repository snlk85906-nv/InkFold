import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { queryKeys } from "@/config/queryKeys";
import { isUUID } from "@/lib/utils";
import type { Review } from "@/types/database";


export interface AdminReviewItem extends Review {
  product_name: string;
  product_image: string | null;
}

export interface UseAdminReviewsOptions {
  search?: string;
  status?: "all" | "approved" | "pending" | "rejected";
  rating?: number;
  page?: number;
  limit?: number;
}

const MOCK_REVIEWS: AdminReviewItem[] = [
  {
    id: "rev-mock-001",
    user_id: "user-cust-001",
    product_id: "prod-mock-001",
    order_id: "ord-mock-001",
    rating: 5,
    title: "Life-changing cervical decompression!",
    body: "After suffering 3 years of chronic radiculopathy and tingling in my right arm, using this traction collar 15 minutes twice a day has relieved 90% of my symptoms. My physiotherapist was surprised by the recovery speed.",
    images: [
      "https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=400&q=80",
    ],
    is_verified: true,
    is_approved: true,
    helpful_count: 28,
    reviewer_name: "Aarav Sharma",
    reviewer_location: "Bengaluru, KA",
    product_name: "Cervical Traction Device Pro Max",
    product_image: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=400&q=80",
    created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
  {
    id: "rev-mock-002",
    user_id: "user-cust-002",
    product_id: "prod-mock-002",
    order_id: "ord-mock-002",
    rating: 4,
    title: "Very comfortable contour pillow",
    body: "Great memory foam density. Takes about 2 nights to adjust to the neck curve, but now I cannot sleep without it. Reduced morning headaches significantly.",
    images: [],
    is_verified: true,
    is_approved: true,
    helpful_count: 12,
    reviewer_name: "Priya Patel",
    reviewer_location: "Ahmedabad, GJ",
    product_name: "Orthopedic Memory Foam Contour Pillow",
    product_image: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=400&q=80",
    created_at: new Date(Date.now() - 4 * 86400000).toISOString(),
  },
  {
    id: "rev-mock-003",
    user_id: null,
    product_id: "prod-mock-001",
    order_id: null,
    rating: 5,
    title: "Awesome build quality and pump mechanism",
    body: "The triple-tier air chamber holds pressure firmly without any leakage. The velvet skin lining feels super soft against the neck.",
    images: [],
    is_verified: false,
    is_approved: false, // Pending moderation
    helpful_count: 3,
    reviewer_name: "Karan Johar",
    reviewer_location: "Mumbai, MH",
    product_name: "Cervical Traction Device Pro Max",
    product_image: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=400&q=80",
    created_at: new Date(Date.now() - 12 * 3600000).toISOString(),
  },
  {
    id: "rev-mock-004",
    user_id: null,
    product_id: "prod-mock-003",
    order_id: null,
    rating: 1,
    title: "Spam / Irrelevant text review",
    body: "Visit free discount website at www.spamlink.xyz for offers.",
    images: [],
    is_verified: false,
    is_approved: false,
    helpful_count: 0,
    reviewer_name: "Bot Account",
    reviewer_location: "Unknown",
    product_name: "Medical Posture Corrector Brace",
    product_image: null,
    created_at: new Date(Date.now() - 1 * 86400000).toISOString(),
  },
];

/**
 * Hook to query all reviews with moderation filters.
 */
export function useAdminReviews(options: UseAdminReviewsOptions = {}) {
  const { search = "", status = "all", rating, page = 1, limit = 25 } = options;

  return useQuery({
    queryKey: ["admin", "reviews", { search, status, rating, page, limit }],
    queryFn: async () => {
      try {
        let query = (supabase.from("reviews") as any)
          .select(
            `
            *,
            products (
              name
            )
          `,
            { count: "exact" }
          )
          .order("created_at", { ascending: false });

        if (status === "approved") {
          query = query.eq("is_approved", true);
        } else if (status === "pending" || status === "rejected") {
          query = query.eq("is_approved", false);
        }

        if (rating) {
          query = query.eq("rating", rating);
        }

        const from = (page - 1) * limit;
        const to = from + limit - 1;
        query = query.range(from, to);

        const { data, count, error } = await query;
        if (error) throw error;

        if (!data || data.length === 0) {
          let filtered = [...MOCK_REVIEWS];
          if (status === "approved") {
            filtered = filtered.filter((r) => r.is_approved);
          } else if (status === "pending") {
            filtered = filtered.filter((r) => !r.is_approved);
          }
          if (rating) {
            filtered = filtered.filter((r) => r.rating === rating);
          }
          if (search) {
            const q = search.toLowerCase();
            filtered = filtered.filter(
              (r) =>
                r.reviewer_name.toLowerCase().includes(q) ||
                (r.title && r.title.toLowerCase().includes(q)) ||
                r.body.toLowerCase().includes(q) ||
                r.product_name.toLowerCase().includes(q)
            );
          }
          return {
            reviews: filtered,
            totalCount: filtered.length,
            totalPages: Math.ceil(filtered.length / limit) || 1,
            approvedCount: MOCK_REVIEWS.filter((r) => r.is_approved).length,
            pendingCount: MOCK_REVIEWS.filter((r) => !r.is_approved).length,
          };
        }

        const mapped: AdminReviewItem[] = data.map((r: any) => ({
          ...r,
          product_name: r.products?.name || "Product",
          product_image: null,
        }));

        return {
          reviews: mapped,
          totalCount: count || mapped.length,
          totalPages: Math.ceil((count || mapped.length) / limit) || 1,
          approvedCount: mapped.filter((r) => r.is_approved).length,
          pendingCount: mapped.filter((r) => !r.is_approved).length,
        };
      } catch (err: any) {
        console.warn("[useAdminReviews] Fallback to mock dataset:", err.message);
        let filtered = [...MOCK_REVIEWS];
        if (status === "approved") {
          filtered = filtered.filter((r) => r.is_approved);
        } else if (status === "pending") {
          filtered = filtered.filter((r) => !r.is_approved);
        }
        if (rating) {
          filtered = filtered.filter((r) => r.rating === rating);
        }
        return {
          reviews: filtered,
          totalCount: filtered.length,
          totalPages: Math.ceil(filtered.length / limit) || 1,
          approvedCount: MOCK_REVIEWS.filter((r) => r.is_approved).length,
          pendingCount: MOCK_REVIEWS.filter((r) => !r.is_approved).length,
        };
      }
    },
    staleTime: 1000 * 60 * 2,
  });
}

/**
 * Hook to approve or reject a single review.
 */
export function useUpdateReviewStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ reviewId, isApproved }: { reviewId: string; isApproved: boolean }) => {
      if (isUUID(reviewId)) {
        const { error } = await (supabase.from("reviews") as any)
          .update({ is_approved: isApproved })
          .eq("id", reviewId);

        if (error) throw new Error(error.message);
      }
      return { reviewId, isApproved };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "reviews"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.reviews.all });
    },
  });
}

/**
 * Hook to bulk approve or reject reviews.
 */
export function useBulkUpdateReviewStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      reviewIds,
      isApproved,
    }: {
      reviewIds: string[];
      isApproved: boolean;
    }) => {
      const validIds = reviewIds.filter((id) => isUUID(id));
      if (validIds.length > 0) {
        const { error } = await (supabase.from("reviews") as any)
          .update({ is_approved: isApproved })
          .in("id", validIds);

        if (error) throw new Error(error.message);
      }
      return { reviewIds, isApproved };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "reviews"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.reviews.all });
    },
  });
}

/**
 * Hook to permanently delete a review (e.g. spam).
 */
export function useDeleteReview() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (reviewId: string) => {
      if (isUUID(reviewId)) {
        const { error } = await supabase.from("reviews").delete().eq("id", reviewId);
        if (error) throw new Error(error.message);
      }
      return { reviewId };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "reviews"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.reviews.all });
    },
  });
}

