import React, { useState, useEffect } from "react";
import {
  X,
  RotateCcw,
  SlidersHorizontal,
  Star,
  Check,
  Tag,
  IndianRupee,
  Layers,
  ChevronDown,
} from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { useCategories } from "@/hooks/useCategories";
import { cn, formatPrice } from "@/lib/utils";
import type { ProductFilterState } from "@/types/product";

export interface FilterSidebarProps {
  filters: ProductFilterState;
  onFilterChange: (filters: ProductFilterState) => void;
  onClearAll: () => void;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
  hideCategoryFilter?: boolean;
  className?: string;
  totalProducts?: number;
}

const COMMON_TAGS = [
  { id: "bestseller", label: "Best Seller" },
  { id: "new", label: "New Arrival" },
  { id: "160gsm", label: "160 GSM Bamboo" },
  { id: "dotted", label: "Dot Grid" },
  { id: "ruled", label: "Lined / Ruled" },
  { id: "pastel", label: "Pastel Palette" },
  { id: "archival", label: "Archival Ink" },
  { id: "brass", label: "Solid Brass" },
  { id: "gift-set", label: "Gift Hampers" },
  { id: "waterproof", label: "Waterproof" },
];

const RATING_OPTIONS = [
  { value: 4, label: "4.0★ & Above", stars: 4 },
  { value: 3, label: "3.0★ & Above", stars: 3 },
  { value: 2, label: "2.0★ & Above", stars: 2 },
];

const PRICE_PRESETS = [
  { label: "Under ₹99", min: 0, max: 99 },
  { label: "Under ₹199", min: 0, max: 199 },
  { label: "Under ₹499", min: 0, max: 499 },
  { label: "Above ₹500", min: 500, max: undefined },
];

type FilterSectionKey = "category" | "price" | "availability" | "rating" | "tags";

interface FilterAccordionSectionProps {
  title: string;
  icon?: React.ReactNode;
  isOpen: boolean;
  onToggle: () => void;
  hasBorder?: boolean;
  activeCount?: number;
  children: React.ReactNode;
}

const FilterAccordionSection: React.FC<FilterAccordionSectionProps> = ({
  title,
  icon,
  isOpen,
  onToggle,
  hasBorder = true,
  activeCount = 0,
  children,
}) => (
  <div className={cn(hasBorder && "pb-4 border-b border-slate-200/80")}>
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={isOpen}
      className="flex w-full items-center justify-between py-1 text-left font-heading text-xs font-bold uppercase tracking-wider text-slate-900 hover:text-[var(--color-primary-dark)] transition-colors cursor-pointer select-none"
    >
      <span className="flex items-center gap-1.5">
        <span>{title}</span>
        {!isOpen && activeCount > 0 && (
          <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--color-primary)]/15 px-1 text-[10px] font-bold text-[var(--color-primary-dark)]">
            {activeCount}
          </span>
        )}
      </span>
      <span className="flex items-center gap-1.5">
        {icon}
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 text-slate-400 transition-transform duration-200",
            isOpen && "rotate-180"
          )}
        />
      </span>
    </button>
    {isOpen && <div className="pt-3">{children}</div>}
  </div>
);

