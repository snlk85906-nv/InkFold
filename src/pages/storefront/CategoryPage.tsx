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
import { DEFAULT_SORT_OPTIONS, DEFAULT_ITEMS_PER_PAGE } from "@/config/constants";
import { cn } from "@/lib/utils";

import type { ProductFilterState, ProductSortOption, ProductListItem } from "@/types/product";
import type { CategoryWithProductCount } from "@/hooks/useCategories";

// ============================================================================
// CURATED FALLBACK CATEGORY METADATA
// ============================================================================

const FALLBACK_CATEGORY_MAP: Record<string, CategoryWithProductCount> = {
  "cervical-devices": {
    id: "cat-1",
    name: "Cervical Devices",
    slug: "cervical-devices",
    description: "Doctor-approved cervical traction stretchers, inflatable decompression collars, and posture alignment pillows for chronic neck pain relief.",
    image_url: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=800&q=80",
    parent_id: null,
    sort_order: 1,
    is_active: true,
    meta_title: "Cervical Devices & Traction Stretchers — Cervical Pro",
    meta_description: "Shop doctor-recommended cervical traction collars and neck curve stretchers for instant pain relief.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 8,
  },
  "posture-correctors": {
    id: "cat-2",
    name: "Posture Correctors",
    slug: "posture-correctors",
    description: "Physician-designed clavicle braces, upper back trainers, and magnetic aligners to eliminate slouching and reinforce spine uprightness.",
    image_url: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800&q=80",
    parent_id: null,
    sort_order: 2,
    is_active: true,
    meta_title: "Posture Correctors & Upper Back Braces — Cervical Pro",
    meta_description: "Rebuild natural thoracic and cervical posture effortlessly with ergonomic aligners.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 6,
  },
  "massage-tools": {
    id: "cat-3",
    name: "Massage & Recovery",
    slug: "massage-tools",
    description: "High-frequency deep tissue percussion guns, heated acupressure rollers, and trigger point balls to release stubborn muscle knots.",
    image_url: "https://images.unsplash.com/photo-1519823551278-64ac92734fb1?w=800&q=80",
    parent_id: null,
    sort_order: 3,
    is_active: true,
    meta_title: "Deep Tissue Massage Guns & Recovery Rollers — Cervical Pro",
    meta_description: "Accelerate myofascial recovery and ease shoulder knots with percussion massage tools.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 7,
  },
  "lumbar-support": {
    id: "cat-4",
    name: "Lumbar Support",
    slug: "lumbar-support",
    description: "Anatomical high-density memory foam cushions, chair backrests, and decompression belts for all-day lower back pain relief.",
    image_url: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800&q=80",
    parent_id: null,
    sort_order: 4,
    is_active: true,
    meta_title: "Ergonomic Lumbar Support Cushions & Belts — Cervical Pro",
    meta_description: "Shield your lower back and lumbar vertebrae from desk fatigue and sitting compression.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 5,
  },
  "ergonomic-pillows": {
    id: "cat-5",
    name: "Ergonomic Pillows",
    slug: "ergonomic-pillows",
    description: "Orthopedic contour cervical pillows and cooling gel supports designed to maintain physiological neck curvature throughout the night.",
    image_url: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=800&q=80",
    parent_id: null,
    sort_order: 5,
    is_active: true,
    meta_title: "Contour Cervical Memory Foam Pillows — Cervical Pro",
    meta_description: "Sleep in perfect spinal alignment and wake up free from morning neck stiffness.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 6,
  },
  "wellness-accessories": {
    id: "cat-6",
    name: "Wellness Accessories",
    slug: "wellness-accessories",
    description: "Cold/hot gel therapy packs, ergonomic footrests, and stretch resistance bands to complement your daily spine health routine.",
    image_url: "https://images.unsplash.com/photo-1518611012118-696072aa579a?w=800&q=80",
    parent_id: null,
    sort_order: 6,
    is_active: true,
    meta_title: "Orthopedic Wellness & Stretching Accessories — Cervical Pro",
    meta_description: "Clinical accessories engineered for whole-body joint and posture wellness.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 9,
  },
};

