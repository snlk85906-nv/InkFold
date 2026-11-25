import React, { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import {
  SlidersHorizontal,
  ArrowUpDown,
  Search,
  Package,
  PackageX,
  RotateCcw,
  Sparkles,
  Check,
  ChevronDown,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { SEOHead } from "@/components/common/SEOHead";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { Pagination } from "@/components/common/Pagination";
import { ProductGrid } from "@/components/product/ProductGrid";
import { RecentlyViewed } from "@/components/product/RecentlyViewed";
import { FilterSidebar, FilterChips } from "@/components/category/FilterSidebar";
import { useProducts } from "@/hooks/useProducts";
import { DEFAULT_SORT_OPTIONS, DEFAULT_ITEMS_PER_PAGE } from "@/config/constants";
import { cn } from "@/lib/utils";
import type { ProductFilterState, ProductSortOption, ProductListItem } from "@/types/product";


// ============================================================================
// URL PARSER & SERIALIZER HELPERS
// ============================================================================

function parseFiltersFromUrl(searchParams: URLSearchParams): {
  filters: ProductFilterState;
  page: number;
  sort: ProductSortOption;
} {
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
  const sort = (searchParams.get("sort") as ProductSortOption) || "featured";

  const catParam = searchParams.get("category") || searchParams.get("categories");
  const categories = catParam
    ? catParam.split(",").map((s) => s.trim()).filter(Boolean)
    : undefined;

  const minPrice = searchParams.get("min_price") ? Number(searchParams.get("min_price")) : undefined;
  const maxPrice = searchParams.get("max_price") ? Number(searchParams.get("max_price")) : undefined;
  const minRating = searchParams.get("rating") ? Number(searchParams.get("rating")) : undefined;
  const inStockOnly = searchParams.get("in_stock") === "true" || searchParams.get("in_stock") === "1" ? true : undefined;
  const onSale = searchParams.get("on_sale") === "true" || searchParams.get("on_sale") === "1" ? true : undefined;

  const tagsParam = searchParams.get("tags");
  const tags = tagsParam ? tagsParam.split(",").map((s) => s.trim()).filter(Boolean) : undefined;
  const search = searchParams.get("q") || searchParams.get("search") || undefined;

  return {
    page,
    sort,
    filters: {
      categories,
      categorySlug: categories && categories.length === 1 ? categories[0] : undefined,
      minPrice,
      maxPrice,
      minRating,
      inStockOnly,
      onSale,
      tags,
      search,
    },
  };
}

function serializeFiltersToUrl(
  filters: ProductFilterState,
  page = 1,
  sort: ProductSortOption = "featured"
): URLSearchParams {
  const params = new URLSearchParams();

  if (page > 1) params.set("page", String(page));
  if (sort && sort !== "featured") params.set("sort", sort);

  if (filters.categories && filters.categories.length > 0) {
    params.set("category", filters.categories.join(","));
  } else if (filters.categorySlug) {
    params.set("category", filters.categorySlug);
  }

  if (filters.minPrice !== undefined && filters.minPrice > 0) {
    params.set("min_price", String(filters.minPrice));
  }
  if (filters.maxPrice !== undefined && filters.maxPrice > 0) {
    params.set("max_price", String(filters.maxPrice));
  }
  if (filters.minRating !== undefined && filters.minRating > 0) {
    params.set("rating", String(filters.minRating));
  }
  if (filters.inStockOnly) {
    params.set("in_stock", "true");
  }
  if (filters.onSale) {
    params.set("on_sale", "true");
  }
  if (filters.tags && filters.tags.length > 0) {
    params.set("tags", filters.tags.join(","));
  }
  if (filters.search && filters.search.trim()) {
    params.set("q", filters.search.trim());
  }

  return params;
}

export function AllProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Parse state from URL
  const { filters, page, sort } = useMemo(
    () => parseFiltersFromUrl(searchParams),
    [searchParams]
  );

  const queryClient = useQueryClient();

  // Fetch paginated products from Supabase Query Hook
  const { data, isLoading, isPending, isError, refetch } = useProducts(
    filters,
    page,
    sort,
    DEFAULT_ITEMS_PER_PAGE
  );

  const isInitialLoading = (isLoading || isPending) && !data;

  useEffect(() => {
    if (isError) {
      toast.error("Failed to load products. Please try again.");
    }
  }, [isError]);

  const products = data?.products ?? [];


  const totalCount = data?.totalCount ?? (products.length > 0 ? products.length : 0);
  const totalPages = data?.totalPages ?? Math.ceil(totalCount / DEFAULT_ITEMS_PER_PAGE);

  // Count active filters for mobile badge
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filters.categories && filters.categories.length > 0) count += filters.categories.length;
    else if (filters.categorySlug) count += 1;
    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) count += 1;
    if (filters.minRating !== undefined) count += 1;
    if (filters.inStockOnly) count += 1;
    if (filters.onSale) count += 1;
    if (filters.tags && filters.tags.length > 0) count += filters.tags.length;
    if (filters.search) count += 1;
    return count;
  }, [filters]);

  // Update URL Query Params on Filter Changes
  const handleFilterChange = (newFilters: ProductFilterState) => {
    const params = serializeFiltersToUrl(newFilters, 1, sort);
    setSearchParams(params);
  };

  const handleSortChange = (newSort: ProductSortOption) => {
    const params = serializeFiltersToUrl(filters, 1, newSort);
    setSearchParams(params);
  };

  const handlePageChange = (newPage: number) => {
    const params = serializeFiltersToUrl(filters, newPage, sort);
    setSearchParams(params);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleClearAllFilters = () => {
    const params = new URLSearchParams();
    if (sort && sort !== "featured") params.set("sort", sort);
    setSearchParams(params);
  };

  return (
    <div className="min-h-screen bg-[var(--color-bg-secondary)]/50 pb-16 sm:pb-24">
      {/* SEO Head */}
      <SEOHead
        title="All Stationery & Desk Essentials"
        description="Explore our curated collection of 160 GSM dotted journals, Japanese archival gel pens, brass desk accessories, and creative art supplies."
        canonicalPath="/products"
      />

      {/* Top Header & Breadcrumb Container */}
      <div className="border-b border-slate-200/80 bg-white py-6">
        <Container>
          <Breadcrumb
            items={[
              { label: "Home", href: "/" },
              { label: "All Products" },
            ]}
          />
          <div className="mt-4 flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 sm:gap-3.5">
                <div className="inline-flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-primary-light,#EEF2FF)] text-[var(--color-primary,#4F46E5)] shadow-2xs">
                  <Package className="h-5 w-5" />
                </div>
                <h1 className="font-heading text-2xl sm:text-3xl md:text-4xl font-extrabold text-[var(--color-text,#1B1B33)] tracking-tight leading-tight">
                  All Stationery Essentials
                </h1>
              </div>
              <p className="mt-1 text-sm sm:text-base text-[var(--color-text-secondary,#5C5C75)] max-w-2xl font-normal">
                Thoughtful tools for minds that write, plan, organize, and sketch.
              </p>
            </div>
            <div className="text-xs font-semibold text-[var(--color-text-secondary)]">
              {isInitialLoading ? (
                <div className="h-4 w-28 bg-slate-200/70 rounded-md animate-pulse" aria-hidden="true" />
              ) : (
                `Showing ${totalCount} ${totalCount === 1 ? "Product" : "Products"}`
              )}
            </div>
          </div>
        </Container>
      </div>

      <Container className="pt-8">
        {/* Top Control Bar: Mobile Filter Button, Product Count & Sort Dropdown */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 mb-4 border-b border-slate-200/80">
          {/* Mobile Filter Button */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 rounded-[var(--radius-button)] border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 shadow-2xs transition-colors hover:bg-[var(--color-bg-secondary)] active:scale-98"
            >
              <SlidersHorizontal className="h-4 w-4 text-[var(--color-primary)]" />
              <span>Filters</span>
              {activeFiltersCount > 0 && (
                <span className="flex h-5 w-5 items-center justify-center rounded-[var(--radius-badge)] bg-[var(--color-primary)] text-[10px] font-extrabold text-white">
                  {activeFiltersCount}
                </span>
              )}
            </button>

            <span className="hidden sm:inline-block text-xs font-medium text-[var(--color-text-secondary)]">
              {totalCount > 0 ? (
                <>
                  Showing <b>1 - {Math.min(products.length, DEFAULT_ITEMS_PER_PAGE)}</b> of{" "}
                  <b>{totalCount}</b> results
                </>
              ) : (
                "0 products found"
              )}
            </span>
          </div>

          {/* Sort Dropdown */}
          <div className="flex items-center gap-2">
            <label
              htmlFor="plp-sort"
              className="text-xs font-bold text-slate-600 hidden sm:inline-block whitespace-nowrap"
            >
              Sort by:
            </label>
            <div className="relative">
              <select
                id="plp-sort"
                value={sort}
                onChange={(e) => handleSortChange(e.target.value as ProductSortOption)}
                className="appearance-none rounded-[var(--radius-button)] border border-slate-300 bg-white py-2 pl-3 pr-8 text-xs font-bold text-slate-800 shadow-2xs outline-none transition-all hover:border-slate-400 focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20 cursor-pointer"
              >
                {DEFAULT_SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--color-text-muted)]" />
            </div>
          </div>
        </div>

        {/* Active Filter Chips */}
        <FilterChips
          filters={filters}
          onRemoveCategory={(cat) => {
            const updated = (filters.categories || []).filter((c) => c !== cat);
            handleFilterChange({
              ...filters,
              categories: updated.length > 0 ? updated : undefined,
              categorySlug: updated.length === 1 ? updated[0] : undefined,
            });
          }}
          onRemovePrice={() => handleFilterChange({ ...filters, minPrice: undefined, maxPrice: undefined })}
          onRemoveRating={() => handleFilterChange({ ...filters, minRating: undefined })}
          onRemoveInStock={() => handleFilterChange({ ...filters, inStockOnly: undefined })}
          onRemoveOnSale={() => handleFilterChange({ ...filters, onSale: undefined })}
          onRemoveTag={(tag) =>
            handleFilterChange({
              ...filters,
              tags: (filters.tags || []).filter((t) => t !== tag),
            })
          }
          onRemoveSearch={() => handleFilterChange({ ...filters, search: undefined })}
          onClearAll={handleClearAllFilters}
        />

        {/* ─── TWO-COLUMN MAIN PLP LAYOUT ───────────────────────────── */}
        <div className="flex items-start gap-8">
          {/* Left: Filter Sidebar (Desktop Sticky + Mobile Sheet) */}
          <FilterSidebar
            filters={filters}
            onFilterChange={handleFilterChange}
            onClearAll={handleClearAllFilters}
            isOpenMobile={mobileFiltersOpen}
            onCloseMobile={() => setMobileFiltersOpen(false)}
            totalProducts={totalCount}
          />

          {/* Right: Products Grid & Pagination */}
          <main className="flex-1 min-w-0">
            <ProductGrid
              products={products}
              isLoading={isInitialLoading}
              columns={3}
              skeletonCount={6}
              emptyTitle="No matching products found"
              emptyDescription="We couldn't find any products matching your current combination of filters. Try clearing some filters or searching for different keywords."
              emptyAction={{
                label: "Reset All Filters",
                onClick: handleClearAllFilters,
                variant: "primary",
                icon: <RotateCcw className="h-4 w-4" />,
              }}
            />

            {/* Pagination Controls */}
            {!isLoading && products.length > 0 && totalPages > 1 && (
              <div className="mt-12 pt-6 border-t border-slate-200">
                <Pagination
                  currentPage={page}
                  totalPages={totalPages}
                  onPageChange={handlePageChange}
                />
              </div>
            )}
          </main>
        </div>
      </Container>

      {/* Recently Viewed Shelf */}
      <RecentlyViewed className="mt-16" />
    </div>
  );
}

export default AllProductsPage;
