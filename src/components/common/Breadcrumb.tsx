import React from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { ChevronRight } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  href?: string;
  current?: boolean;
}

export interface BreadcrumbProps extends React.HTMLAttributes<HTMLElement> {
  items: BreadcrumbItem[];
  separator?: React.ReactNode;
  showHomeIcon?: boolean;
}

export const Breadcrumb: React.FC<BreadcrumbProps> = ({
  items,
  separator,
  showHomeIcon = false,
  className,
  ...props
}) => {
  if (!items || items.length === 0) return null;

  const defaultSeparator = (
    <span className="text-[var(--color-text-muted)] select-none mx-1 text-xs" aria-hidden="true">
      /
    </span>
  );

  return (
    <nav
      aria-label="Breadcrumb"
      className={cn('flex items-center text-xs sm:text-sm text-[var(--color-text-secondary)] py-2.5 overflow-x-auto scrollbar-hide', className)}
      {...props}
    >
      <ol className="flex items-center space-x-1 sm:space-x-1.5 whitespace-nowrap">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;

          return (
            <li key={index} className="inline-flex items-center">
              {index > 0 && (separator || defaultSeparator)}

              {isLast || !item.href ? (
                <span
                  className="font-semibold text-[var(--color-text-primary)] truncate max-w-[200px] sm:max-w-xs"
                  aria-current={isLast ? 'page' : undefined}
                >
                  {item.label}
                </span>
              ) : (
                <Link
                  to={item.href}
                  className="text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors duration-150 truncate max-w-[150px] sm:max-w-[200px]"
                >
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default Breadcrumb;
