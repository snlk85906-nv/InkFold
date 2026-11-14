import React, { useRef } from "react";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { ProductCard, ProductCardSkeleton } from "./ProductCard";
import { useProducts } from "@/hooks/useProducts";
import { cn, isUUID } from "@/lib/utils";
import type { ProductListItem } from "@/types/product";

export interface RelatedProductsProps {
  currentProductId: string;
  categoryId?: string | null;
  categorySlug?: string | null;
  tags?: string[];
  className?: string;
}

export const RelatedProducts: React.FC<RelatedProductsProps> = ({
  currentProductId,
  categoryId,
  categorySlug,
  tags,
  className,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  // If categoryId is not a UUID, use it as categorySlug
  const resolvedCategoryId = categoryId && isUUID(categoryId) ? categoryId : undefined;
  const resolvedCategorySlug = categorySlug || (categoryId && !isUUID(categoryId) ? categoryId : undefined);

  // Fetch products in same category or matching tags
  const { data, isLoading } = useProducts(
    {
      categoryId: resolvedCategoryId,
      categorySlug: resolvedCategorySlug,
      tags: tags && tags.length > 0 ? tags.slice(0, 2) : undefined,
      limit: 8,
    },
    1,
    "best_selling",
    8
  );


  const relatedProducts: ProductListItem[] = (data?.products || []).filter(
    (p) => p.id !== currentProductId && p.slug !== currentProductId
  );

  const handleScroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const scrollAmount = window.innerWidth < 640 ? 260 : 340;
      scrollRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  if (!isLoading && relatedProducts.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Related Products"
      className={cn("py-12 sm:py-16 border-t border-slate-200/80 bg-[var(--color-bg-secondary)]/40", className)}
    >
      <Container>
        <div className="flex items-center justify-between mb-6 sm:mb-8">
          <SectionHeader
            label="Complete Your Therapy"
            title="You May Also Like"
            subtitle="Physician-recommended companion devices designed to accelerate your recovery."
            align="left"
            className="mb-0"
          />

          {/* Carousel Arrows */}
          <div className="hidden sm:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleScroll("left")}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-2xs transition-all hover:bg-[var(--color-bg-secondary)] hover:border-slate-300"
              aria-label="Scroll related products left"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => handleScroll("right")}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-2xs transition-all hover:bg-[var(--color-bg-secondary)] hover:border-slate-300"
              aria-label="Scroll related products right"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Horizontal Scrollable Row */}
        <div
          ref={scrollRef}
          className="flex gap-4 sm:gap-6 overflow-x-auto pb-4 pt-1 scrollbar-none snap-x snap-mandatory items-stretch -mx-4 px-4 sm:mx-0 sm:px-0"
        >
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="w-[250px] sm:w-[280px] md:w-[300px] shrink-0 snap-start h-full self-stretch"
                >
                  <ProductCardSkeleton />
                </div>
              ))
            : relatedProducts.map((prod) => (
                <div
                  key={prod.id}
                  className="w-[250px] sm:w-[280px] md:w-[300px] shrink-0 snap-start flex flex-col h-full self-stretch"
                >
                  <ProductCard product={prod} className="h-full" />
                </div>
              ))}
        </div>
      </Container>
    </section>
  );
};

export default RelatedProducts;
