import React, { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  CheckCircle2,
  Package,
  Truck,
  MapPin,
  CreditCard,
  Banknote,
  ArrowRight,
  ShoppingBag,
  ExternalLink,
  MessageCircle,
  Clock,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { SEOHead } from "@/components/common/SEOHead";
import { ImageWithFallback } from "@/components/common/ImageWithFallback";
import { formatPrice, formatDate } from "@/lib/utils";
import { WhatsAppBrandIcon } from "@/components/icons";
import { DEFAULT_SUPPORT_INFO } from "@/config/constants";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useOrderNumberSettings } from "@/hooks/useOrderNumberingSettings";
import { formatDisplayOrderNumber, previewOrderNumber } from "@/lib/orderNumbering";
import type { StoreInfo } from "@/types/storeSettings";
import { integrationManager } from "@/integrations";
import type { CartItem } from "@/types/cart";

interface LocationStateOrder {
  id?: string;
  order_number?: string;
  email?: string;
  phone?: string;
  items?: CartItem[];
  subtotal?: number;
  discount?: number;
  shipping?: number;
  total?: number;
  payment_method?: string;
  payment_status?: string;
  shipping_address?: {
    full_name: string;
    phone: string;
    email?: string;
    address_line_1: string;
    address_line_2?: string | null;
    city: string;
    state: string;
    pin_code: string;
    country?: string;
  };
  created_at?: string;
}

