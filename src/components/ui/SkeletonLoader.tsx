import React from 'react';
import { cn } from '@/lib/utils';

export interface SkeletonLoaderProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'text' | 'card' | 'image' | 'circle' | 'button' | 'badge' | 'custom';
  width?: string | number;
  height?: string | number;
  count?: number;
  circle?: boolean;
}

export const SkeletonLoader = React.forwardRef<HTMLDivElement, SkeletonLoaderProps>(
  (
    {
      variant = 'text',
      width,
      height,
      count = 1,
      circle = false,
      className,
      style,
      ...props
    },
    ref
  ) => {
    const basePulse = 'animate-pulse bg-[var(--color-surface-muted,#F3F2EC)] motion-reduce:animate-none';

    const getVariantStyles = () => {
      switch (variant) {
        case 'circle':
          return 'rounded-full aspect-square w-10 h-10';
        case 'image':
          return 'rounded-[var(--radius-card,16px)] aspect-square w-full h-48 sm:h-64';
        case 'card':
          return 'rounded-[var(--radius-card,16px)] w-full h-72 border border-[var(--color-border,#E8E6DD)]';
        case 'button':
          return 'rounded-[var(--radius-button,10px)] h-11 w-32';
        case 'badge':
          return 'rounded-[var(--radius-pill,999px)] h-6 w-16';
        case 'text':
        default:
          return 'rounded-md h-4 w-full';
      }
    };

    const isCircle = circle || variant === 'circle';

    const itemStyle: React.CSSProperties = {
      width: width !== undefined ? (typeof width === 'number' ? `${width}px` : width) : undefined,
      height: height !== undefined ? (typeof height === 'number' ? `${height}px` : height) : undefined,
      borderRadius: isCircle ? '9999px' : undefined,
      ...style,
    };

    const items = Array.from({ length: Math.max(1, count) }, (_, index) => (
      <div
        key={index}
        className={cn(
          basePulse,
          getVariantStyles(),
          isCircle && 'rounded-full',
          className
        )}
        style={itemStyle}
        {...props}
      />
    ));

    if (count === 1) {
      return (
        <div
          ref={ref}
          className={cn(
            basePulse,
            getVariantStyles(),
            isCircle && 'rounded-full',
            className
          )}
          style={itemStyle}
          {...props}
        />
      );
    }

    return (
      <div ref={ref} className="flex flex-col gap-2.5 w-full">
        {items}
      </div>
    );
  }
);

SkeletonLoader.displayName = 'SkeletonLoader';

export default SkeletonLoader;
