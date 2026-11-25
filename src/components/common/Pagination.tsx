import React from 'react';
import { cn } from '@/lib/utils';
import { ChevronLeft, ChevronRight, MoreHorizontal } from 'lucide-react';

export interface PaginationProps extends React.HTMLAttributes<HTMLElement> {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  siblingCount?: number;
  showPrevNext?: boolean;
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  siblingCount = 1,
  showPrevNext = true,
  className,
  ...props
}) => {
  if (totalPages <= 1) return null;

  // Generate pagination range with ellipses
  const generatePagination = () => {
    const totalPageNumbers = siblingCount + 5; // 1 + siblings + current + siblings + last + 2 ellipses

    // If page count is less than page numbers we want to show
    if (totalPages <= totalPageNumbers) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    const leftSiblingIndex = Math.max(currentPage - siblingCount, 1);
    const rightSiblingIndex = Math.min(currentPage + siblingCount, totalPages);

    const shouldShowLeftDots = leftSiblingIndex > 2;
    const shouldShowRightDots = rightSiblingIndex < totalPages - 2;

    const firstPageIndex = 1;
    const lastPageIndex = totalPages;

    // No left dots, but right dots
    if (!shouldShowLeftDots && shouldShowRightDots) {
      const leftItemCount = 3 + 2 * siblingCount;
      const leftRange = Array.from({ length: leftItemCount }, (_, i) => i + 1);
      return [...leftRange, 'dots-right', totalPages];
    }

    // Left dots, but no right dots
    if (shouldShowLeftDots && !shouldShowRightDots) {
      const rightItemCount = 3 + 2 * siblingCount;
      const rightRange = Array.from(
        { length: rightItemCount },
        (_, i) => totalPages - rightItemCount + i + 1
      );
      return [firstPageIndex, 'dots-left', ...rightRange];
    }

    // Both left and right dots
    if (shouldShowLeftDots && shouldShowRightDots) {
      const middleRange = Array.from(
        { length: rightSiblingIndex - leftSiblingIndex + 1 },
        (_, i) => leftSiblingIndex + i
      );
      return [firstPageIndex, 'dots-left', ...middleRange, 'dots-right', lastPageIndex];
    }

    return [];
  };

  const paginationRange = generatePagination();

  const buttonBase =
    'inline-flex items-center justify-center w-10 h-10 min-w-[40px] min-h-[40px] text-xs sm:text-sm font-semibold rounded-full transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary,#4F46E5)] cursor-pointer select-none';

  return (
    <nav
      role="navigation"
      aria-label="Pagination Navigation"
      className={cn('flex items-center justify-center gap-1.5 sm:gap-2 my-8', className)}
      {...props}
    >
      {/* Previous Button */}
      {showPrevNext && (
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          aria-label="Go to previous page"
          className={cn(
            buttonBase,
            'border border-[var(--color-border,#E8E6DD)] bg-white text-[var(--color-text,#1B1B33)] hover:bg-[var(--color-paper,#FAF9F5)] shadow-2xs',
            currentPage <= 1 && 'opacity-40 cursor-not-allowed pointer-events-none hover:bg-white'
          )}
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      )}

      {/* Page Numbers & Ellipses */}
      <div className="flex items-center gap-1 sm:gap-1.5">
        {paginationRange.map((pageNumber, index) => {
          if (pageNumber === 'dots-left' || pageNumber === 'dots-right') {
            return (
              <span
                key={`dots-${index}`}
                className="w-8 h-10 flex items-center justify-center text-[var(--color-text-muted,#8E8E9F)] select-none"
                aria-hidden="true"
              >
                <MoreHorizontal className="w-4 h-4" />
              </span>
            );
          }

          const page = pageNumber as number;
          const isActive = page === currentPage;

          return (
            <button
              key={page}
              type="button"
              onClick={() => onPageChange(page)}
              aria-current={isActive ? 'page' : undefined}
              aria-label={`Page ${page}`}
              className={cn(
                buttonBase,
                isActive
                  ? 'bg-[var(--color-primary,#4F46E5)] text-white shadow-xs border border-transparent font-bold'
                  : 'bg-white border border-[var(--color-border,#E8E6DD)] text-[var(--color-text,#1B1B33)] hover:bg-[var(--color-paper,#FAF9F5)] hover:border-slate-300'
              )}
            >
              {page}
            </button>
          );
        })}
      </div>

      {/* Next Button */}
      {showPrevNext && (
        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          aria-label="Go to next page"
          className={cn(
            buttonBase,
            'border border-[var(--color-border,#E8E6DD)] bg-white text-[var(--color-text,#1B1B33)] hover:bg-[var(--color-paper,#FAF9F5)] shadow-2xs',
            currentPage >= totalPages && 'opacity-40 cursor-not-allowed pointer-events-none hover:bg-white'
          )}
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      )}
    </nav>
  );
};

export default Pagination;
