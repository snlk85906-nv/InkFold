import React, { useState, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { PenTool } from 'lucide-react';

export interface ImageWithFallbackProps
  extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackSrc?: string;
  aspectRatio?: 'square' | 'video' | 'portrait' | 'auto' | 'none' | '1/1' | '16/9' | '4/3' | '3/4' | '9/16' | '9:16' | 'reel';
  containerClassName?: string;
  fallbackIcon?: React.ReactNode;
}

export const ImageWithFallback: React.FC<ImageWithFallbackProps> = ({
  src,
  alt = 'Product Image',
  fallbackSrc,
  aspectRatio = 'auto',
  containerClassName,
  className,
  fallbackIcon,
  loading = 'lazy',
  onLoad,
  onError,
  ...props
}) => {
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  // Check if image is already complete (cached in memory) on mount or src change
  useEffect(() => {
    setHasError(false);
    if (imgRef.current && imgRef.current.complete) {
      if (imgRef.current.naturalWidth > 0) {
        setIsLoaded(true);
      } else {
        setHasError(true);
      }
    } else {
      setIsLoaded(false);
    }
  }, [src, fallbackSrc]);

  const aspectRatioClasses: Record<string, string> = {
    square: 'aspect-square',
    '1/1': 'aspect-square',
    video: 'aspect-video',
    '16/9': 'aspect-video',
    portrait: 'aspect-[3/4]',
    '3/4': 'aspect-[3/4]',
    '4/3': 'aspect-[4/3]',
    '9/16': 'aspect-[9/16]',
    '9:16': 'aspect-[9/16]',
    reel: 'aspect-[9/16]',
    auto: '',
    none: '',
  };

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    setHasError(true);
    onError?.(e);
  };

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    setIsLoaded(true);
    onLoad?.(e);
  };

  // If no source provided or failed to load and no fallbackSrc
  if (!src || (hasError && !fallbackSrc)) {
    return (
      <div
        className={cn(
          'relative w-full flex flex-col items-center justify-center bg-[var(--color-paper,#FAF9F5)] text-[var(--color-text-secondary,#5C5C75)] border border-[var(--color-border,#E8E6DD)] overflow-hidden select-none',
          aspectRatioClasses[aspectRatio] || '',
          containerClassName
        )}
        role="img"
        aria-label={alt}
      >
        {fallbackIcon || <PenTool className="w-8 h-8 text-[var(--color-text-secondary,#5C5C75)] opacity-60 mb-1.5" />}
        <span className="text-[11px] text-[var(--color-text-secondary,#5C5C75)] font-medium px-2 text-center truncate max-w-full">
          {alt}
        </span>
      </div>
    );
  }

  const imageSrc = hasError && fallbackSrc ? fallbackSrc : src;

  return (
    <div
      className={cn(
        'relative w-full overflow-hidden bg-[var(--color-paper,#FAF9F5)]',
        aspectRatioClasses[aspectRatio] || '',
        containerClassName
      )}
    >
      {/* Loading Shimmer Placeholder (does not block interactions) */}
      {!isLoaded && !hasError && (
        <div className="absolute inset-0 bg-[var(--color-surface-muted,#F3F2EC)] animate-pulse pointer-events-none z-0" />
      )}

      {/* Image Element */}
      <img
        ref={imgRef}
        src={imageSrc}
        alt={alt}
        loading={loading}
        onLoad={handleImageLoad}
        onError={handleImageError}
        className={cn(
          'w-full h-full object-cover transition-opacity duration-300 relative',
          isLoaded ? 'opacity-100' : 'opacity-0',
          className
        )}
        {...props}
      />
    </div>
  );
};

export default ImageWithFallback;

