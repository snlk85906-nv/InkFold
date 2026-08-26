import { siteConfig } from '../../config/siteConfig';

interface PricingDisplayProps {
  currentPrice?: number;
  originalPrice?: number;
  size?: 'sm' | 'md' | 'lg';
  showDiscount?: boolean;
  className?: string;
}

export function PricingDisplay({
  currentPrice,
  originalPrice,
  size = 'lg',
  showDiscount = true,
  className = '',
}: PricingDisplayProps) {
  const { pricing } = siteConfig.product;
  const currency = pricing.currency;

  const current = currentPrice ?? pricing.currentPrice;
  const original = originalPrice ?? pricing.originalPrice;
  const discount = Math.round(((original - current) / original) * 100);

  const sizeClasses = {
    sm: { current: 'text-base sm:text-lg', original: 'text-xs sm:text-sm', badge: 'text-[10px] sm:text-xs px-1 py-0.5' },
    md: { current: 'text-xl sm:text-2xl', original: 'text-sm sm:text-base', badge: 'text-xs px-1.5 py-0.5' },
    lg: { current: 'text-2xl sm:text-3xl', original: 'text-sm sm:text-lg', badge: 'text-xs sm:text-sm px-1.5 sm:px-2 py-0.5 sm:py-1' },
  };

  const classes = sizeClasses[size];

  return (
    <div className={`flex items-center gap-3 flex-wrap ${className}`}>
      {/* Current Price */}
      <span className={`${classes.current} font-bold text-indigo-600`}>
        {currency}{current.toLocaleString('en-IN')}
      </span>

      {/* Original Price */}
      {original > current && (
        <span className={`${classes.original} text-gray-400 line-through`}>
          {currency}{original.toLocaleString('en-IN')}
        </span>
      )}

      {/* Discount Badge */}
      {showDiscount && discount > 0 && (
        <span className={`${classes.badge} bg-red-100 text-red-600 font-semibold rounded`}>
          {discount}% OFF
        </span>
      )}
    </div>
  );
}