const FALLBACK_CATEGORY_PRODUCTS: Record<string, ProductListItem[]> = {
  "cervical-devices": [
    {
      id: "prod-1",
      name: "CervicalPro™ Smart Neck Traction Device",
      slug: "cervicalpro-traction-device",
      short_description: "Doctor-certified three-way cervical spine decompression for instant relief.",
      base_price: 1499,
      compare_at_price: 3999,
      discount_percentage: 62,
      primary_image: "https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow1.jpg?v=1770526158",
      secondary_image: "https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow2.jpg?v=1770526159",
      category_id: "cervical-devices",
      category_name: "Cervical Devices",
      category_slug: "cervical-devices",
      stock_quantity: 48,
      is_in_stock: true,
      is_featured: true,
      sales_count: 5240,
      avg_rating: 4.9,
      review_count: 1420,
      tags: ["bestseller", "traction", "doctor-choice"],
      has_variants: false,
      created_at: new Date().toISOString(),
    },
    {
      id: "new-3",
      name: "BioAir™ Inflatable Cervical Traction Collar Pro",
      slug: "bioair-cervical-traction-collar",
      short_description: "Triple-tiered pneumatic collar for customizable height stretching.",
      base_price: 1599,
      compare_at_price: 2999,
      discount_percentage: 46,
      primary_image: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=600&q=80",
      secondary_image: null,
      category_id: "cervical-devices",
      category_name: "Cervical Devices",
      category_slug: "cervical-devices",
      stock_quantity: 40,
      is_in_stock: true,
      is_featured: false,
      sales_count: 410,
      avg_rating: 4.9,
      review_count: 110,
      tags: ["new", "traction", "inflatable"],
      has_variants: false,
      created_at: new Date().toISOString(),
    },
  ],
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
      description: "Physician-curated orthopedic essentials engineered for rapid pain relief.",
      image_url: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=800&q=80",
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

  const { data, isLoading, isError, refetch } = useProducts(
    activeFiltersWithCategory,
    page,
    sort,
    DEFAULT_ITEMS_PER_PAGE
  );

  useEffect(() => {
    if (isError) {
      toast.error("Failed to load category products. Please try again.");
    }
  }, [isError]);

  const fallbackList = slug && FALLBACK_CATEGORY_PRODUCTS[slug]
    ? FALLBACK_CATEGORY_PRODUCTS[slug]
    : [];


  const products = data?.products && data.products.length > 0
    ? data.products
    : isLoading || (data && data.totalCount === 0)
    ? (data?.products || [])
    : fallbackList;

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

  return (
    <div className="min-h-screen bg-[var(--color-bg-secondary)]/50 pb-16 sm:pb-24">
      {/* Dynamic SEO Head */}
      <SEOHead
        title={category.meta_title || category.name}
        description={
          category.meta_description ||
          category.description ||
          `Browse doctor-approved ${category.name} products at Cervical Pro with free shipping and 30-day money-back guarantee.`
        }
        canonicalPath={`/category/${category.slug}`}
      />

      {/* ─── CATEGORY HERO BANNER ───────────────────────────────────── */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[var(--color-bg-dark-secondary)] via-[var(--color-bg-dark)] to-emerald-950 text-white py-10 sm:py-14 border-b border-emerald-900/30">
        <div className="absolute inset-0 pointer-events-none opacity-10">
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 1px)`,
              backgroundSize: "24px 24px",
            }}
          />
        </div>

        <Container className="relative z-10">
          <Breadcrumb
            items={[
              { label: "Home", href: "/" },
              { label: "Categories", href: "/#categories" },
              { label: category.name },
            ]}
            className="text-slate-300 mb-4"
          />

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-8 space-y-3">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-primary)]/20 border border-[var(--color-primary)]/30 px-3 py-1 text-xs font-bold text-[var(--color-primary)]">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Doctor-Curated Collection</span>
              </div>

              <h1 className="font-heading text-2xl sm:text-4xl md:text-5xl font-extrabold text-white tracking-tight">
                {category.name}
              </h1>

              {category.description && (
                <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed font-normal">
                  {category.description}
                </p>
              )}
            </div>

            <div className="md:col-span-4 flex md:justify-end">
              <div className="inline-flex items-center gap-3 rounded-2xl bg-white/10 p-3.5 border border-white/15 backdrop-blur-md">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--color-primary)] text-[var(--color-bg-dark)] font-bold">
                  <Layers className="h-6 w-6" />
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-300">Catalog Size</div>
                  <div className="font-heading text-lg font-bold text-white">
                    {totalCount} {totalCount === 1 ? "Product" : "Products"} Available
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
              isLoading={isLoading}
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

export default CategoryPage;
