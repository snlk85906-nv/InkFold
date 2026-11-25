import React from 'react';
import { cn } from '@/lib/utils';
import { X } from 'lucide-react';

export interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  count?: number | string;
  removable?: boolean;
  onRemove?: (e: React.MouseEvent<HTMLSpanElement>) => void;
  accentColor?: string;
  children: React.ReactNode;
}

export const Chip = React.forwardRef<HTMLButtonElement, ChipProps>(
  (
    {
      selected = false,
      size = 'md',
      icon,
      count,
      removable = false,
      onRemove,
      accentColor,
      children,
      className,
      disabled,
      ...props
    },
    ref
  ) => {
    const sizeStyles = {
      sm: 'px-3 py-1 text-xs gap-1.5 min-h-[32px]',
      md: 'px-4 py-2 text-xs sm:text-sm gap-2 min-h-[40px]',
      lg: 'px-5 py-2.5 text-sm sm:text-base gap-2.5 min-h-[44px]',
    };

    return (
      <button
        ref={ref}
        type="button"
        disabled={disabled}
        aria-pressed={selected}
        className={cn(
          'inline-flex items-center justify-center font-medium rounded-[var(--radius-pill,999px)] transition-all duration-200 cursor-pointer select-none outline-none focus-visible:outline-2 focus-visible:outline-[var(--color-focus,#4F46E5)] focus-visible:outline-offset-2',
          selected
            ? 'bg-[var(--color-primary-light,#EEF2FF)] border-2 border-[var(--color-primary,#4F46E5)] text-[var(--color-primary,#4F46E5)] font-semibold shadow-xs'
            : 'bg-white border-2 border-[var(--color-border-strong,#CFCBBE)] text-[var(--color-text,#1B1B33)] hover:border-[var(--color-text-secondary,#5C5C75)] hover:bg-[var(--color-paper,#FAF9F5)]',
          disabled && 'opacity-40 cursor-not-allowed pointer-events-none hover:border-[var(--color-border-strong,#CFCBBE)]',
          sizeStyles[size],
          className
        )}
        style={accentColor && selected ? { borderColor: accentColor, color: accentColor } : undefined}
        {...props}
      >
        {icon && <span className="shrink-0">{icon}</span>}
        <span>{children}</span>
        {count !== undefined && (
          <span
            className={cn(
              'ml-0.5 rounded-full px-1.5 py-0.2 text-[10px] font-bold',
              selected
                ? 'bg-[var(--color-primary,#4F46E5)] text-white'
                : 'bg-[var(--color-surface-muted,#F3F2EC)] text-[var(--color-text-secondary,#5C5C75)]'
            )}
          >
            {count}
          </span>
        )}
        {removable && (
          <span
            role="button"
            tabIndex={0}
            onClick={(e) => {
              e.stopPropagation();
              onRemove?.(e);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.stopPropagation();
                onRemove?.(e as any);
              }
            }}
            aria-label="Remove filter"
            className="hover:opacity-75 focus:outline-none rounded-full p-0.5 -mr-1 ml-0.5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </span>
        )}
      </button>
    );
  }
);

Chip.displayName = 'Chip';

export default Chip;
