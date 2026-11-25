import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Layers } from "lucide-react";
import { ImageWithFallback } from "@/components/common/ImageWithFallback";
import { SkeletonLoader } from "@/components/ui/SkeletonLoader";
import { cn } from "@/lib/utils";
import type { CategoryWithProductCount } from "@/hooks/useCategories";

export interface CategoryCardProps {
  category:
    | CategoryWithProductCount
    | {
        id: string;
        name: string;
        slug: string;
        description?: string | null;
        image_url?: string | null;
        product_count?: number;
      };
  className?: string;
  variant?: "standard" | "compact" | "featured";
}

// Default fallback images for stationery categories
const DEFAULT_CATEGORY_IMAGES: Record<string, string> = {
  "pens-writing": "https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?w=800&q=80",
  "notebooks-journals": "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&q=80",
  "art-craft": "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=800&q=80",
  "paper-pads": "https://images.unsplash.com/photo-1586075010923-2dd4570fb338?w=800&q=80",
  "office-essentials": "https://images.unsplash.com/photo-1586075010923-2dd4570fb338?w=800&q=80",
  "school-supplies": "https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?w=800&q=80",
  "desk-organization": "https://images.unsplash.com/photo-1507842229451-7f01be44c067?w=800&q=80",
  "gift-sets": "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&q=80",
  default: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&q=80",
};

export const CategoryCard: React.FC<CategoryCardProps> = ({
  category,
  className,
  variant = "standard",
}) => {
  const imageUrl =
    category.image_url ||
    DEFAULT_CATEGORY_IMAGES[category.slug] ||
    DEFAULT_CATEGORY_IMAGES.default;

  const productCount = category.product_count ?? 0;

  return (
    <Link
      to={`/category/${category.slug}`}
      className={cn(
        "group relative flex flex-col justify-end overflow-hidden rounded-[var(--radius-card)] bg-slate-900 shadow-sm transition-all duration-500 hover:-translate-y-1.5 hover:shadow-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]",
        variant === "standard" && "aspect-[4/5] sm:aspect-[3/4] min-h-[165px] sm:min-h-[260px]",
        variant === "compact" && "aspect-square min-h-[140px] sm:min-h-[160px]",
        variant === "featured" && "aspect-[16/10] sm:aspect-[16/9] min-h-[200px] sm:min-h-[260px]",
        className
      )}
    >
      {/* Background Image Container */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <ImageWithFallback
          src={imageUrl}
          alt={category.name}
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
          containerClassName="h-full w-full"
          loading="lazy"
        />
        {/* Multilayered Gradient Overlays for High Contrast Readability */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/45 to-transparent transition-opacity duration-300 group-hover:opacity-90" />
        <div className="absolute inset-0 bg-emerald-950/20 opacity-0 transition-opacity duration-300 group-hover:opacity-100 mix-blend-multiply" />
      </div>

      {/* Top Floating Badge (Product Count / Tag) */}
      <div className="absolute top-2 left-2 sm:top-4 sm:left-4 z-10">
        <span className="inline-flex items-center gap-1 rounded-[var(--radius-badge)] bg-black/40 px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-xs font-semibold text-white/90 backdrop-blur-md border border-white/10 shadow-xs transition-colors duration-300 group-hover:bg-[var(--color-primary)]/90 group-hover:border-[var(--color-primary)]/50">
          <Layers className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-[var(--color-primary)] group-hover:text-white shrink-0" />
          <span className="truncate">{productCount} {productCount === 1 ? "Product" : "Products"}</span>
        </span>
      </div>

      {/* Bottom Category Information Content */}
      <div className="relative z-10 p-2.5 sm:p-5 flex flex-col justify-end">
        <div className="flex items-end justify-between gap-1.5 sm:gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="font-heading text-xs xs:text-sm sm:text-xl md:text-2xl font-bold tracking-tight text-white transition-colors duration-300 group-hover:text-[var(--color-primary-light)] line-clamp-2 sm:line-clamp-1 leading-snug sm:leading-tight">
              {category.name}
            </h3>
            {category.description && (
              <p className="hidden sm:block mt-1 text-xs sm:text-sm text-slate-300/80 line-clamp-1 font-normal leading-relaxed">
                {category.description}
              </p>
            )}
          </div>

          {/* Floating Action Arrow */}
          <div className="flex h-6 w-6 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm border border-white/20 transition-all duration-300 group-hover:bg-[var(--color-primary)] group-hover:scale-110 group-hover:border-[var(--color-primary)] shadow-sm">
            <ArrowRight className="h-3 w-3 sm:h-4 sm:w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
          </div>
        </div>
      </div>

      {/* Subtle Glowing Border on Hover */}
      <div className="pointer-events-none absolute inset-0 rounded-[var(--radius-card)] border border-white/10 transition-colors duration-300 group-hover:border-[var(--color-primary)]/50" />
    </Link>
  );
};

export const CategoryCardSkeleton: React.FC<{ className?: string }> = ({
  className,
}) => {
  return (
    <div
      className={cn(
        "relative aspect-[4/5] sm:aspect-[3/4] min-h-[165px] sm:min-h-[260px] rounded-[var(--radius-card)] overflow-hidden bg-slate-200/80 animate-pulse p-2.5 sm:p-4 flex flex-col justify-between",
        className
      )}
    >
      <div className="w-16 sm:w-24 h-5 sm:h-6 rounded-full bg-slate-300/70" />
      <div className="space-y-1.5 sm:space-y-2">
        <div className="w-3/4 h-4 sm:h-6 rounded-md bg-slate-300/70" />
        <div className="hidden sm:block w-1/2 h-4 rounded-md bg-slate-300/50" />
      </div>
    </div>
  );
};

export default CategoryCard;
