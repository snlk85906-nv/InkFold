import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ShoppingBag, Check, Zap, Eye } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { ImageWithFallback } from "@/components/common/ImageWithFallback";
import { useCart } from "@/context/CartContext";
import { notifyStickyBuyBar } from "@/hooks/useStickyBuyBar";
import { cn, formatPrice } from "@/lib/utils";
import type { ProductDetail } from "@/types/product";

export interface StickyBuyBarProps {
  product: ProductDetail;
  price?: number;
  compareAtPrice?: number | null;
  targetBuyBoxId?: string;
  className?: string;
}

export const StickyBuyBar: React.FC<StickyBuyBarProps> = ({
  product,
  price,
  compareAtPrice,
  targetBuyBoxId = "product-buy-box",
  className,
}) => {
  const { addItem, openCart } = useCart();
  const barRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isAdded, setIsAdded] = useState(false);

  const displayPrice = price ?? product.base_price;
  const displayCompareAt = compareAtPrice ?? product.compare_at_price;
  const isOutOfStock = product.stock_quantity <= 0;

  // Track scroll position to toggle visibility
  useEffect(() => {
    const handleScroll = () => {
      const buyBox = document.getElementById(targetBuyBoxId);

      if (buyBox) {
        const rect = buyBox.getBoundingClientRect();
        // Visible when buy box's bottom passes above the top viewport threshold
        if (rect.bottom < 150) {
          setIsVisible(true);
        } else {
          setIsVisible(false);
        }
      } else {
        // Fallback: show after 450px of scroll
        if (window.scrollY > 450) {
          setIsVisible(true);
        } else {
          setIsVisible(false);
        }
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();

    return () => window.removeEventListener("scroll", handleScroll);
  }, [targetBuyBoxId]);

  // Synchronize bar visibility and exact measured height with floating components (e.g. WhatsAppFloat)
  // Handles landscape/portrait orientation switches, window resize, and safe unmount
  useEffect(() => {
    const updateBarState = () => {
      const height = barRef.current?.offsetHeight || 76;
      notifyStickyBuyBar({ visible: isVisible, height });
    };

    updateBarState();

    window.addEventListener("resize", updateBarState);
    window.addEventListener("orientationchange", updateBarState);

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && barRef.current) {
      resizeObserver = new ResizeObserver(() => {
        updateBarState();
      });
      resizeObserver.observe(barRef.current);
    }

    return () => {
      window.removeEventListener("resize", updateBarState);
      window.removeEventListener("orientationchange", updateBarState);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      notifyStickyBuyBar({ visible: false, height: 0 });
    };
  }, [isVisible]);

  const handleQuickAdd = () => {
    if (isOutOfStock) return;

    addItem({
      product: {
        id: product.id,
        name: product.name,
        slug: product.slug,
        base_price: displayPrice,
        compare_at_price: displayCompareAt,
        primary_image: product.primary_image,
      },
      quantity: 1,
      imageUrl: product.primary_image,
    });

    setIsAdded(true);
    openCart();

    setTimeout(() => {
      setIsAdded(false);
    }, 2000);
  };

  const handleScrollToBuyBox = () => {
    const elem = document.getElementById(targetBuyBoxId);
    if (elem) {
      elem.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div
      ref={barRef}
      className={cn(
        "fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 py-2.5 sm:py-3 shadow-2xl transition-all duration-300 transform",
        isVisible
          ? "translate-y-0 opacity-100"
          : "translate-y-full opacity-0 pointer-events-none",
        className
      )}
    >
      <Container className="px-3 sm:px-6 flex items-center justify-between gap-2.5 sm:gap-4">
        {/* Left: Thumbnail & Title */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          <div className="relative h-10 w-10 sm:h-12 sm:w-12 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
            <ImageWithFallback
              src={product.primary_image}
              alt={product.name}
              className="h-full w-full object-cover"
              containerClassName="h-full w-full"
            />
          </div>

          <div className="min-w-0 flex-1">
            <h4 className="font-heading text-xs sm:text-sm font-bold text-slate-900 truncate">
              {product.name}
            </h4>
            <div className="flex items-center gap-1.5 sm:gap-2 mt-0.5">
              <span className="font-heading text-xs sm:text-base font-extrabold text-slate-900">
                {formatPrice(displayPrice)}
              </span>
              {displayCompareAt && displayCompareAt > displayPrice && (
                <span className="text-[10px] sm:text-xs text-slate-400 line-through">
                  {formatPrice(displayCompareAt)}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {isOutOfStock ? (
            <button
              disabled
              className="rounded-xl bg-slate-100 px-3 sm:px-4 py-2 sm:py-2.5 text-xs font-bold text-slate-400 cursor-not-allowed shrink-0"
            >
              Sold Out
            </button>
          ) : product.variants && product.variants.length > 1 ? (
            <button
              type="button"
              onClick={handleScrollToBuyBox}
              className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 sm:px-4 py-2 sm:py-2.5 text-xs font-bold text-slate-800 shadow-2xs hover:bg-slate-50 active:scale-98 cursor-pointer shrink-0"
            >
              <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-500 shrink-0" />
              <span>Select Options</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleQuickAdd}
              className={cn(
                "flex items-center justify-center gap-1.5 sm:gap-2 rounded-xl px-3.5 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-md transition-all duration-200 active:scale-98 cursor-pointer shrink-0 whitespace-nowrap",
                isAdded
                  ? "bg-emerald-600 shadow-emerald-900/20"
                  : "bg-slate-900 hover:bg-emerald-600 hover:shadow-emerald-600/30"
              )}
            >
              {isAdded ? (
                <>
                  <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4 animate-scale-in shrink-0" />
                  <span>Added!</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                  <span>Add to Cart</span>
                </>
              )}
            </button>
          )}
        </div>
      </Container>
    </div>
  );
};

export default StickyBuyBar;
