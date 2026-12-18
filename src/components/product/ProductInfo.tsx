import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  ShoppingBag,
  Zap,
  Check,
  ShieldCheck,
  Truck,
  RotateCcw,
  Headphones,
  Sparkles,
  ChevronRight,
  Heart,
  Tag,
} from "lucide-react";
import { toast } from "sonner";
import { PriceDisplay } from "@/components/common/PriceDisplay";
import { StarRatingDisplay } from "@/components/common/StarRatingDisplay";
import { LiveViewers } from "@/components/common/LiveViewers";
import { CountdownTimer } from "@/components/common/CountdownTimer";
import { StockUrgency } from "@/components/common/StockUrgency";
import { TrustBadges } from "@/components/common/TrustBadges";
import { StockIndicator } from "./StockIndicator";
import { VariantSelector } from "./VariantSelector";
import { BundlePicker } from "./BundlePicker";
import { QuantitySelector } from "./QuantitySelector";
import { CodAvailabilityBadge } from "./CodAvailabilityBadge";
import { useCart } from "@/context/CartContext";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { cn, formatPrice } from "@/lib/utils";
import {
  normalizeProductHighlights,
  type ProductDetail,
  type SelectedVariantState,
  type SelectedBundleState,
} from "@/types/product";
import type { ProductVariant, BundleConfig } from "@/types/database";
import type { CROConfig } from "@/types/storeSettings";

export interface ProductInfoProps {
  product: ProductDetail;
  className?: string;
  onReviewClick?: () => void;
  selectedVariant?: ProductVariant | null;
  selectedBundle?: BundleConfig | null;
  onVariantChange?: (variant: ProductVariant | null) => void;
  onBundleChange?: (bundle: BundleConfig | null) => void;
}

