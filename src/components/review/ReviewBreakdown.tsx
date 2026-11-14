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
        "rounded-[var(--radius-card)] border border-slate-200/90 bg-white p-6 sm:p-8 shadow-[var(--shadow-card)] transition-all",
        className
      )}
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 items-center">
        {/* Left Column: Big Overall Rating Score */}
        <div className="md:col-span-4 flex flex-col items-center justify-center text-center md:border-r md:border-slate-100 md:pr-8 py-2">
          <div className="flex items-baseline gap-1">
            <span className="font-heading text-5xl sm:text-6xl font-black text-[var(--color-text-primary)] tracking-tight">
              {stats.avgRating.toFixed(1)}
            </span>
            <span className="text-xl font-bold text-[var(--color-text-muted)]">/5</span>
          </div>

          <div className="my-2.5">
            <StarRatingDisplay rating={stats.avgRating} size="md" />
          </div>

          <p className="text-xs sm:text-sm font-medium text-[var(--color-text-secondary)] mb-3">
            Based on{" "}
            <span className="font-bold text-slate-800">
              {stats.totalReviews.toLocaleString("en-IN")}
            </span>{" "}
            verified reviews
          </p>

          {/* Recommendation Rate Pill */}
          {stats.recommendationRate > 0 && (
            <div className="inline-flex items-center gap-1.5 rounded-[var(--radius-badge)] bg-[var(--color-primary)]/10 px-3 py-1 text-xs font-semibold text-[var(--color-primary-dark)] border border-[var(--color-primary)]/20">
              <ThumbsUp className="h-3.5 w-3.5 text-[var(--color-primary)] shrink-0" />
              <span>{stats.recommendationRate}% would recommend</span>
            </div>
          )}
        </div>

        {/* Right Column: 5-Star Distribution Bars */}
        <div className="md:col-span-8 flex flex-col justify-center space-y-2.5 pl-0 md:pl-2">
          <div className="text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider mb-1 flex items-center justify-between">
            <span>Rating Breakdown</span>
            {selectedFilter && selectedFilter !== "all" && (
              <button
                type="button"
                onClick={() => onSelectRatingFilter?.("all")}
                className="text-[11px] font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] underline cursor-pointer"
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
                  "group flex items-center gap-3 w-full text-left rounded-xl px-2.5 py-1.5 -mx-2.5 transition-all text-xs",
                  isClickable && "cursor-pointer hover:bg-[var(--color-bg-secondary)]",
                  isFilterActive && "bg-amber-50/80 ring-1 ring-amber-300 font-semibold"
                )}
                title={`Filter by ${row.stars} star reviews (${row.count} reviews)`}
              >
                {/* Star Label */}
                <div className="flex items-center gap-1 w-12 shrink-0 font-bold text-slate-700 group-hover:text-amber-600 transition-colors">
                  <span>{row.stars}</span>
                  <Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400 shrink-0" />
                </div>

                {/* Progress Bar Track */}
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[var(--color-bg-tertiary)] relative">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-500 ease-out",
                      row.pct > 0 ? "bg-amber-400 group-hover:bg-amber-500" : "bg-transparent"
                    )}
                    style={{ width: `${Math.max(row.pct > 0 ? 3 : 0, row.pct)}%` }}
                  />
                </div>

                {/* Percentage & Count Label */}
                <div className="flex items-center justify-end gap-1.5 w-16 text-right font-medium shrink-0">
                  <span className="text-slate-700">{row.pct}%</span>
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
