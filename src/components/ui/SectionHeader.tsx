import React from 'react';
import { cn } from '@/lib/utils';
import { ChevronRight } from 'lucide-react';

export interface SectionHeaderProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  label?: string;
  eyebrow?: string;
  ruled?: boolean;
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
      eyebrow,
      ruled = false,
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
    const displayLabel = eyebrow || label;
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
          {displayLabel && (
            <span
              className={cn(
                'block font-hand text-lg sm:text-xl text-[var(--color-primary,#4F46E5)] mb-1 tracking-wide',
                labelClassName
              )}
            >
              {displayLabel}
            </span>
          )}

          <h2
            className={cn(
              'block font-heading text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-[var(--color-text,#1B1B33)] leading-tight',
              titleClassName
            )}
          >
            {ruled ? (
              <span className="inline-block ruled-heading">{title}</span>
            ) : (
              title
            )}
          </h2>

          {subtitle && (
            <p
              className={cn(
                'text-sm sm:text-base md:text-lg text-[var(--color-text-secondary,#5C5C75)] mt-2 sm:mt-3 max-w-2xl leading-relaxed',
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
            className="inline-flex items-center gap-1 text-sm sm:text-base font-semibold text-[var(--color-primary,#4F46E5)] hover:text-[var(--color-primary-dark,#3730A3)] transition-colors group mt-2 md:mt-0 shrink-0"
          >
            <span>{viewAllLink.text || 'View all →'}</span>
            <ChevronRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:group-hover:translate-x-0" />
          </a>
        )}
      </div>
    );
  }
);

SectionHeader.displayName = 'SectionHeader';

export default SectionHeader;
