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
  RotateCcw,
  Tag,
  CheckCircle2,
  X,
  Lock,
  Sparkles,
  ArrowLeft,
  Headphones,
  Check,
  Percent,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { SEOHead } from "@/components/common/SEOHead";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { EmptyState } from "@/components/common/EmptyState";
import { PriceDisplay } from "@/components/common/PriceDisplay";
import { ImageWithFallback } from "@/components/common/ImageWithFallback";
import { ProductCard } from "@/components/product/ProductCard";
import { CartUpsell } from "@/components/cro/CartUpsell";
import { CheckoutAuthGate } from "@/components/checkout";
import { useCart } from "@/hooks/useCart";
import { useAuth } from "@/hooks/useAuth";
import { useIntegrationsSettings } from "@/hooks/useStoreSettings";
import { useFeaturedProducts } from "@/hooks/useProducts";
import { shopifyCheckout } from "@/integrations";
import { formatPrice, cn } from "@/lib/utils";

export const CartPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { integrations } = useIntegrationsSettings();
  const [isRedirectingShopify, setIsRedirectingShopify] = useState(false);
  const [showAuthGate, setShowAuthGate] = useState(false);
  const {
    items,
    itemCount,
    subtotal,
    savings,
    total,
    summary,
    appliedCoupon,
    updateQuantity,
    removeItem,
    clearCart,
    applyCoupon,
    removeCoupon,
    isLoading: isCartLoading,
  } = useCart();

  const [couponInput, setCouponInput] = useState("");
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);

  // Fetch upsell / recommended products
  const { data: featuredProducts = [], isLoading: isUpsellLoading } = useFeaturedProducts(8);

  // Filter out products currently in cart from the upsell list
  const upsellProducts = featuredProducts
    .filter((product) => !items.some((item) => item.productId === product.id))
    .slice(0, 4);

  const { freeShippingThreshold, freeShippingRemaining, isFreeShippingEligible } = summary;
  const progressPercent = Math.min(
    100,
    Math.round(((freeShippingThreshold - freeShippingRemaining) / freeShippingThreshold) * 100)
  );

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
      setCouponError("Failed to apply discount code. Please try again.");
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  const handleProceedToCheckout = async () => {
    if (integrations?.shopify?.enabled && integrations?.shopify?.checkout_mode === "shopify") {
      setIsRedirectingShopify(true);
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
        console.warn("[CartPage] Shopify checkout redirect note:", err);
      } finally {
        setIsRedirectingShopify(false);
      }
    }

    if (!isAuthenticated) {
      setShowAuthGate(true);
      return;
    }

    navigate("/checkout");
  };

  return (
    <div className="min-h-screen bg-[var(--color-bg-secondary)]/60 pb-20 pt-4 sm:pt-6">
      <SEOHead
        title="Your Cart"
        description="Review items in your stationery cart, apply coupon codes, and proceed to secure checkout for notebooks, pens, and desk essentials."
        canonicalPath="/cart"
        noIndex={true}
      />

      <Container>
        {/* Breadcrumb Navigation */}
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Products", href: "/products" },
            { label: "Shopping Cart", current: true },
          ]}
          className="mb-4 sm:mb-6"
        />

        {/* Page Header */}
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-3 sm:gap-3.5">
              <div className="inline-flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-primary)]/15 text-[var(--color-primary-dark)] shadow-2xs">
                <ShoppingBag className="h-5 w-5" />
              </div>
              <h1 className="font-heading text-2xl font-extrabold tracking-tight text-[var(--color-text-primary)] sm:text-3xl leading-tight">
                Shopping Cart
              </h1>
            </div>
            <p className="mt-1 text-xs text-[var(--color-text-secondary)] sm:text-sm">
              {itemCount > 0 ? (
                <>
                  You have <span className="font-bold text-[var(--color-text-primary)]">{itemCount}</span> {itemCount === 1 ? "item" : "items"} in your cart.
                </>
              ) : (
                "Your cart is currently empty."
              )}
            </p>
          </div>

          {items.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={clearCart}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-danger)] transition-colors py-1.5 px-3 rounded-[var(--radius-button)] hover:bg-red-50 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear Entire Cart
              </button>
            </div>
          )}
        </div>

        {/* Empty State */}
        {items.length === 0 ? (
          <div className="space-y-12">
            <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-white p-8 sm:p-12 shadow-xs text-center">
              <EmptyState
                icon={ShoppingBag}
                title="Your desk is looking a little empty…"
                description="Fill it with buttery 160 GSM notebooks, archival pens, and cheerful desk companions."
                action={{
                  label: "Start Shopping",
                  href: "/products",
                  variant: "primary",
                  icon: <ArrowRight className="h-4 w-4" />,
                }}
                size="lg"
              />

              <div className="mt-8 pt-6 border-t border-[var(--color-border)]">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)] mb-3">
                  Or explore popular stationery categories:
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {[
                    { label: "Notebooks & Journals", href: "/category/notebooks" },
                    { label: "Pens & Writing", href: "/category/pens" },
                    { label: "Art & Craft", href: "/category/art" },
                    { label: "Paper & Notes", href: "/category/paper" },
                  ].map((cat) => (
                    <Link
                      key={cat.href}
                      to={cat.href}
                      className="px-3.5 py-1.5 text-xs font-medium rounded-full bg-[var(--color-paper)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] hover:border-[var(--color-primary)] transition-colors"
                    >
                      {cat.label}
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            {/* Popular Products Carousel / Discovery when cart is empty */}
            {featuredProducts.length > 0 && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-heading text-lg font-bold text-[var(--color-text-primary)] sm:text-xl">
                      Explore Best Selling Essentials
                    </h2>
                    <p className="text-xs text-[var(--color-text-secondary)] sm:text-sm">
                      Top-rated stationery essentials chosen by our community
                    </p>
                  </div>
                  <Link
                    to="/products"
                    className="text-xs sm:text-sm font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-dark)] inline-flex items-center gap-1"
                  >
                    View All <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 sm:gap-6">
                  {featuredProducts.slice(0, 4).map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Active Cart Two-Column Layout */
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            {/* Left 65% Column: Line Items List & Shipping Progress */}
            <div className="space-y-6 lg:col-span-7 xl:col-span-8">
              {/* Free Shipping Progress Indicator & Cart Upsell */}
              {!isFreeShippingEligible ? (
                <CartUpsell />
              ) : (
                <div className="rounded-[var(--radius-card)] border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 p-4 sm:p-5 shadow-2xs">
                  <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-slate-800 mb-2">
                    <div className="flex items-center gap-2">
                      <div className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-button)] bg-[var(--color-primary)] text-white">
                        <Truck className="h-4 w-4" />
                      </div>
                      <span className="text-[var(--color-primary-dark)]">
                        🎉 Great news! You've unlocked <strong className="font-extrabold text-[var(--color-primary-dark)]">100% FREE Express Delivery</strong>!
                      </span>
                    </div>
                    <span className="rounded-md bg-[var(--color-primary)]/20 px-2 py-0.5 text-xs font-black text-[var(--color-primary-dark)]">
                      100%
                    </span>
                  </div>

                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--color-primary)]/20">
                    <div className="h-full rounded-full bg-[var(--color-primary)] w-full transition-all duration-500 ease-out" />
                  </div>
                </div>
              )}

              {/* Line Items Container */}
              <div className="overflow-hidden rounded-[var(--radius-card)] border border-slate-200/80 bg-white shadow-xs">
                <div className="border-b border-slate-100 bg-[var(--color-bg-secondary)]/50 px-6 py-4">
                  <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-slate-600">
                    Cart Items ({itemCount})
                  </h2>
                </div>

                <div className="divide-y divide-slate-100">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col gap-4 p-4 sm:p-6 sm:flex-row sm:items-center sm:justify-between transition-colors hover:bg-[var(--color-bg-secondary)]/40"
                    >
                      {/* Product Thumbnail & Main Details */}
                      <div className="flex items-start gap-4 min-w-0 flex-1">
                        <Link
                          to={`/products/${item.productSlug}`}
                          className="relative h-20 w-20 sm:h-24 sm:w-24 shrink-0 overflow-hidden rounded-[var(--radius-card)] bg-[var(--color-bg-secondary)] border border-slate-200/80 group"
                        >
                          <ImageWithFallback
                            src={item.imageUrl}
                            alt={item.productName}
                            aspectRatio="square"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        </Link>

                        <div className="flex-1 min-w-0 space-y-1">
                          <Link
                            to={`/products/${item.productSlug}`}
                            className="font-heading text-sm sm:text-base font-bold text-[var(--color-text-primary)] hover:text-[var(--color-primary)] transition line-clamp-2 leading-snug"
                          >
                            {item.productName}
                          </Link>

                          {/* Variant & Bundle Badges */}
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            {item.bundleName && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-[var(--color-primary)]/10 px-2 py-0.5 text-[11px] font-bold text-[var(--color-primary-dark)] border border-[var(--color-primary)]/20">
                                <Sparkles className="h-3 w-3" />
                                {item.bundleName}
                              </span>
                            )}
                            {item.variantName && (
                              <span className="rounded-md bg-[var(--color-bg-tertiary)] px-2 py-0.5 text-[11px] font-medium text-slate-600 border border-slate-200/60">
                                {item.variantName}
                              </span>
                            )}
                            {item.sku && (
                              <span className="text-[10px] text-[var(--color-text-muted)] font-mono">
                                SKU: {item.sku}
                              </span>
                            )}
                          </div>

                          {/* Unit Price on Mobile / Subtitle */}
                          <div className="text-xs text-[var(--color-text-secondary)] pt-0.5">
                            Unit Price: <span className="font-semibold text-[var(--color-text-primary)]">{formatPrice(item.unitPrice)}</span>
                            {item.originalPrice > item.unitPrice && (
                              <span className="ml-1.5 text-[var(--color-text-muted)] line-through">
                                {formatPrice(item.originalPrice)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Controls & Price Block */}
                      <div className="flex items-center justify-between sm:justify-end sm:gap-6 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                        {/* Inline Quantity Stepper */}
                        <div className="flex items-center rounded-[var(--radius-button)] border border-slate-200 bg-[var(--color-bg-secondary)] p-0.5 shadow-2xs">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            aria-label="Decrease quantity"
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-white hover:text-[var(--color-text-primary)] transition active:scale-90"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-9 text-center text-xs sm:text-sm font-bold text-[var(--color-text-primary)]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            aria-label="Increase quantity"
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-white hover:text-[var(--color-text-primary)] transition active:scale-90"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {/* Total Price for this Line Item */}
                        <div className="text-right sm:min-w-[100px]">
                          <div className="font-heading text-sm sm:text-base font-extrabold text-[var(--color-text-primary)]">
                            {formatPrice(item.unitPrice * item.quantity)}
                          </div>
                          {item.originalPrice > item.unitPrice && (
                            <div className="text-[11px] text-[var(--color-text-muted)] line-through">
                              {formatPrice(item.originalPrice * item.quantity)}
                            </div>
                          )}
                        </div>

                        {/* Remove Button */}
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          aria-label={`Remove ${item.productName} from cart`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--color-text-muted)] hover:bg-red-50 hover:text-[var(--color-danger)] transition cursor-pointer"
                          title="Remove item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Bottom Card Footer Actions */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-slate-100 bg-[var(--color-bg-secondary)]/50 p-4 sm:px-6">
                  <Link
                    to="/products"
                    className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-700 hover:text-[var(--color-primary)] transition"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Continue Shopping
                  </Link>

                  <div className="flex items-center gap-1.5 text-xs text-[var(--color-text-secondary)]">
                    <CheckCircle2 className="h-4 w-4 text-[var(--color-primary)]" />
                    <span>Prices include all applicable GST & taxes</span>
                  </div>
                </div>
              </div>

              {/* Cart Upsell / Frequently Bought Together Section */}
              {upsellProducts.length > 0 && (
                <div className="rounded-[var(--radius-card)] border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-heading text-base sm:text-lg font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-[var(--color-accent)]" />
                        Frequently Bought Together
                      </h3>
                      <p className="text-xs text-[var(--color-text-secondary)]">
                        Customers who bought these items also added:
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
                    {upsellProducts.slice(0, 3).map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right 35% Column: Sticky Order Summary Card */}
            <div className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24 space-y-4">
              <div className="rounded-[var(--radius-card)] border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-card)] space-y-6">
                <h2 className="font-heading text-lg font-extrabold text-[var(--color-text-primary)] border-b border-slate-100 pb-4 flex items-center justify-between">
                  <span>Order Summary</span>
                  <span className="rounded-[var(--radius-badge)] bg-[var(--color-primary)]/10 px-2.5 py-0.5 text-xs font-bold text-[var(--color-primary-dark)]">
                    {itemCount} {itemCount === 1 ? "Item" : "Items"}
                  </span>
                </h2>

                {/* Coupon Code Section */}
                <div className="space-y-2">
                  <label htmlFor="coupon-input" className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <Tag className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                    Have a promo coupon?
                  </label>

                  {appliedCoupon ? (
                    <div className="flex items-center justify-between rounded-[var(--radius-button)] bg-[var(--color-primary)]/10 border border-[var(--color-primary)]/20 px-3.5 py-2.5">
                      <div className="flex items-center gap-2">
                        <Percent className="h-4 w-4 text-[var(--color-primary)]" />
                        <div>
                          <div className="text-xs font-bold text-[var(--color-primary-dark)] font-mono">
                            {appliedCoupon.code}
                          </div>
                          <div className="text-[11px] text-[var(--color-primary-dark)] font-medium">
                            Saved {formatPrice(appliedCoupon.discountAmount)}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={removeCoupon}
                        className="text-xs text-[var(--color-danger)] hover:text-red-700 font-bold p-1 rounded-md hover:bg-red-50 cursor-pointer"
                        title="Remove coupon"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleApplyCoupon} className="space-y-2">
                      <div className="flex gap-2">
                        <input
                          id="coupon-input"
                          type="text"
                          value={couponInput}
                          onChange={(e) => {
                            setCouponInput(e.target.value.toUpperCase());
                            setCouponError(null);
                          }}
                          placeholder="e.g. WELCOME10"
                          disabled={isApplyingCoupon || isCartLoading}
                          className="flex-1 uppercase font-mono rounded-[var(--radius-button)] border border-slate-200 bg-[var(--color-bg-secondary)]/50 px-3.5 py-2 text-xs sm:text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-primary)] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 transition"
                        />
                        <Button
                          type="submit"
                          size="sm"
                          variant="secondary"
                          loading={isApplyingCoupon}
                          disabled={!couponInput.trim()}
                          className="px-4"
                        >
                          Apply
                        </Button>
                      </div>

                      {couponError && (
                        <p className="text-xs font-medium text-[var(--color-danger)]">{couponError}</p>
                      )}

                      <div className="flex items-center justify-between text-[11px] text-[var(--color-text-muted)] pt-0.5">
                        <span>Hint: Use code <strong className="text-[var(--color-primary)] font-mono">WELCOME10</strong> for 10% off</span>
                      </div>
                    </form>
                  )}
                </div>

                {/* Cost Calculations Breakdown */}
                <div className="space-y-3 border-t border-slate-100 pt-4 text-sm text-slate-600">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-semibold text-[var(--color-text-primary)]">{formatPrice(subtotal)}</span>
                  </div>

                  {savings > 0 && (
                    <div className="flex justify-between text-[var(--color-primary)] font-medium">
                      <span className="flex items-center gap-1">
                        <Tag className="h-3.5 w-3.5" />
                        Discounts & Deals
                      </span>
                      <span>-{formatPrice(savings)}</span>
                    </div>
                  )}

                  <div className="flex justify-between">
                    <span className="flex items-center gap-1">
                      <Truck className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
                      Estimated Shipping
                    </span>
                    <span>
                      {isFreeShippingEligible ? (
                        <span className="rounded-[var(--radius-badge)] bg-[var(--color-primary)]/15 px-2 py-0.5 text-xs font-extrabold uppercase text-[var(--color-primary-dark)]">
                          FREE
                        </span>
                      ) : (
                        <span className="font-semibold text-[var(--color-text-primary)]">{formatPrice(summary.shipping)}</span>
                      )}
                    </span>
                  </div>

                  <div className="flex justify-between text-xs text-[var(--color-text-secondary)]">
                    <span>Estimated Tax (GST Included)</span>
                    <span className="font-medium text-slate-700">₹0</span>
                  </div>

                  {/* Net Payable Total */}
                  <div className="border-t border-slate-200 pt-4">
                    <div className="flex items-baseline justify-between">
                      <div>
                        <span className="font-heading text-base font-extrabold text-[var(--color-text-primary)]">Total Payable</span>
                        <p className="text-[11px] text-[var(--color-text-muted)]">Includes all taxes</p>
                      </div>
                      <span className="font-heading text-2xl sm:text-3xl font-extrabold text-[var(--color-primary-dark)]">
                        {formatPrice(total)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Primary Proceed to Checkout CTA */}
                <div className="space-y-3 pt-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    fullWidth
                    onClick={handleProceedToCheckout}
                    rightIcon={<ArrowRight className="h-5 w-5" />}
                    className="py-4 text-base font-bold shadow-[var(--shadow-card)] rounded-[var(--radius-button)]"
                  >
                    Proceed to Checkout
                  </Button>

                  <p className="text-center text-[11px] text-[var(--color-text-muted)] flex items-center justify-center gap-1.5">
                    <Lock className="h-3 w-3 text-[var(--color-primary)]" />
                    Encrypted with 256-bit bank-grade SSL security
                  </p>
                </div>

                {/* Trust Badges List */}
                <div className="border-t border-slate-100 pt-5 space-y-3">
                  <div className="grid grid-cols-2 gap-3 text-xs text-slate-600">
                    <div className="flex items-center gap-2 rounded-[var(--radius-card)] bg-[var(--color-bg-secondary)] p-2.5 border border-slate-100">
                      <ShieldCheck className="h-4 w-4 text-[var(--color-primary)] shrink-0" />
                      <span className="font-medium text-[11px] leading-tight">100% Genuine Certified</span>
                    </div>

                    <div className="flex items-center gap-2 rounded-[var(--radius-card)] bg-[var(--color-bg-secondary)] p-2.5 border border-slate-100">
                      <RotateCcw className="h-4 w-4 text-[var(--color-primary)] shrink-0" />
                      <span className="font-medium text-[11px] leading-tight">7-Day Easy Returns</span>
                    </div>

                    <div className="flex items-center gap-2 rounded-[var(--radius-card)] bg-[var(--color-bg-secondary)] p-2.5 border border-slate-100">
                      <Truck className="h-4 w-4 text-[var(--color-primary)] shrink-0" />
                      <span className="font-medium text-[11px] leading-tight">Fast All-India Dispatch</span>
                    </div>

                    <div className="flex items-center gap-2 rounded-[var(--radius-card)] bg-[var(--color-bg-secondary)] p-2.5 border border-slate-100">
                      <Headphones className="h-4 w-4 text-[var(--color-primary)] shrink-0" />
                      <span className="font-medium text-[11px] leading-tight">24/7 Expert Support</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </Container>
      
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
    </div>
  );
};

export default CartPage;
