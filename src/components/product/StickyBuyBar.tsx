import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  ShoppingCart,
  Zap,
  Check,
  Truck,
  ShieldCheck,
  Eye,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { ImageWithFallback } from "@/components/common/ImageWithFallback";
import { CheckoutAuthGate } from "@/components/checkout";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/hooks/useAuth";
import { notifyStickyBuyBar } from "@/hooks/useStickyBuyBar";
import { useCROSettings } from "@/hooks/useCROSettings";
import { cn, formatPrice } from "@/lib/utils";
import type { ProductDetail } from "@/types/product";
import type { ProductVariant, BundleConfig } from "@/types/database";

export interface StickyBuyBarProps {
  product: ProductDetail;
  selectedVariant?: ProductVariant | null;
  selectedBundle?: BundleConfig | null;
  price?: number;
  compareAtPrice?: number | null;
  targetBuyBoxId?: string;
  className?: string;
}

export const StickyBuyBar: React.FC<StickyBuyBarProps> = ({
  product,
  selectedVariant,
  selectedBundle,
  price,
  compareAtPrice,
  targetBuyBoxId = "product-buy-box",
  className,
}) => {
  const navigate = useNavigate();
  const { cro, isLoading: isCroLoading } = useCROSettings();
  const { addItem, openCart } = useCart();
  const { isAuthenticated } = useAuth();
  const barRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [isAdded, setIsAdded] = useState(false);
  const [isBuyingNow, setIsBuyingNow] = useState(false);
  const [showAuthGate, setShowAuthGate] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const displayPrice =
    price ??
    (selectedBundle
      ? selectedBundle.price
      : selectedVariant
      ? selectedVariant.price
      : product.base_price);

  const displayCompareAt =
    compareAtPrice ??
    (selectedBundle
      ? selectedBundle.compare_at_price ||
        (product.base_price * selectedBundle.quantity > selectedBundle.price
          ? product.base_price * selectedBundle.quantity
          : null)
      : selectedVariant?.compare_at_price || product.compare_at_price);

  const isOutOfStock = product.stock_quantity <= 0;

  const savings =
    displayCompareAt && displayCompareAt > displayPrice
      ? displayCompareAt - displayPrice
      : 0;

  const discountPercent =
    displayCompareAt && displayCompareAt > displayPrice
      ? Math.round(((displayCompareAt - displayPrice) / displayCompareAt) * 100)
      : product.discount_percentage || 0;

  const kitLabel =
    selectedBundle?.name ||
    (product.bundles && product.bundles.length > 0
      ? product.bundles.find((b) => b.is_default)?.name || product.bundles[0]?.name || "2x kit"
      : "2x kit");

  // IntersectionObserver to detect when the main buy box scrolls out of view
  useEffect(() => {
    if (!cro.stickyBarEnabled && !isCroLoading) {
      setIsVisible(false);
      return;
    }

    const buyBox = document.getElementById(targetBuyBoxId);

    // Fallback if target element is not present or IntersectionObserver unavailable
    if (!buyBox || typeof IntersectionObserver === "undefined") {
      const handleScrollFallback = () => {
        if (buyBox) {
          const rect = buyBox.getBoundingClientRect();
          setIsVisible(rect.bottom < 150);
        } else {
          setIsVisible(window.scrollY > 450);
        }
      };

      window.addEventListener("scroll", handleScrollFallback, { passive: true });
      handleScrollFallback();
      return () => window.removeEventListener("scroll", handleScrollFallback);
    }

    // High performance IntersectionObserver
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(false);
          } else {
            if (entry.boundingClientRect.top < 100) {
              setIsVisible(true);
            } else {
              setIsVisible(false);
            }
          }
        });
      },
      {
        root: null,
        rootMargin: "-60px 0px 0px 0px",
        threshold: 0,
      }
    );

    observer.observe(buyBox);

    return () => {
      observer.disconnect();
    };
  }, [targetBuyBoxId, cro.stickyBarEnabled, isCroLoading]);

  // Synchronize bar visibility and exact measured height with floating components (e.g. WhatsAppFloat)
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

  // Respect admin disable toggle
  if (!cro.stickyBarEnabled && !isCroLoading) {
    return null;
  }

  const handleQuickAdd = () => {
    if (isOutOfStock) return;

    addItem({
      product: {
        id: product.id,
        name: product.name,
        slug: product.slug,
        base_price: product.base_price,
        compare_at_price: product.compare_at_price,
        primary_image: product.primary_image,
      },
      variant: selectedVariant || null,
      bundle: selectedBundle || null,
      quantity: selectedBundle ? selectedBundle.quantity : 1,
      imageUrl: selectedVariant?.options?.["image"] || product.primary_image,
    });

    setIsAdded(true);
    openCart();

    setTimeout(() => {
      setIsAdded(false);
    }, 2000);
  };

  const executeBuyNow = () => {
    setIsBuyingNow(true);
    addItem({
      product: {
        id: product.id,
        name: product.name,
        slug: product.slug,
        base_price: product.base_price,
        compare_at_price: product.compare_at_price,
        primary_image: product.primary_image,
      },
      variant: selectedVariant || null,
      bundle: selectedBundle || null,
      quantity: selectedBundle ? selectedBundle.quantity : 1,
      imageUrl: selectedVariant?.options?.["image"] || product.primary_image,
    });
    navigate("/checkout");
  };

  const handleBuyNow = () => {
    if (isOutOfStock || isBuyingNow) return;

    if (!isAuthenticated) {
      setShowAuthGate(true);
      return;
    }

    executeBuyNow();
  };

  const barContent = (
    <div
      ref={barRef}
      className={cn(
        "fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-200/90 py-2.5 sm:py-3 pb-[max(0.625rem,env(safe-area-inset-bottom,0.625rem))] sm:pb-3 shadow-2xl transition-all duration-300 transform",
        isVisible
          ? "translate-y-0 opacity-100"
          : "translate-y-full opacity-0 pointer-events-none",
        className
      )}
    >
      <Container className="px-3 sm:px-6 flex items-center justify-between gap-3 sm:gap-6">
        {/* Left: Thumbnail, Title, and Desktop Trust Info Bar */}
        <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0 flex-1">
          <div className="relative h-10 w-10 sm:h-12 sm:w-12 shrink-0 overflow-hidden rounded-[var(--radius-button)] border border-slate-200 bg-[var(--color-bg-tertiary)] shadow-2xs">
            <ImageWithFallback
              src={product.primary_image}
              alt={product.name}
              className="h-full w-full object-cover"
              containerClassName="h-full w-full"
            />
          </div>

          <div className="min-w-0 flex-1">
            <h4 className="font-heading text-xs sm:text-sm font-bold text-[var(--color-text-primary)] truncate">
              {product.name}
            </h4>

            {/* Desktop Only: Kit / Free Shipping / Secure Checkout Info Bar */}
            <div className="hidden md:inline-flex items-center divide-x divide-slate-200 rounded-md border border-slate-200 bg-[var(--color-bg-secondary)]/70 px-2 py-0.5 text-[11px] text-slate-600 mt-1">
              <span className="pr-2 font-bold text-[var(--color-primary-dark)]">
                {kitLabel}
              </span>
              <span className="px-2 flex items-center gap-1 text-slate-600 font-medium">
                <Truck className="h-3 w-3 text-[var(--color-primary)] shrink-0" />
                <span>Free Shipping</span>
              </span>
              <span className="pl-2 flex items-center gap-1 text-slate-600 font-medium">
                <ShieldCheck className="h-3 w-3 text-[var(--color-primary)] shrink-0" />
                <span>Secure Checkout</span>
              </span>
            </div>

            {/* Mobile Only: Inline Price */}
            <div className="flex items-center gap-1.5 mt-0.5 md:hidden">
              <span className="font-heading text-xs font-extrabold text-[var(--color-text-primary)]">
                {formatPrice(displayPrice)}
              </span>
              {displayCompareAt && displayCompareAt > displayPrice && (
                <span className="text-[10px] text-[var(--color-text-muted)] line-through">
                  {formatPrice(displayCompareAt)}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right: Pricing (Desktop) & Action Buttons */}
        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          {/* Desktop Pricing & Savings */}
          <div className="hidden md:flex flex-col items-end">
            <div className="flex items-baseline gap-1.5">
              <span className="font-heading text-lg lg:text-xl font-extrabold text-[var(--color-text-primary)]">
                {formatPrice(displayPrice)}
              </span>
              {displayCompareAt && displayCompareAt > displayPrice && (
                <span className="text-xs text-[var(--color-text-muted)] line-through">
                  {formatPrice(displayCompareAt)}
                </span>
              )}
            </div>
            {savings > 0 && (
              <div className="text-[11px] lg:text-xs font-bold text-[var(--color-primary)]">
                Save {formatPrice(savings)} ({discountPercent}% OFF)
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            {isOutOfStock ? (
              <button
                disabled
                className="min-h-[42px] rounded-[var(--radius-button)] bg-[var(--color-bg-tertiary)] px-4 py-2 text-xs font-bold text-[var(--color-text-muted)] cursor-not-allowed shrink-0"
              >
                Sold Out
              </button>
            ) : (
              <>
                {/* Add to Cart Button (Desktop Only) */}
                <button
                  type="button"
                  onClick={handleQuickAdd}
                  aria-label={`Add ${product.name} to cart`}
                  className={cn(
                    "hidden md:flex min-h-[42px] items-center justify-center gap-1.5 rounded-[var(--radius-button)] border-2 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-bold transition-all duration-200 active:scale-98 cursor-pointer shrink-0 shadow-2xs",
                    isAdded
                      ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white"
                      : "border-[var(--color-text,#1B1B33)] bg-white text-[var(--color-text,#1B1B33)] hover:bg-[var(--color-text,#1B1B33)] hover:text-white"
                  )}
                >
                  {isAdded ? (
                    <>
                      <Check className="h-4 w-4 text-white animate-scale-in shrink-0" />
                      <span>Added!</span>
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="h-4 w-4 shrink-0" />
                      <span>Add to Cart</span>
                    </>
                  )}
                </button>

                {/* Buy Now Button (Sole CTA on mobile, dual CTA on desktop) */}
                <button
                  type="button"
                  onClick={handleBuyNow}
                  disabled={isBuyingNow}
                  aria-label={`Buy ${product.name} now`}
                  className="min-h-[42px] flex items-center justify-center gap-1.5 rounded-[var(--radius-button)] bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] px-4 sm:px-5 py-2 text-xs sm:text-sm font-extrabold text-white shadow-md shadow-[var(--color-primary)]/20 transition-all duration-200 active:scale-98 cursor-pointer shrink-0 disabled:opacity-75 whitespace-nowrap"
                >
                  <Zap className="h-4 w-4 fill-amber-300 text-amber-300 shrink-0" />
                  <span>{isBuyingNow ? "Redirecting..." : "Buy Now"}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </Container>

      {/* Checkout Authentication Gate Modal */}
      <CheckoutAuthGate
        isOpen={showAuthGate}
        onClose={() => setShowAuthGate(false)}
        onAuthSuccess={() => {
          setShowAuthGate(false);
          executeBuyNow();
        }}
        onGuestContinue={() => {
          setShowAuthGate(false);
          executeBuyNow();
        }}
        redirectUrl="/checkout"
      />
    </div>
  );

  if (!mounted || typeof document === "undefined") {
    return null;
  }

  return createPortal(barContent, document.body);
};

export default StickyBuyBar;
