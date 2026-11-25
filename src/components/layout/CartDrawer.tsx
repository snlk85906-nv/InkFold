import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  ShieldCheck,
  Truck,
  Sparkles,
  Lock,
  Tag,
  X,
  Percent,
} from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { CheckoutAuthGate } from "@/components/checkout";
import { useCart } from "@/hooks/useCart";
import { useAuth } from "@/hooks/useAuth";
import { useIntegrationsSettings } from "@/hooks/useStoreSettings";
import { shopifyCheckout } from "@/integrations";
import { PriceDisplay } from "@/components/common/PriceDisplay";
import { ImageWithFallback } from "@/components/common/ImageWithFallback";
import { FreeShippingBar } from "@/components/common/FreeShippingBar";
import { formatPrice, cn } from "@/lib/utils";

const EMPTY_STATE_CATEGORIES = [
  { label: "Notebooks & Journals", href: "/category/notebooks-journals" },
  { label: "Pens & Writing", href: "/category/pens-writing" },
  { label: "Art & Craft", href: "/category/art-craft" },
  { label: "Paper & Notes", href: "/category/paper-pads" },
];

export const CartDrawer: React.FC = () => {
  const {
    items,
    isOpen,
    closeCart,
    itemCount,
    subtotal,
    savings,
    total,
    summary,
    updateQuantity,
    removeItem,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
  } = useCart();

  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { integrations } = useIntegrationsSettings();
  const [isRedirecting, setIsRedirecting] = React.useState(false);
  const [showAuthGate, setShowAuthGate] = React.useState(false);

  const [couponInput, setCouponInput] = useState("");
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;

    setCouponError(null);
    setIsApplyingCoupon(true);
    try {
      const res = await applyCoupon(couponInput.trim());
      if (res.success) {
        setCouponInput("");
      } else {
        setCouponError(res.message);
      }
    } catch {
      setCouponError("Failed to apply coupon. Try again.");
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  const { freeShippingThreshold, freeShippingRemaining, isFreeShippingEligible } = summary;
  const progressPercent = Math.min(
    100,
    Math.round(((freeShippingThreshold - freeShippingRemaining) / freeShippingThreshold) * 100)
  );

  const handleCheckout = async () => {
    if (integrations?.shopify?.enabled && integrations?.shopify?.checkout_mode === "shopify") {
      setIsRedirecting(true);
      try {
        const cart = await shopifyCheckout.createShopifyCart(
          items,
          integrations.shopify.shop_domain,
          integrations.shopify.storefront_access_token
        );
        if (cart?.checkoutUrl) {
          shopifyCheckout.redirectToShopifyCheckout(cart.checkoutUrl);
          return;
        }
      } catch (err) {
        console.warn("[CartDrawer] Shopify checkout redirect note:", err);
      } finally {
        setIsRedirecting(false);
      }
    }

    if (!isAuthenticated) {
      closeCart();
      setShowAuthGate(true);
      return;
    }

    closeCart();
    navigate("/checkout");
  };

  const handleViewCart = () => {
    closeCart();
    navigate("/cart");
  };

  return (
    <>
      <Sheet
      isOpen={isOpen}
      onClose={closeCart}
      side="right"
      size="md"
      className="bg-white flex flex-col"
      bodyClassName="p-0 flex-1 overflow-hidden flex flex-col"
      showCloseButton={true}
      title={
        <div className="flex items-center gap-2">
          <ShoppingBag className="h-5 w-5 text-[var(--color-primary)]" />
          <span className="font-heading font-extrabold text-base text-[var(--color-text-primary)]">
            Your Cart ({itemCount} {itemCount === 1 ? "item" : "items"})
          </span>
        </div>
      }
    >
      <div className="flex flex-col h-full justify-between">
        {/* Top Free Shipping Progress Bar */}
        <div className="border-b border-[var(--color-border,#E8E6DD)] bg-[var(--color-paper,#FAF9F5)] px-4 py-2.5 shrink-0">
          <FreeShippingBar cartTotal={subtotal} position="cart" className="border-0 bg-transparent p-0 shadow-none" />
        </div>

        {/* Middle Line Items List */}
        <div className="flex-1 overflow-y-auto px-5 py-3 divide-y divide-slate-100">
          {items.length === 0 ? (
            /* Empty State (PRD §8.4) */
            <div className="flex flex-col items-center justify-center py-12 text-center space-y-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--color-primary-light,#EEF2FF)] text-[var(--color-primary,#4F46E5)]">
                <ShoppingBag className="h-8 w-8 opacity-80" />
              </div>
              <div className="space-y-1">
                <h3 className="font-heading text-lg font-bold text-[var(--color-text-primary)]">
                  Your desk is looking a little empty…
                </h3>
                <p className="text-xs text-[var(--color-text-secondary)] max-w-xs leading-relaxed">
                  Fill it with buttery 160 GSM notebooks, archival pens, and cheerful desk companions.
                </p>
              </div>
              <Link
                to="/products"
                onClick={closeCart}
                className="inline-flex items-center justify-center rounded-[var(--radius-button)] bg-[var(--color-primary)] px-6 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[var(--color-primary-hover)] transition"
              >
                Start Shopping
              </Link>

              {/* 4 Category Quick Chips */}
              <div className="pt-4 border-t border-[var(--color-border,#E8E6DD)] w-full">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-2.5">
                  Popular Categories
                </p>
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {EMPTY_STATE_CATEGORIES.map((cat) => (
                    <Link
                      key={cat.href}
                      to={cat.href}
                      onClick={closeCart}
                      className="rounded-full border border-[var(--color-border,#E8E6DD)] bg-[var(--color-paper,#FAF9F5)] px-3 py-1 text-[11px] font-semibold text-[var(--color-text,#1B1B33)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition"
                    >
                      {cat.label}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* Items List */
            <div className="space-y-4 py-2">
              {items.map((item) => (
                <div key={item.id} className="flex gap-3.5 pt-3 first:pt-0">
                  {/* Thumbnail */}
                  <Link
                    to={`/products/${item.productSlug}`}
                    onClick={closeCart}
                    className="relative h-20 w-20 shrink-0 overflow-hidden rounded-[var(--radius-card)] bg-[var(--color-bg-secondary)] border border-slate-200/80"
                  >
                    <ImageWithFallback
                      src={item.imageUrl}
                      alt={item.productName}
                      aspectRatio="square"
                      className="h-full w-full object-cover"
                    />
                  </Link>

                  {/* Item Details */}
                  <div className="flex flex-1 flex-col justify-between min-w-0">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/products/${item.productSlug}`}
                          onClick={closeCart}
                          className="font-heading text-xs sm:text-sm font-bold text-[var(--color-text-primary)] hover:text-[var(--color-primary)] transition line-clamp-1"
                        >
                          {item.productName}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          aria-label="Remove item"
                          className="text-[var(--color-text-muted)] hover:text-[var(--color-danger)] transition p-0.5 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {/* Variant or Bundle Badges */}
                      <div className="mt-0.5 flex flex-wrap items-center gap-1">
                        {item.bundleName && (
                          <span className="inline-flex items-center gap-0.5 rounded-[var(--radius-badge)] bg-[var(--color-primary)]/10 px-1.5 py-0.5 text-[10px] font-bold text-[var(--color-primary-dark)]">
                            <Sparkles className="h-2.5 w-2.5" />
                            {item.bundleName}
                          </span>
                        )}
                        {item.variantName && (
                          <span className="rounded-[var(--radius-badge)] bg-[var(--color-bg-tertiary)] px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                            {item.variantName}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Stepper & Price Display */}
                    <div className="flex items-center justify-between mt-2">
                      {/* Quantity Stepper */}
                      <div className="flex items-center rounded-[var(--radius-button)] border border-slate-200 bg-[var(--color-bg-secondary)]">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="flex h-7 w-7 items-center justify-center text-slate-600 hover:bg-slate-200/70 hover:text-[var(--color-text-primary)] transition rounded-l-lg"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-8 text-center text-xs font-bold text-[var(--color-text-primary)]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="flex h-7 w-7 items-center justify-center text-slate-600 hover:bg-slate-200/70 hover:text-[var(--color-text-primary)] transition rounded-r-lg"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      {/* Price */}
                      <div className="text-right">
                        <PriceDisplay
                          price={item.unitPrice * item.quantity}
                          compareAtPrice={
                            item.originalPrice
                              ? item.originalPrice * item.quantity
                              : undefined
                          }
                          size="xs"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bottom Checkout & Actions Footer */}
        {items.length > 0 && (
          <div className="border-t border-slate-100 bg-[var(--color-bg-secondary)]/80 p-5 space-y-3 shrink-0">
            {/* Coupon Code Drawer Section */}
            <div className="space-y-1.5">
              {appliedCoupon ? (
                <div className="flex items-center justify-between rounded-lg bg-[var(--color-primary)]/10 border border-[var(--color-primary)]/20 px-2.5 py-1.5 text-xs">
                  <div className="flex items-center gap-1.5">
                    <Percent className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                    <span className="font-mono font-bold text-[var(--color-primary-dark)] text-[11px]">
                      {appliedCoupon.code}
                    </span>
                    <span className="text-[10px] text-[var(--color-primary-dark)]">
                      (-{formatPrice(appliedCoupon.discountAmount)})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={removeCoupon}
                    className="text-slate-400 hover:text-red-600 p-0.5 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => {
                      setCouponInput(e.target.value.toUpperCase());
                      setCouponError(null);
                    }}
                    placeholder="Coupon code (e.g. INK10)"
                    className="flex-1 font-mono uppercase text-xs rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[var(--color-primary)]"
                  />
                  <button
                    type="submit"
                    disabled={!couponInput.trim() || isApplyingCoupon}
                    className="rounded-lg bg-[var(--color-bg-dark)] px-3 py-1.5 text-xs font-bold text-white hover:bg-[var(--color-primary)] transition disabled:opacity-50 cursor-pointer"
                  >
                    Apply
                  </button>
                </form>
              )}
              {couponError && (
                <p className="text-[10px] text-red-600 font-medium">{couponError}</p>
              )}
            </div>

            {/* Subtotal & Savings Row */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>Subtotal</span>
                <span className="font-bold text-[var(--color-text-primary)]">{formatPrice(subtotal)}</span>
              </div>

              {savings > 0 && (
                <div className="flex items-center justify-between text-xs text-[var(--color-primary)] font-semibold">
                  <span>Total Savings</span>
                  <span>-{formatPrice(savings)}</span>
                </div>
              )}

              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>Estimated Shipping</span>
                <span className="font-semibold text-[var(--color-text-primary)]">
                  {isFreeShippingEligible ? (
                    <span className="text-[var(--color-primary)] uppercase font-bold text-[11px]">
                      FREE
                    </span>
                  ) : (
                    formatPrice(summary.shipping)
                  )}
                </span>
              </div>

              <div className="border-t border-slate-200/80 pt-2 flex items-center justify-between text-sm font-black text-[var(--color-text-primary)]">
                <span>Estimated Total</span>
                <span className="text-base text-[var(--color-primary-dark)]">{formatPrice(total)}</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={handleCheckout}
                className="btn btn-primary rounded-[var(--radius-button)] w-full py-3.5 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)] transition-all cursor-pointer"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Proceed to Checkout</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={handleViewCart}
                className="btn btn-outline rounded-[var(--radius-button)] w-full py-2.5 text-xs font-bold text-center cursor-pointer"
              >
                View Full Cart ({itemCount})
              </button>
            </div>

            {/* Security Guarantee Note */}
            <div className="flex items-center justify-center gap-1.5 text-[10px] text-[var(--color-text-muted)] font-medium pt-1">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--color-primary)]" />
              <span>7-Day Easy Returns • Free Shipping ₹499+ • Secure SSL Checkout</span>
            </div>
          </div>
        )}
      </div>
    </Sheet>

    {/* Checkout Authentication Gate Modal */}
    <CheckoutAuthGate
      isOpen={showAuthGate}
      onClose={() => setShowAuthGate(false)}
      onAuthSuccess={() => {
        setShowAuthGate(false);
        navigate("/checkout");
      }}
      onGuestContinue={() => {
        setShowAuthGate(false);
        navigate("/checkout");
      }}
      redirectUrl="/checkout"
    />
  </>
  );
};

export default CartDrawer;
