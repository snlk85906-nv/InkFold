import { Icon } from '@/components/icons/Icon';

interface StarRatingProps {
  rating: number;
  maxRating?: number;
  size?: number;
  showRating?: boolean;
  reviewCount?: number;
  linkToReviews?: boolean;
}

export function StarRating({
  rating,
  maxRating = 5,
  size = 18,
  showRating = true,
  reviewCount,
  linkToReviews = true,
}: StarRatingProps) {
  const fullStars = Math.floor(rating);
  const decimalPart = rating % 1;
  const hasHalfStar = decimalPart >= 0.25 && decimalPart < 0.75;
  const hasAlmostFullStar = decimalPart >= 0.75;
  
  // Calculate empty stars
  const filledCount = fullStars + (hasHalfStar ? 1 : 0) + (hasAlmostFullStar ? 1 : 0);
  const emptyStars = maxRating - filledCount;

  const content = (
    <div className="inline-flex items-center gap-1.5">
      {/* Stars */}
      <div className="flex items-center gap-0.5">
        {/* Full stars */}
        {Array.from({ length: fullStars + (hasAlmostFullStar ? 1 : 0) }).map((_, i) => (
          <Icon
            key={`full-${i}`}
            name="star-filled"
            size={size}
            className="text-yellow-400"
          />
        ))}
        
        {/* Half star - empty star at bottom, filled half on top */}
        {hasHalfStar && (
          <div className="relative inline-block" style={{ width: size, height: size }}>
            {/* Empty star as background */}
            <Icon
              name="star"
              size={size}
              className="text-gray-300 absolute top-0 left-0"
            />
            {/* Filled half star on top */}
            <div 
              className="absolute top-0 left-0 overflow-hidden" 
              style={{ width: size / 2, height: size }}
            >
              <Icon
                name="star-filled"
                size={size}
                className="text-yellow-400"
              />
            </div>
          </div>
        )}
        
        {/* Empty stars */}
        {Array.from({ length: Math.max(0, emptyStars) }).map((_, i) => (
          <Icon
            key={`empty-${i}`}
            name="star"
            size={size}
            className="text-gray-300"
          />
        ))}
      </div>
      
      {/* Rating number */}
      {showRating && (
        <span className="font-semibold text-slate-900">
          {rating.toFixed(1)}
        </span>
      )}
      
      {/* Review count */}
      {reviewCount !== undefined && (
        <span className="text-slate-600">
          ({reviewCount.toLocaleString()} reviews)
        </span>
      )}
    </div>
  );

  if (linkToReviews) {
    return (
      <a
        href="#reviews"
        className="inline-block hover:opacity-80 transition-opacity"
        aria-label={`${rating} out of ${maxRating} stars, ${reviewCount} reviews`}
      >
        {content}
      </a>
    );
  }

  return content;
}
