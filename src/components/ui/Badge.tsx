import React from 'react';
import { cn } from '@/lib/utils';
import { X } from 'lucide-react';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?:
    | 'default'
    | 'success'
    | 'warning'
    | 'error'
    | 'info'
    | 'primary'
    | 'secondary'
    | 'outline'
    | 'new'
    | 'sale'
    | 'bestseller'
    | 'bundle'
    | 'stock';
  size?: 'sm' | 'md';
  icon?: React.ReactNode;
  dot?: boolean;
  sticker?: boolean;
  removable?: boolean;
  onRemove?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  children: React.ReactNode;
}

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  (
    {
      variant = 'default',
      size = 'sm',
      icon,
      dot = false,
      sticker = false,
      removable = false,
      onRemove,
      children,
      className,
      ...props
    },
    ref
  ) => {
    // Determine if this badge is inherently a sticker variant
    const isStickerVariant =
      sticker ||
      variant === 'new' ||
      variant === 'sale' ||
      variant === 'bestseller' ||
      variant === 'bundle' ||
      variant === 'stock';

    const variantStyles: Record<string, { badge: string; dot: string }> = {
      // ─── Stationery Sticker Variants (PRD §4.4, §4.7 & §9) ─────
      bestseller: {
        badge: 'bg-[var(--color-accent,#FDE047)] text-[var(--color-text,#1B1B33)] border-2 border-[var(--color-text,#1B1B33)] font-bold shadow-[var(--shadow-sticker)]',
        dot: 'bg-[var(--color-text,#1B1B33)]',
      },
      new: {
        badge: 'bg-[#E0F2FE] text-[var(--color-text,#1B1B33)] border-2 border-[var(--color-text,#1B1B33)] font-bold shadow-[var(--shadow-sticker)]',
        dot: 'bg-[#0284C7]',
      },
      sale: {
        badge: 'bg-[var(--color-sale,#E11D48)] text-white border-2 border-[var(--color-text,#1B1B33)] font-bold shadow-[var(--shadow-sticker)]',
        dot: 'bg-white',
      },
      bundle: {
        badge: 'bg-[#EDE9FE] text-[var(--color-text,#1B1B33)] border-2 border-[var(--color-text,#1B1B33)] font-bold shadow-[var(--shadow-sticker)]',
        dot: 'bg-[#7C3AED]',
      },
      stock: {
        badge: 'bg-[var(--color-paper,#FAF9F5)] text-[var(--color-success,#12805C)] border-2 border-[var(--color-text,#1B1B33)] font-bold shadow-[var(--shadow-sticker)]',
        dot: 'bg-[var(--color-success,#12805C)]',
      },

      // ─── Standard Badge Variants ──────────────────────────────
      default: {
        badge: 'bg-[var(--color-surface-muted,#F3F2EC)] text-[var(--color-text,#1B1B33)] border-[var(--color-border-strong,#CFCBBE)] hover:bg-[#EAE8DF]',
        dot: 'bg-[var(--color-text-secondary,#5C5C75)]',
      },
      primary: {
        badge: 'bg-[var(--color-primary-light,#EEF2FF)] text-[var(--color-primary-dark,#3730A3)] border-[var(--color-primary)]/20 hover:bg-[var(--color-primary-light)]/80',
        dot: 'bg-[var(--color-primary,#4F46E5)]',
      },
      secondary: {
        badge: 'bg-[var(--color-dark,#1B1B33)] text-white border-[var(--color-dark,#1B1B33)]',
        dot: 'bg-slate-400',
      },
      success: {
        badge: 'bg-[#ECFDF5] text-[var(--color-success,#12805C)] border-[#A7F3D0]',
        dot: 'bg-[var(--color-success,#12805C)]',
      },
      warning: {
        badge: 'bg-amber-50 text-amber-900 border-amber-300',
        dot: 'bg-amber-500',
      },
      error: {
        badge: 'bg-rose-50 text-[var(--color-sale,#E11D48)] border-rose-200',
        dot: 'bg-[var(--color-sale,#E11D48)]',
      },
      info: {
        badge: 'bg-sky-50 text-sky-900 border-sky-200',
        dot: 'bg-sky-500',
      },
      outline: {
        badge: 'bg-transparent text-[var(--color-text,#1B1B33)] border-[var(--color-border-strong,#CFCBBE)] hover:bg-[var(--color-surface-muted,#F3F2EC)]',
        dot: 'bg-[var(--color-text-secondary,#5C5C75)]',
      },
    };

    const sizeStyles = {
      sm: 'px-2 py-0.5 text-xs gap-1 font-medium',
      md: 'px-3 py-1 text-xs sm:text-sm gap-1.5 font-semibold',
    };

    const selectedVariant = variantStyles[variant] || variantStyles.default;

    return (
      <span
        ref={ref}
        className={cn(
          'inline-flex items-center rounded-[var(--radius-pill,999px)] border transition-colors select-none leading-none',
          isStickerVariant && 'rotate-[-2deg] motion-reduce:rotate-0 tracking-tight',
          selectedVariant.badge,
          sizeStyles[size],
          className
        )}
        {...props}
      >
        {dot && (
          <span
            className={cn('w-1.5 h-1.5 rounded-full shrink-0 animate-pulse', selectedVariant.dot)}
          />
        )}
        {icon && (
          <span className="shrink-0">
            {React.isValidElement(icon)
              ? icon
              : typeof icon === 'function' ||
                (typeof icon === 'object' && icon !== null && '$$typeof' in (icon as any))
              ? React.createElement(icon as React.ElementType, { className: 'w-3.5 h-3.5' })
              : icon}
          </span>
        )}
        <span>{children}</span>
        {removable && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRemove?.(e);
            }}
            aria-label="Remove"
            className="hover:opacity-75 focus:outline-none focus:ring-1 focus:ring-current rounded-full p-0.5 -mr-0.5 ml-0.5 cursor-pointer"
          >
            <X className={size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
          </button>
        )}
      </span>
    );
  }
);

Badge.displayName = 'Badge';

export default Badge;
