import React, { useState, useMemo, useEffect } from "react";

import { useParams, useSearchParams, Link } from "react-router-dom";
import {
  SlidersHorizontal,
  Layers,
  ShieldCheck,
  PackageX,
  RotateCcw,
  ChevronDown,
  Sparkles,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Container } from "@/components/ui/Container";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { SEOHead } from "@/components/common/SEOHead";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { Pagination } from "@/components/common/Pagination";
import { ImageWithFallback } from "@/components/common/ImageWithFallback";
import { ProductGrid } from "@/components/product/ProductGrid";
import { RecentlyViewed } from "@/components/product/RecentlyViewed";
import { FilterSidebar, FilterChips } from "@/components/category/FilterSidebar";
import { useCategory } from "@/hooks/useCategories";
import { useProducts } from "@/hooks/useProducts";
import { CATEGORY_ACCENT_MAP } from "@/components/layout/MegaMenu";
import { DEFAULT_SORT_OPTIONS, DEFAULT_ITEMS_PER_PAGE } from "@/config/constants";
import { cn } from "@/lib/utils";

import type { ProductFilterState, ProductSortOption, ProductListItem } from "@/types/product";
import type { CategoryWithProductCount } from "@/hooks/useCategories";

// ============================================================================
// CURATED FALLBACK CATEGORY METADATA (PRD §6.1)
// ============================================================================

const FALLBACK_CATEGORY_MAP: Record<string, CategoryWithProductCount> = {
  "pens-writing": {
    id: "cat-1",
    name: "Pens & Writing",
    slug: "pens-writing",
    description: "Gel pens, fountain pens, fineliners, calligraphy nibs, and archival ink refills.",
    image_url: "https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?w=800&q=80",
    parent_id: null,
    sort_order: 1,
    is_active: true,
    meta_title: "Pens & Writing Supplies Online",
    meta_description: "Smooth Japanese gel pens, fountain pens, and archival ink supplies.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 24,
  },
  "notebooks-journals": {
    id: "cat-2",
    name: "Notebooks & Journals",
    slug: "notebooks-journals",
    description: "160 GSM dotted bullet journals, daily planners, hardcover sketchbooks, and softcover diaries.",
    image_url: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&q=80",
    parent_id: null,
    sort_order: 2,
    is_active: true,
    meta_title: "Notebooks & Dotted Journals Online",
    meta_description: "Zero bleed-through journals and planners for everyday writing.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 32,
  },
  "art-craft": {
    id: "cat-3",
    name: "Art & Craft",
    slug: "art-craft",
    description: "Watercolors, gouache, dual-tip brush pens, craft blades, and premium heavyweight paper.",
    image_url: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=800&q=80",
    parent_id: null,
    sort_order: 3,
    is_active: true,
    meta_title: "Art & Craft Materials Online",
    meta_description: "Professional and student grade art supplies, brushes, and craft materials.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 18,
  },
  "paper-pads": {
    id: "cat-4",
    name: "Paper & Sticky Notes",
    slug: "paper-pads",
    description: "Pastel sticky notes, grid memo cubes, index tabs, and tear-off planning pads.",
    image_url: "https://images.unsplash.com/photo-1586075010923-2dd4570fb338?w=800&q=80",
    parent_id: null,
    sort_order: 4,
    is_active: true,
    meta_title: "Sticky Notes, Memo Pads & Index Tabs",
    meta_description: "Keep desk reminders and daily tasks structured with colorful paper pads.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 16,
  },
  "office-essentials": {
    id: "cat-5",
    name: "Office & Desk Essentials",
    slug: "office-essentials",
    description: "Solid brass rulers, wire paperclips, heavy-duty staplers, and minimalist desktop tools.",
    image_url: "https://images.unsplash.com/photo-1507842229451-7f01be8610ce?w=800&q=80",
    parent_id: null,
    sort_order: 5,
    is_active: true,
    meta_title: "Office Essentials & Desktop Accessories",
    meta_description: "Durable and aesthetic office tools engineered for daily productivity.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 22,
  },
  "school-supplies": {
    id: "cat-6",
    name: "School Supplies",
    slug: "school-supplies",
    description: "Geometry boxes, highlighter packs, pencil cases, ergonomic erasers, and study kits.",
    image_url: "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800&q=80",
    parent_id: null,
    sort_order: 6,
    is_active: true,
    meta_title: "School Supplies & Study Stationery",
    meta_description: "Durable and inspiring school supplies for classrooms and study desks.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 15,
  },
  "desk-organization": {
    id: "cat-7",
    name: "Desk Organization",
    slug: "desk-organization",
    description: "Pen cups, acrylic desk caddies, stackable trays, document organizers, and cable holders.",
    image_url: "https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=800&q=80",
    parent_id: null,
    sort_order: 7,
    is_active: true,
    meta_title: "Desk Organization & Storage",
    meta_description: "Declutter your workspace with modern desk caddies and organizing trays.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 14,
  },
  "gift-sets": {
    id: "cat-8",
    name: "Gifting & Hampers",
    slug: "gift-sets",
    description: "Curated stationery hampers, wax seal starter kits, calligrapher boxes, and study gifts.",
    image_url: "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=800&q=80",
    parent_id: null,
    sort_order: 8,
    is_active: true,
    meta_title: "Stationery Gifts & Curated Hampers",
    meta_description: "Thoughtful gifts and curated study hampers for stationery lovers.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 10,
  },
};

