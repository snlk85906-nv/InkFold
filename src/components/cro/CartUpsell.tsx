import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Truck,
  Plus,
  Check,
  Sparkles,
  ShoppingBag,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { useProducts } from "@/hooks/useProducts";
import { useCROSettings } from "@/hooks/useCROSettings";
import { ImageWithFallback } from "@/components/common/ImageWithFallback";
import { formatPrice, cn } from "@/lib/utils";
import { toast } from "sonner";
import type { ProductListItem } from "@/types/product";

export interface CartUpsellProps {
  className?: string;
  onItemAdded?: (product: ProductListItem) => void;
}

export const CartUpsell: React.FC<CartUpsellProps> = ({
  className,
  onItemAdded,
}) => {
  const { cro, isLoading: isCroLoading } = useCROSettings();
  const { items, subtotal, summary, addItem } = useCart();
  const [addingId, setAddingId] = useState<string | null>(null);
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});

  const freeShippingThreshold =
    summary.freeShippingThreshold || cro.freeShippingThreshold || 999;
  const freeShippingRemaining = Math.max(0, freeShippingThreshold - subtotal);
  const isFreeShippingUnlocked = freeShippingRemaining <= 0;

  const progressPercent = Math.min(
    100,
    Math.round(
      ((freeShippingThreshold - freeShippingRemaining) / freeShippingThreshold) * 100
    )
  );

  // Fetch low-cost products for quick impulse add
  const { data: productsData, isLoading: isProductsLoading } = useProducts({
    limit: 12,
    sort: "price_asc",
  });

  // Check admin disable toggle
  if (!cro.cartUpsellEnabled && !isCroLoading) {
    return null;
  }

  // Only render on non-empty cart where free shipping isn't yet reached
  if (items.length === 0 || isFreeShippingUnlocked) {
    return null;
  }

  const allProducts = productsData?.products || [];
  // Exclude items already in cart
  const cartProductIds = new Set(items.map((i) => i.productId));
  const candidateProducts = allProducts.filter((p) => !cartProductIds.has(p.id));

  // Determine category of items in cart to prioritize related upsells
  const allProductsMap = new Map(allProducts.map((p) => [p.id, p]));
  const cartCategoryIds = new Set(
    items
      .map((i) => allProductsMap.get(i.productId)?.category_id)
      .filter(Boolean)
  );

  const sameCategoryProducts = candidateProducts.filter(
    (p) => p.category_id && cartCategoryIds.has(p.category_id)
  );

  const otherProducts = candidateProducts.filter(
    (p) => !p.category_id || !cartCategoryIds.has(p.category_id)
  );

  // Pick top 2-3 suggestions
  const suggestedProducts = [
    ...sameCategoryProducts,
    ...otherProducts,
  ].slice(0, 3);

  const handleQuickAdd = async (product: ProductListItem) => {
    if (addingId || addedIds[product.id]) return;

    setAddingId(product.id);
    try {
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
      } as any);

      setAddedIds((prev) => ({ ...prev, [product.id]: true }));
      toast.success(`Added ${product.name} to cart!`, {
        description: "Your cart progress toward FREE shipping has updated.",
      });

      if (onItemAdded) {
        onItemAdded(product);
      }

      setTimeout(() => {
        setAddedIds((prev) => {
          const next = { ...prev };
          delete next[product.id];
          return next;
        });
      }, 3000);
    } catch {
      toast.error("Failed to add product to cart.");
    } finally {
      setAddingId(null);
    }
  };

  return (
    <div
      className={cn(
        "rounded-3xl border border-emerald-200/90 bg-gradient-to-b from-emerald-50/90 via-emerald-50/40 to-white p-5 sm:p-6 shadow-xs space-y-5",
        className
      )}
    >
      {/* ── 1. Free Shipping Progress Header ── */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
              <Truck className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-heading text-xs sm:text-sm font-extrabold text-slate-900 leading-tight">
                Add <span className="text-emerald-700 font-black">{formatPrice(freeShippingRemaining)}</span> more for <span className="text-emerald-700">FREE Express Delivery</span>!
              </h3>
              <p className="text-[11px] text-slate-500">
                Unlock 100% free doorstep courier delivery anywhere in India.
              </p>
            </div>
          </div>
          <span className="rounded-lg bg-emerald-100 px-2 py-1 text-xs font-black text-emerald-800">
            {progressPercent}%
          </span>
        </div>

        {/* Progress Bar Track */}
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-emerald-200/60 p-0.5">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 transition-all duration-500 ease-out shadow-xs"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* ── 2. Suggested Low-Price Add-Ons ── */}
      {suggestedProducts.length > 0 && (
        <div className="space-y-3 pt-1 border-t border-emerald-100/80">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-800">
                Recommended Add-Ons to Unlock Free Shipping
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {suggestedProducts.map((product) => {
              const isAdded = !!addedIds[product.id];
              const isAdding = addingId === product.id;

              return (
                <div
                  key={product.id}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-3 shadow-2xs hover:border-emerald-300 hover:shadow-xs transition-all duration-200"
                >
                  <div className="flex items-start gap-3 sm:flex-col sm:gap-2">
                    {/* Thumbnail */}
                    <Link
                      to={`/products/${product.slug}`}
                      className="relative h-16 w-16 sm:h-28 sm:w-full shrink-0 overflow-hidden rounded-xl bg-slate-100"
                    >
                      <ImageWithFallback
                        src={product.primary_image}
                        alt={product.name}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        containerClassName="h-full w-full"
                      />
                    </Link>

                    {/* Meta */}
                    <div className="min-w-0 flex-1 space-y-1">
                      <Link
                        to={`/products/${product.slug}`}
                        className="block font-heading text-xs font-bold text-slate-900 line-clamp-2 hover:text-emerald-600 transition"
                        title={product.name}
                      >
                        {product.name}
                      </Link>

                      <div className="flex items-baseline gap-1.5">
                        <span className="font-heading text-xs sm:text-sm font-extrabold text-slate-900">
                          {formatPrice(product.base_price)}
                        </span>
                        {product.compare_at_price &&
                          product.compare_at_price > product.base_price && (
                            <span className="text-[10px] text-slate-400 line-through">
                              {formatPrice(product.compare_at_price)}
                            </span>
                          )}
                      </div>
                    </div>
                  </div>

                  {/* Quick Add Button */}
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => handleQuickAdd(product)}
                      disabled={isAdding || isAdded}
                      className={cn(
                        "flex w-full items-center justify-center gap-1.5 rounded-xl py-2 px-3 text-xs font-bold transition-all duration-200 active:scale-98 cursor-pointer disabled:cursor-default",
                        isAdded
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-900 text-white hover:bg-emerald-600 shadow-2xs"
                      )}
                    >
                      {isAdded ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>Added!</span>
                        </>
                      ) : isAdding ? (
                        <span>Adding...</span>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" />
                          <span>Add to Cart</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default CartUpsell;
