import React from "react";
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Inbox,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface ColumnDef<T> {
  key: string;
  label: string;
  render?: (item: T, index: number) => React.ReactNode;
  sortable?: boolean;
  align?: "left" | "center" | "right";
  width?: string;
  className?: string;
  headerClassName?: string;
}

export interface PaginationConfig {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems?: number;
  pageSize?: number;
}

export interface DataTableProps<T> {
  columns: ColumnDef<T>[];
  data: T[];
  keyExtractor?: (item: T, index: number) => string;
  isLoading?: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  onRowClick?: (item: T) => void;
  sortKey?: string;
  sortDirection?: "asc" | "desc";
  onSort?: (key: string) => void;
  selectable?: boolean;
  selectedIds?: string[];
  onSelectRow?: (id: string) => void;
  onSelectAll?: () => void;
  pagination?: PaginationConfig;
  emptyMessage?: string;
  emptyDescription?: string;
  emptyIcon?: React.ElementType;
  emptyAction?: React.ReactNode;
  stickyHeader?: boolean;
  striped?: boolean;
  className?: string;
}


export function DataTable<T extends Record<string, any>>({
  columns,
  data,
  keyExtractor = (item, idx) => item.id || String(idx),
  isLoading = false,
  isError = false,
  errorMessage = "Failed to load table records. Please try again.",
  onRetry,
  onRowClick,
  sortKey,
  sortDirection = "asc",
  onSort,
  selectable = false,
  selectedIds = [],
  onSelectRow,
  onSelectAll,
  pagination,
  emptyMessage = "No records found",
  emptyDescription = "There are no items matching your criteria.",
  emptyIcon: EmptyIcon = Inbox,
  emptyAction,
  stickyHeader = true,
  striped = false,
  className,
}: DataTableProps<T>) {
  const isAllSelected =
    data.length > 0 && data.every((item, idx) => selectedIds.includes(keyExtractor(item, idx)));
  const isSomeSelected =
    data.some((item, idx) => selectedIds.includes(keyExtractor(item, idx))) && !isAllSelected;

  const handleHeaderSort = (key: string, sortable?: boolean) => {
    if (!sortable || !onSort) return;
    onSort(key);
  };

  return (
    <div
      className={cn(
        "flex flex-col rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden",
        className
      )}
    >
      {/* Table Scrollable Viewport */}
      <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-slate-200">
        <table className="w-full text-left text-xs border-collapse">
          {/* Header */}
          <thead
            className={cn(
              "bg-slate-50 text-slate-600 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200",
              stickyHeader && "sticky top-0 z-10 backdrop-blur-xs"
            )}
          >
            <tr>
              {selectable && (
                <th className="w-10 px-4 py-3.5 text-center">
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    ref={(input) => {
                      if (input) input.indeterminate = isSomeSelected;
                    }}
                    onChange={onSelectAll}
                    aria-label="Select all rows"
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 focus:ring-offset-0 cursor-pointer"
                  />
                </th>
              )}

              {columns.map((col) => {
                const isCurrentSort = sortKey === col.key;
                const isSortable = col.sortable && Boolean(onSort);

                return (
                  <th
                    key={col.key}
                    style={{ width: col.width }}
                    onClick={() => handleHeaderSort(col.key, col.sortable)}
                    className={cn(
                      "py-3.5 px-4 font-semibold select-none",
                      col.align === "right" && "text-right",
                      col.align === "center" && "text-center",
                      isSortable &&
                        "cursor-pointer hover:bg-slate-100/70 hover:text-slate-800 transition-colors",
                      col.headerClassName
                    )}
                  >
                    <div
                      className={cn(
                        "inline-flex items-center gap-1.5",
                        col.align === "right" && "justify-end",
                        col.align === "center" && "justify-center"
                      )}
                    >
                      <span>{col.label}</span>
                      {isSortable && (
                        <span className="shrink-0 text-slate-400">
                          {isCurrentSort ? (
                            sortDirection === "asc" ? (
                              <ArrowUp className="h-3.5 w-3.5 text-emerald-600 font-bold" />
                            ) : (
                              <ArrowDown className="h-3.5 w-3.5 text-emerald-600 font-bold" />
                            )
                          ) : (
                            <ArrowUpDown className="h-3.5 w-3.5 opacity-50 hover:opacity-100" />
                          )}
                        </span>
                      )}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>

          {/* Table Body */}
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {isLoading ? (
              // Loading Skeleton Rows
              Array.from({ length: 5 }).map((_, rIdx) => (
                <tr key={`skel-${rIdx}`} className="animate-pulse">
                  {selectable && (
                    <td className="px-4 py-4 text-center">
                      <div className="mx-auto h-4 w-4 rounded bg-slate-200" />
                    </td>
                  )}
                  {columns.map((col, cIdx) => (
                    <td key={`skel-col-${cIdx}`} className="px-4 py-4">
                      <div
                        className={cn(
                          "h-3.5 rounded bg-slate-200",
                          cIdx === 0 ? "w-3/4" : "w-1/2",
                          col.align === "right" && "ml-auto",
                          col.align === "center" && "mx-auto"
                        )}
                      />
                    </td>
                  ))}
                </tr>
              ))
            ) : isError ? (
              // Error State Row
              <tr>
                <td
                  colSpan={columns.length + (selectable ? 1 : 0)}
                  className="py-12 px-4 text-center text-slate-400"
                >
                  <div className="flex flex-col items-center justify-center gap-2 max-w-sm mx-auto">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100">
                      <AlertCircle className="h-6 w-6" />
                    </div>
                    <p className="text-sm font-bold text-slate-900">Failed to Load Records</p>
                    <p className="text-xs text-slate-500">{errorMessage}</p>
                    {onRetry && (
                      <button
                        type="button"
                        onClick={onRetry}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-slate-800 transition cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>Retry Loading</span>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ) : data.length === 0 ? (
              // Empty State
              <tr>
                <td
                  colSpan={columns.length + (selectable ? 1 : 0)}
                  className="py-12 px-4 text-center text-slate-400"
                >
                  <div className="flex flex-col items-center justify-center gap-2 max-w-sm mx-auto">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                      <EmptyIcon className="h-6 w-6" />
                    </div>
                    <p className="text-sm font-bold text-slate-800">{emptyMessage}</p>
                    <p className="text-xs text-slate-500">{emptyDescription}</p>
                    {emptyAction && <div className="mt-3">{emptyAction}</div>}
                  </div>
                </td>
              </tr>
            ) : (

              // Data Rows
              data.map((item, idx) => {
                const id = keyExtractor(item, idx);
                const isSelected = selectedIds.includes(id);

                return (
                  <tr
                    key={id}
                    onClick={() => onRowClick && onRowClick(item)}
                    className={cn(
                      "transition-colors duration-150 group",
                      onRowClick && "cursor-pointer",
                      isSelected
                        ? "bg-emerald-50/60 hover:bg-emerald-50/90"
                        : striped && idx % 2 === 1
                        ? "bg-slate-50/40 hover:bg-slate-100/60"
                        : "hover:bg-slate-50/80"
                    )}
                  >
                    {selectable && (
                      <td
                        className="px-4 py-3.5 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => onSelectRow && onSelectRow(id)}
                          aria-label={`Select row ${id}`}
                          className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 focus:ring-offset-0 cursor-pointer"
                        />
                      </td>
                    )}

                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={cn(
                          "py-3.5 px-4 align-middle",
                          col.align === "right" && "text-right",
                          col.align === "center" && "text-center",
                          col.className
                        )}
                      >
                        {col.render
                          ? col.render(item, idx)
                          : item[col.key] !== undefined && item[col.key] !== null
                          ? String(item[col.key])
                          : "-"}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {pagination && pagination.totalPages > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-200/80 bg-slate-50/70 px-4 py-3 text-xs text-slate-500">
          <div>
            {pagination.totalItems !== undefined ? (
              <span>
                Showing{" "}
                <span className="font-semibold text-slate-800">
                  {Math.min(
                    (pagination.currentPage - 1) * (pagination.pageSize || 25) + 1,
                    pagination.totalItems
                  )}
                </span>{" "}
                to{" "}
                <span className="font-semibold text-slate-800">
                  {Math.min(
                    pagination.currentPage * (pagination.pageSize || 25),
                    pagination.totalItems
                  )}
                </span>{" "}
                of <span className="font-semibold text-slate-800">{pagination.totalItems}</span>{" "}
                results
              </span>
            ) : (
              <span>
                Page <span className="font-semibold text-slate-800">{pagination.currentPage}</span>{" "}
                of <span className="font-semibold text-slate-800">{pagination.totalPages}</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {/* First Page */}
            <button
              type="button"
              onClick={() => pagination.onPageChange(1)}
              disabled={pagination.currentPage <= 1 || isLoading}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              title="First Page"
            >
              <ChevronsLeft className="h-4 w-4" />
            </button>

            {/* Prev Page */}
            <button
              type="button"
              onClick={() => pagination.onPageChange(pagination.currentPage - 1)}
              disabled={pagination.currentPage <= 1 || isLoading}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              title="Previous Page"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {/* Page number buttons */}
            {generatePageNumbers(pagination.currentPage, pagination.totalPages).map((page, idx) =>
              page === "..." ? (
                <span key={`ellipsis-${idx}`} className="px-1 text-slate-400 font-medium select-none">
                  ...
                </span>
              ) : (
                <button
                  key={`page-${page}`}
                  type="button"
                  onClick={() => pagination.onPageChange(Number(page))}
                  disabled={isLoading}
                  className={cn(
                    "flex h-8 min-w-[32px] px-2 items-center justify-center rounded-lg text-xs font-semibold transition-colors cursor-pointer",
                    pagination.currentPage === page
                      ? "bg-emerald-600 text-white shadow-2xs font-bold"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                  )}
                >
                  {page}
                </button>
              )
            )}

            {/* Next Page */}
            <button
              type="button"
              onClick={() => pagination.onPageChange(pagination.currentPage + 1)}
              disabled={pagination.currentPage >= pagination.totalPages || isLoading}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              title="Next Page"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            {/* Last Page */}
            <button
              type="button"
              onClick={() => pagination.onPageChange(pagination.totalPages)}
              disabled={pagination.currentPage >= pagination.totalPages || isLoading}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              title="Last Page"
            >
              <ChevronsRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Helper to produce clean numbered pagination with ellipses: e.g. [1, 2, 3, '...', 10]
 */
function generatePageNumbers(current: number, total: number): (number | string)[] {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  if (current <= 3) {
    return [1, 2, 3, 4, "...", total];
  }

  if (current >= total - 2) {
    return [1, "...", total - 3, total - 2, total - 1, total];
  }

  return [1, "...", current - 1, current, current + 1, "...", total];
}

export default DataTable;
