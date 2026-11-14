import React from 'react';
import { cn } from '@/lib/utils';
import { X } from 'lucide-react';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'error' | 'info' | 'primary' | 'secondary' | 'outline';
  size?: 'sm' | 'md';
  icon?: React.ReactNode;
  dot?: boolean;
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
      removable = false,
      onRemove,
      children,
      className,
      ...props
    },
    ref
  ) => {
    const variantStyles: Record<string, { badge: string; dot: string }> = {
      default: {
        badge: 'bg-slate-100 text-slate-700 border-slate-200/80 hover:bg-slate-200/80',
        dot: 'bg-slate-500',
      },
      primary: {
        badge: 'bg-[var(--color-primary)]/10 text-[var(--color-primary-dark)] border-[var(--color-primary)]/20 hover:bg-[var(--color-primary)]/15',
        dot: 'bg-[var(--color-primary)]',
      },
      secondary: {
        badge: 'bg-slate-800 text-slate-100 border-slate-700 hover:bg-slate-900',
        dot: 'bg-slate-400',
      },
      success: {
        badge: 'bg-[var(--color-success)]/10 text-emerald-700 border-[var(--color-success)]/20 hover:bg-[var(--color-success)]/15',
        dot: 'bg-[var(--color-success)]',
      },
      warning: {
        badge: 'bg-amber-50 text-amber-800 border-amber-200/80 hover:bg-amber-100/80',
        dot: 'bg-amber-500',
      },
      error: {
        badge: 'bg-red-50 text-red-700 border-red-200/80 hover:bg-red-100/80',
        dot: 'bg-red-500',
      },
      info: {
        badge: 'bg-blue-50 text-blue-700 border-blue-200/80 hover:bg-blue-100/80',
        dot: 'bg-blue-500',
      },
      outline: {
        badge: 'bg-transparent text-slate-700 border-slate-300 hover:bg-slate-50',
        dot: 'bg-slate-400',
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
          'inline-flex items-center rounded-[var(--radius-badge)] border transition-colors select-none leading-none',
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
