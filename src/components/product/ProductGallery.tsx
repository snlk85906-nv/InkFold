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
    <div className={cn("space-y-4 select-none", className)}>
      {/* ─── MAIN HERO IMAGE CONTAINER ─────────────────────────────── */}
      <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-white border border-slate-200/80 shadow-xs group">
        {/* Layered images for smooth crossfade transition */}
        {imageList.map((img, idx) => (
          <div
            key={idx}
            className={cn(
              "absolute inset-0 h-full w-full transition-opacity duration-300 ease-out",
              activeIndex === idx
                ? "opacity-100 z-1 pointer-events-auto"
                : "opacity-0 z-0 pointer-events-none"
            )}
          >
            <ImageWithFallback
              src={img}
              alt={`${productName} — Image ${idx + 1}`}
              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 cursor-zoom-in"
              containerClassName="h-full w-full"
              loading={idx === 0 ? "eager" : "lazy"}
            />
          </div>
        ))}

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
            <span className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white shadow-xs animate-fade-in">
              Flagship Solution
            </span>
          )}
          {discountPercentage > 0 && (
            <span className="rounded-full bg-red-600 px-2.5 py-0.5 text-[11px] font-extrabold text-white shadow-xs animate-fade-in">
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
                  activeIndex === i ? "w-6 bg-emerald-600" : "w-2 bg-white/80 backdrop-blur-xs"
                )}
              />
            ))}
          </div>
        )}
      </div>

      {/* ─── THUMBNAIL STRIP ───────────────────────────────────────── */}
      {imageList.length > 1 && (
        <div className="grid grid-cols-4 gap-2 sm:gap-3">
          {imageList.map((img, idx) => {
            const isSelected = activeIndex === idx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`View thumbnail ${idx + 1}`}
                className={cn(
                  "relative aspect-square overflow-hidden rounded-xl border-2 transition-all duration-300 ease-out cursor-pointer",
                  isSelected
                    ? "border-emerald-500 shadow-sm ring-2 ring-emerald-500/20 scale-[1.02]"
                    : "border-slate-200 opacity-70 hover:opacity-100 hover:border-slate-300 hover:scale-[1.01]"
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
