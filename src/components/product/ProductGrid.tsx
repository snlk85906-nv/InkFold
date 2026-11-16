import React from "react";
import { PackageX, RotateCcw } from "lucide-react";
import { ProductCard, ProductCardSkeleton } from "./ProductCard";
import { EmptyState, type EmptyStateAction } from "@/components/common/EmptyState";
import { cn } from "@/lib/utils";
import type { ProductListItem } from "@/types/product";

export interface ProductGridProps {
  products?: ProductListItem[];
  isLoading?: boolean;
  skeletonCount?: number;
  columns?: 2 | 3 | 4;
  gap?: "default" | "compact";
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode | EmptyStateAction;
  className?: string;
}

export const ProductGrid: React.FC<ProductGridProps> = ({
  products = [],
  isLoading = false,
  skeletonCount = 8,
  columns = 4,
  gap = "default",
  emptyTitle = "No products found",
  emptyDescription = "There are currently no products available in this view. Try adjusting your filters or checking back later.",
  emptyAction,
  className,
}) => {
  const columnClasses = {
    2: "grid-cols-1 sm:grid-cols-2",
    3: "grid-cols-2 sm:grid-cols-2 lg:grid-cols-3",
    4: "grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4",
  };


  const gapClasses = {
    default: "gap-2.5 sm:gap-4 md:gap-6",
    compact: "gap-2 sm:gap-3 md:gap-4",
  };

  if (isLoading) {
    return (
      <div
        className={cn(
          "grid w-full",
          columnClasses[columns],
          gapClasses[gap],
          className
        )}
      >
        {Array.from({ length: skeletonCount }).map((_, idx) => (
          <ProductCardSkeleton key={idx} />
        ))}
      </div>
    );
  }

  if (!products || products.length === 0) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-8 sm:p-12 text-center my-4 w-full">
        <EmptyState
          icon={PackageX}
          title={emptyTitle}
          description={emptyDescription}
          action={
            emptyAction || {
              label: "Explore All Products",
              href: "/products",
              variant: "primary",
            }
          }
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "grid w-full",
        columnClasses[columns],
        gapClasses[gap],
        className
      )}
    >
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
};

export default ProductGrid;
