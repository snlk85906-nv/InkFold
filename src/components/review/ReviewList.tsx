import React from "react";
import {
  Star,
  Camera,
  ArrowUpDown,
  MessageSquare,
  Sparkles,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { ReviewCard } from "./ReviewCard";
import { useReviewHelpfulVote } from "@/hooks/useReviews";
import { cn } from "@/lib/utils";
import type { Review } from "@/types/database";
import type { ReviewFilter, ReviewSort } from "@/types/review";

export interface ReviewListProps {
  reviews: Review[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  activeFilter: ReviewFilter;
  activeSort: ReviewSort;
  onFilterChange: (filter: ReviewFilter) => void;
  onSortChange: (sort: ReviewSort) => void;
  onLoadMore?: () => void;
  isLoadingMore?: boolean;
  onImageClick?: (imageUrl: string) => void;
  className?: string;
}

export const ReviewList: React.FC<ReviewListProps> = ({
  reviews,
  totalCount,
  currentPage,
  totalPages,
  activeFilter,
  activeSort,
  onFilterChange,
  onSortChange,
  onLoadMore,
  isLoadingMore = false,
  onImageClick,
  className,
}) => {
  const { hasVoted, toggleVote } = useReviewHelpfulVote();

  const filterTabs: { id: ReviewFilter; label: string; icon?: React.ReactNode }[] = [
    { id: "all", label: "All Reviews" },
    {
      id: "5",
      label: "5 Stars",
      icon: <Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400" />,
    },
    {
      id: "4",
      label: "4 Stars",
      icon: <Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400" />,
    },
    {
      id: "3",
      label: "3 Stars",
      icon: <Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400" />,
    },
    {
      id: "with_photos",
      label: "With Photos",
      icon: <Camera className="h-3.5 w-3.5 text-indigo-500" />,
    },
  ];

  const sortOptions: { id: ReviewSort; label: string }[] = [
    { id: "recent", label: "Most Recent" },
    { id: "helpful", label: "Most Helpful" },
    { id: "rating_high", label: "Highest Rating" },
    { id: "rating_low", label: "Lowest Rating" },
  ];

  const hasMore = currentPage < totalPages;

  return (
    <div className={cn("space-y-6 sm:space-y-8", className)}>
      {/* Filters and Sorting Control Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-4">
        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          {filterTabs.map((tab) => {
            const isActive = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onFilterChange(tab.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all whitespace-nowrap cursor-pointer",
                  isActive
                    ? "bg-slate-900 text-white shadow-xs"
                    : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80 hover:text-slate-900"
                )}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Sort Select */}
        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
          <label
            htmlFor="review-sort-select"
            className="flex items-center gap-1 text-xs font-semibold text-slate-500"
          >
            <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
            <span>Sort by:</span>
          </label>
          <select
            id="review-sort-select"
            value={activeSort}
            onChange={(e) => onSortChange(e.target.value as ReviewSort)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 shadow-2xs focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
          >
            {sortOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Review Cards Grid or Empty State */}
      {reviews.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {reviews.map((review) => (
            <ReviewCard
              key={review.id}
              review={review}
              onImageClick={onImageClick}
              onToggleHelpful={(id, count) => toggleVote(id, count)}
              isHelpfulVoted={hasVoted(review.id)}
            />
          ))}
        </div>
      ) : (
        /* Empty State */
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 sm:p-14 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 mb-4">
            <MessageSquare className="h-7 w-7" />
          </div>
          <h3 className="font-heading text-lg font-bold text-slate-800 mb-1">
            No reviews found
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto mb-5">
            {activeFilter !== "all"
              ? "There are no reviews matching your currently selected filter criteria."
              : "Be the first customer to share your thoughts on this product!"}
          </p>
          {activeFilter !== "all" && (
            <button
              type="button"
              onClick={() => onFilterChange("all")}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-600 transition-colors cursor-pointer shadow-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Show All Reviews</span>
            </button>
          )}
        </div>
      )}

      {/* Load More Pagination Button */}
      {hasMore && onLoadMore && (
        <div className="flex flex-col items-center justify-center pt-4 sm:pt-6 space-y-2">
          <button
            type="button"
            onClick={onLoadMore}
            disabled={isLoadingMore}
            className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-slate-900 bg-white px-7 py-2.5 text-xs sm:text-sm font-bold text-slate-900 hover:bg-slate-900 hover:text-white transition-all cursor-pointer shadow-xs disabled:opacity-50"
          >
            {isLoadingMore ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Loading more reviews...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 text-amber-500" />
                <span>Load More Reviews</span>
              </>
            )}
          </button>
          <span className="text-[11px] text-slate-400 font-medium">
            Showing {reviews.length} of {totalCount} reviews
          </span>
        </div>
      )}
    </div>
  );
};

export default ReviewList;