// ============================================================================
// URL PARSER & SERIALIZER HELPERS
// ============================================================================

function parseCategoryFiltersFromUrl(searchParams: URLSearchParams): {
  filters: ProductFilterState;
  page: number;
  sort: ProductSortOption;
} {
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
  const sort = (searchParams.get("sort") as ProductSortOption) || "featured";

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

function serializeCategoryFiltersToUrl(
  filters: ProductFilterState,
  page = 1,
  sort: ProductSortOption = "featured"
): URLSearchParams {
  const params = new URLSearchParams();

  if (page > 1) params.set("page", String(page));
  if (sort && sort !== "featured") params.set("sort", sort);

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

export function CategoryPage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // 1. Fetch Category Metadata
  const { data: categoryData, isLoading: isCategoryLoading } = useCategory(slug);

  const category: CategoryWithProductCount =
    categoryData ||
    (slug && FALLBACK_CATEGORY_MAP[slug]) || {
      id: slug || "category",
      name: (slug || "Category").replace(/-/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()),
      slug: slug || "category",
      description: "Curated stationery essentials designed for smooth writing and creative flow.",
      image_url: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&q=80",
      parent_id: null,
      sort_order: 1,
      is_active: true,
      meta_title: null,
      meta_description: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      product_count: 6,
    };

  // 2. Parse URL Filters
  const { filters, page, sort } = useMemo(
    () => parseCategoryFiltersFromUrl(searchParams),
    [searchParams]
  );

  // 3. Fetch Scoped Products for this Category
  const activeFiltersWithCategory: ProductFilterState = useMemo(
    () => ({
      ...filters,
      categorySlug: slug,
    }),
    [filters, slug]
  );

  const queryClient = useQueryClient();

  const { data, isLoading, isPending, isError, refetch } = useProducts(
    activeFiltersWithCategory,
    page,
    sort,
    DEFAULT_ITEMS_PER_PAGE
  );

  const isInitialLoading = (isLoading || isPending) && !data;

  useEffect(() => {
    if (isError) {
      toast.error("Failed to load category products. Please try again.");
    }
  }, [isError]);

  const products = data?.products ?? [];

  const totalCount = data?.totalCount ?? (products.length > 0 ? products.length : category.product_count ?? 0);
  const totalPages = data?.totalPages ?? Math.max(1, Math.ceil(totalCount / DEFAULT_ITEMS_PER_PAGE));

  // Count active filters for mobile badge
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) count += 1;
    if (filters.minRating !== undefined) count += 1;
    if (filters.inStockOnly) count += 1;
    if (filters.onSale) count += 1;
    if (filters.tags && filters.tags.length > 0) count += filters.tags.length;
    if (filters.search) count += 1;
    return count;
  }, [filters]);

  const handleFilterChange = (newFilters: ProductFilterState) => {
    const params = serializeCategoryFiltersToUrl(newFilters, 1, sort);
    setSearchParams(params);
  };

  const handleSortChange = (newSort: ProductSortOption) => {
    const params = serializeCategoryFiltersToUrl(filters, 1, newSort);
    setSearchParams(params);
  };

  const handlePageChange = (newPage: number) => {
    const params = serializeCategoryFiltersToUrl(filters, newPage, sort);
    setSearchParams(params);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleClearAllFilters = () => {
    const params = new URLSearchParams();
    if (sort && sort !== "featured") params.set("sort", sort);
    setSearchParams(params);
  };

  const accentColor = CATEGORY_ACCENT_MAP[category.slug] || "var(--color-primary, #4F46E5)";

  return (
    <div className="min-h-screen bg-[var(--color-bg-secondary)]/50 pb-16 sm:pb-24">
      {/* Category Accent Banner Strip (PRD §8.2) */}
      <div
        className="h-1.5 w-full transition-colors duration-300"
        style={{ backgroundColor: accentColor }}
        aria-hidden="true"
      />

      {/* Dynamic SEO Head */}
      <SEOHead
        title={category.meta_title || `${category.name} — Stationery & Study Tools`}
        description={
          category.meta_description ||
          category.description ||
          `Shop curated ${category.name} essentials online with free shipping over ₹499, COD available, and 7-day easy returns.`
        }
        canonicalPath={`/category/${category.slug}`}
      />

      {/* ─── CATEGORY HERO BANNER (PRD §8.2) ───────────────────────── */}
      <div className="relative overflow-hidden bg-white border-b border-[var(--color-border,#E8E6DD)] py-8 sm:py-12 bg-graph-paper">
        <Container className="relative z-10">
          <Breadcrumb
            items={[
              { label: "Home", href: "/" },
              { label: "Categories", href: "/#categories" },
              { label: category.name },
            ]}
            className="text-[var(--color-text-secondary,#5C5C75)] mb-3"
          />

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-8 space-y-2.5">
              <div
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-bold border shadow-2xs"
                style={{
                  backgroundColor: `${accentColor}18`,
                  borderColor: `${accentColor}40`,
                  color: accentColor,
                }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Curated Category</span>
              </div>

              {isCategoryLoading && !categoryData ? (
                <div className="space-y-2 py-1">
                  <div className="h-9 sm:h-12 w-64 bg-slate-200 rounded-lg animate-pulse" />
                  <div className="h-4 w-96 max-w-full bg-slate-100 rounded-md animate-pulse" />
                </div>
              ) : (
                <>
                  <h1 className="font-heading text-2xl sm:text-4xl md:text-5xl font-extrabold text-[var(--color-text,#1B1B33)] tracking-tight">
                    {category.name}
                  </h1>

                  {category.description && (
                    <p className="text-sm sm:text-base text-[var(--color-text-secondary,#5C5C75)] max-w-2xl leading-relaxed font-normal">
                      {category.description}
                    </p>
                  )}
                </>
              )}
            </div>

            <div className="md:col-span-4 flex md:justify-end">
              <div className="inline-flex items-center gap-3 rounded-2xl bg-[var(--color-paper,#FAF9F5)] p-3.5 border border-[var(--color-border,#E8E6DD)] shadow-2xs">
                <div
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-white font-bold"
                  style={{ backgroundColor: accentColor }}
                >
                  <Layers className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-[var(--color-text-secondary,#5C5C75)] uppercase tracking-wider">
                    In Stock
                  </div>
                  <div className="font-heading text-base font-bold text-[var(--color-text,#1B1B33)]">
                    {isInitialLoading ? (
                      <div className="h-5 w-24 bg-slate-200 rounded-md animate-pulse my-0.5" aria-hidden="true" />
                    ) : (
                      `${totalCount} ${totalCount === 1 ? "Product" : "Products"}`
                    )}
                  </div>
                </div>
              </div>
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
              Showing <b>{products.length}</b> of <b>{totalCount}</b> {category.name} solutions
            </span>
          </div>

          {/* Sort Dropdown */}
          <div className="flex items-center gap-2">
            <label
              htmlFor="category-sort"
              className="text-xs font-bold text-slate-600 hidden sm:inline-block whitespace-nowrap"
            >
              Sort by:
            </label>
            <div className="relative">
              <select
                id="category-sort"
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
          onRemoveCategory={() => {}}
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

        {/* ─── TWO-COLUMN CATEGORY PLP LAYOUT ──────────────────────── */}
        <div className="flex items-start gap-8">
          {/* Left: Filter Sidebar (Desktop Sticky + Mobile Sheet) */}
          <FilterSidebar
            filters={filters}
            onFilterChange={handleFilterChange}
            onClearAll={handleClearAllFilters}
            isOpenMobile={mobileFiltersOpen}
            onCloseMobile={() => setMobileFiltersOpen(false)}
            hideCategoryFilter={true}
            totalProducts={totalCount}
          />

          {/* Right: Products Grid & Pagination */}
          <main className="flex-1 min-w-0">
            <ProductGrid
              products={products}
              isLoading={isInitialLoading}
              columns={3}
              skeletonCount={6}
              emptyTitle={`No ${category.name} found matching your filters`}
              emptyDescription="Try resetting your price range, ratings, or tag filters to see all available products in this category."
              emptyAction={{
                label: "Clear Category Filters",
                onClick: handleClearAllFilters,
                variant: "primary",
                icon: <RotateCcw className="h-4 w-4" />,
              }}
            />

            {/* Pagination Controls */}
            {!isInitialLoading && products.length > 0 && totalPages > 1 && (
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

export default CategoryPage;
