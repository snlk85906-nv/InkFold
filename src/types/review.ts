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

export interface BulkReviewImportItem {
  reviewer_name?: string;
  name?: string;
  author?: string;
  reviewer?: string;
  customer?: string;
  rating?: number;
  stars?: number;
  score?: number;
  rate?: number;
  body?: string;
  review?: string;
  content?: string;
  comment?: string;
  text?: string;
  feedback?: string;
  title?: string;
  headline?: string;
  summary?: string;
  reviewer_location?: string;
  location?: string;
  city?: string;
  state?: string;
  images?: string[];
  photos?: string[];
  image_urls?: string[];
  pictures?: string[];
  is_verified?: boolean;
  verified?: boolean;
  verified_buyer?: boolean;
  is_approved?: boolean;
  approved?: boolean;
  helpful_count?: number;
  created_at?: string;
  date?: string;
  timestamp?: string;
  product_id?: string;
  productId?: string;
  product_slug?: string;
}

export interface ParsedReviewItem {
  index: number;
  reviewer_name: string;
  rating: number;
  body: string;
  title: string | null;
  reviewer_location: string | null;
  images: string[];
  is_verified: boolean;
  is_approved: boolean;
  helpful_count: number;
  created_at: string;
  product_id?: string;
  errors: string[];
  isValid: boolean;
}

export interface BulkImportOptions {
  targetProductId: string;
  targetProductName?: string;
  defaultApproval: "approved" | "pending" | "from_json";
  defaultVerified: "verified" | "unverified" | "from_json";
  dateHandling: "from_json" | "current" | "spread_past_days";
  spreadDays?: number;
  overrideProduct: boolean;
}

export interface BulkImportResult {
  totalProcessed: number;
  totalSuccess: number;
  totalFailed: number;
  importedReviews: Review[];
  errors: { index: number; reviewer_name: string; message: string }[];
}

