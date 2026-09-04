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
} from "lucide-react";
import { toast } from "sonner";
import { PriceDisplay } from "@/components/common/PriceDisplay";
import { StarRatingDisplay } from "@/components/common/StarRatingDisplay";
import { LiveViewers } from "@/components/cro/LiveViewers";
import { CountdownTimer } from "@/components/cro/CountdownTimer";
import { StockIndicator } from "./StockIndicator";
import { VariantSelector } from "./VariantSelector";
import { BundlePicker } from "./BundlePicker";
import { QuantitySelector } from "./QuantitySelector";
import { CodAvailabilityBadge } from "./CodAvailabilityBadge";
import { CheckoutAuthGate } from "@/components/checkout";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/hooks/useAuth";
import { cn, formatPrice } from "@/lib/utils";
import type { ProductDetail, SelectedVariantState, SelectedBundleState } from "@/types/product";
import type { ProductVariant, BundleConfig } from "@/types/database";

export interface ProductInfoProps {
  product: ProductDetail;
  className?: string;
  onReviewClick?: () => void;
}

export const ProductInfo: React.FC<ProductInfoProps> = ({
  product,
  className,
  onReviewClick,
}) => {
  const navigate = useNavigate();
  const { addItem, openCart } = useCart();
  const { isAuthenticated } = useAuth();
  const [showAuthGate, setShowAuthGate] = useState(false);

  const variants: ProductVariant[] = product.variants || [];
  const bundles: BundleConfig[] = product.bundles || [];

  // Default Variant State
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(() => {
    return variants.length > 0 ? variants[0] : null;
  });

  // Default Bundle State
  const [selectedBundle, setSelectedBundle] = useState<BundleConfig | null>(() => {
    if (bundles.length === 0) return null;
    return bundles.find((b) => b.is_default) || bundles[0];
  });

  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);
  const [isAdded, setIsAdded] = useState(false);
  const [isBuyingNow, setIsBuyingNow] = useState(false);

  // Sync state if product changes
  useEffect(() => {
    if (variants.length > 0) {
      setSelectedVariant(variants[0]);
    } else {
      setSelectedVariant(null);
    }

    if (bundles.length > 0) {
      setSelectedBundle(bundles.find((b) => b.is_default) || bundles[0]);
    } else {
      setSelectedBundle(null);
    }
    setQuantity(1);
  }, [product.id]);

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

    if (!isAuthenticated) {
      setShowAuthGate(true);
      return;
    }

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
      {/* ─── HEADER: CATEGORY, RATING & TITLE ──────────────────────── */}
      <div className="space-y-2">
        {/* Category Pill & Doctor Badge */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            {product.category?.name && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 font-bold uppercase tracking-wider text-emerald-800 text-[11px]">
                {product.category.name}
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
              <ShieldCheck className="h-3 w-3 text-emerald-600" />
              <span>Doctor Approved</span>
            </span>
          </div>

          {/* Clickable Rating Badge */}
          <button
            type="button"
            onClick={handleScrollToReviews}
            className="flex items-center gap-1.5 text-xs text-slate-600 hover:text-emerald-600 transition-colors focus:outline-none cursor-pointer"
          >
            <StarRatingDisplay
              rating={product.avg_rating > 0 ? product.avg_rating : 4.9}
              reviewCount={product.review_count > 0 ? product.review_count : 148}
              size="sm"
            />
            <ChevronRight className="h-3 w-3 text-slate-400" />
          </button>
        </div>

        {/* Product Title (h1) */}
        <h1 className="font-heading text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
          {product.name}
        </h1>

        {/* Short Description */}
        {product.short_description && (
          <p className="text-sm sm:text-base text-slate-600 font-normal leading-relaxed">
            {product.short_description}
          </p>
        )}
      </div>

      {/* ─── PRICE DISPLAY SECTION ─────────────────────────────────── */}
      <div className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4 sm:p-5">
        <PriceDisplay
          price={effectivePrice}
          compareAtPrice={effectiveCompareAtPrice}
          size="lg"
          showDiscountBadge={true}
        />
        <div className="mt-1 text-xs font-semibold text-emerald-700 flex items-center gap-1">
          <span>✓ Lowest price guarantee &bull; All taxes included</span>
        </div>
      </div>

      {/* ─── CRO URGENCY & PAYMENT ROW ───────────────────────────── */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <LiveViewers />
          <StockIndicator stockQuantity={effectiveStock} />
          <CodAvailabilityBadge productId={product.id} size="sm" variant="pill" />
        </div>
        <CountdownTimer metadata={(product as any).metadata} />
      </div>

      {/* ─── SELECTION AREA: BUNDLES OR VARIANTS ────────────────────── */}
      <div className="space-y-4 pt-1">
        {/* Bundle Deals Picker (if product has bundle options) */}
        {bundles.length > 0 ? (
          <BundlePicker
            bundles={bundles}
            selectedBundle={selectedBundle}
            onBundleSelect={(b) => setSelectedBundle(b)}
            basePrice={product.base_price}
          />
        ) : (
          /* Variants and Quantity Selector */
          <div className="space-y-4">
            {variants.length > 1 && (
              <VariantSelector
                variants={variants}
                selectedVariant={selectedVariant}
                onVariantChange={(v) => setSelectedVariant(v)}
              />
            )}

            <div className="space-y-2">
              <label className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-900">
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

      {/* ─── DUAL CTA BUY BUTTONS ──────────────────────────────────── */}
      <div className="space-y-2.5 pt-2">
        {/* Primary CTA: Add to Cart */}
        <button
          type="button"
          onClick={handleAddToCart}
          disabled={isOutOfStock || isAdding}
          className={cn(
            "flex w-full items-center justify-center gap-2.5 rounded-2xl py-4 sm:py-4.5 text-sm sm:text-base font-extrabold text-white shadow-lg transition-all duration-200 active:scale-[0.98] cursor-pointer",
            isOutOfStock
              ? "bg-slate-300 cursor-not-allowed shadow-none"
              : isAdded
              ? "bg-emerald-700 shadow-emerald-900/20"
              : "bg-slate-900 hover:bg-emerald-600 hover:shadow-emerald-600/30 hover:shadow-xl"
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

        {/* Secondary CTA: Buy Now (Instant Checkout) */}
        {!isOutOfStock && (
          <button
            type="button"
            onClick={handleBuyNow}
            disabled={isBuyingNow}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-emerald-600 bg-emerald-50/80 py-3.5 sm:py-4 text-sm sm:text-base font-extrabold text-emerald-900 shadow-xs transition-all duration-200 hover:bg-emerald-600 hover:text-white active:scale-[0.98] cursor-pointer"
          >
            <Zap className="h-4.5 w-4.5 fill-current" />
            <span>Buy Now — Instant Checkout</span>
          </button>
        )}
      </div>

      {/* ─── TRUST BADGES: VERTICAL ON MOBILE (1-COL), 2-COL ON DESKTOP ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 pt-4 border-t border-slate-200/80">
        <div className="flex items-center gap-3 rounded-xl bg-slate-50/80 p-3 border border-slate-200/60 shadow-2xs">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
            <Truck className="h-4.5 w-4.5" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-900">Free Express Shipping</div>
            <div className="text-[11px] text-slate-500">Delivered in 2-4 days</div>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl bg-slate-50/80 p-3 border border-slate-200/60 shadow-2xs">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
            <ShieldCheck className="h-4.5 w-4.5" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-900">256-Bit SSL Encrypted</div>
            <div className="text-[11px] text-slate-500">UPI, Cards, NetBanking, COD</div>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl bg-slate-50/80 p-3 border border-slate-200/60 shadow-2xs">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
            <RotateCcw className="h-4.5 w-4.5" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-900">30-Day Risk-Free Trial</div>
            <div className="text-[11px] text-slate-500">Hassle-free money back</div>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl bg-slate-50/80 p-3 border border-slate-200/60 shadow-2xs">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-100 text-teal-700">
            <Headphones className="h-4.5 w-4.5" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-900">24/7 Doctor Support</div>
            <div className="text-[11px] text-slate-500">WhatsApp &amp; Phone care</div>
          </div>
        </div>
      </div>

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
};

export default ProductInfo;