export const FilterSidebar: React.FC<FilterSidebarProps> = ({
  filters,
  onFilterChange,
  onClearAll,
  isOpenMobile = false,
  onCloseMobile,
  hideCategoryFilter = false,
  className,
  totalProducts,
}) => {
  const { data: categories = [] } = useCategories();

  // Individual collapsible state for each filter section
  const [openSections, setOpenSections] = useState<Record<FilterSectionKey, boolean>>({
    category: true,
    price: true,
    availability: true,
    rating: true,
    tags: true,
  });

  const toggleSection = (key: FilterSectionKey) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Local state for mobile Sheet before applying
  const [localFilters, setLocalFilters] = useState<ProductFilterState>(filters);

  useEffect(() => {
    setLocalFilters(filters);
  }, [filters, isOpenMobile]);

  // Price local input state
  const [minPriceInput, setMinPriceInput] = useState<string>(
    filters.minPrice ? String(filters.minPrice) : ""
  );
  const [maxPriceInput, setMaxPriceInput] = useState<string>(
    filters.maxPrice ? String(filters.maxPrice) : ""
  );

  useEffect(() => {
    setMinPriceInput(filters.minPrice ? String(filters.minPrice) : "");
    setMaxPriceInput(filters.maxPrice ? String(filters.maxPrice) : "");
  }, [filters.minPrice, filters.maxPrice]);

  // Handlers for Desktop (instant apply)
  const handleCategoryToggle = (categorySlug: string) => {
    const currentCats = filters.categories || (filters.categorySlug ? [filters.categorySlug] : []);
    const updated = currentCats.includes(categorySlug)
      ? currentCats.filter((c) => c !== categorySlug)
      : [...currentCats, categorySlug];

    onFilterChange({
      ...filters,
      categories: updated.length > 0 ? updated : undefined,
      categorySlug: updated.length === 1 ? updated[0] : undefined,
      page: 1,
    });
  };

  const handlePriceApply = () => {
    const min = minPriceInput ? Math.max(0, Number(minPriceInput)) : undefined;
    const max = maxPriceInput ? Math.max(0, Number(maxPriceInput)) : undefined;

    onFilterChange({
      ...filters,
      minPrice: min,
      maxPrice: max,
      page: 1,
    });
  };

  const handlePresetPrice = (min?: number, max?: number) => {
    setMinPriceInput(min ? String(min) : "");
    setMaxPriceInput(max ? String(max) : "");
    onFilterChange({
      ...filters,
      minPrice: min,
      maxPrice: max,
      page: 1,
    });
  };

  const handleRatingChange = (rating: number) => {
    const nextRating = filters.minRating === rating ? undefined : rating;
    onFilterChange({
      ...filters,
      minRating: nextRating,
      page: 1,
    });
  };

  const handleInStockToggle = (checked: boolean) => {
    onFilterChange({
      ...filters,
      inStockOnly: checked || undefined,
      page: 1,
    });
  };

  const handleOnSaleToggle = (checked: boolean) => {
    onFilterChange({
      ...filters,
      onSale: checked || undefined,
      page: 1,
    });
  };

  const handleTagToggle = (tagId: string) => {
    const currentTags = filters.tags || [];
    const updated = currentTags.includes(tagId)
      ? currentTags.filter((t) => t !== tagId)
      : [...currentTags, tagId];

    onFilterChange({
      ...filters,
      tags: updated.length > 0 ? updated : undefined,
      page: 1,
    });
  };

  // Mobile Handlers
  const handleMobileCategoryToggle = (categorySlug: string) => {
    const currentCats = localFilters.categories || (localFilters.categorySlug ? [localFilters.categorySlug] : []);
    const updated = currentCats.includes(categorySlug)
      ? currentCats.filter((c) => c !== categorySlug)
      : [...currentCats, categorySlug];

    setLocalFilters({
      ...localFilters,
      categories: updated.length > 0 ? updated : undefined,
      categorySlug: updated.length === 1 ? updated[0] : undefined,
    });
  };

  const handleMobileApply = () => {
    const min = minPriceInput ? Math.max(0, Number(minPriceInput)) : undefined;
    const max = maxPriceInput ? Math.max(0, Number(maxPriceInput)) : undefined;

    onFilterChange({
      ...localFilters,
      minPrice: min,
      maxPrice: max,
      page: 1,
    });
    onCloseMobile?.();
  };

  const selectedCategories = filters.categories || (filters.categorySlug ? [filters.categorySlug] : []);
  const mobileSelectedCategories = localFilters.categories || (localFilters.categorySlug ? [localFilters.categorySlug] : []);

  // Filter content renderer
  const renderFilterSections = (isMobile = false) => {
    const activeCats = isMobile ? mobileSelectedCategories : selectedCategories;
    const activeState = isMobile ? localFilters : filters;

    return (
      <div className="space-y-4 text-slate-800">
        {/* 1. Category Multi-select */}
        {!hideCategoryFilter && categories.length > 0 && (
          <FilterAccordionSection
            title="Category"
            icon={<Layers className="h-3.5 w-3.5 text-slate-400" />}
            isOpen={openSections.category}
            onToggle={() => toggleSection("category")}
            activeCount={activeCats.length}
          >
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {categories.map((cat) => {
                const isSelected = activeCats.includes(cat.slug);
                return (
                  <div
                    key={cat.id}
                    onClick={() =>
                      isMobile
                        ? handleMobileCategoryToggle(cat.slug)
                        : handleCategoryToggle(cat.slug)
                    }
                    className="flex items-center justify-between py-1 text-xs cursor-pointer select-none group"
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={cn(
                          "w-4 h-4 rounded-md border flex items-center justify-center transition-colors",
                          isSelected
                            ? "bg-[var(--color-primary)] border-[var(--color-primary)] text-white"
                            : "border-slate-300 bg-white group-hover:border-[var(--color-primary)]"
                        )}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                      <span
                        className={cn(
                          "transition-colors",
                          isSelected
                            ? "font-bold text-[var(--color-primary-dark)]"
                            : "text-slate-700 group-hover:text-[var(--color-text-primary)]"
                        )}
                      >
                        {cat.name}
                      </span>
                    </div>
                    {cat.product_count !== undefined && (
                      <span className="text-[11px] text-slate-400 font-medium">
                        ({cat.product_count})
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </FilterAccordionSection>
        )}

        {/* 2. Price Range */}
        <FilterAccordionSection
          title="Price Range (₹)"
          icon={<IndianRupee className="h-3.5 w-3.5 text-slate-400" />}
          isOpen={openSections.price}
          onToggle={() => toggleSection("price")}
          activeCount={
            activeState.minPrice !== undefined || activeState.maxPrice !== undefined ? 1 : 0
          }
        >
          {/* Preset Buttons */}
          <div className="grid grid-cols-2 gap-1.5">
            {PRICE_PRESETS.map((preset, idx) => {
              const isSelected =
                activeState.minPrice === preset.min &&
                activeState.maxPrice === preset.max;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handlePresetPrice(preset.min, preset.max)}
                  className={cn(
                    "rounded-lg px-2 py-1.5 text-[11px] font-semibold border transition-all text-center",
                    isSelected
                      ? "bg-[var(--color-primary)]/10 border-[var(--color-primary)] text-[var(--color-primary-dark)] font-bold"
                      : "bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-[var(--color-bg-secondary)]"
                  )}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Min / Max Inputs */}
          <div className="flex items-center gap-2 pt-3">
            <div className="relative flex-1">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-[var(--color-text-muted)]">₹</span>
              <input
                type="number"
                placeholder="Min"
                value={minPriceInput}
                onChange={(e) => setMinPriceInput(e.target.value)}
                onBlur={!isMobile ? handlePriceApply : undefined}
                className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-6 pr-2 text-xs text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)]"
              />
            </div>
            <span className="text-[var(--color-text-muted)] text-xs">-</span>
            <div className="relative flex-1">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-[var(--color-text-muted)]">₹</span>
              <input
                type="number"
                placeholder="Max"
                value={maxPriceInput}
                onChange={(e) => setMaxPriceInput(e.target.value)}
                onBlur={!isMobile ? handlePriceApply : undefined}
                className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-6 pr-2 text-xs text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)]"
              />
            </div>
            {!isMobile && (
              <button
                type="button"
                onClick={handlePriceApply}
                className="rounded-lg bg-[var(--color-bg-dark)] px-2.5 py-1.5 text-xs font-bold text-white hover:bg-[var(--color-primary)] transition-colors"
              >
                Go
              </button>
            )}
          </div>
        </FilterAccordionSection>

        {/* 3. Availability & On Sale Toggles */}
        <FilterAccordionSection
          title="Availability & Deals"
          isOpen={openSections.availability}
          onToggle={() => toggleSection("availability")}
          activeCount={(activeState.inStockOnly ? 1 : 0) + (activeState.onSale ? 1 : 0)}
        >
          <div className="space-y-2.5">
            <label className="flex items-center gap-2.5 cursor-pointer text-xs select-none">
              <Checkbox
                checked={Boolean(activeState.inStockOnly)}
                onChange={(e) =>
                  isMobile
                    ? setLocalFilters({ ...localFilters, inStockOnly: e.target.checked || undefined })
                    : handleInStockToggle(e.target.checked)
                }
              />
              <span className="text-slate-700 font-medium">In Stock Only</span>
            </label>

            <label className="flex items-center gap-2.5 cursor-pointer text-xs select-none">
              <Checkbox
                checked={Boolean(activeState.onSale)}
                onChange={(e) =>
                  isMobile
                    ? setLocalFilters({ ...localFilters, onSale: e.target.checked || undefined })
                    : handleOnSaleToggle(e.target.checked)
                }
              />
              <span className="text-slate-700 font-medium">On Sale / Discounted</span>
            </label>
          </div>
        </FilterAccordionSection>

        {/* 4. Customer Rating */}
        <FilterAccordionSection
          title="Customer Rating"
          icon={<Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400" />}
          isOpen={openSections.rating}
          onToggle={() => toggleSection("rating")}
          activeCount={activeState.minRating !== undefined ? 1 : 0}
        >
          <div className="space-y-2">
            {RATING_OPTIONS.map((opt) => {
              const isSelected = activeState.minRating === opt.value;
              return (
                <div
                  key={opt.value}
                  onClick={() =>
                    isMobile
                      ? setLocalFilters({
                          ...localFilters,
                          minRating: isSelected ? undefined : opt.value,
                        })
                      : handleRatingChange(opt.value)
                  }
                  className="flex items-center gap-2 py-1 text-xs cursor-pointer select-none group"
                >
                  <div
                    className={cn(
                      "w-4 h-4 rounded-full border flex items-center justify-center transition-colors",
                      isSelected
                        ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white"
                        : "border-slate-300 bg-white group-hover:border-[var(--color-primary)]"
                    )}
                  >
                    {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </div>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={cn(
                          "h-3.5 w-3.5",
                          i < opt.stars
                            ? "fill-amber-400 text-amber-400"
                            : "text-slate-200 fill-slate-200"
                        )}
                      />
                    ))}
                  </div>
                  <span
                    className={cn(
                      "text-xs font-medium ml-1",
                      isSelected ? "font-bold text-[var(--color-text-primary)]" : "text-slate-600"
                    )}
                  >
                    & Up
                  </span>
                </div>
              );
            })}
          </div>
        </FilterAccordionSection>

        {/* 5. Tags Multi-select */}
        <FilterAccordionSection
          title="Popular Tags"
          icon={<Tag className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />}
          isOpen={openSections.tags}
          onToggle={() => toggleSection("tags")}
          hasBorder={false}
          activeCount={activeState.tags?.length || 0}
        >
          <div className="flex flex-wrap gap-1.5">
            {COMMON_TAGS.map((tag) => {
              const isSelected = (activeState.tags || []).includes(tag.id);
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() =>
                    isMobile
                      ? setLocalFilters({
                          ...localFilters,
                          tags: isSelected
                            ? (localFilters.tags || []).filter((t) => t !== tag.id)
                            : [...(localFilters.tags || []), tag.id],
                        })
                      : handleTagToggle(tag.id)
                  }
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-[11px] font-medium transition-all select-none",
                    isSelected
                      ? "bg-[var(--color-primary)] text-white font-bold shadow-2xs"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200/80"
                  )}
                >
                  {tag.label}
                </button>
              );
            })}
          </div>
        </FilterAccordionSection>
      </div>
    );
  };

  return (
    <>
      {/* ─── DESKTOP FILTER SIDEBAR ────────────────────────────────── */}
      <aside
        className={cn(
          "hidden lg:block w-[260px] shrink-0 sticky top-24 self-start rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs",
          className
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[var(--color-primary)]" />
            <h3 className="font-heading text-sm font-bold text-[var(--color-text-primary)] tracking-tight">
              Filters
            </h3>
          </div>

          {(selectedCategories.length > 0 ||
            filters.minPrice !== undefined ||
            filters.maxPrice !== undefined ||
            filters.minRating !== undefined ||
            filters.inStockOnly ||
            filters.onSale ||
            (filters.tags && filters.tags.length > 0)) && (
            <button
              type="button"
              onClick={onClearAll}
              className="text-xs font-semibold text-red-600 hover:text-red-700 transition-colors flex items-center gap-1"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Filter Accordion/Sections */}
        {renderFilterSections(false)}
      </aside>

      {/* ─── MOBILE FILTER SHEET ───────────────────────────────────── */}
      <Sheet
        isOpen={isOpenMobile}
        onClose={onCloseMobile || (() => {})}
        side="left"
        size="md"
        title={
          <div className="flex items-center justify-between w-full pr-8">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-[var(--color-primary)]" />
              <span className="font-heading text-base font-bold text-[var(--color-text-primary)]">
                Filter Products
              </span>
            </div>
            {totalProducts !== undefined && (
              <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
                {totalProducts} Items
              </span>
            )}
          </div>
        }
        footer={
          <div className="flex items-center gap-3 w-full pt-2">
            <button
              type="button"
              onClick={() => {
                onClearAll();
                setLocalFilters({});
                setMinPriceInput("");
                setMaxPriceInput("");
                onCloseMobile?.();
              }}
              className="flex-1 rounded-[var(--radius-button)] border border-slate-200 bg-white py-3 text-xs font-bold text-slate-700 hover:bg-[var(--color-bg-secondary)]"
            >
              Clear All
            </button>
            <button
              type="button"
              onClick={handleMobileApply}
              className="flex-1 rounded-[var(--radius-button)] bg-[var(--color-primary)] py-3 text-xs font-bold text-white shadow-md hover:bg-[var(--color-primary-hover)]"
            >
              Apply Filters
            </button>
          </div>
        }
      >
        <div className="py-2 overflow-y-auto">{renderFilterSections(true)}</div>
      </Sheet>
    </>
  );
};

// ============================================================================
// ACTIVE FILTER CHIPS ROW COMPONENT
// ============================================================================

export interface FilterChipsProps {
  filters: ProductFilterState;
  onRemoveCategory: (slug: string) => void;
  onRemovePrice: () => void;
  onRemoveRating: () => void;
  onRemoveInStock: () => void;
  onRemoveOnSale: () => void;
  onRemoveTag: (tag: string) => void;
  onRemoveSearch: () => void;
  onClearAll: () => void;
  className?: string;
}

export const FilterChips: React.FC<FilterChipsProps> = ({
  filters,
  onRemoveCategory,
  onRemovePrice,
  onRemoveRating,
  onRemoveInStock,
  onRemoveOnSale,
  onRemoveTag,
  onRemoveSearch,
  onClearAll,
  className,
}) => {
  const selectedCategories = filters.categories || (filters.categorySlug ? [filters.categorySlug] : []);
  const hasPrice = filters.minPrice !== undefined || filters.maxPrice !== undefined;
  const hasRating = filters.minRating !== undefined;
  const hasInStock = Boolean(filters.inStockOnly);
  const hasOnSale = Boolean(filters.onSale);
  const hasTags = Boolean(filters.tags && filters.tags.length > 0);
  const hasSearch = Boolean(filters.search && filters.search.trim());

  const hasAnyFilter =
    selectedCategories.length > 0 ||
    hasPrice ||
    hasRating ||
    hasInStock ||
    hasOnSale ||
    hasTags ||
    hasSearch;

  if (!hasAnyFilter) return null;

  return (
    <div className={cn("flex flex-wrap items-center gap-2 mb-6", className)}>
      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mr-1">
        Active Filters:
      </span>

      {/* Search Query Chip */}
      {hasSearch && (
        <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-badge)] bg-[var(--color-bg-dark)] px-3 py-1 text-xs font-semibold text-white shadow-2xs">
          <span>Search: "{filters.search}"</span>
          <button
            type="button"
            onClick={onRemoveSearch}
            className="hover:opacity-75 focus:outline-none"
            aria-label="Remove search filter"
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      )}

      {/* Categories Chips */}
      {selectedCategories.map((catSlug) => (
        <span
          key={catSlug}
          className="inline-flex items-center gap-1.5 rounded-[var(--radius-badge)] bg-[var(--color-primary)]/10 border border-[var(--color-primary)]/20 px-3 py-1 text-xs font-bold text-[var(--color-primary-dark)] shadow-2xs"
        >
          <span className="capitalize">{catSlug.replace(/-/g, " ")}</span>
          <button
            type="button"
            onClick={() => onRemoveCategory(catSlug)}
            className="hover:text-[var(--color-primary)] focus:outline-none"
            aria-label={`Remove ${catSlug} category`}
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      ))}

      {/* Price Range Chip */}
      {hasPrice && (
        <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-badge)] bg-slate-100 border border-slate-200 px-3 py-1 text-xs font-bold text-slate-800 shadow-2xs">
          <span>
            {filters.minPrice ? formatPrice(filters.minPrice) : "₹0"} -{" "}
            {filters.maxPrice ? formatPrice(filters.maxPrice) : "Above"}
          </span>
          <button
            type="button"
            onClick={onRemovePrice}
            className="hover:text-slate-950 focus:outline-none"
            aria-label="Remove price filter"
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      )}

      {/* Rating Chip */}
      {hasRating && (
        <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-badge)] bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-bold text-[var(--color-accent)] shadow-2xs">
          <span>{filters.minRating}★ & Above</span>
          <button
            type="button"
            onClick={onRemoveRating}
            className="hover:text-amber-950 focus:outline-none"
            aria-label="Remove rating filter"
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      )}

      {/* In Stock Chip */}
      {hasInStock && (
        <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-badge)] bg-teal-50 border border-teal-200 px-3 py-1 text-xs font-bold text-teal-800 shadow-2xs">
          <span>In Stock Only</span>
          <button
            type="button"
            onClick={onRemoveInStock}
            className="hover:text-teal-950 focus:outline-none"
            aria-label="Remove in stock filter"
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      )}

      {/* On Sale Chip */}
      {hasOnSale && (
        <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-badge)] bg-red-50 border border-red-200 px-3 py-1 text-xs font-bold text-red-800 shadow-2xs">
          <span>On Sale</span>
          <button
            type="button"
            onClick={onRemoveOnSale}
            className="hover:text-red-950 focus:outline-none"
            aria-label="Remove on sale filter"
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      )}

      {/* Tags Chips */}
      {filters.tags?.map((tag) => (
        <span
          key={tag}
          className="inline-flex items-center gap-1.5 rounded-[var(--radius-badge)] bg-indigo-50 border border-indigo-200 px-3 py-1 text-xs font-bold text-indigo-800 shadow-2xs"
        >
          <span className="capitalize">{tag.replace(/-/g, " ")}</span>
          <button
            type="button"
            onClick={() => onRemoveTag(tag)}
            className="hover:text-indigo-950 focus:outline-none"
            aria-label={`Remove tag ${tag}`}
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      ))}

      {/* Clear All Button */}
      <button
        type="button"
        onClick={onClearAll}
        className="text-xs font-bold text-red-600 hover:text-red-700 transition-colors ml-1 underline cursor-pointer"
      >
        Clear All
      </button>
    </div>
  );
};

export default FilterSidebar;
