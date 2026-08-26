import React, { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { ImageOff } from 'lucide-react';

export interface ImageWithFallbackProps
  extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackSrc?: string;
  aspectRatio?: 'square' | 'video' | 'portrait' | 'auto' | '1/1' | '16/9' | '4/3' | '3/4';
  containerClassName?: string;
  fallbackIcon?: React.ReactNode;
}

export const ImageWithFallback: React.FC<ImageWithFallbackProps> = ({
  src,
  alt = 'Product Image',
  fallbackSrc,
  aspectRatio = 'square',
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

  // Reset state when src or fallbackSrc changes so updated images render immediately
  useEffect(() => {
    setHasError(false);
    setIsLoaded(false);
  }, [src, fallbackSrc]);

  const aspectRatioClasses = {
    square: 'aspect-square',
    '1/1': 'aspect-square',
    video: 'aspect-video',
    '16/9': 'aspect-video',
    portrait: 'aspect-[3/4]',
    '3/4': 'aspect-[3/4]',
    '4/3': 'aspect-[4/3]',
    auto: 'aspect-auto',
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
          'relative w-full flex flex-col items-center justify-center bg-slate-100 text-slate-400 overflow-hidden select-none',
          aspectRatioClasses[aspectRatio],
          containerClassName
        )}
        role="img"
        aria-label={alt}
      >
        {fallbackIcon || <ImageOff className="w-8 h-8 opacity-40 mb-1" />}
        <span className="text-[11px] text-slate-400 font-medium px-2 text-center truncate max-w-full">
          {alt}
        </span>
      </div>
    );
  }

  const imageSrc = hasError && fallbackSrc ? fallbackSrc : src;

  return (
    <div
      className={cn(
        'relative w-full overflow-hidden bg-slate-100',
        aspectRatioClasses[aspectRatio],
        containerClassName
      )}
    >
      {/* Loading Shimmer Placeholder */}
      {!isLoaded && !hasError && (
        <div className="absolute inset-0 bg-slate-200/70 animate-pulse" />
      )}

      {/* Image Element */}
      <img
        src={imageSrc}
        alt={alt}
        loading={loading}
        onLoad={handleImageLoad}
        onError={handleImageError}
        className={cn(
          'w-full h-full object-cover transition-opacity duration-300',
          isLoaded ? 'opacity-100' : 'opacity-0',
          className
        )}
        {...props}
      />
    </div>
  );
};

export default ImageWithFallback;