export const OrderConfirmationPage: React.FC = () => {
  const location = useLocation();
  const order: LocationStateOrder | undefined = location.state?.order;
  const { data: storeInfo } = useStoreSettings<StoreInfo>("store_info");
  const { data: orderNumberSettings } = useOrderNumberSettings();

  const whatsappUrl = storeInfo?.whatsapp_number
    ? `https://wa.me/${storeInfo.whatsapp_number.replace(/\D/g, "")}`
    : DEFAULT_SUPPORT_INFO.whatsappUrl;

  // Fallback defaults if accessed directly or on page refresh
  const fallbackOrderNumber = orderNumberSettings
    ? previewOrderNumber(orderNumberSettings, { seqValue: orderNumberSettings.start_number || 1 })
    : "INK-2627-00001";
  const orderNumber = order?.order_number || fallbackOrderNumber;
  const displayOrderNumber = formatDisplayOrderNumber(
    orderNumber,
    orderNumberSettings?.show_hash_prefix ?? true
  );
  const orderDate = order?.created_at ? formatDate(order.created_at, "long") : formatDate(new Date(), "long");
  const recipientEmail = order ? (order.email || "").trim() : "customer@example.com";
  const recipientPhone = order?.phone || "+91 98765 43210";
  const paymentMethod = order?.payment_method || "razorpay";
  const isCod = paymentMethod === "cod";

  const subtotal = order?.subtotal ?? 349;
  const discount = order?.discount ?? 0;
  const shipping = order?.shipping ?? 0;
  const total = order?.total ?? 349;

  const items = order?.items || [
    {
      id: "demo-item-1",
      productId: "demo-1",
      productSlug: "dotted-journal-a5",
      productName: "A5 Dotted Journal — 160 GSM, Hardcover",
      unitPrice: 349,
      originalPrice: 499,
      quantity: 1,
      imageUrl: "https://images.unsplash.com/photo-1544816155-12df9643f363?w=400&q=80",
      bundleName: "Community Favorite",
    },
  ];

  const shippingAddress = order?.shipping_address || {
    full_name: "Valued Customer",
    phone: recipientPhone,
    address_line_1: "102, Green Avenue, Main Road",
    address_line_2: "Near City Center",
    city: "Mumbai",
    state: "Maharashtra",
    pin_code: "400001",
    country: "India",
  };

  // Calculate estimated delivery date: 3-5 business days from now
  const estDeliveryStart = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
  const estDeliveryEnd = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
  const formattedDeliveryWindow = `${formatDate(estDeliveryStart, "short")} – ${formatDate(estDeliveryEnd, "short")}`;

  // Track Purchase Event (GA4, Meta Pixel)
  const hasTrackedPurchase = useRef(false);
  useEffect(() => {
    if (hasTrackedPurchase.current) return;
    hasTrackedPurchase.current = true;

    try {
      integrationManager.trackPurchase({
        order_number: orderNumber,
        id: order?.id || orderNumber,
        total,
        subtotal,
        discount_amount: discount,
        shipping_amount: shipping,
        payment_method: paymentMethod,
        currency: "INR",
        items: items.map((i) => ({
          sku: i.sku || i.productId,
          product_id: i.productId,
          product_name: i.productName,
          name: i.productName,
          unit_price: i.unitPrice,
          price: i.unitPrice,
          quantity: i.quantity,
          variant_name: i.variantName || i.bundleName || undefined,
        })),
      });
    } catch (err) {
      console.warn("[OrderConfirmationPage] trackPurchase error:", err);
    }
  }, [orderNumber, total, subtotal, discount, shipping, paymentMethod, items, order?.id]);

  return (
    <div className="min-h-screen bg-[var(--color-bg-secondary)]/60 pb-20 pt-6 sm:pt-10">
      <SEOHead
        title={`Order Confirmed #${orderNumber}`}
        description="Your NETRAVA order has been successfully placed. View tracking updates, order summary, and estimated delivery timeline."
        canonicalPath="/order-confirmation"
        noIndex={true}
      />

      <Container className="max-w-4xl">
        {/* Top Success Card */}
        <div className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-primary)]/20 bg-white shadow-sm mb-8">
          <div className="bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-primary-dark)] px-6 py-10 text-center text-white sm:px-12 sm:py-14 relative overflow-hidden">
            {/* Background Glow */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-white/20 via-transparent to-transparent pointer-events-none" />

            <div className="relative z-10 mx-auto flex max-w-lg flex-col items-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white text-[var(--color-primary)] shadow-xl ring-8 ring-white/20 animate-in zoom-in-50 duration-300">
                <CheckCircle2 className="h-10 w-10 stroke-[2.5]" />
              </div>

              <span className="rounded-[var(--radius-badge)] bg-[var(--color-primary)]/40 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white backdrop-blur-xs mb-2">
                Order Confirmed
              </span>

              <h1 className="font-heading text-2xl font-extrabold tracking-tight sm:text-4xl">
                Thank You For Your Order!
              </h1>

              <p className="mt-2 text-xs sm:text-sm text-white/90 leading-relaxed max-w-md">
                We've received your order and are preparing it for rapid dispatch.
                {recipientEmail ? (
                  <>
                    {" "}A confirmation summary has been sent to{" "}
                    <strong className="text-white font-semibold">{recipientEmail}</strong>.
                  </>
                ) : null}
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <div className="rounded-xl bg-white/10 px-4 py-2 text-xs font-mono font-bold tracking-wide backdrop-blur-xs border border-white/20">
                  Order ID: {displayOrderNumber}
                </div>
                <div className="rounded-xl bg-white/10 px-4 py-2 text-xs font-medium backdrop-blur-xs border border-white/20">
                  Date: {orderDate}
                </div>
              </div>
            </div>
          </div>

          {/* Delivery Timeline Strip */}
          <div className="grid grid-cols-1 divide-y divide-slate-100 border-t border-slate-100 bg-[var(--color-primary)]/5 sm:grid-cols-3 sm:divide-y-0 sm:divide-x sm:divide-slate-200/80 p-4 sm:p-6 text-center">
            <div className="p-2 space-y-1">
              <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-[var(--color-primary-dark)]">
                <Clock className="h-4 w-4 text-[var(--color-primary)]" />
                Dispatch Time
              </div>
              <p className="text-xs text-slate-600">Within 24 Hours</p>
            </div>

            <div className="p-2 space-y-1">
              <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-[var(--color-primary-dark)]">
                <Truck className="h-4 w-4 text-[var(--color-primary)]" />
                Estimated Delivery
              </div>
              <p className="text-xs font-bold text-[var(--color-text-primary)]">{formattedDeliveryWindow}</p>
            </div>

            <div className="p-2 space-y-1">
              <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-[var(--color-primary-dark)]">
                <ShieldCheck className="h-4 w-4 text-[var(--color-primary)]" />
                Guarantee
              </div>
              <p className="text-xs text-slate-600">7-Day Easy Returns</p>
            </div>
          </div>
        </div>

        {/* Two-Column Details Breakdown */}
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          {/* Left Column: Ordered Items List */}
          <div className="space-y-6 md:col-span-7">
            <div className="overflow-hidden rounded-[var(--radius-card)] border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="font-heading text-base font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                  <Package className="h-4 w-4 text-[var(--color-primary)]" />
                  Ordered Items ({items.reduce((acc, i) => acc + i.quantity, 0)})
                </h2>
              </div>

              <div className="divide-y divide-slate-100">
                {items.map((item) => (
                  <div key={item.id} className="flex gap-4 py-3 first:pt-0 last:pb-0 items-center">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[var(--radius-card)] bg-[var(--color-bg-secondary)] border border-slate-200/80">
                      <ImageWithFallback
                        src={item.imageUrl}
                        alt={item.productName}
                        aspectRatio="square"
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <h4 className="font-heading text-xs sm:text-sm font-bold text-[var(--color-text-primary)] leading-snug line-clamp-1">
                        {item.productName}
                      </h4>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Qty: <strong className="text-[var(--color-text-primary)] font-semibold">{item.quantity}</strong>
                        {item.bundleName && (
                          <span className="ml-2 inline-flex items-center gap-0.5 text-[var(--color-primary-dark)] font-medium">
                            <Sparkles className="h-2.5 w-2.5" />
                            {item.bundleName}
                          </span>
                        )}
                        {item.variantName && <span className="ml-2 text-slate-600 font-medium">({item.variantName})</span>}
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="font-heading text-xs sm:text-sm font-bold text-[var(--color-text-primary)]">
                        {formatPrice(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Price Summary Breakdown */}
              <div className="space-y-2 border-t border-slate-100 pt-4 text-xs sm:text-sm text-slate-600">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-semibold text-[var(--color-text-primary)]">{formatPrice(subtotal)}</span>
                </div>

                {discount > 0 && (
                  <div className="flex justify-between text-[var(--color-primary)] font-medium">
                    <span>Discount Savings</span>
                    <span>-{formatPrice(discount)}</span>
                  </div>
                )}

                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span className="font-semibold text-[var(--color-primary-dark)]">
                    {shipping === 0 ? "FREE" : formatPrice(shipping)}
                  </span>
                </div>

                <div className="flex justify-between text-xs text-slate-500">
                  <span>Taxes (GST Included)</span>
                  <span>₹0</span>
                </div>

                <div className="flex justify-between border-t border-slate-200 pt-3 text-sm font-extrabold text-[var(--color-text-primary)]">
                  <span>Total Amount</span>
                  <span className="font-heading text-base sm:text-lg text-[var(--color-primary-dark)]">
                    {formatPrice(total)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Customer Details & Payment Info */}
          <div className="space-y-6 md:col-span-5">
            {/* Delivery Address Card */}
            <div className="rounded-[var(--radius-card)] border border-slate-200/80 bg-white p-6 shadow-xs space-y-3">
              <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[var(--color-primary)]" />
                Shipping Destination
              </h3>

              <div className="text-xs sm:text-sm text-slate-800 space-y-1">
                <p className="font-bold text-[var(--color-text-primary)]">{shippingAddress.full_name}</p>
                <p className="text-slate-600">{shippingAddress.address_line_1}</p>
                {shippingAddress.address_line_2 && (
                  <p className="text-slate-600">{shippingAddress.address_line_2}</p>
                )}
                <p className="text-slate-600">
                  {shippingAddress.city}, {shippingAddress.state} — {shippingAddress.pin_code}
                </p>
                <p className="text-slate-600">{shippingAddress.country || "India"}</p>
                <p className="text-slate-500 pt-1 text-xs">📞 {shippingAddress.phone}</p>
              </div>
            </div>

            {/* Payment Method Card */}
            <div className="rounded-[var(--radius-card)] border border-slate-200/80 bg-white p-6 shadow-xs space-y-3">
              <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                {isCod ? (
                  <Banknote className="h-4 w-4 text-[var(--color-primary)]" />
                ) : (
                  <CreditCard className="h-4 w-4 text-[var(--color-primary)]" />
                )}
                Payment Status
              </h3>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-[var(--color-text-primary)] text-xs sm:text-sm">
                    {isCod ? "Cash on Delivery (COD)" : "Online Payment (Razorpay)"}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {isCod ? "Pay at doorstep during delivery" : "Verified & Authorized"}
                  </p>
                </div>

                <span
                  className={`rounded-md px-2 py-0.5 text-xs font-extrabold uppercase ${
                    isCod
                      ? "bg-amber-100 text-amber-800"
                      : "bg-[var(--color-primary)]/15 text-[var(--color-primary-dark)]"
                  }`}
                >
                  {isCod ? "Pending" : "Paid"}
                </span>
              </div>
            </div>

            {/* Help & WhatsApp Card */}
            <div className="rounded-[var(--radius-card)] border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/5 p-5 space-y-3 text-xs text-slate-700">
              <div className="flex items-center gap-2 font-bold text-[var(--color-primary-dark)]">
                <WhatsAppBrandIcon size={18} className="fill-[#25D366]" />
                <span>Need assistance with your order?</span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Our support team is active Mon–Sat 9AM–7PM IST. Reach out via WhatsApp or email anytime for quick tracking inquiries.
              </p>
              <div className="flex items-center gap-3 pt-1">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-bold text-[var(--color-primary-dark)] hover:text-[var(--color-primary)]"
                >
                  Chat on WhatsApp <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Actions Bar */}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-slate-200 pt-6">
          <Link to="/products">
            <Button variant="outline" size="md" leftIcon={<ShoppingBag className="h-4 w-4" />} className="rounded-[var(--radius-button)]">
              Continue Shopping
            </Button>
          </Link>

          <Link to={`/track?orderId=${orderNumber}`}>
            <Button
              variant="primary"
              size="md"
              rightIcon={<ArrowRight className="h-4 w-4" />}
              className="shadow-[var(--shadow-card)] rounded-[var(--radius-button)]"
            >
              Track Your Order Delivery
            </Button>
          </Link>
        </div>
      </Container>
    </div>
  );
};

export default OrderConfirmationPage;
