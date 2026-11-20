import React from "react";
import { Star, ThumbsUp } from "lucide-react";
import { StarRatingDisplay } from "@/components/common/StarRatingDisplay";
import { cn } from "@/lib/utils";
import type { ReviewStats, ReviewFilter } from "@/types/review";

export interface ReviewBreakdownProps {
  stats: ReviewStats;
  selectedFilter?: ReviewFilter;
  onSelectRatingFilter?: (filter: ReviewFilter) => void;
  className?: string;
}

export const ReviewBreakdown: React.FC<ReviewBreakdownProps> = ({
  stats,
  selectedFilter,
  onSelectRatingFilter,
  className,
}) => {
  const ratingDistribution = [
    { stars: 5, count: stats.starCounts[5], pct: stats.starPercentages[5] },
    { stars: 4, count: stats.starCounts[4], pct: stats.starPercentages[4] },
    { stars: 3, count: stats.starCounts[3], pct: stats.starPercentages[3] },
    { stars: 2, count: stats.starCounts[2], pct: stats.starPercentages[2] },
    { stars: 1, count: stats.starCounts[1], pct: stats.starPercentages[1] },
  ];

  return (
    <div
      className={cn(
        "rounded-[var(--radius-card)] border border-slate-200/90 bg-white p-4 sm:p-6 md:p-8 shadow-[var(--shadow-card)] transition-all",
        className
      )}
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6 md:gap-8 items-center">
        {/* Left Column: Big Overall Rating Score */}
        <div className="md:col-span-4 flex flex-col items-center justify-center text-center md:border-r md:border-slate-100 md:pr-8 py-1 sm:py-2">
          <div className="flex items-baseline gap-1">
            <span className="font-heading text-4xl sm:text-5xl md:text-6xl font-black text-[var(--color-text-primary)] tracking-tight">
              {stats.avgRating.toFixed(1)}
            </span>
            <span className="text-base sm:text-xl font-bold text-[var(--color-text-muted)]">/5</span>
          </div>

          <div className="my-1.5 sm:my-2.5">
            <StarRatingDisplay rating={stats.avgRating} size="sm" />
          </div>

          <p className="text-[11px] sm:text-xs md:text-sm font-medium text-[var(--color-text-secondary)] mb-2 sm:mb-3">
            Based on{" "}
            <span className="font-bold text-slate-800">
              {stats.totalReviews.toLocaleString("en-IN")}
            </span>{" "}
            verified reviews
          </p>

          {/* Recommendation Rate Pill */}
          {stats.recommendationRate > 0 && (
            <div className="inline-flex items-center gap-1.5 rounded-[var(--radius-badge)] bg-[var(--color-primary)]/10 px-2.5 py-0.5 sm:px-3 sm:py-1 text-[11px] sm:text-xs font-semibold text-[var(--color-primary-dark)] border border-[var(--color-primary)]/20">
              <ThumbsUp className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-[var(--color-primary)] shrink-0" />
              <span>{stats.recommendationRate}% would recommend</span>
            </div>
          )}
        </div>

        {/* Right Column: 5-Star Distribution Bars */}
        <div className="md:col-span-8 flex flex-col justify-center space-y-1.5 sm:space-y-2.5 pl-0 md:pl-2">
          <div className="text-[10px] sm:text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider mb-0.5 sm:mb-1 flex items-center justify-between">
            <span>Rating Breakdown</span>
            {selectedFilter && selectedFilter !== "all" && (
              <button
                type="button"
                onClick={() => onSelectRatingFilter?.("all")}
                className="text-[10px] sm:text-[11px] font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] underline cursor-pointer"
              >
                Clear Rating Filter
              </button>
            )}
          </div>

          {ratingDistribution.map((row) => {
            const isFilterActive = selectedFilter === String(row.stars);
            const isClickable = Boolean(onSelectRatingFilter);

            return (
              <button
                key={row.stars}
                type="button"
                disabled={!isClickable}
                onClick={() =>
                  onSelectRatingFilter?.(
                    isFilterActive ? "all" : (String(row.stars) as ReviewFilter)
                  )
                }
                className={cn(
                  "group flex items-center gap-2 sm:gap-3 w-full text-left rounded-lg sm:rounded-xl px-1.5 py-1 -mx-1.5 sm:px-2.5 sm:py-1.5 sm:-mx-2.5 transition-all text-[11px] sm:text-xs",
                  isClickable && "cursor-pointer hover:bg-[var(--color-bg-secondary)]",
                  isFilterActive && "bg-amber-50/80 ring-1 ring-amber-300 font-semibold"
                )}
                title={`Filter by ${row.stars} star reviews (${row.count} reviews)`}
              >
                {/* Star Label */}
                <div className="flex items-center gap-1 w-9 sm:w-12 shrink-0 font-bold text-slate-700 group-hover:text-amber-600 transition-colors">
                  <span>{row.stars}</span>
                  <Star className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-amber-400 fill-amber-400 shrink-0" />
                </div>

                {/* Progress Bar Track */}
                <div className="h-2 sm:h-2.5 flex-1 overflow-hidden rounded-full bg-[var(--color-bg-tertiary)] relative">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-500 ease-out",
                      row.pct > 0 ? "bg-amber-400 group-hover:bg-amber-500" : "bg-transparent"
                    )}
                    style={{ width: `${Math.max(row.pct > 0 ? 3 : 0, row.pct)}%` }}
                  />
                </div>

                {/* Percentage & Count Label */}
                <div className="flex items-center justify-end gap-1 w-10 sm:w-16 text-right font-medium shrink-0">
                  <span className="text-slate-700 whitespace-nowrap">{row.pct}%</span>
                  <span className="text-[10px] text-[var(--color-text-muted)] hidden sm:inline">
                    ({row.count})
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default ReviewBreakdown;
