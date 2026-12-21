import React, { useState, useMemo, useEffect, useRef } from "react";
import { useSearchParams, Link, useNavigate } from "react-router-dom";
import {
  Search,
  SlidersHorizontal,
  ChevronDown,
  RotateCcw,
  Sparkles,
  SearchX,
  HelpCircle,
  CheckCircle2,
  ArrowRight,
  ShoppingBag,
  Activity,
  Layers,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Container } from "@/components/ui/Container";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { SEOHead } from "@/components/common/SEOHead";
import { ErrorState } from "@/components/common/ErrorState";
import { Pagination } from "@/components/common/Pagination";
import { ProductGrid } from "@/components/product/ProductGrid";
import { RecentlyViewed } from "@/components/product/RecentlyViewed";
import { FilterSidebar, FilterChips } from "@/components/category/FilterSidebar";
import { useSearchProducts } from "@/hooks/useProducts";
import { useCategories } from "@/hooks/useCategories";
import { trackSearch } from "@/utils/analytics";
import { DEFAULT_SORT_OPTIONS, DEFAULT_ITEMS_PER_PAGE } from "@/config/constants";
import { cn } from "@/lib/utils";

import type { ProductFilterState, ProductSortOption } from "@/types/product";

// ============================================================================
// POPULAR SEARCH SUGGESTIONS & CATEGORY PILLS (PRD §8.2)
// ============================================================================

const SUGGESTED_SEARCH_TERMS = [
  "Dotted Journal",
  "Gel Pens",
  "160 GSM",
  "Washi Tape",
  "Desk Organizer",
  "Brush Pens",
  "Sticky Notes",
  "Brass Pen",
];

// ============================================================================
// URL PARSER & SERIALIZER HELPERS
// ============================================================================

function parseSearchParamsFromUrl(searchParams: URLSearchParams): {
  query: string;
  filters: ProductFilterState;
  page: number;
  sort: ProductSortOption;
} {
  const query = (searchParams.get("q") || searchParams.get("query") || "").trim();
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

  return {
    query,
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
    },
  };
}

function serializeSearchToUrl(
  query: string,
  filters: ProductFilterState,
  page = 1,
  sort: ProductSortOption = "featured"
): URLSearchParams {
  const params = new URLSearchParams();

  if (query.trim()) {
    params.set("q", query.trim());
  }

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

  return params;
}

