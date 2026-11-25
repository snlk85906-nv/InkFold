import React, { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShoppingBag, Check, Eye, Heart, Flame, Sparkles, Clock, AlertTriangle, Zap, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { PriceDisplay } from "@/components/common/PriceDisplay";
import { StarRatingDisplay } from "@/components/common/StarRatingDisplay";
import { ImageWithFallback } from "@/components/common/ImageWithFallback";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/hooks/useAuth";
import { useCROSettings } from "@/hooks/useCROSettings";
import { supabase } from "@/lib/supabase";
import { cn, isUUID } from "@/lib/utils";
import { DEFAULT_CRO_CONFIG } from "@/config/constants";
import { CodAvailabilityBadge } from "./CodAvailabilityBadge";
import type { ProductListItem } from "@/types/product";

export interface ProductCardProps {
  product: ProductListItem;
  className?: string;
  showQuickAdd?: boolean;
  priority?: boolean;
}

export const ProductCardComponent: React.FC<ProductCardProps> = ({
  product,
  className,
  showQuickAdd = true,
  priority = false,
}) => {
  const navigate = useNavigate();
  const { addItem, openCart } = useCart();
  const { isAuthenticated, user } = useAuth();

  const [isAdding, setIsAdding] = useState(false);
  const [isAdded, setIsAdded] = useState(false);
  const [isBuyingNow, setIsBuyingNow] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const { cro } = useCROSettings();
  const lowStockThreshold = cro?.stockUrgencyThreshold ?? DEFAULT_CRO_CONFIG.LOW_STOCK_THRESHOLD;

  const discountPercentage = product.discount_percentage || 0;
  const isOutOfStock = !product.is_in_stock || product.stock_quantity <= 0;
  const isLowStock = !isOutOfStock && product.stock_quantity <= lowStockThreshold;

  // Check if product was created in the last 30 days
  const isNew = useMemo(() => {
    if (product.tags?.includes("new")) return true;
    if (!product.created_at) return false;
    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    return new Date(product.created_at).getTime() >= thirtyDaysAgo;
  }, [product.created_at, product.tags]);

  // Check if product is best seller
  const isBestSeller = product.is_featured || (product.sales_count && product.sales_count > 500);

  // Check initial wishlist status if user is authenticated
  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      setIsWishlisted(false);
      return;
    }

    if (!isUUID(user.id) || !isUUID(product.id)) {
      try {
        const localWishlist = JSON.parse(localStorage.getItem("cervicalpro_wishlist") || "[]");
        setIsWishlisted(localWishlist.includes(product.id) || localWishlist.includes(product.slug));
      } catch {
        setIsWishlisted(false);
      }
      return;
    }

    const currentUserId = user.id;
    let isMounted = true;
    async function checkWishlist() {
      try {
        const { data } = await (supabase
          .from("wishlists") as any)
          .select("id")
          .eq("user_id", currentUserId)
          .eq("product_id", product.id)
          .maybeSingle();

        if (isMounted) {
          setIsWishlisted(Boolean(data));
        }
      } catch (err) {
        // Silent catch for guest or non-critical wishlist check
      }
    }

    checkWishlist();
    return () => {
      isMounted = false;
    };
  }, [isAuthenticated, user?.id, product.id, product.slug]);

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (isOutOfStock) return;

    if (product.has_variants) {
      navigate(`/products/${product.slug}`);
      return;
    }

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
      quantity: 1,
      imageUrl: product.primary_image,
    });

    setIsAdding(false);
    setIsAdded(true);
    openCart();

    setTimeout(() => {
      setIsAdded(false);
    }, 2000);
  };

  const handleBuyNow = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (isOutOfStock || isBuyingNow) return;

    if (product.has_variants) {
      navigate(`/products/${product.slug}`);
      return;
    }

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
      quantity: 1,
      imageUrl: product.primary_image,
    });

    navigate("/checkout");
  };

  const handleWishlistToggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const userId = user?.id;
    if (!isAuthenticated || !userId) {
      toast.info("Please sign in to save items to your wishlist", {
        action: {
          label: "Login",
          onClick: () => navigate("/login"),
        },
      });
      return;
    }

    const nextState = !isWishlisted;
    setIsWishlisted(nextState);

    if (!isUUID(userId) || !isUUID(product.id)) {
      try {
        const localWishlist: string[] = JSON.parse(localStorage.getItem("cervicalpro_wishlist") || "[]");
        const updated = nextState
          ? [...localWishlist, product.id]
          : localWishlist.filter((id) => id !== product.id && id !== product.slug);
        localStorage.setItem("cervicalpro_wishlist", JSON.stringify(updated));
        if (nextState) {
          toast.success(`Saved "${product.name}" to your wishlist`);
        } else {
          toast.info(`Removed from your wishlist`);
        }
      } catch {
        // ignore
      }
      return;
    }

    try {
      if (nextState) {
        await (supabase.from("wishlists") as any).insert({
          user_id: userId,
          product_id: product.id,
        });
        toast.success(`Saved "${product.name}" to your wishlist`);
      } else {
        await (supabase
          .from("wishlists") as any)
          .delete()
          .eq("user_id", userId)
          .eq("product_id", product.id);
        toast.info(`Removed from your wishlist`);
      }
    } catch (err) {
      setIsWishlisted(!nextState);
      toast.error("Could not update wishlist");
    }
  };


  return (
    <div
      className={cn(
        "group relative flex flex-col justify-between rounded-xl sm:rounded-2xl border border-slate-200/80 bg-white p-2 sm:p-3.5 md:p-4 shadow-2xs transition-all duration-300 hover:-translate-y-1 hover:border-[var(--color-primary)] hover:shadow-xl focus-within:ring-2 focus-within:ring-[var(--color-primary)] h-full",
        className
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* ─── 1:1 IMAGE CONTAINER WITH HOVER CROSSFADE ──────────────── */}
      <div className="relative aspect-square w-full overflow-hidden rounded-lg sm:rounded-xl bg-[var(--color-bg-tertiary)]/80 shrink-0">
        <Link
          to={`/products/${product.slug}`}
          className="relative block h-full w-full overflow-hidden"
          tabIndex={-1}
        >
          {/* Primary Product Image */}
          <ImageWithFallback
            src={product.primary_image}
            alt={product.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            containerClassName="h-full w-full"
            loading={priority ? "eager" : "lazy"}
          />

          {/* Secondary Hover Image (with smooth crossfade transition) */}
          {product.secondary_image && (
            <div
              className={cn(
                "absolute inset-0 h-full w-full transition-opacity duration-500 z-5",
                isHovered ? "opacity-100" : "opacity-0 pointer-events-none"
              )}
            >
              <ImageWithFallback
                src={product.secondary_image}
                alt={`${product.name} alternate angle`}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                containerClassName="h-full w-full bg-transparent"
                loading="lazy"
              />
            </div>
          )}

          {/* Out of Stock Overlay */}
          {isOutOfStock && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/65 backdrop-blur-[2px]">
              <span className="rounded-full bg-slate-950 px-2.5 py-0.5 sm:px-3 sm:py-1 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-white shadow-md border border-white/20">
                Sold Out
              </span>
            </div>
          )}
        </Link>

        {/* ─── OVERLAY BADGES (TOP-LEFT) ───────────────────────────── */}
        <div className="absolute top-1.5 left-1.5 sm:top-2.5 sm:left-2.5 z-10 flex flex-col gap-1 pointer-events-none max-w-[calc(100%-2.25rem)]">
          {/* Sale Percentage Off Badge */}
          {discountPercentage > 0 && !isOutOfStock && (
            <span className="sticker inline-flex items-center rounded-sm sm:rounded-md bg-[var(--color-sale,#E11D48)] px-1 sm:px-1.5 py-0.5 text-[8px] sm:text-[10px] md:text-[11px] font-extrabold uppercase tracking-tight text-white shadow-xs w-fit">
              -{discountPercentage}% OFF
            </span>
          )}

          {/* Best Seller Badge */}
          {isBestSeller && !isOutOfStock && (
            <span className="sticker inline-flex items-center gap-0.5 sm:gap-1 rounded-sm sm:rounded-md bg-[var(--color-primary)] px-1 sm:px-1.5 py-0.5 text-[7.5px] sm:text-[9.5px] font-bold uppercase tracking-wider text-white shadow-xs w-fit">
              <Flame className="h-2 w-2 sm:h-3 sm:w-3 fill-amber-300 text-amber-300" />
              <span>Best Seller</span>
            </span>
          )}

          {/* New Arrival Badge */}
          {isNew && !isBestSeller && !isOutOfStock && (
            <span className="sticker inline-flex items-center gap-0.5 sm:gap-1 rounded-sm sm:rounded-md bg-[var(--color-accent-sky,#38BDF8)] px-1 sm:px-1.5 py-0.5 text-[7.5px] sm:text-[9.5px] font-bold uppercase tracking-wider text-slate-900 shadow-xs w-fit">
              <Sparkles className="h-2 w-2 sm:h-3 sm:w-3" />
              <span>New</span>
            </span>
          )}

          {/* Low Stock Warning Badge */}
          {isLowStock && (
            <span className="sticker inline-flex items-center gap-0.5 sm:gap-1 rounded-sm sm:rounded-md bg-[var(--color-accent-amber,#F59E0B)] px-1 sm:px-1.5 py-0.5 text-[7.5px] sm:text-[9.5px] font-bold uppercase tracking-wider text-slate-950 shadow-xs w-fit">
              <AlertTriangle className="h-2 w-2 sm:h-3 sm:w-3" />
              <span>Low Stock</span>
            </span>
          )}
        </div>

        {/* ─── WISHLIST TOGGLE (TOP-RIGHT) ─── */}
        <button
          type="button"
          onClick={handleWishlistToggle}
          aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          className="absolute top-1.5 right-1.5 sm:top-2.5 sm:right-2.5 z-10 flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-white/95 text-slate-600 backdrop-blur-xs shadow-xs transition-all duration-200 hover:bg-white hover:text-[var(--color-sale,#E11D48)] hover:scale-110 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] cursor-pointer"
        >
          <Heart
            className={cn(
              "h-3.5 w-3.5 sm:h-4 sm:w-4 transition-colors",
              isWishlisted ? "fill-[var(--color-sale,#E11D48)] text-[var(--color-sale,#E11D48)]" : "text-slate-500 hover:text-[var(--color-sale,#E11D48)]"
            )}
          />
        </button>
      </div>

      {/* ─── PRODUCT DETAILS CONTENT ───────────────────────────────── */}
      <div className="mt-2 sm:mt-3 flex flex-1 flex-col justify-between gap-1.5 sm:gap-2.5">
        <div className="space-y-1 sm:space-y-1.5">
          {/* Category Tag & Rating Row */}
          <div className="flex items-center justify-between gap-1 text-xs">
            <span className="hidden sm:inline-block text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-[var(--color-primary)] truncate max-w-[120px]">
              {product.category_name || "Stationery"}
            </span>

            <StarRatingDisplay
              rating={product.avg_rating > 0 ? product.avg_rating : 4.9}
              reviewCount={product.review_count > 0 ? product.review_count : 124}
              size="xs"
            />
          </div>

          {/* 2-Line Clamped Title */}
          <h3
            className="font-heading text-xs sm:text-sm md:text-base font-bold text-[var(--color-text-primary)] line-clamp-2 leading-snug tracking-tight transition-colors duration-200 group-hover:text-[var(--color-primary)] min-h-[2rem] sm:min-h-[2.5rem] flex items-start"
            style={{
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
              wordBreak: "break-word",
            }}
          >
            <Link
              to={`/products/${product.slug}`}
              className="hover:underline focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] rounded"
              style={{
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }}
            >
              {product.name}
            </Link>
          </h3>

          {/* Pricing Row with Strikethrough & Percentage Off */}
          <div className="pt-0.5 flex items-center justify-between gap-1.5 flex-wrap">
            <PriceDisplay
              price={product.base_price}
              compareAtPrice={product.compare_at_price}
              size="sm"
              showDiscountBadge={false}
            />
            <div className="hidden sm:inline-flex">
              <CodAvailabilityBadge
                productId={product.id}
                size="xs"
                variant="pill"
              />
            </div>
          </div>
        </div>

        {/* ─── DUAL ACTION BUTTONS: ADD TO CART & BUY NOW ─── */}
        {showQuickAdd && (
          <div className="mt-auto pt-1 sm:pt-1.5">
            {isOutOfStock ? (
              <button
                disabled
                className="w-full min-h-[34px] sm:min-h-[40px] rounded-lg sm:rounded-xl bg-[var(--color-bg-tertiary)] py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold text-[var(--color-text-muted)] cursor-not-allowed"
              >
                Sold Out
              </button>
            ) : product.has_variants ? (
              <div className="grid grid-cols-2 gap-1 sm:gap-2">
                {/* 1. Select Options Button */}
                <Link
                  to={`/products/${product.slug}`}
                  className="flex min-h-[32px] sm:min-h-[40px] items-center justify-center gap-1 sm:gap-1.5 rounded-lg sm:rounded-xl border border-slate-300 bg-white py-1 sm:py-2 px-1 text-[10px] sm:text-xs font-bold text-slate-800 shadow-2xs transition-all duration-200 hover:border-slate-800 hover:bg-slate-50 active:scale-[0.98] focus:outline-hidden focus-visible:ring-2 focus-visible:ring-slate-400"
                >
                  <Eye className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                  <span className="truncate">Options</span>
                </Link>

                {/* 2. Buy Now Button */}
                <Link
                  to={`/products/${product.slug}`}
                  className="flex min-h-[32px] sm:min-h-[40px] items-center justify-center gap-1 sm:gap-1.5 rounded-lg sm:rounded-xl py-1 sm:py-2 px-1 text-[10px] sm:text-xs font-extrabold text-white shadow-xs transition-all duration-200 active:scale-[0.98] cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] hover:shadow-md hover:shadow-[var(--color-primary)]/25"
                >
                  <Zap className="h-3 w-3 sm:h-3.5 sm:w-3.5 fill-amber-300 text-amber-300 shrink-0" />
                  <span className="truncate">
                    <span className="hidden sm:inline">Buy Now</span>
                    <span className="sm:hidden">Buy</span>
                  </span>
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-1 sm:gap-2">
                {/* 1. Add to Cart Button */}
                <button
                  type="button"
                  onClick={handleQuickAdd}
                  disabled={isAdding}
                  aria-label={`Add ${product.name} to cart`}
                  className={cn(
                    "flex min-h-[32px] sm:min-h-[40px] items-center justify-center gap-1 sm:gap-1.5 rounded-lg sm:rounded-xl py-1 sm:py-2 px-0.5 sm:px-2 text-[10px] sm:text-xs font-bold text-white shadow-2xs transition-all duration-200 active:scale-[0.98] cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-slate-400",
                    isAdded
                      ? "bg-[var(--color-primary-hover)] text-white shadow-xs"
                      : "bg-[var(--color-bg-dark)] hover:bg-slate-800 text-white"
                  )}
                >
                  {isAdded ? (
                    <>
                      <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5 animate-scale-in text-white shrink-0" />
                      <span className="truncate">Added!</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                      <span className="truncate">
                        <span className="hidden sm:inline">Add to </span>Cart
                      </span>
                    </>
                  )}
                </button>

                {/* 2. Buy Now Button */}
                <button
                  type="button"
                  onClick={handleBuyNow}
                  disabled={isBuyingNow}
                  aria-label={`Buy ${product.name} now`}
                  className="flex min-h-[32px] sm:min-h-[40px] items-center justify-center gap-1 sm:gap-1.5 rounded-lg sm:rounded-xl py-1 sm:py-2 px-0.5 sm:px-2 text-[10px] sm:text-xs font-extrabold text-white shadow-xs transition-all duration-200 active:scale-[0.98] cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] hover:shadow-md hover:shadow-[var(--color-primary)]/25 disabled:opacity-75"
                >
                  {isBuyingNow ? (
                    <>
                      <Loader2 className="h-3 w-3 sm:h-3.5 sm:w-3.5 animate-spin shrink-0" />
                      <span className="truncate">Wait...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="h-3 w-3 sm:h-3.5 sm:w-3.5 fill-amber-300 text-amber-300 shrink-0" />
                      <span className="truncate">
                        <span className="hidden sm:inline">Buy Now</span>
                        <span className="sm:hidden">Buy</span>
                      </span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
};

export const ProductCard = React.memo(ProductCardComponent);

export const ProductCardSkeleton: React.FC<{ className?: string }> = ({
  className,
}) => {
  return (
    <div
      className={cn(
        "flex flex-col rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-3 sm:p-4 animate-pulse",
        className
      )}
    >
      <div className="aspect-square w-full rounded-[var(--radius-card)] bg-slate-200/80" />
      <div className="mt-3.5 space-y-2">
        <div className="flex justify-between">
          <div className="h-3 w-16 rounded bg-slate-200" />
          <div className="h-3 w-20 rounded bg-slate-200" />
        </div>
        <div className="h-4 w-full rounded bg-slate-200" />
        <div className="h-4 w-3/4 rounded bg-slate-200" />
        <div className="h-5 w-24 rounded bg-slate-200 pt-1" />
        <div className="grid grid-cols-2 gap-1.5 sm:gap-2 mt-2">
          <div className="h-8 sm:h-10 rounded-lg sm:rounded-xl bg-slate-200" />
          <div className="h-8 sm:h-10 rounded-lg sm:rounded-xl bg-slate-200" />
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
