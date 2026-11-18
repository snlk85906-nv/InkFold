import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
  Flame,
  Sparkles,
} from "lucide-react";
import { ImageWithFallback } from "@/components/common/ImageWithFallback";
import { cn } from "@/lib/utils";

export interface ProductGalleryProps {
  images: string[];
  productName: string;
  discountPercentage?: number;
  isBestSeller?: boolean;
  className?: string;
}

export const ProductGallery: React.FC<ProductGalleryProps> = ({
  images = [],
  productName,
  discountPercentage = 0,
  isBestSeller = false,
  className,
}) => {
  const imageList = images.length > 0 ? images : ["/placeholder-product.webp"];
  const [activeIndex, setActiveIndex] = useState(0);
  const [isZoomOpen, setIsZoomOpen] = useState(false);

  // Thumbnail Carousel Scrolling & Refs
  const thumbnailContainerRef = useRef<HTMLDivElement>(null);
  const thumbnailItemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const activeImage = imageList[activeIndex] || imageList[0];

  const updateScrollState = useCallback(() => {
    const el = thumbnailContainerRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 6);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 6);
  }, []);

  useEffect(() => {
    updateScrollState();
    const el = thumbnailContainerRef.current;
    if (el) {
      el.addEventListener("scroll", updateScrollState, { passive: true });
    }
    window.addEventListener("resize", updateScrollState);
    return () => {
      if (el) {
        el.removeEventListener("scroll", updateScrollState);
      }
      window.removeEventListener("resize", updateScrollState);
    };
  }, [imageList, updateScrollState]);

  // Scroll active thumbnail into view smoothly whenever activeIndex changes (container-only, prevents page jumping)
  useEffect(() => {
    const container = thumbnailContainerRef.current;
    const item = thumbnailItemRefs.current[activeIndex];
    if (container && item) {
      const containerWidth = container.clientWidth;
      const itemLeft = item.offsetLeft;
      const itemWidth = item.clientWidth;
      const targetScrollLeft = itemLeft - containerWidth / 2 + itemWidth / 2;
      container.scrollTo({ left: targetScrollLeft, behavior: "smooth" });
    }
    const timer = setTimeout(updateScrollState, 300);
    return () => clearTimeout(timer);
  }, [activeIndex, updateScrollState]);

  const scrollThumbnailsLeft = (e: React.MouseEvent) => {
    e.stopPropagation();
    thumbnailContainerRef.current?.scrollBy({ left: -140, behavior: "smooth" });
  };

  const scrollThumbnailsRight = (e: React.MouseEvent) => {
    e.stopPropagation();
    thumbnailContainerRef.current?.scrollBy({ left: 140, behavior: "smooth" });
  };

  const handleNext = useCallback(
    (e?: React.MouseEvent) => {
      e?.stopPropagation();
      setActiveIndex((prev) => (prev + 1) % imageList.length);
    },
    [imageList.length]
  );

  const handlePrev = useCallback(
    (e?: React.MouseEvent) => {
      e?.stopPropagation();
      setActiveIndex((prev) => (prev - 1 + imageList.length) % imageList.length);
    },
    [imageList.length]
  );

  // Keyboard navigation for zoom modal
  useEffect(() => {
    if (!isZoomOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsZoomOpen(false);
      if (e.key === "ArrowRight") handleNext();
      if (e.key === "ArrowLeft") handlePrev();
    };

    window.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isZoomOpen, handleNext, handlePrev]);

  return (
    <div className={cn("space-y-4 select-none", className)}>
      {/* ─── MAIN HERO IMAGE CONTAINER ─────────────────────────────── */}
      <div className="relative aspect-square w-full overflow-hidden rounded-[var(--radius-card)] bg-white border border-slate-200/80 shadow-xs group">
        {/* Layered images for smooth crossfade transition */}
        {imageList.map((img, idx) => {
          const isActive = activeIndex === idx;
          return (
            <div
              key={idx}
              className={cn(
                "absolute inset-0 h-full w-full transition-all duration-500 ease-out will-change-transform will-change-opacity",
                isActive
                  ? "opacity-100 z-10 scale-100 pointer-events-auto"
                  : "opacity-0 z-0 scale-[1.02] pointer-events-none"
              )}
            >
              <ImageWithFallback
                src={img}
                alt={`${productName} — Image ${idx + 1}`}
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 cursor-zoom-in"
                containerClassName="h-full w-full"
                loading="eager"
              />
            </div>
          );
        })}

        {/* Click Overlay to trigger Zoom */}
        <button
          type="button"
          onClick={() => setIsZoomOpen(true)}
          aria-label="Enlarge image"
          className="absolute inset-0 h-full w-full z-10 opacity-0 focus:opacity-100 focus:outline-none cursor-zoom-in"
        />

        {/* Overlay Badges (Top-Left) */}
        <div className="absolute top-3 left-3 z-20 flex flex-col gap-1.5 pointer-events-none">
          {isBestSeller && (
            <span className="rounded-[var(--radius-badge)] bg-[var(--color-primary)] px-3 py-1 text-xs font-bold text-white shadow-xs animate-fade-in">
              Flagship Solution
            </span>
          )}
          {discountPercentage > 0 && (
            <span className="rounded-[var(--radius-badge)] bg-red-600 px-2.5 py-0.5 text-[11px] font-extrabold text-white shadow-xs animate-fade-in">
              -{discountPercentage}% OFF TODAY
            </span>
          )}
        </div>

        {/* Zoom Trigger Icon (Top-Right) */}
        <button
          type="button"
          onClick={() => setIsZoomOpen(true)}
          aria-label="Enlarge product image"
          className="absolute top-3 right-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-700 backdrop-blur-xs shadow-md transition-all duration-200 hover:bg-white hover:scale-110 active:scale-95 cursor-pointer"
        >
          <Maximize2 className="h-4 w-4" />
        </button>

        {/* Desktop / Tablet Hover Arrows */}
        {imageList.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous image"
              className="absolute left-3 top-1/2 -translate-y-1/2 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-slate-800 backdrop-blur-xs shadow-md opacity-0 group-hover:opacity-100 transition-all duration-200 hover:bg-white hover:scale-110 active:scale-95 cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next image"
              className="absolute right-3 top-1/2 -translate-y-1/2 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-slate-800 backdrop-blur-xs shadow-md opacity-0 group-hover:opacity-100 transition-all duration-200 hover:bg-white hover:scale-110 active:scale-95 cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}

        {/* Mobile Dot Indicators */}
        {imageList.length > 1 && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 md:hidden">
            {imageList.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setActiveIndex(i)}
                aria-label={`Go to slide ${i + 1}`}
                className={cn(
                  "h-2 rounded-full transition-all duration-300 ease-out",
                  activeIndex === i ? "w-6 bg-[var(--color-primary)]" : "w-2 bg-white/80 backdrop-blur-xs"
                )}
              />
            ))}
          </div>
        )}
      </div>

      {/* ─── THUMBNAIL STRIP (Single Row with Left/Right Movement) ─── */}
      {imageList.length > 1 && (
        <div className="relative group/thumbs flex items-center">
          {/* Left Arrow Button */}
          <button
            type="button"
            onClick={scrollThumbnailsLeft}
            disabled={!canScrollLeft}
            aria-label="Scroll thumbnails left"
            className={cn(
              "absolute -left-2 sm:-left-3.5 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate-700 border border-slate-200/90 shadow-md backdrop-blur-xs transition-all duration-200 cursor-pointer",
              canScrollLeft
                ? "opacity-100 hover:bg-[var(--color-bg-secondary)] hover:scale-110 active:scale-95 text-slate-900"
                : "opacity-0 pointer-events-none"
            )}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          {/* Single Row Horizontal Track */}
          <div
            ref={thumbnailContainerRef}
            className="flex items-center gap-2.5 overflow-x-auto scrollbar-none scroll-smooth py-1 px-1 w-full flex-nowrap"
          >
            {imageList.map((img, idx) => {
              const isSelected = activeIndex === idx;
              return (
                <button
                  key={idx}
                  ref={(el) => {
                    thumbnailItemRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`View thumbnail ${idx + 1}`}
                  className={cn(
                    "relative h-18 w-18 sm:h-20 sm:w-20 shrink-0 aspect-square overflow-hidden rounded-[var(--radius-button)] border-2 transition-all duration-300 ease-out cursor-pointer",
                    isSelected
                      ? "border-[var(--color-primary)] shadow-sm ring-2 ring-[var(--color-primary)]/25 scale-[1.03] opacity-100"
                      : "border-slate-200 opacity-60 hover:opacity-100 hover:border-slate-300 hover:scale-[1.01]"
                  )}
                >
                  <ImageWithFallback
                    src={img}
                    alt={`${productName} thumbnail ${idx + 1}`}
                    className="h-full w-full object-cover"
                    containerClassName="h-full w-full"
                    loading="eager"
                  />
                </button>
              );
            })}
          </div>

          {/* Right Arrow Button */}
          <button
            type="button"
            onClick={scrollThumbnailsRight}
            disabled={!canScrollRight}
            aria-label="Scroll thumbnails right"
            className={cn(
              "absolute -right-2 sm:-right-3.5 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate-700 border border-slate-200/90 shadow-md backdrop-blur-xs transition-all duration-200 cursor-pointer",
              canScrollRight
                ? "opacity-100 hover:bg-[var(--color-bg-secondary)] hover:scale-110 active:scale-95 text-slate-900"
                : "opacity-0 pointer-events-none"
            )}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ─── FULLSCREEN ZOOM MODAL ─────────────────────────────────── */}
      {isZoomOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-4 sm:p-8 animate-fade-in"
          onClick={() => setIsZoomOpen(false)}
        >
          {/* Close Button */}
          <button
            type="button"
            onClick={() => setIsZoomOpen(false)}
            aria-label="Close zoom modal"
            className="absolute top-4 right-4 z-50 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md transition-colors hover:bg-white/20 hover:scale-105 active:scale-95 cursor-pointer"
          >
            <X className="h-6 w-6" />
          </button>

          {/* Previous Arrow */}
          {imageList.length > 1 && (
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous image"
              className="absolute left-4 top-1/2 -translate-y-1/2 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md transition-colors hover:bg-white/20 hover:scale-105 active:scale-95"
            >
              <ChevronLeft className="h-7 w-7" />
            </button>
          )}

          {/* Modal Active Image */}
          <div
            className="relative max-h-[85vh] max-w-[85vw] overflow-hidden rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              key={activeIndex}
              src={activeImage}
              alt={`${productName} zoomed view`}
              className="max-h-[85vh] max-w-[85vw] object-contain rounded-2xl shadow-2xl transition-all duration-300 animate-fade-in"
            />
          </div>

          {/* Next Arrow */}
          {imageList.length > 1 && (
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next image"
              className="absolute right-4 top-1/2 -translate-y-1/2 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md transition-colors hover:bg-white/20 hover:scale-105 active:scale-95"
            >
              <ChevronRight className="h-7 w-7" />
            </button>
          )}

          {/* Zoom Counter */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-white/10 px-4 py-1 text-xs font-semibold text-white backdrop-blur-md">
            {activeIndex + 1} / {imageList.length}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductGallery;
