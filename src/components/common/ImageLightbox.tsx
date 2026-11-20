import React, { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  X,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Download,
  ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface ImageLightboxProps {
  isOpen: boolean;
  onClose: () => void;
  src?: string | null;
  alt?: string;
  title?: string;
  images?: string[];
  currentIndex?: number;
  onIndexChange?: (index: number) => void;
}

export function ImageLightbox({
  isOpen,
  onClose,
  src,
  alt,
  title,
  images,
  currentIndex = 0,
  onIndexChange,
}: ImageLightboxProps) {
  const [mounted, setMounted] = useState(false);
  const [isMagnified, setIsMagnified] = useState(false);
  const [internalIndex, setInternalIndex] = useState(currentIndex);

  const imageList = images && images.length > 0 ? images : src ? [src] : [];
  const activeIdx = onIndexChange ? currentIndex : internalIndex;
  const currentSrc = imageList[activeIdx] || src || "";

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setInternalIndex(currentIndex);
    setIsMagnified(false);
  }, [currentIndex, src, isOpen]);

  const handleNext = useCallback(
    (e?: React.MouseEvent) => {
      e?.stopPropagation();
      if (imageList.length <= 1) return;
      setIsMagnified(false);
      const nextIdx = (activeIdx + 1) % imageList.length;
      if (onIndexChange) {
        onIndexChange(nextIdx);
      } else {
        setInternalIndex(nextIdx);
      }
    },
    [activeIdx, imageList.length, onIndexChange]
  );

  const handlePrev = useCallback(
    (e?: React.MouseEvent) => {
      e?.stopPropagation();
      if (imageList.length <= 1) return;
      setIsMagnified(false);
      const prevIdx = (activeIdx - 1 + imageList.length) % imageList.length;
      if (onIndexChange) {
        onIndexChange(prevIdx);
      } else {
        setInternalIndex(prevIdx);
      }
    },
    [activeIdx, imageList.length, onIndexChange]
  );

  // Keyboard navigation & body scroll lock
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        setIsMagnified(false);
      }
      if (e.key === "ArrowRight") handleNext();
      if (e.key === "ArrowLeft") handlePrev();
    };

    window.addEventListener("keydown", handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen, handleNext, handlePrev, onClose]);

  if (!mounted || !isOpen || !currentSrc) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex flex-col justify-between bg-black/95 backdrop-blur-xl animate-fade-in select-none p-3 sm:p-6"
      onClick={() => {
        onClose();
        setIsMagnified(false);
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Fullscreen image preview"
    >
      {/* ── Top Control Bar ── */}
      <div
        className="flex items-center justify-between w-full z-20 shrink-0 mb-2"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 min-w-0 pr-4">
          <div className="min-w-0">
            {title && (
              <h3 className="text-white text-sm sm:text-base font-bold truncate max-w-[240px] sm:max-w-md">
                {title}
              </h3>
            )}
            {imageList.length > 1 && (
              <span className="text-xs text-white/70 block">
                {activeIdx + 1} of {imageList.length}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* External link button */}
          <a
            href={currentSrc}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden xs:flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 active:scale-95 transition cursor-pointer"
            title="Open original in new tab"
            aria-label="Open original image in new tab"
          >
            <ExternalLink className="h-4 w-4" />
          </a>

          {/* Zoom toggle button */}
          <button
            type="button"
            onClick={() => setIsMagnified((prev) => !prev)}
            aria-label={isMagnified ? "Zoom out" : "Zoom in"}
            className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 active:scale-95 transition cursor-pointer"
            title={isMagnified ? "Zoom Out" : "Zoom In (1.5x)"}
          >
            {isMagnified ? <ZoomOut className="h-5 w-5" /> : <ZoomIn className="h-5 w-5" />}
          </button>

          {/* Close button */}
          <button
            type="button"
            onClick={() => {
              onClose();
              setIsMagnified(false);
            }}
            aria-label="Close fullscreen preview"
            className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 active:scale-95 transition cursor-pointer"
            title="Close (Esc)"
          >
            <X className="h-5 w-5 sm:h-6 sm:w-6" />
          </button>
        </div>
      </div>

      {/* ── Center Image Viewport ── */}
      <div className="relative flex-1 flex items-center justify-center w-full min-h-0 overflow-hidden my-auto py-2">
        {/* Left Arrow */}
        {imageList.length > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handlePrev(e);
            }}
            aria-label="Previous image"
            className="absolute left-2 sm:left-4 z-30 flex h-11 w-11 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-white/20 text-white border border-white/20 backdrop-blur-md hover:bg-white hover:text-slate-900 transition-all duration-200 active:scale-95 cursor-pointer shadow-2xl"
          >
            <ChevronLeft className="h-6 w-6 sm:h-8 sm:w-8" />
          </button>
        )}

        {/* Center Image */}
        <div
          className="relative max-h-[72vh] sm:max-h-[76vh] max-w-[92vw] overflow-hidden flex items-center justify-center"
          onClick={(e) => {
            e.stopPropagation();
            setIsMagnified((prev) => !prev);
          }}
        >
          <img
            key={currentSrc}
            src={currentSrc}
            alt={alt || title || "Preview"}
            className={cn(
              "max-h-[72vh] sm:max-h-[76vh] max-w-[92vw] w-auto h-auto object-contain rounded-xl shadow-2xl transition-transform duration-300 ease-out",
              isMagnified ? "scale-150 cursor-zoom-out" : "scale-100 cursor-zoom-in"
            )}
          />
        </div>

        {/* Right Arrow */}
        {imageList.length > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleNext(e);
            }}
            aria-label="Next image"
            className="absolute right-2 sm:right-4 z-30 flex h-11 w-11 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-white/20 text-white border border-white/20 backdrop-blur-md hover:bg-white hover:text-slate-900 transition-all duration-200 active:scale-95 cursor-pointer shadow-2xl"
          >
            <ChevronRight className="h-6 w-6 sm:h-8 sm:w-8" />
          </button>
        )}
      </div>

      {/* ── Bottom Carousel Strip (If multiple images) ── */}
      {imageList.length > 1 && (
        <div
          className="shrink-0 z-20 flex justify-center w-full pt-1"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-2 overflow-x-auto max-w-full p-1.5 sm:p-2 bg-white/10 backdrop-blur-md rounded-2xl border border-white/15 scrollbar-none">
            {imageList.map((img, idx) => {
              const isSelected = activeIdx === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setIsMagnified(false);
                    if (onIndexChange) {
                      onIndexChange(idx);
                    } else {
                      setInternalIndex(idx);
                    }
                  }}
                  aria-label={`Switch to image ${idx + 1}`}
                  className={cn(
                    "relative h-12 w-12 sm:h-16 sm:w-16 shrink-0 aspect-square overflow-hidden rounded-xl border-2 transition-all duration-200 cursor-pointer",
                    isSelected
                      ? "border-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/60 scale-105 opacity-100"
                      : "border-transparent opacity-50 hover:opacity-100 hover:scale-100"
                  )}
                >
                  <img
                    src={img}
                    alt={`Thumbnail ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}

export default ImageLightbox;
