import React, { useState } from "react";
import { CheckCircle2, ThumbsUp, ZoomIn, Calendar, MapPin } from "lucide-react";
import { StarRatingDisplay } from "@/components/common/StarRatingDisplay";
import { cn } from "@/lib/utils";
import type { Review } from "@/types/database";

export interface ReviewCardProps {
  review: Review;
  onImageClick?: (imageUrl: string) => void;
  onToggleHelpful?: (reviewId: string, currentCount: number) => void;
  isHelpfulVoted?: boolean;
  className?: string;
}

/**
 * Returns a consistent stylish gradient background based on reviewer's name.
 */
function getAvatarGradient(name: string): string {
  const gradients = [
    "from-emerald-500 to-teal-600",
    "from-indigo-500 to-blue-600",
    "from-blue-500 to-cyan-600",
    "from-violet-500 to-purple-600",
    "from-amber-500 to-orange-600",
    "from-rose-500 to-pink-600",
  ];
  let charCodeSum = 0;
  for (let i = 0; i < name.length; i++) {
    charCodeSum += name.charCodeAt(i);
  }
  return gradients[charCodeSum % gradients.length];
}

/**
 * Formats ISO date into readable month & year or date.
 */
function formatReviewDate(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "Recently";
    return d.toLocaleDateString("en-IN", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "Recently";
  }
}

export const ReviewCardComponent: React.FC<ReviewCardProps> = ({
  review,
  onImageClick,
  onToggleHelpful,
  isHelpfulVoted = false,
  className,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [localVoted, setLocalVoted] = useState(isHelpfulVoted);
  const [helpfulCount, setHelpfulCount] = useState(review.helpful_count || 0);

  const initials = review.reviewer_name
    ? review.reviewer_name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "VP";

  const handleHelpfulClick = () => {
    if (onToggleHelpful) {
      onToggleHelpful(review.id, helpfulCount);
    }
    if (localVoted) {
      setLocalVoted(false);
      setHelpfulCount((prev) => Math.max(0, prev - 1));
    } else {
      setLocalVoted(true);
      setHelpfulCount((prev) => prev + 1);
    }
  };

  const isLongBody = review.body && review.body.length > 280;

  return (
    <div
      className={cn(
        "flex flex-col rounded-[var(--radius-card)] border border-slate-200/90 bg-white p-3.5 sm:p-5 md:p-6 shadow-2xs hover:shadow-md transition-all duration-200",
        className
      )}
    >
      <div className="space-y-2.5 sm:space-y-3.5">
        {/* Top Header: Reviewer Info + Rating & Date */}
        <div className="flex items-start justify-between gap-2 sm:gap-3">
          {/* Reviewer Profile */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div
              className={cn(
                "flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-white font-bold text-[11px] sm:text-xs md:text-sm shadow-xs",
                getAvatarGradient(review.reviewer_name || "Customer")
              )}
            >
              {initials}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-heading font-bold text-[var(--color-text-primary)] text-xs sm:text-sm md:text-base truncate">
                  {review.reviewer_name}
                </span>

                {review.is_verified && (
                  <span className="inline-flex items-center gap-0.5 sm:gap-1 text-[9px] sm:text-[10px] md:text-xs font-semibold text-[var(--color-primary-dark)] bg-[var(--color-primary)]/10 px-1.5 py-0.5 rounded-[var(--radius-badge)] border border-[var(--color-primary)]/20 shrink-0">
                    <CheckCircle2 className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-[var(--color-primary)]" />
                    <span>Verified Buyer</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-[var(--color-text-muted)] mt-0.5">
                {review.reviewer_location && (
                  <span className="inline-flex items-center gap-0.5 truncate">
                    <MapPin className="h-2.5 w-2.5 sm:h-3 sm:w-3 shrink-0" />
                    {review.reviewer_location}
                  </span>
                )}
                <span>•</span>
                <span className="inline-flex items-center gap-0.5 shrink-0">
                  <Calendar className="h-2.5 w-2.5 sm:h-3 sm:w-3 shrink-0" />
                  {formatReviewDate(review.created_at)}
                </span>
              </div>
            </div>
          </div>

          {/* Star Rating Display */}
          <div className="shrink-0">
            <StarRatingDisplay rating={review.rating} size="sm" />
          </div>
        </div>

        {/* Review Title */}
        {review.title && (
          <h4 className="font-heading text-xs sm:text-sm md:text-base font-bold text-[var(--color-text-primary)] leading-snug">
            "{review.title}"
          </h4>
        )}

        {/* Review Body Text */}
        <div className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          <p className={cn(!isExpanded && isLongBody && "line-clamp-3 sm:line-clamp-4")}>
            {review.body}
          </p>
          {isLongBody && (
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="mt-1 text-xs font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] underline cursor-pointer"
            >
              {isExpanded ? "Show Less" : "Read More"}
            </button>
          )}
        </div>

        {/* Review Photos Thumbnail Grid */}
        {review.images && review.images.length > 0 && (
          <div className="pt-0.5 sm:pt-1">
            <div className="text-[10px] sm:text-[11px] font-semibold text-[var(--color-text-muted)] mb-1 sm:mb-1.5">
              Customer Photos:
            </div>
            <div className="flex flex-wrap gap-1.5 sm:gap-2">
              {review.images.map((imgUrl, imgIdx) => (
                <button
                  key={imgIdx}
                  type="button"
                  onClick={() => onImageClick?.(imgUrl)}
                  className="group relative h-12 w-12 sm:h-16 sm:w-16 md:h-20 md:w-20 overflow-hidden rounded-[var(--radius-button)] border border-slate-200 bg-[var(--color-bg-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] cursor-pointer shadow-2xs hover:opacity-95 transition-opacity"
                  title="Click to view full photo"
                >
                  <img
                    src={imgUrl}
                    alt={`Review photo ${imgIdx + 1} by ${review.reviewer_name}`}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-slate-900/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                    <ZoomIn className="h-3.5 w-3.5 sm:h-4 sm:w-4 drop-shadow" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Footer: Helpful Action */}
      <div className="mt-2.5 sm:mt-4 pt-2 sm:pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] sm:text-xs text-[var(--color-text-muted)]">
        <span className="text-[10px] sm:text-[11px]">Was this review helpful?</span>

        <button
          type="button"
          onClick={handleHelpfulClick}
          className={cn(
            "inline-flex items-center gap-1 sm:gap-1.5 rounded-[var(--radius-button)] px-2 py-0.5 sm:px-2.5 sm:py-1 text-[11px] sm:text-xs font-semibold transition-all cursor-pointer",
            localVoted
              ? "bg-[var(--color-primary)]/10 text-[var(--color-primary-dark)] border border-[var(--color-primary)]/20"
              : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-slate-100 border border-transparent"
          )}
        >
          <ThumbsUp
            className={cn(
              "h-3 w-3 sm:h-3.5 sm:w-3.5 transition-transform",
              localVoted ? "text-[var(--color-primary)] fill-[var(--color-primary)] scale-110" : "text-[var(--color-text-muted)]"
            )}
          />
          <span>
            {localVoted ? "Helpful" : "Helpful"} ({helpfulCount})
          </span>
        </button>
      </div>
    </div>
  );
};

export const ReviewCard = React.memo(ReviewCardComponent);
export default ReviewCard;
