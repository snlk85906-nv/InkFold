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
  isFetching?: boolean;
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
  isFetching = false,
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
    <div className={cn("space-y-4 sm:space-y-8", className)}>
      {/* Filters and Sorting Control Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 border-b border-slate-200/80 pb-3 sm:pb-4">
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
                  "inline-flex items-center gap-1 sm:gap-1.5 rounded-[var(--radius-badge)] px-2.5 py-1 sm:px-3.5 sm:py-1.5 text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap cursor-pointer",
                  isActive
                    ? "bg-[var(--color-bg-dark)] text-white shadow-xs"
                    : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80 hover:text-[var(--color-text-primary)]"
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
            className="flex items-center gap-1 text-[11px] sm:text-xs font-semibold text-[var(--color-text-secondary)]"
          >
            <ArrowUpDown className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-[var(--color-text-muted)]" />
            <span>Sort by:</span>
          </label>
          <select
            id="review-sort-select"
            value={activeSort}
            onChange={(e) => onSortChange(e.target.value as ReviewSort)}
            className="rounded-lg sm:rounded-xl border border-slate-200 bg-white px-2.5 py-1 sm:px-3 sm:py-1.5 text-[11px] sm:text-xs font-bold text-slate-800 shadow-2xs focus:border-[var(--color-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)] cursor-pointer"
          >
            {sortOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Review Cards Masonry Grid or Empty State */}
      {reviews.length > 0 ? (
        <div
          className={cn(
            "columns-1 md:columns-2 lg:columns-3 gap-3 sm:gap-6 transition-opacity duration-200",
            isFetching && currentPage === 1 && "opacity-60"
          )}
        >
          {reviews.map((review) => (
            <div key={review.id} className="break-inside-avoid mb-3 sm:mb-6 animate-fade-in">
              <ReviewCard
                review={review}
                onImageClick={onImageClick}
                onToggleHelpful={(id, count) => toggleVote(id, count)}
                isHelpfulVoted={hasVoted(review.id)}
              />
            </div>
          ))}
        </div>
      ) : isFetching ? (
        /* Smooth skeleton when loading */
        <div className="columns-1 md:columns-2 lg:columns-3 gap-5 sm:gap-6">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="break-inside-avoid mb-5 sm:mb-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs animate-pulse space-y-4"
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-slate-200" />
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-24 bg-slate-200 rounded" />
                  <div className="h-3 w-32 bg-slate-100 rounded" />
                </div>
              </div>
              <div className="h-4 w-3/4 bg-slate-200 rounded" />
              <div className="space-y-2">
                <div className="h-3 w-full bg-slate-100 rounded" />
                <div className="h-3 w-5/6 bg-slate-100 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Empty State */
        <div className="rounded-[var(--radius-card)] border border-dashed border-slate-300 bg-white p-10 sm:p-14 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-[var(--color-text-muted)] mb-4">
            <MessageSquare className="h-7 w-7" />
          </div>
          <h3 className="font-heading text-lg font-bold text-slate-800 mb-1">
            No reviews found
          </h3>
          <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] max-w-sm mx-auto mb-5">
            {activeFilter !== "all"
              ? "There are no reviews matching your currently selected filter criteria."
              : "Be the first customer to share your thoughts on this product!"}
          </p>
          {activeFilter !== "all" && (
            <button
              type="button"
              onClick={() => onFilterChange("all")}
              className="inline-flex items-center gap-2 rounded-[var(--radius-button)] bg-[var(--color-bg-dark)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--color-primary)] transition-colors cursor-pointer shadow-xs"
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
            onClick={(e) => {
              e.preventDefault();
              onLoadMore();
            }}
            disabled={isLoadingMore}
            className="inline-flex items-center justify-center gap-2 rounded-[var(--radius-button)] border-2 border-[var(--color-bg-dark)] bg-white px-7 py-2.5 text-xs sm:text-sm font-bold text-[var(--color-text-primary)] hover:bg-[var(--color-bg-dark)] hover:text-white transition-all cursor-pointer shadow-xs disabled:opacity-50"
          >
            {isLoadingMore ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Loading more reviews...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 text-[var(--color-accent)]" />
                <span>Load More Reviews</span>
              </>
            )}
          </button>
          <span className="text-[11px] text-[var(--color-text-muted)] font-medium">
            Showing {reviews.length} of {totalCount} reviews
          </span>
        </div>
      )}
    </div>
  );
};

export default ReviewList;