export const ProductInfo: React.FC<ProductInfoProps> = ({
  product,
  className,
  onReviewClick,
  selectedVariant: controlledVariant,
  selectedBundle: controlledBundle,
  onVariantChange,
  onBundleChange,
}) => {
  const navigate = useNavigate();
  const { addItem, openCart } = useCart();
  const { data: croConfig } = useStoreSettings<CROConfig>("cro_config");

  const highlights = useMemo(() => {
    const productHighlights = normalizeProductHighlights(product.highlights);
    if (productHighlights.length > 0) {
      return productHighlights;
    }
    if (croConfig?.product_highlights?.enabled) {
      return normalizeProductHighlights(croConfig.product_highlights.items);
    }
    return [];
  }, [
    product.highlights,
    croConfig?.product_highlights?.enabled,
    croConfig?.product_highlights?.items,
  ]);

  const [isWishlisted, setIsWishlisted] = useState(() => {
    try {
      const list = JSON.parse(localStorage.getItem("cervicalpro_wishlist") || "[]");
      return list.includes(product.id) || list.includes(product.slug);
    } catch {
      return false;
    }
  });

  const handleWishlistToggle = () => {
    const next = !isWishlisted;
    setIsWishlisted(next);
    try {
      const list: string[] = JSON.parse(localStorage.getItem("cervicalpro_wishlist") || "[]");
      const updated = next
        ? [...list, product.id]
        : list.filter((id) => id !== product.id && id !== product.slug);
      localStorage.setItem("cervicalpro_wishlist", JSON.stringify(updated));
      if (next) {
        toast.success(`Saved "${product.name}" to your wishlist`);
      } else {
        toast.info("Removed from your wishlist");
      }
    } catch {
      // ignore
    }
  };

  const variants: ProductVariant[] = product.variants || [];
  const bundles: BundleConfig[] = product.bundles || [];

  // Default Variant State (used if not controlled)
  const [internalVariant, setInternalVariant] = useState<ProductVariant | null>(() => {
    return variants.length > 0 ? variants[0] : null;
  });

  // Default Bundle State (used if not controlled)
  const [internalBundle, setInternalBundle] = useState<BundleConfig | null>(() => {
    if (bundles.length === 0) return null;
    return bundles.find((b) => b.is_default) || bundles[0];
  });

  const selectedVariant =
    controlledVariant !== undefined ? controlledVariant : internalVariant;
  const selectedBundle =
    controlledBundle !== undefined ? controlledBundle : internalBundle;

  const handleVariantSelect = (v: ProductVariant | null) => {
    if (controlledVariant === undefined) {
      setInternalVariant(v);
    }
    onVariantChange?.(v);
  };

  const handleBundleSelect = (b: BundleConfig | null) => {
    if (controlledBundle === undefined) {
      setInternalBundle(b);
    }
    onBundleChange?.(b);
  };

  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);
  const [isAdded, setIsAdded] = useState(false);
  const [isBuyingNow, setIsBuyingNow] = useState(false);

  // Sync internal state if product or bundles change
  useEffect(() => {
    if (variants.length > 0) {
      setInternalVariant((prev) => {
        if (prev) {
          const fresh = variants.find((v) => v.id === prev.id || v.name === prev.name);
          if (fresh) return fresh;
        }
        return variants[0];
      });
    } else {
      setInternalVariant(null);
    }

    if (bundles.length > 0) {
      setInternalBundle((prev) => {
        if (prev) {
          const fresh = bundles.find((b) => b.id === prev.id || b.name === prev.name);
          if (fresh) return fresh;
        }
        return bundles.find((b) => b.is_default) || bundles[0];
      });
    } else {
      setInternalBundle(null);
    }
    setQuantity(1);
  }, [product.id, bundles, variants]);

  // Pricing calculations
  const effectivePrice = useMemo(() => {
    if (selectedBundle) {
      return selectedBundle.price;
    }
    if (selectedVariant) {
      return selectedVariant.price;
    }
    return product.base_price;
  }, [selectedBundle, selectedVariant, product.base_price]);

  const effectiveCompareAtPrice = useMemo(() => {
    if (selectedBundle) {
      return (
        selectedBundle.compare_at_price ||
        (product.base_price * selectedBundle.quantity > selectedBundle.price
          ? product.base_price * selectedBundle.quantity
          : null)
      );
    }
    if (selectedVariant) {
      return selectedVariant.compare_at_price;
    }
    return product.compare_at_price;
  }, [selectedBundle, selectedVariant, product.compare_at_price, product.base_price]);

  const effectiveStock = useMemo(() => {
    if (selectedVariant) {
      return selectedVariant.stock_quantity;
    }
    return product.stock_quantity;
  }, [selectedVariant, product.stock_quantity]);

  const isOutOfStock = effectiveStock <= 0;

  // Add to Cart Handler
  const handleAddToCart = () => {
    if (isOutOfStock || isAdding) return;

    setIsAdding(true);

    addItem({
      product: {
        id: product.id,
        name: product.name,
        slug: product.slug,
        base_price: product.base_price,
        compare_at_price: product.compare_at_price,
        primary_image: product.primary_image,
      },
      variant: selectedVariant,
      bundle: selectedBundle,
      quantity: selectedBundle ? selectedBundle.quantity : quantity,
      imageUrl: selectedVariant?.options?.["image"] || product.primary_image,
    });

    setIsAdding(false);
    setIsAdded(true);
    openCart();

    setTimeout(() => {
      setIsAdded(false);
    }, 2500);
  };

  // Helper to execute add to cart + checkout redirect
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
      variant: selectedVariant,
      bundle: selectedBundle,
      quantity: selectedBundle ? selectedBundle.quantity : quantity,
      imageUrl: selectedVariant?.options?.["image"] || product.primary_image,
    });
    navigate("/checkout");
  };

  // Buy Now Handler
  const handleBuyNow = () => {
    if (isOutOfStock || isBuyingNow) return;

    executeBuyNow();
  };

  const handleScrollToReviews = () => {
    if (onReviewClick) {
      onReviewClick();
      return;
    }
    const elem = document.getElementById("reviews");
    if (elem) {
      elem.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className={cn("flex flex-col space-y-5 sm:space-y-6", className)}>
      {/* ─── HEADER: CATEGORY, WISHLIST, RATING & TITLE ──────────── */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            {product.category?.name && (
              <span className="inline-flex items-center gap-1 rounded-[var(--radius-badge,9999px)] bg-[var(--color-primary-light,#EEF2FF)] border border-[var(--color-primary,#4F46E5)]/30 px-2.5 py-0.5 font-bold uppercase tracking-wider text-[var(--color-primary,#4F46E5)] text-[11px]">
                {product.category.name}
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-[var(--radius-badge,9999px)] bg-[var(--color-paper,#FAF9F5)] border border-[var(--color-border,#E8E6DD)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--color-text,#1B1B33)]">
              <Sparkles className="h-3 w-3 text-[var(--color-primary,#4F46E5)]" />
              <span>Archival Safe</span>
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Clickable Rating Badge */}
            <button
              type="button"
              onClick={handleScrollToReviews}
              className="flex items-center gap-1.5 text-xs text-[var(--color-text-secondary,#5C5C75)] hover:text-[var(--color-primary,#4F46E5)] transition-colors focus:outline-none cursor-pointer"
            >
              <StarRatingDisplay
                rating={
                  (product.rating_breakdown !== undefined
                    ? product.rating_breakdown.totalReviews
                    : product.review_count) > 0
                    ? product.rating_breakdown?.avgRating || product.avg_rating || 0
                    : 0
                }
                reviewCount={
                  product.rating_breakdown !== undefined
                    ? product.rating_breakdown.totalReviews
                    : product.review_count || 0
                }
                size="sm"
              />
              <ChevronRight className="h-3 w-3 text-[var(--color-text-muted,#8E8E9F)]" />
            </button>

            {/* Wishlist Heart Toggle (PRD §8.3) */}
            <button
              type="button"
              onClick={handleWishlistToggle}
              aria-label={isWishlisted ? "Remove from wishlist" : "Save to wishlist"}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--color-border,#E8E6DD)] bg-white text-slate-500 hover:text-[var(--color-sale,#E11D48)] transition-all hover:scale-105"
            >
              <Heart
                className={cn(
                  "h-4 w-4 transition-colors",
                  isWishlisted
                    ? "fill-[var(--color-sale,#E11D48)] text-[var(--color-sale,#E11D48)]"
                    : "text-slate-400"
                )}
              />
            </button>
          </div>
        </div>

        {/* Product Title (h1, Fraunces font per PRD §8.3) */}
        <h1 className="font-heading text-2xl sm:text-3xl md:text-4xl font-extrabold text-[var(--color-text,#1B1B33)] tracking-tight leading-tight">
          {product.name}
        </h1>

        {/* Short Description */}
        {product.short_description && (
          <p className="text-sm sm:text-base text-[var(--color-text-secondary,#5C5C75)] font-normal leading-relaxed">
            {product.short_description}
          </p>
        )}
      </div>

      {/* ─── PRICE DISPLAY SECTION (PRD §8.3) ─────────────────────── */}
      <div className="rounded-[var(--radius-card,16px)] border border-[var(--color-border,#E8E6DD)] bg-[var(--color-paper,#FAF9F5)] p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <span className="font-heading text-2xl sm:text-3xl font-extrabold text-[var(--color-sale,#E11D48)]">
            {formatPrice(effectivePrice)}
          </span>
          {effectiveCompareAtPrice && effectiveCompareAtPrice > effectivePrice && (
            <>
              <span className="text-sm sm:text-base text-[var(--color-text-muted,#8E8E9F)] line-through">
                {formatPrice(effectiveCompareAtPrice)}
              </span>
              <span className="sticker text-[11px] font-extrabold bg-[var(--color-sale,#E11D48)] text-white px-2 py-0.5 rounded-md">
                Save {formatPrice(effectiveCompareAtPrice - effectivePrice)} ({Math.round(((effectiveCompareAtPrice - effectivePrice) / effectiveCompareAtPrice) * 100)}% OFF)
              </span>
            </>
          )}
        </div>
        <div className="mt-2 text-xs font-semibold text-[var(--color-primary,#4F46E5)] flex items-center gap-1.5">
          <span>✓ Free shipping on ₹499+ &bull; Cash on delivery &bull; 7-day easy returns</span>
        </div>
      </div>

      {/* ─── SHORT BENEFIT BULLETS (DYNAMIC) ─────────────────────── */}
      {highlights.length > 0 && (
        <ul className="space-y-1.5 text-xs sm:text-sm text-[var(--color-text-secondary,#5C5C75)]">
          {highlights.map((highlight, idx) => (
            <li key={`${idx}-${highlight}`} className="flex items-start gap-2">
              <Check className="h-4 w-4 text-[var(--color-primary,#4F46E5)] shrink-0 mt-0.5" />
              <span>{highlight}</span>
            </li>
          ))}
        </ul>
      )}

      {/* ─── OFFER BOX: COUPON BORDER (PRD §8.3) ──────────────────── */}
      <div className="coupon-border rounded-[var(--radius-card,16px)] bg-[var(--color-paper,#FAF9F5)] p-3.5 sm:p-4 text-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-mono font-bold tracking-wider px-2 py-0.5 rounded bg-[var(--color-primary-light,#EEF2FF)] text-[var(--color-primary,#4F46E5)] border border-[var(--color-primary,#4F46E5)]/30">
              INK10
            </span>
            <span className="font-semibold text-[var(--color-text,#1B1B33)]">
              Flat 10% off on orders above ₹499
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText("INK10");
              toast.success("Coupon code INK10 copied!");
            }}
            className="text-[11px] font-bold text-[var(--color-primary,#4F46E5)] hover:underline shrink-0 cursor-pointer"
          >
            Copy Code
          </button>
        </div>
      </div>

      {/* ─── CRO URGENCY & PAYMENT ROW ───────────────────────────── */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <LiveViewers />
          <StockIndicator stockQuantity={effectiveStock} />
          <CodAvailabilityBadge productId={product.id} size="sm" variant="pill" />
        </div>
        <StockUrgency currentStock={effectiveStock} />
        <CountdownTimer position="product" metadata={(product as any).metadata} />
      </div>

      {/* ─── SELECTION AREA: BUNDLES OR VARIANTS ────────────────────── */}
      <div className="space-y-4 pt-1">
        {/* Bundle Deals Picker (if product has bundle options) */}
        {bundles.length > 0 ? (
          <BundlePicker
            bundles={bundles}
            selectedBundle={selectedBundle}
            onBundleSelect={handleBundleSelect}
            basePrice={product.base_price}
          />
        ) : (
          /* Variants and Quantity Selector */
          <div className="space-y-4">
            {variants.length > 1 && (
              <VariantSelector
                variants={variants}
                selectedVariant={selectedVariant}
                onVariantChange={handleVariantSelect}
              />
            )}

            <div className="space-y-2">
              <label className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--color-text,#1B1B33)]">
                Quantity
              </label>
              <QuantitySelector
                quantity={quantity}
                onChange={setQuantity}
                maxStock={effectiveStock}
                disabled={isOutOfStock}
              />
            </div>
          </div>
        )}
      </div>

      {/* ─── DUAL CTA BUY BUTTONS (PRD §8.3) ───────────────────────── */}
      <div className="space-y-2.5 pt-2">
        {/* Primary CTA: Add to Cart */}
        <button
          type="button"
          onClick={handleAddToCart}
          disabled={isOutOfStock || isAdding}
          className={cn(
            "flex w-full items-center justify-center gap-2.5 rounded-[var(--radius-button,10px)] py-4 sm:py-4.5 text-sm sm:text-base font-extrabold text-white shadow-xs transition-all duration-200 active:scale-[0.98] cursor-pointer",
            isOutOfStock
              ? "bg-slate-300 cursor-not-allowed shadow-none"
              : isAdded
              ? "bg-[var(--color-primary-hover,#4338CA)]"
              : "bg-[var(--color-primary,#4F46E5)] hover:bg-[var(--color-primary-hover,#4338CA)] hover:shadow-lg hover:shadow-[var(--color-primary,#4F46E5)]/25"
          )}
        >
          {isOutOfStock ? (
            <span>Sold Out — Notify Me</span>
          ) : isAdded ? (
            <>
              <Check className="h-5 w-5 animate-scale-in" />
              <span>Added to Cart!</span>
            </>
          ) : (
            <>
              <ShoppingBag className="h-5 w-5" />
              <span>Add to Cart &bull; {formatPrice(effectivePrice * (selectedBundle ? 1 : quantity))}</span>
            </>
          )}
        </button>

        {/* Secondary CTA: Buy Now (Ghost per PRD §8.3) */}
        {!isOutOfStock && (
          <button
            type="button"
            onClick={handleBuyNow}
            disabled={isBuyingNow}
            className="flex w-full items-center justify-center gap-2 rounded-[var(--radius-button,10px)] border-2 border-[var(--color-text,#1B1B33)] bg-white py-3.5 sm:py-4 text-sm sm:text-base font-extrabold text-[var(--color-text,#1B1B33)] shadow-xs transition-all duration-200 hover:bg-[var(--color-text,#1B1B33)] hover:text-white active:scale-[0.98] cursor-pointer"
          >
            <Zap className="h-4.5 w-4.5 fill-current" />
            <span>Buy Now — Instant Checkout</span>
          </button>
        )}
      </div>

      {/* ─── TRUST BADGES FROM CRO CONFIG ─────────────────────────── */}
      <TrustBadges position="below_atc" columns={2} className="pt-4 border-t border-slate-200/80" />
    </div>
  );
};

export default ProductInfo;
