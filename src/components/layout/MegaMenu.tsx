import React, { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Sparkles, Layers, ArrowRight, Loader2 } from "lucide-react";
import { useCategoryTree } from "@/hooks/useCategories";
import { ImageWithFallback } from "@/components/common/ImageWithFallback";
import { DEFAULT_CATEGORIES } from "@/config/constants";
import { cn } from "@/lib/utils";

interface MegaMenuProps {
  isOpen: boolean;
  onClose: () => void;
  className?: string;
}

export const MegaMenu: React.FC<MegaMenuProps> = ({ isOpen, onClose, className }) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const { categoriesTree, isLoading } = useCategoryTree();

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Use live categories if available; fallback to preview categories if empty (Tier 2 fallback)
  const displayCategories = categoriesTree.length > 0 ? categoriesTree : (DEFAULT_CATEGORIES as any);

  return (
    <div
      ref={menuRef}
      role="region"
      aria-label="Category Navigation Mega Menu"
      className={cn(
        "absolute left-1/2 top-full -translate-x-1/2 mt-1.5 w-[860px] max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200/80 bg-white/98 backdrop-blur-xl shadow-2xl shadow-slate-900/10 z-50 overflow-hidden",
        "before:absolute before:-top-3 before:left-0 before:right-0 before:h-3 before:content-['']",
        "animate-megamenu-enter",
        className
      )}
    >
      {/* Top Header Bar */}
      <div className="flex items-center justify-between border-b border-slate-100 bg-[var(--color-bg-secondary)]/70 px-6 py-3">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">
          <Layers className="h-3.5 w-3.5 text-[var(--color-primary)]" />
          <span>Shop by Medical & Wellness Category</span>
        </div>
        <Link
          to="/products"
          onClick={onClose}
          className="group inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)] hover:text-[var(--color-primary-dark)] transition"
        >
          <span>View All Products</span>
          <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>

      {/* Categories 2-Column Grid */}
      <div className="p-6">
        {isLoading && categoriesTree.length === 0 ? (
          <div className="flex h-48 items-center justify-center gap-2 text-sm text-[var(--color-text-muted)]">
            <Loader2 className="h-5 w-5 animate-spin text-[var(--color-primary)]" />
            <span>Loading categories...</span>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {displayCategories.map((category: any) => (
              <div
                key={category.id}
                className="group relative flex gap-4 rounded-[var(--radius-card)] border border-transparent p-3 transition-all duration-200 hover:border-slate-200/70 hover:bg-[var(--color-bg-secondary)]/90 hover:shadow-xs"
              >
                {/* Category Thumbnail Image */}
                <Link
                  to={`/category/${category.slug}`}
                  onClick={onClose}
                  className="relative h-20 w-20 shrink-0 overflow-hidden rounded-[var(--radius-button)] bg-[var(--color-bg-secondary)] shadow-inner"
                >
                  <ImageWithFallback
                    src={category.image_url || undefined}
                    alt={category.name}
                    aspectRatio="square"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[var(--color-bg-dark)]/40 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                </Link>

                {/* Category Details & Sub-Links */}
                <div className="flex flex-1 flex-col justify-between min-w-0">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        to={`/category/${category.slug}`}
                        onClick={onClose}
                        className="font-heading text-sm font-bold text-[var(--color-text-primary)] transition hover:text-[var(--color-primary)] truncate"
                      >
                        {category.name}
                      </Link>
                      {category.product_count !== undefined && category.product_count > 0 && (
                        <span className="shrink-0 rounded-[var(--radius-badge)] bg-[var(--color-bg-tertiary)] px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          {category.product_count}
                        </span>
                      )}
                    </div>

                    {category.description && (
                      <p className="mt-0.5 text-xs text-[var(--color-text-secondary)] line-clamp-1 leading-relaxed">
                        {category.description}
                      </p>
                    )}
                  </div>

                  {/* Sub-Category Links */}
                  {category.children && category.children.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-x-2.5 gap-y-1 text-xs text-slate-600">
                      {category.children.slice(0, 3).map((child: any) => (
                        <Link
                          key={child.id}
                          to={`/category/${child.slug}`}
                          onClick={onClose}
                          className="hover:text-[var(--color-primary)] transition flex items-center gap-0.5 text-[11px] font-medium"
                        >
                          <ChevronRight className="h-2.5 w-2.5 text-[var(--color-text-muted)]" />
                          <span>{child.name}</span>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <Link
                      to={`/category/${category.slug}`}
                      onClick={onClose}
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--color-primary)] hover:text-[var(--color-primary-dark)]"
                    >
                      <span>Explore items</span>
                      <ChevronRight className="h-3 w-3" />
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Featured Banner at Bottom */}
      <div className="border-t border-slate-100 bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-primary-dark)] px-6 py-3 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <Sparkles className="h-4 w-4 text-[var(--color-accent)] animate-pulse" />
            <span>Discover our newest spine & orthopedic innovations with clinical 30-day trials.</span>
          </div>
          <Link
            to="/products?sort=newest"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-[var(--radius-badge)] bg-white/15 px-3 py-1 text-xs font-bold text-white backdrop-blur-xs transition hover:bg-white hover:text-[var(--color-primary-dark)]"
          >
            <span>New Arrivals</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default MegaMenu;
