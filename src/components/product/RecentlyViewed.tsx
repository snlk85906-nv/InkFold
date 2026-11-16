import React, { useState, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, History, Trash2 } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { ProductCard } from "./ProductCard";
import { DEFAULT_STORAGE_KEYS } from "@/config/constants";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import type { ProductListItem } from "@/types/product";

export interface RecentlyViewedProps {
  currentProductId?: string;
  className?: string;
  limit?: number;
}

/**
 * Utility function to record a viewed product to localStorage (stores max 10 products).
 */
export function recordRecentlyViewed(product: {
  id: string;
  name: string;
  slug: string;
  base_price: number;
  compare_at_price?: number | null;
  primary_image: string;
  secondary_image?: string | null;
  category_name?: string | null;
  category_slug?: string | null;
  category_id?: string | null;
  stock_quantity?: number;
  is_in_stock?: boolean;
  is_featured?: boolean;
  sales_count?: number;
  avg_rating?: number;
  review_count?: number;
  tags?: string[];
  has_variants?: boolean;
  discount_percentage?: number;
  created_at?: string;
}) {
  try {
    const raw = localStorage.getItem(DEFAULT_STORAGE_KEYS.RECENTLY_VIEWED);
    const existing: ProductListItem[] = raw ? JSON.parse(raw) : [];

    // Filter out current product to move it to the front
    const filtered = existing.filter((item) => item.id !== product.id && item.slug !== product.slug);

    const formattedItem: ProductListItem = {
      id: product.id,
      name: product.name,
      slug: product.slug,
      short_description: null,
      base_price: Number(product.base_price),
      compare_at_price: product.compare_at_price ? Number(product.compare_at_price) : null,
      discount_percentage:
        product.discount_percentage ??
        (product.compare_at_price && product.compare_at_price > product.base_price
          ? Math.round(((product.compare_at_price - product.base_price) / product.compare_at_price) * 100)
          : 0),
      primary_image: product.primary_image || "/placeholder-product.webp",
      secondary_image: product.secondary_image || null,
      category_id: product.category_id || null,
      category_name: product.category_name || null,
      category_slug: product.category_slug || null,
      stock_quantity: product.stock_quantity ?? 20,
      is_in_stock: product.is_in_stock ?? true,
      is_featured: product.is_featured ?? false,
      sales_count: product.sales_count ?? 0,
      avg_rating: product.avg_rating ?? 4.9,
      review_count: product.review_count ?? 0,
      tags: product.tags ?? [],
      has_variants: product.has_variants ?? false,
      created_at: product.created_at || new Date().toISOString(),
    };

    const updated = [formattedItem, ...filtered].slice(0, 10);
    localStorage.setItem(DEFAULT_STORAGE_KEYS.RECENTLY_VIEWED, JSON.stringify(updated));
  } catch (err) {
    console.error("[RecentlyViewed] Failed to save to localStorage:", err);
  }
}

export const RecentlyViewed: React.FC<RecentlyViewedProps> = ({
  currentProductId,
  className,
  limit = 8,
}) => {
  const [viewedProducts, setViewedProducts] = useState<ProductListItem[]>([]);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(DEFAULT_STORAGE_KEYS.RECENTLY_VIEWED);
      if (!raw) return;

      const items: ProductListItem[] = JSON.parse(raw);
      // Filter out current product if provided (e.g. on PDP)
      const filtered = currentProductId
        ? items.filter((p) => p.id !== currentProductId && p.slug !== currentProductId)
        : items;

      setViewedProducts(filtered.slice(0, limit));
    } catch (err) {
      console.error("[RecentlyViewed] Failed to load from localStorage:", err);
    }
  }, [currentProductId, limit]);

  const handleClearHistory = () => {
    try {
      localStorage.removeItem(DEFAULT_STORAGE_KEYS.RECENTLY_VIEWED);
      setViewedProducts([]);
    } catch (err) {
      console.error("[RecentlyViewed] Failed to clear localStorage:", err);
    }
  };

  const handleScroll = (direction: "left" | "right") => {
    if (scrollContainerRef.current) {
      const scrollAmount = window.innerWidth < 640 ? 260 : 340;
      scrollContainerRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  // Only render if there are viewed products
  if (viewedProducts.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Recently Viewed Products"
      className={cn("py-10 sm:py-14 border-t border-slate-200/80 bg-white", className)}
    >
      <Container>
        <div className="flex items-center justify-between mb-6 sm:mb-8">
          <SectionHeader
            label="Your Browsing History"
            title="Recently Viewed"
            subtitle="Pick up where you left off and compare your favorite orthopedic products."
            align="left"
            className="mb-0"
          />

          <div className="flex items-center gap-3">
            {/* Clear button */}
            <button
              type="button"
              onClick={handleClearHistory}
              className="text-xs font-semibold text-[var(--color-text-muted)] hover:text-[var(--color-danger)] transition-colors flex items-center gap-1 cursor-pointer"
              title="Clear browsing history"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Clear History</span>
            </button>

            {/* Scroll Navigation Buttons */}
            <div className="hidden sm:flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleScroll("left")}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-2xs transition-all hover:bg-[var(--color-bg-secondary)] hover:border-slate-300"
                aria-label="Scroll recently viewed left"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleScroll("right")}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-2xs transition-all hover:bg-[var(--color-bg-secondary)] hover:border-slate-300"
                aria-label="Scroll recently viewed right"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Horizontal Scroll Row */}
        <div
          ref={scrollContainerRef}
          className="flex gap-4 sm:gap-6 overflow-x-auto pb-4 pt-1 scrollbar-none snap-x snap-mandatory items-stretch -mx-4 px-4 sm:mx-0 sm:px-0"
        >
          {viewedProducts.map((product) => (
            <div
              key={product.id}
              className="w-[240px] sm:w-[270px] md:w-[290px] shrink-0 snap-start flex flex-col h-full self-stretch"
            >
              <ProductCard product={product} className="h-full" />
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
};

export default RecentlyViewed;
