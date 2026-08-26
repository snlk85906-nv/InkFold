import React from 'react';
import { cn } from '@/lib/utils';
import { ChevronRight } from 'lucide-react';

export interface SectionHeaderProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  label?: string;
  align?: 'left' | 'center' | 'right';
  viewAllLink?: {
    href: string;
    text?: string;
  };
  titleClassName?: string;
  subtitleClassName?: string;
  labelClassName?: string;
}

export const SectionHeader = React.forwardRef<HTMLDivElement, SectionHeaderProps>(
  (
    {
      title,
      subtitle,
      label,
      align = 'center',
      viewAllLink,
      className,
      titleClassName,
      subtitleClassName,
      labelClassName,
      ...props
    },
    ref
  ) => {
    const isLeft = align === 'left';
    const isRight = align === 'right';
    const isCenter = align === 'center';

    return (
      <div
        ref={ref}
        className={cn(
          'mb-8 sm:mb-10 md:mb-12 flex flex-col',
          isCenter && 'items-center text-center',
          isLeft && 'items-start text-left',
          isRight && 'items-end text-right',
          viewAllLink && 'md:flex-row md:items-end md:justify-between md:text-left gap-4',
          className
        )}
        {...props}
      >
        <div className={cn(viewAllLink && 'flex-1')}>
          {label && (
            <span
              className={cn(
                'inline-flex items-center px-3 py-1 mb-2.5 sm:mb-3 text-xs sm:text-sm font-semibold text-[var(--color-primary,#00b67a)] bg-emerald-50 rounded-full border border-emerald-100/80',
                labelClassName
              )}
            >
              {label}
            </span>
          )}

          <h2
            className={cn(
              'font-heading text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-slate-900 leading-tight',
              titleClassName
            )}
          >
            {title}
          </h2>

          {subtitle && (
            <p
              className={cn(
                'text-sm sm:text-base md:text-lg text-slate-600 mt-2 sm:mt-3 max-w-2xl leading-relaxed',
                isCenter && 'mx-auto',
                subtitleClassName
              )}
            >
              {subtitle}
            </p>
          )}
        </div>

        {viewAllLink && (
          <a
            href={viewAllLink.href}
            className="inline-flex items-center gap-1 text-sm sm:text-base font-semibold text-[var(--color-primary,#00b67a)] hover:text-[var(--color-primary-dark,#008a5c)] transition-colors group mt-2 md:mt-0 shrink-0"
          >
            <span>{viewAllLink.text || 'View All'}</span>
            <ChevronRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
          </a>
        )}
      </div>
    );
  }
);

SectionHeader.displayName = 'SectionHeader';

export default SectionHeader;
