import React from 'react';
import { cn, formatPrice, calculateDiscount } from '@/lib/utils';

export interface PriceDisplayProps extends React.HTMLAttributes<HTMLDivElement> {
  price: number;
  compareAtPrice?: number | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showDiscountBadge?: boolean;
  priceClassName?: string;
  comparePriceClassName?: string;
  badgeClassName?: string;
}

export const PriceDisplay: React.FC<PriceDisplayProps> = ({
  price,
  compareAtPrice,
  size = 'md',
  showDiscountBadge = true,
  className,
  priceClassName,
  comparePriceClassName,
  badgeClassName,
  ...props
}) => {
  const hasDiscount = Boolean(
    compareAtPrice && compareAtPrice > price && price > 0
  );
  const discountPercent = hasDiscount
    ? calculateDiscount(compareAtPrice!, price)
    : 0;

  const sizeStyles = {
    xs: {
      price: 'text-sm font-bold',
      compare: 'text-xs',
      badge: 'text-[10px] px-1.5 py-0.5',
      gap: 'gap-1.5',
    },
    sm: {
      price: 'text-base sm:text-lg font-bold',
      compare: 'text-xs sm:text-sm',
      badge: 'text-xs px-2 py-0.5',
      gap: 'gap-2',
    },
    md: {
      price: 'text-lg sm:text-xl font-bold',
      compare: 'text-sm sm:text-base',
      badge: 'text-xs sm:text-sm px-2.5 py-0.5',
      gap: 'gap-2 sm:gap-2.5',
    },
    lg: {
      price: 'text-2xl sm:text-3xl font-extrabold',
      compare: 'text-base sm:text-lg',
      badge: 'text-xs sm:text-sm px-2.5 py-1',
      gap: 'gap-2.5 sm:gap-3',
    },
    xl: {
      price: 'text-3xl sm:text-4xl font-black',
      compare: 'text-lg sm:text-xl',
      badge: 'text-sm sm:text-base px-3 py-1',
      gap: 'gap-3 sm:gap-4',
    },
  };

  const selectedSize = sizeStyles[size] || sizeStyles.md;

  return (
    <div
      className={cn('inline-flex items-baseline flex-wrap', selectedSize.gap, className)}
      {...props}
    >
      {/* Current / Sale Price */}
      <span
        className={cn(
          'font-heading text-[var(--color-text-primary)] leading-none tracking-tight',
          selectedSize.price,
          priceClassName
        )}
      >
        {formatPrice(price)}
      </span>

      {/* Strikethrough Original Price */}
      {hasDiscount && (
        <span
          className={cn(
            'line-through text-[var(--color-text-muted)] font-normal leading-none select-none',
            selectedSize.compare,
            comparePriceClassName
          )}
        >
          {formatPrice(compareAtPrice)}
        </span>
      )}

      {/* Percentage Off Badge */}
      {hasDiscount && showDiscountBadge && discountPercent > 0 && (
        <span
          className={cn(
            'inline-flex items-center font-bold text-[var(--color-danger)] bg-red-50 border border-red-200/80 rounded-[var(--radius-badge)] leading-none select-none uppercase tracking-wider',
            selectedSize.badge,
            badgeClassName
          )}
        >
          {discountPercent}% OFF
        </span>
      )}
    </div>
  );
};

export default PriceDisplay;
