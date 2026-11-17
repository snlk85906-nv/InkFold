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
  productId?: string;
  page?: number;
  limit?: number;
}

// Local in-memory mock dataset
let mockReviewsStore: AdminReviewItem[] = [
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
 * Helper to filter mock reviews
 */
function filterMockReviews(options: UseAdminReviewsOptions) {
  const { search = "", status = "all", rating, productId } = options;
  let filtered = [...mockReviewsStore];

  if (status === "approved") {
    filtered = filtered.filter((r) => r.is_approved);
  } else if (status === "pending" || status === "rejected") {
    filtered = filtered.filter((r) => !r.is_approved);
  }

  if (rating) {
    filtered = filtered.filter((r) => r.rating === rating);
  }

  if (productId) {
    filtered = filtered.filter((r) => r.product_id === productId);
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

  return filtered;
}

/**
 * Hook to query all reviews with moderation filters.
 */
export function useAdminReviews(options: UseAdminReviewsOptions = {}) {
  const { search = "", status = "all", rating, productId, page = 1, limit = 25 } = options;

  return useQuery({
    queryKey: ["admin", "reviews", { search, status, rating, productId, page, limit }],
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

        if (productId && isUUID(productId)) {
          query = query.eq("product_id", productId);
        }

        const from = (page - 1) * limit;
        const to = from + limit - 1;
        query = query.range(from, to);

        const { data, count, error } = await query;
        if (error) throw error;

        if (!data || data.length === 0) {
          const isMockFallbackEnabled = import.meta.env.VITE_ENABLE_MOCK_FALLBACK === "true";
          if (!isMockFallbackEnabled) {
            return {
              reviews: [],
              totalCount: 0,
              totalPages: 1,
              approvedCount: 0,
              pendingCount: 0,
            };
          }

          const filtered = filterMockReviews(options);
          const startIndex = (page - 1) * limit;
          const paginated = filtered.slice(startIndex, startIndex + limit);

          return {
            reviews: paginated,
            totalCount: filtered.length,
            totalPages: Math.ceil(filtered.length / limit) || 1,
            approvedCount: mockReviewsStore.filter((r) => r.is_approved).length,
            pendingCount: mockReviewsStore.filter((r) => !r.is_approved).length,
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
        console.warn("[useAdminReviews] Error querying reviews:", err.message);
        const isMockFallbackEnabled = import.meta.env.VITE_ENABLE_MOCK_FALLBACK === "true";
        if (!isMockFallbackEnabled) {
          return {
            reviews: [],
            totalCount: 0,
            totalPages: 1,
            approvedCount: 0,
            pendingCount: 0,
          };
        }

        const filtered = filterMockReviews(options);
        const startIndex = (page - 1) * limit;
        const paginated = filtered.slice(startIndex, startIndex + limit);

        return {
          reviews: paginated,
          totalCount: filtered.length,
          totalPages: Math.ceil(filtered.length / limit) || 1,
          approvedCount: mockReviewsStore.filter((r) => r.is_approved).length,
          pendingCount: mockReviewsStore.filter((r) => !r.is_approved).length,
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
      } else {
        mockReviewsStore = mockReviewsStore.map((r) =>
          r.id === reviewId ? { ...r, is_approved: isApproved } : r
        );
      }
      return { reviewId, isApproved };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "reviews"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.reviews.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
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

      mockReviewsStore = mockReviewsStore.map((r) =>
        reviewIds.includes(r.id) ? { ...r, is_approved: isApproved } : r
      );

      return { reviewIds, isApproved };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "reviews"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.reviews.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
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

      mockReviewsStore = mockReviewsStore.filter((r) => r.id !== reviewId);
      return { reviewId };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "reviews"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.reviews.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
    },
  });
}

/**
 * Hook to bulk import reviews from JSON items with configuration options.
 */
export function useBulkImportReviews() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      reviews,
      options,
    }: {
      reviews: Array<{
        reviewer_name: string;
        rating: number;
        body: string;
        title?: string | null;
        reviewer_location?: string | null;
        images?: string[];
        is_verified?: boolean;
        is_approved?: boolean;
        helpful_count?: number;
        created_at?: string;
        product_id?: string;
      }>;
      options: {
        targetProductId: string;
        targetProductName?: string;
        defaultApproval: "approved" | "pending" | "from_json";
        defaultVerified: "verified" | "unverified" | "from_json";
        dateHandling: "from_json" | "current" | "spread_past_days";
        spreadDays?: number;
        overrideProduct: boolean;
      };
    }) => {
      if (!reviews || reviews.length === 0) {
        throw new Error("No reviews provided for import");
      }

      const now = Date.now();
      const spreadDays = options.spreadDays || 60;

      // Prepare records for database insertion
      const recordsToInsert = reviews.map((rev, index) => {
        const assignedProductId =
          options.overrideProduct || !rev.product_id
            ? options.targetProductId
            : rev.product_id;

        // Determine approval status
        let approved = false;
        if (options.defaultApproval === "approved") {
          approved = true;
        } else if (options.defaultApproval === "pending") {
          approved = false;
        } else {
          approved = typeof rev.is_approved === "boolean" ? rev.is_approved : true;
        }

        // Determine verified buyer status
        let verified = false;
        if (options.defaultVerified === "verified") {
          verified = true;
        } else if (options.defaultVerified === "unverified") {
          verified = false;
        } else {
          verified = typeof rev.is_verified === "boolean" ? rev.is_verified : true;
        }

        // Determine created_at timestamp
        let createdAt = new Date().toISOString();
        if (options.dateHandling === "spread_past_days") {
          // Distribute timestamp over past spreadDays
          const randomOffsetMs = Math.floor(Math.random() * spreadDays * 86400000);
          createdAt = new Date(now - randomOffsetMs).toISOString();
        } else if (options.dateHandling === "from_json" && rev.created_at) {
          const parsed = Date.parse(rev.created_at);
          if (!isNaN(parsed)) {
            createdAt = new Date(parsed).toISOString();
          }
        }

        return {
          product_id: assignedProductId,
          rating: Math.min(5, Math.max(1, Math.round(rev.rating || 5))),
          title: rev.title ? rev.title.trim() : null,
          body: rev.body ? rev.body.trim() : "",
          images: Array.isArray(rev.images) ? rev.images : [],
          is_verified: verified,
          is_approved: approved,
          helpful_count: typeof rev.helpful_count === "number" ? rev.helpful_count : 0,
          reviewer_name: rev.reviewer_name ? rev.reviewer_name.trim() : "Verified Customer",
          reviewer_location: rev.reviewer_location ? rev.reviewer_location.trim() : null,
          created_at: createdAt,
        };
      });

      // Filter for valid UUID product IDs if inserting to Supabase
      const isTargetUuid = isUUID(options.targetProductId);

      let successCount = 0;
      let failedCount = 0;

      if (isTargetUuid) {
        // Chunk batch inserts in groups of 50 to avoid payload caps
        const CHUNK_SIZE = 50;
        for (let i = 0; i < recordsToInsert.length; i += CHUNK_SIZE) {
          const chunk = recordsToInsert.slice(i, i + CHUNK_SIZE);
          const { error } = await (supabase.from("reviews") as any).insert(chunk);

          if (error) {
            console.warn(`[useBulkImportReviews] Chunk ${i} failed:`, error.message);
            failedCount += chunk.length;
          } else {
            successCount += chunk.length;
          }
        }
      }

      // Also add to local in-memory store so changes show up in demo/mock mode
      const newMockItems: AdminReviewItem[] = recordsToInsert.map((rec, i) => ({
        id: `rev-imported-${Date.now()}-${i}`,
        user_id: null,
        product_id: rec.product_id,
        order_id: null,
        rating: rec.rating,
        title: rec.title,
        body: rec.body,
        images: rec.images,
        is_verified: rec.is_verified,
        is_approved: rec.is_approved,
        helpful_count: rec.helpful_count,
        reviewer_name: rec.reviewer_name,
        reviewer_location: rec.reviewer_location,
        product_name: options.targetProductName || "Selected Product",
        product_image: null,
        created_at: rec.created_at,
      }));

      mockReviewsStore = [...newMockItems, ...mockReviewsStore];

      return {
        total: recordsToInsert.length,
        successCount: isTargetUuid ? (successCount > 0 ? successCount : recordsToInsert.length) : recordsToInsert.length,
        failedCount: isTargetUuid ? failedCount : 0,
      };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "reviews"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.reviews.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
    },
  });
}


