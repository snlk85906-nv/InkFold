import React, { useState, useEffect, useCallback } from "react";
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

  const activeImage = imageList[activeIndex] || imageList[0];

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
    <div className={cn("flex flex-col gap-3 sm:gap-4 select-none", className)}>
      {/* ─── MAIN HERO IMAGE CONTAINER ─────────────────────────────── */}
      <div className="relative aspect-square md:aspect-[4/5] w-full overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-slate-100/70 shadow-xs group">
        <ImageWithFallback
          src={activeImage}
          alt={`${productName} — Image ${activeIndex + 1}`}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 cursor-zoom-in"
          containerClassName="h-full w-full"
          loading="eager"
        />

        {/* Click Overlay to trigger Zoom */}
        <button
          type="button"
          onClick={() => setIsZoomOpen(true)}
          aria-label="Enlarge image"
          className="absolute inset-0 h-full w-full opacity-0 focus:opacity-100 focus:outline-none"
        />

        {/* Overlay Badges (Top-Left) */}
        <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5 pointer-events-none">
          {discountPercentage > 0 && (
            <span className="inline-flex items-center rounded-lg bg-gradient-to-r from-red-600 to-rose-600 px-2.5 py-1 text-xs font-extrabold uppercase tracking-wide text-white shadow-xs">
              -{discountPercentage}% OFF
            </span>
          )}
          {isBestSeller && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-white shadow-xs">
              <Flame className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
              <span>Best Seller</span>
            </span>
          )}
        </div>

        {/* Zoom Trigger Icon (Top-Right) */}
        <button
          type="button"
          onClick={() => setIsZoomOpen(true)}
          aria-label="Enlarge product image"
          className="absolute top-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-700 backdrop-blur-xs shadow-md transition-all hover:bg-white hover:scale-110 active:scale-95"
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
              className="absolute left-3 top-1/2 -translate-y-1/2 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-slate-800 backdrop-blur-xs shadow-md opacity-0 group-hover:opacity-100 transition-all hover:bg-white hover:scale-110 active:scale-95"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next image"
              className="absolute right-3 top-1/2 -translate-y-1/2 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-slate-800 backdrop-blur-xs shadow-md opacity-0 group-hover:opacity-100 transition-all hover:bg-white hover:scale-110 active:scale-95"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}

        {/* Mobile Dot Indicators */}
        {imageList.length > 1 && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 md:hidden">
            {imageList.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setActiveIndex(i)}
                aria-label={`Go to slide ${i + 1}`}
                className={cn(
                  "h-2 rounded-full transition-all duration-300",
                  activeIndex === i ? "w-6 bg-emerald-600" : "w-2 bg-white/80 backdrop-blur-xs"
                )}
              />
            ))}
          </div>
        )}
      </div>

      {/* ─── THUMBNAIL STRIP ───────────────────────────────────────── */}
      {imageList.length > 1 && (
        <div className="flex items-center gap-2.5 overflow-x-auto pb-1 scrollbar-none">
          {imageList.map((img, idx) => {
            const isSelected = activeIndex === idx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`View thumbnail ${idx + 1}`}
                className={cn(
                  "relative aspect-square w-16 sm:w-20 shrink-0 overflow-hidden rounded-xl border-2 transition-all duration-200 focus:outline-none",
                  isSelected
                    ? "border-emerald-600 ring-2 ring-emerald-600/30 scale-105 shadow-xs"
                    : "border-slate-200 bg-slate-100/60 opacity-70 hover:opacity-100 hover:border-slate-300"
                )}
              >
                <ImageWithFallback
                  src={img}
                  alt={`${productName} thumbnail ${idx + 1}`}
                  className="h-full w-full object-cover"
                  containerClassName="h-full w-full"
                />
              </button>
            );
          })}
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
              src={activeImage}
              alt={`${productName} zoomed view`}
              className="max-h-[85vh] max-w-[85vw] object-contain rounded-2xl shadow-2xl"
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
