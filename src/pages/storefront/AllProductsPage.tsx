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
// FALLBACK CATALOG DATA (Ensures instant visual WOW before DB seeding)
// ============================================================================

const FALLBACK_ALL_PRODUCTS: ProductListItem[] = [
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
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 10).toISOString(),
  },
  {
    id: "prod-2",
    name: "SpineAlign™ Ergonomic Memory Foam Lumbar Support",
    slug: "spinealign-lumbar-support",
    short_description: "Anatomical lumbar curve cushion engineered for all-day office comfort.",
    base_price: 1299,
    compare_at_price: 2499,
    discount_percentage: 48,
    primary_image: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=600&q=80",
    secondary_image: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=600&q=80",
    category_id: "lumbar-support",
    category_name: "Lumbar Support",
    category_slug: "lumbar-support",
    stock_quantity: 32,
    is_in_stock: true,
    is_featured: true,
    sales_count: 3180,
    avg_rating: 4.8,
    review_count: 890,
    tags: ["lumbar", "ergonomic", "office"],
    has_variants: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 12).toISOString(),
  },
  {
    id: "prod-3",
    name: "DeepRelief™ Percussion Muscle Massage Gun",
    slug: "deeprelief-massage-gun",
    short_description: "High-torque brushless motor delivering deep tissue relief in 6 speed levels.",
    base_price: 2499,
    compare_at_price: 4999,
    discount_percentage: 50,
    primary_image: "https://images.unsplash.com/photo-1519823551278-64ac92734fb1?w=600&q=80",
    secondary_image: null,
    category_id: "massage-tools",
    category_name: "Massage & Recovery",
    category_slug: "massage-tools",
    stock_quantity: 19,
    is_in_stock: true,
    is_featured: true,
    sales_count: 2490,
    avg_rating: 4.9,
    review_count: 640,
    tags: ["massage", "recovery", "bestseller"],
    has_variants: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 15).toISOString(),
  },
  {
    id: "prod-4",
    name: "TheraCurve™ Orthopedic Cervical Contour Pillow",
    slug: "theracurve-orthopedic-pillow",
    short_description: "Cooling gel memory foam pillow for optimal spinal alignment during sleep.",
    base_price: 1899,
    compare_at_price: 3499,
    discount_percentage: 45,
    primary_image: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=600&q=80",
    secondary_image: null,
    category_id: "ergonomic-pillows",
    category_name: "Ergonomic Pillows",
    category_slug: "ergonomic-pillows",
    stock_quantity: 26,
    is_in_stock: true,
    is_featured: true,
    sales_count: 4120,
    avg_rating: 4.9,
    review_count: 910,
    tags: ["pillow", "sleep", "cervical"],
    has_variants: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 18).toISOString(),
  },
  {
    id: "prod-5",
    name: "PosturePro™ Clavicle Support & Posture Corrector",
    slug: "posturepro-posture-corrector",
    short_description: "Breathable, adjustable upper back brace for slouch prevention.",
    base_price: 999,
    compare_at_price: 1999,
    discount_percentage: 50,
    primary_image: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=600&q=80",
    secondary_image: null,
    category_id: "posture-correctors",
    category_name: "Posture Correctors",
    category_slug: "posture-correctors",
    stock_quantity: 55,
    is_in_stock: true,
    is_featured: true,
    sales_count: 3890,
    avg_rating: 4.7,
    review_count: 520,
    tags: ["posture", "brace"],
    has_variants: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 20).toISOString(),
  },
  {
    id: "prod-6",
    name: "ThermaRoll™ Heated Vibrating Neck Roller",
    slug: "thermaroll-heated-neck-roller",
    short_description: "Infrared heat combined with dual rotating acupressure rollers.",
    base_price: 1699,
    compare_at_price: 2999,
    discount_percentage: 43,
    primary_image: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=600&q=80",
    secondary_image: null,
    category_id: "massage-tools",
    category_name: "Massage & Recovery",
    category_slug: "massage-tools",
    stock_quantity: 14,
    is_in_stock: true,
    is_featured: true,
    sales_count: 1450,
    avg_rating: 4.8,
    review_count: 340,
    tags: ["heated", "roller", "massage"],
    has_variants: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 22).toISOString(),
  },
  {
    id: "prod-7",
    name: "UltraPulse™ Micro-Current EMS Neck Massager",
    slug: "ultrapulse-ems-neck-massager",
    short_description: "Gentle electrical muscle stimulation with constant 42°C heating.",
    base_price: 2199,
    compare_at_price: 3999,
    discount_percentage: 45,
    primary_image: "https://images.unsplash.com/photo-1519823551278-64ac92734fb1?w=600&q=80",
    secondary_image: null,
    category_id: "massage-tools",
    category_name: "Massage & Recovery",
    category_slug: "massage-tools",
    stock_quantity: 25,
    is_in_stock: true,
    is_featured: false,
    sales_count: 340,
    avg_rating: 4.9,
    review_count: 84,
    tags: ["new", "ems", "microcurrent"],
    has_variants: false,
    created_at: new Date().toISOString(),
  },
  {
    id: "prod-8",
    name: "ThermaHeat™ Infrared Lumbar Decompression Belt",
    slug: "thermaheat-infrared-lumbar-belt",
    short_description: "Pneumatic air column expansion paired with far-infrared soothing therapy.",
    base_price: 1799,
    compare_at_price: 3299,
    discount_percentage: 45,
    primary_image: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=600&q=80",
    secondary_image: null,
    category_id: "lumbar-support",
    category_name: "Lumbar Support",
    category_slug: "lumbar-support",
    stock_quantity: 30,
    is_in_stock: true,
    is_featured: false,
    sales_count: 220,
    avg_rating: 4.8,
    review_count: 62,
    tags: ["new", "infrared", "lumbar"],
    has_variants: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
  },
];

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
  const { data, isLoading, isError, refetch } = useProducts(
    filters,
    page,
    sort,
    DEFAULT_ITEMS_PER_PAGE
  );

  useEffect(() => {
    if (isError) {
      toast.error("Failed to load products. Please try again.");
    }
  }, [isError]);

  const products = data?.products && data.products.length > 0
    ? data.products
    : isLoading || (data && data.totalCount === 0)
    ? (data?.products || [])
    : FALLBACK_ALL_PRODUCTS;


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
        title="All Products"
        description="Browse our complete range of physician-recommended cervical traction devices, posture correctors, memory foam pillows, and deep tissue recovery tools."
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
                <div className="inline-flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-primary)]/15 text-[var(--color-primary-dark)] shadow-2xs">
                  <Package className="h-5 w-5" />
                </div>
                <h1 className="font-heading text-2xl sm:text-3xl md:text-4xl font-extrabold text-[var(--color-text-primary)] tracking-tight leading-tight">
                  All Orthopedic Products
                </h1>
              </div>
              <p className="mt-1 text-sm sm:text-base text-slate-600 max-w-2xl font-normal">
                Physician-engineered cervical decompression, posture correction, and spinal recovery essentials.
              </p>
            </div>
            <div className="text-xs font-semibold text-[var(--color-text-secondary)]">
              Showing {totalCount} {totalCount === 1 ? "Product" : "Products"}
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
              isLoading={isLoading}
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
