import React from 'react';
import { cn } from '@/lib/utils';
import { Star, StarHalf } from 'lucide-react';

export interface StarRatingDisplayProps extends React.HTMLAttributes<HTMLDivElement> {
  rating: number;
  maxRating?: number;
  reviewCount?: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showRatingValue?: boolean;
  reviewCountText?: string;
}

export const StarRatingDisplay: React.FC<StarRatingDisplayProps> = ({
  rating,
  maxRating = 5,
  reviewCount,
  size = 'sm',
  showRatingValue = false,
  reviewCountText,
  className,
  ...props
}) => {
  const clampedRating = Math.max(0, Math.min(rating, maxRating));

  const starSizes = {
    xs: 'w-3 h-3',
    sm: 'w-3.5 h-3.5 sm:w-4 sm:h-4',
    md: 'w-4 h-4 sm:w-5 sm:h-5',
    lg: 'w-5 h-5 sm:w-6 sm:h-6',
  };

  const textSizes = {
    xs: 'text-[11px]',
    sm: 'text-xs sm:text-sm',
    md: 'text-sm sm:text-base',
    lg: 'text-base sm:text-lg',
  };

  const renderStars = () => {
    const stars = [];

    for (let i = 1; i <= maxRating; i++) {
      if (clampedRating >= i) {
        // Full Star
        stars.push(
          <Star
            key={i}
            className={cn('text-[#f59e0b] fill-[#f59e0b] shrink-0', starSizes[size])}
            aria-hidden="true"
          />
        );
      } else if (clampedRating >= i - 0.75 && clampedRating < i) {
        // Half Star (>= 0.25 above previous whole number)
        stars.push(
          <div key={i} className="relative inline-flex items-center shrink-0">
            <Star
              className={cn('text-slate-200 fill-slate-200', starSizes[size])}
              aria-hidden="true"
            />
            <div className="absolute inset-0 overflow-hidden w-1/2">
              <Star
                className={cn('text-[#f59e0b] fill-[#f59e0b]', starSizes[size])}
                aria-hidden="true"
              />
            </div>
          </div>
        );
      } else {
        // Empty Star
        stars.push(
          <Star
            key={i}
            className={cn('text-slate-200 fill-slate-200 shrink-0', starSizes[size])}
            aria-hidden="true"
          />
        );
      }
    }

    return stars;
  };

  return (
    <div
      className={cn('inline-flex items-center gap-1.5 select-none', className)}
      aria-label={`Rating: ${clampedRating.toFixed(1)} out of ${maxRating} stars`}
      {...props}
    >
      {showRatingValue && (
        <span className={cn('font-bold text-[var(--color-text-primary)] leading-none', textSizes[size])}>
          {clampedRating.toFixed(1)}
        </span>
      )}

      <div className="flex items-center gap-0.5" aria-hidden="true">
        {renderStars()}
      </div>

      {reviewCount !== undefined && (
        <span className={cn('text-[var(--color-text-secondary)] font-medium leading-none', textSizes[size])}>
          {reviewCountText || `(${reviewCount.toLocaleString('en-IN')})`}
        </span>
      )}
    </div>
  );
};

export default StarRatingDisplay;
