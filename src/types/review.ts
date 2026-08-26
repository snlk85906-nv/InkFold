import type { Review } from "./database";

export type ReviewFilter = "all" | "5" | "4" | "3" | "2" | "1" | "with_photos";
export type ReviewSort = "recent" | "helpful" | "rating_high" | "rating_low";

export interface ReviewStats {
  avgRating: number;
  totalReviews: number;
  recommendationRate: number;
  starCounts: {
    5: number;
    4: number;
    3: number;
    2: number;
    1: number;
  };
  starPercentages: {
    5: number;
    4: number;
    3: number;
    2: number;
    1: number;
  };
}

export interface SubmitReviewInput {
  productId: string;
  orderId?: string | null;
  rating: number;
  title: string;
  body: string;
  images?: string[];
  reviewerName: string;
  reviewerLocation?: string;
}

export interface PaginatedReviewsResult {
  reviews: Review[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
  stats: ReviewStats;
}