export function SearchResultsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const lastTrackedQueryRef = useRef<string>("");

  // Parse state from URL
  const { query, filters, page, sort } = useMemo(
    () => parseSearchParamsFromUrl(searchParams),
    [searchParams]
  );

  // Sync internal search input state with URL query
  useEffect(() => {
    setSearchInput(query);
  }, [query]);

  const queryClient = useQueryClient();

  // Fetch search products using the enhanced hook
  const { data, isLoading, isPending, isFetching, isError, refetch } = useSearchProducts(
    query,
    filters,
    page,
    sort,
    DEFAULT_ITEMS_PER_PAGE
  );

  const hasSearchCriteria = Boolean(
    query.trim() || filters?.categories?.length || filters?.categorySlug
  );
  const isInitialLoading = hasSearchCriteria && isLoading && !data && !isError;

  useEffect(() => {
    if (isError) {
      toast.error("Failed to load search results. Please try again.");
    }
  }, [isError]);

  const { data: categories = [] } = useCategories();


  const products = data?.products || [];
  const totalCount = data?.totalCount ?? 0;
  const totalPages = data?.totalPages ?? 1;

  // Track search event once per unique query/result load (placeholder for analytics)
  useEffect(() => {
    if (!isLoading && query.trim() && lastTrackedQueryRef.current !== `${query}:${totalCount}`) {
      lastTrackedQueryRef.current = `${query}:${totalCount}`;
      trackSearch(query, totalCount);
    }
  }, [query, totalCount, isLoading]);

  // Active filters count for mobile trigger badge
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filters.categories && filters.categories.length > 0) count += filters.categories.length;
    else if (filters.categorySlug) count += 1;
    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) count += 1;
    if (filters.minRating !== undefined) count += 1;
    if (filters.inStockOnly) count += 1;
    if (filters.onSale) count += 1;
    if (filters.tags && filters.tags.length > 0) count += filters.tags.length;
    return count;
  }, [filters]);

  // Handlers
  const handleFilterChange = (newFilters: ProductFilterState) => {
    const params = serializeSearchToUrl(query, newFilters, 1, sort);
    setSearchParams(params);
  };

  const handleSortChange = (newSort: ProductSortOption) => {
    const params = serializeSearchToUrl(query, filters, 1, newSort);
    setSearchParams(params);
  };

  const handlePageChange = (newPage: number) => {
    const params = serializeSearchToUrl(query, filters, newPage, sort);
    setSearchParams(params);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleClearAllFilters = () => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (sort && sort !== "featured") params.set("sort", sort);
    setSearchParams(params);
  };

  const handleSearchFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchInput.trim()) return;
    const params = serializeSearchToUrl(searchInput.trim(), filters, 1, sort);
    setSearchParams(params);
  };

  const pageTitle = query
    ? `Search results for "${query}"`
    : "Search Products";

  const metaDescription = query
    ? `Browse results for "${query}" across our premium stationery, journals, fine pens, and desk essentials.`
    : "Search our collection of 160 GSM notebooks, gel pens, and desk accessories.";

  return (
    <div className="min-h-screen bg-[var(--color-bg-secondary)]/50 pb-16 sm:pb-24">
      {/* ─── 1. SEO METADATA ─── */}
      <SEOHead
        title={pageTitle}
        description={metaDescription}
        canonicalPath={`/search${query ? `?q=${encodeURIComponent(query)}` : ""}`}
        noIndex={true}
      />

      {/* ─── 2. SEARCH HEADER & BREADCRUMBS ─── */}
      <div className="border-b border-slate-200/80 bg-white py-6 shadow-2xs">
        <Container>
          <Breadcrumb
            items={[
              { label: "Home", href: "/" },
              { label: "Search", href: "/search" },
              ...(query ? [{ label: `"${query}"`, current: true }] : [{ label: "All Items", current: true }]),
            ]}
          />

          <div className="mt-4 flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <div className="flex items-center gap-3.5 sm:gap-4">
                <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-primary)]/15 text-[var(--color-primary-dark)] shadow-2xs">
                  <Search className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>
                <div>
                  <h1 className="font-heading text-2xl sm:text-3xl md:text-4xl font-extrabold text-[var(--color-text-primary)] tracking-tight leading-tight">
                    {query ? (
                      <>
                        Search results for <span className="text-[var(--color-primary)]">&ldquo;{query}&rdquo;</span>
                      </>
                    ) : (
                      "Search Products"
                    )}
                  </h1>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--color-text-muted)] mt-0.5">
                    Search Catalog
                  </span>
                </div>
              </div>

              <p className="mt-1 text-sm sm:text-base text-slate-600 font-normal">
                {query ? (
                  isLoading ? (
                    "Searching our stationery catalog..."
                  ) : (
                    `Found ${totalCount} ${totalCount === 1 ? "product" : "products"} matching your query.`
                  )
                ) : (
                  "Enter a keyword or product category above to discover notebooks, writing pens, and desk companions."
                )}
              </p>
            </div>

            {/* Inline Quick Search Re-query Input */}
            <form
              onSubmit={handleSearchFormSubmit}
              className="w-full md:w-80 relative flex items-center"
            >
              <Search className="absolute left-3.5 h-4 w-4 text-[var(--color-text-muted)] pointer-events-none" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search other keywords..."
                aria-label="Refine search query"
                className="w-full rounded-[var(--radius-button)] border border-slate-300 bg-[var(--color-bg-secondary)]/80 py-2 pl-10 pr-20 text-xs font-medium text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-primary)] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 transition-all"
              />
              <button
                type="submit"
                className="absolute right-1.5 rounded-[var(--radius-button)] bg-[var(--color-primary)] px-3 py-1 text-xs font-bold text-white shadow-2xs hover:bg-[var(--color-primary-dark)] active:scale-95 transition"
              >
                Search
              </button>
            </form>
          </div>
        </Container>
      </div>

      <Container className="pt-8">
        {/* ─── 3. TOP CONTROL BAR (Mobile filter trigger + Results count + Sort) ─── */}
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

            <span className="text-xs font-medium text-[var(--color-text-secondary)]">
              {isInitialLoading ? (
                "Loading results..."
              ) : totalCount > 0 ? (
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
          {totalCount > 0 && (
            <div className="flex items-center gap-2">
              <label
                htmlFor="search-sort"
                className="text-xs font-bold text-slate-600 hidden sm:inline-block whitespace-nowrap"
              >
                Sort by:
              </label>
              <div className="relative">
                <select
                  id="search-sort"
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
          )}
        </div>

        {/* ─── 4. ACTIVE FILTER CHIPS ─── */}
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
          onRemoveSearch={() => {
            setSearchInput("");
            const newParams = serializeSearchToUrl("", filters, 1, sort);
            setSearchParams(newParams);
          }}
          onClearAll={handleClearAllFilters}
        />

        {/* ─── 5. MAIN CONTENT AREA: SIDEBAR + PRODUCT GRID OR EMPTY STATE ─── */}
        {isError ? (
          <div className="my-8">
            <ErrorState
              title="Unable to load search results"
              message="We encountered a temporary issue searching the catalog. Please try again."
              onRetry={() => refetch()}
            />
          </div>
        ) : isInitialLoading ? (
          <div className="flex items-start gap-8">
            <FilterSidebar
              filters={filters}
              onFilterChange={handleFilterChange}
              onClearAll={handleClearAllFilters}
              isOpenMobile={mobileFiltersOpen}
              onCloseMobile={() => setMobileFiltersOpen(false)}
              totalProducts={totalCount}
            />
            <main className="flex-1 min-w-0">
              <ProductGrid products={[]} isLoading={true} columns={3} skeletonCount={6} />
            </main>
          </div>
        ) : products.length > 0 ? (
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
                isLoading={false}
                columns={3}
                skeletonCount={6}
              />

              {/* Pagination Controls */}
              {totalPages > 1 && (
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
        ) : (
          /* ─── 6. RICH SEARCH EMPTY STATE (0 RESULTS) ─── */
          <div className="my-8 max-w-4xl mx-auto">
            <div className="rounded-3xl border border-slate-200/90 bg-white p-8 sm:p-12 shadow-sm text-center">
              {/* Visual Icon Illustration */}
              <div className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-[var(--color-primary)]/10 text-[var(--color-primary)] ring-8 ring-[var(--color-primary)]/10">
                <SearchX className="h-10 w-10 text-[var(--color-primary)]" />
                <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-[var(--color-bg-dark)] text-[11px] font-bold text-white shadow-xs">
                  0
                </span>
              </div>

              {/* Header Titles (PRD §8.2) */}
              <h2 className="mt-6 font-heading text-2xl sm:text-3xl font-extrabold text-[var(--color-text,#1B1B33)] tracking-tight">
                {query ? `Nothing here yet for "${query}"` : "Nothing here yet"}
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[var(--color-text-secondary,#5C5C75)] max-w-lg mx-auto">
                We couldn&apos;t find any stationery matching your search. Try searching for &ldquo;notebooks&rdquo; or &ldquo;gel pens&rdquo;.
              </p>

              {/* Suggestions Box */}
              <div className="mt-8 rounded-2xl bg-[var(--color-bg-secondary)]/90 border border-slate-200/70 p-6 text-left max-w-xl mx-auto shadow-2xs">
                <h3 className="font-heading text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-2 mb-3">
                  <Sparkles className="h-4 w-4 text-[var(--color-primary)]" />
                  <span>Search Suggestions</span>
                </h3>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-600">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[var(--color-primary)] shrink-0 mt-0.5" />
                    <span>Check your spelling or try a single keyword.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[var(--color-primary)] shrink-0 mt-0.5" />
                    <span>Try broader categories (e.g., &ldquo;notebooks&rdquo;, &ldquo;gel pens&rdquo;, &ldquo;washi tape&rdquo;, &ldquo;sketchbook&rdquo;).</span>
                  </li>
                  {activeFiltersCount > 0 && (
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[var(--color-primary)] shrink-0 mt-0.5" />
                      <span>Remove some active filters (price range, ratings, tags) to widen results.</span>
                    </li>
                  )}
                </ul>
              </div>

              {/* Popular Searches Pills (PRD §8.2) */}
              <div className="mt-8">
                <span className="block text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-3">
                  Popular Stationery Searches
                </span>
                <div className="flex flex-wrap items-center justify-center gap-2 max-w-2xl mx-auto">
                  {SUGGESTED_SEARCH_TERMS.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => {
                        const params = new URLSearchParams();
                        params.set("q", term);
                        setSearchParams(params);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-[var(--radius-badge)] border border-slate-200 bg-[var(--color-bg-secondary)] hover:bg-[var(--color-primary)]/10 hover:border-[var(--color-primary)]/30 hover:text-[var(--color-primary-dark)] px-3.5 py-1.5 text-xs font-medium text-slate-700 transition active:scale-95 shadow-2xs"
                    >
                      <Search className="h-3 w-3 text-[var(--color-text-muted)]" />
                      <span>{term}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Browse Categories Links */}
              <div className="mt-10 pt-8 border-t border-slate-100">
                <span className="block text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-4">
                  Browse by Category
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 max-w-3xl mx-auto">
                  {(categories.length > 0
                    ? categories
                    : [
                        { id: "1", name: "Notebooks & Journals", slug: "notebooks" },
                        { id: "2", name: "Pens & Writing", slug: "pens" },
                        { id: "3", name: "Art & Craft", slug: "art" },
                        { id: "4", name: "Paper & Notes", slug: "paper" },
                        { id: "5", name: "Desk Accessories", slug: "desk-accessories" },
                      ]
                  ).map((cat) => (
                    <Link
                      key={cat.id}
                      to={`/category/${cat.slug}`}
                      className="group flex flex-col items-center justify-center rounded-[var(--radius-card)] border border-slate-200/80 bg-white hover:bg-[var(--color-primary)]/5 hover:border-[var(--color-primary)]/40 p-4 text-center transition-all shadow-2xs hover:shadow-xs"
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-button)] bg-[var(--color-primary)]/10 text-[var(--color-primary)] group-hover:scale-110 transition-transform mb-2">
                        <Layers className="h-5 w-5" />
                      </div>
                      <span className="text-xs font-bold text-slate-800 group-hover:text-[var(--color-primary-dark)] transition">
                        {cat.name}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
                {activeFiltersCount > 0 && (
                  <button
                    type="button"
                    onClick={handleClearAllFilters}
                    className="btn btn-outline rounded-[var(--radius-button)] inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-slate-700"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Clear All Filters</span>
                  </button>
                )}
                <Link
                  to="/products"
                  className="btn btn-primary rounded-[var(--radius-button)] inline-flex items-center gap-2 px-6 py-2.5 text-xs font-bold uppercase tracking-wider"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>Browse All Products</span>
                </Link>
              </div>
            </div>
          </div>
        )}
      </Container>

      {/* ─── 7. RECENTLY VIEWED SHELF ─── */}
      <RecentlyViewed className="mt-16" />
    </div>
  );
}

export default SearchResultsPage;
