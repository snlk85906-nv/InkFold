import React, { useState, useEffect, useCallback } from "react";
import { useSearchParams, Link } from "react-router-dom";
import {
  Package,
  Search,
  Truck,
  CheckCircle2,
  Clock,
  MapPin,
  ExternalLink,
  Phone,
  Mail,
  AlertCircle,
  Sparkles,
  ShoppingBag,
  ArrowRight,
  ShieldCheck,
  MessageCircle,
  HelpCircle,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { SEOHead } from "@/components/common/SEOHead";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { ImageWithFallback } from "@/components/common/ImageWithFallback";
import { supabase } from "@/lib/supabase";
import { formatPrice, formatDate, cn, sanitizeMobileNumber } from "@/lib/utils";
import { WhatsAppBrandIcon } from "@/components/icons";
import { DEFAULT_SUPPORT_INFO } from "@/config/constants";
import { isSafeExternalUrl } from "@/utils/security";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useOrderNumberSettings } from "@/hooks/useOrderNumberingSettings";
import { formatDisplayOrderNumber, previewOrderNumber } from "@/lib/orderNumbering";
import type { StoreInfo } from "@/types/storeSettings";
import type { Order, OrderItem } from "@/types/database";

interface TrackedOrderData extends Partial<Order> {
  order_items?: OrderItem[];
  customer_name?: string | null;
  masked_phone?: string | null;
  city?: string | null;
  state?: string | null;
  pin_code?: string | null;
}

const TIMELINE_STAGES = [
  { key: "placed", label: "Order Placed", desc: "Order details received" },
  { key: "confirmed", label: "Confirmed", desc: "Verified & ready for packing" },
  { key: "processing", label: "Processing", desc: "Packed at fulfillment center" },
  { key: "shipped", label: "In Transit", desc: "Handed over to courier partner" },
  { key: "delivered", label: "Delivered", desc: "Successfully delivered to doorstep" },
] as const;

export const TrackOrderPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialOrderId = searchParams.get("orderId") || "";
  const { data: storeInfo } = useStoreSettings<StoreInfo>("store_info");
  const { data: orderNumberSettings } = useOrderNumberSettings();
  const sampleOrderExample = orderNumberSettings
    ? previewOrderNumber(orderNumberSettings, { seqValue: orderNumberSettings.start_number || 1 })
    : "INK-2627-00001";

  const safeRawWhatsappUrl = storeInfo?.whatsapp_number
    ? `https://wa.me/${storeInfo.whatsapp_number.replace(/\D/g, "")}`
    : DEFAULT_SUPPORT_INFO.whatsappUrl;
  const whatsappUrl = isSafeExternalUrl(safeRawWhatsappUrl)
    ? safeRawWhatsappUrl
    : "https://wa.me/";

  const [orderNumberInput, setOrderNumberInput] = useState(initialOrderId);
  const [contactInput, setContactInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [orderResult, setOrderResult] = useState<TrackedOrderData | null>(null);

  const fetchOrder = useCallback(async (orderNum: string, contactIdentifier?: string) => {
    const cleanOrderNum = orderNum.trim().replace(/^#/, "").toUpperCase();
    if (!cleanOrderNum) {
      setSearchError("Please enter your Order ID.");
      return;
    }

    setIsLoading(true);
    setSearchError(null);
    setHasSearched(true);

    try {
      const rawContact = (contactIdentifier || "").trim();
      const cleanContact =
        rawContact && !rawContact.includes("@")
          ? sanitizeMobileNumber(rawContact) || rawContact
          : rawContact;

      // 1. Query secure order tracking RPC function
      const { data, error } = await supabase.rpc("get_order_tracking", {
        p_order_number: cleanOrderNum,
        p_phone_or_email: cleanContact || null,
      });

      if (error) {
        console.warn("[TrackOrder] RPC error:", error.message || error);
      }

      if (!error && data?.success && data?.order) {
        setOrderResult(data.order as unknown as TrackedOrderData);
        return;
      }

      if (data?.error) {
        setSearchError(data.error);
        setOrderResult(null);
        return;
      }

      setSearchError("No order found matching the provided Order ID and contact details. Please check and try again.");
      setOrderResult(null);
    } catch (err: any) {
      console.warn("[TrackOrder] Query error:", err);
      setSearchError("Unable to retrieve order details. Please verify your Order ID and try again.");
      setOrderResult(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Auto-search if orderId param is present on mount
  useEffect(() => {
    if (initialOrderId) {
      fetchOrder(initialOrderId);
    }
  }, [initialOrderId, fetchOrder]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderNumberInput.trim()) {
      setSearchError("Please enter your Order ID.");
      return;
    }
    const normalized = orderNumberInput.trim().replace(/^#/, "").toUpperCase();
    setSearchParams({ orderId: normalized });
    fetchOrder(normalized, contactInput);
  };

  // Helper to determine stage index based on order.status
  const normalizedStatus = orderResult?.status?.toLowerCase();
  const normalizedPaymentStatus = orderResult?.payment_status?.toLowerCase();
  const isCancelled = normalizedStatus === "cancelled";
  const isRefunded = normalizedStatus === "refunded" || normalizedPaymentStatus === "refunded";
  const isRto = normalizedStatus === "rto";
  const isTerminalException = isCancelled || normalizedStatus === "refunded" || isRto;

  const getStageIndex = (status?: string): number => {
    switch (status?.toLowerCase()) {
      case "pending":
      case "pending_verification":
        return 0;
      case "confirmed":
        return 1;
      case "processing":
        return 2;
      case "shipped":
      case "out_for_delivery":
        return 3;
      case "delivered":
        return 4;
      case "cancelled":
      case "refunded":
      case "rto":
        return -1;
      default:
        return 0;
    }
  };

  const currentStageIndex = getStageIndex(orderResult?.status);

  const statusBadgeMeta = (() => {
    if (isCancelled && isRefunded) {
      return {
        label: "Cancelled & Refunded",
        badgeClass: "bg-rose-50 border-rose-200 text-rose-700",
        dotClass: "bg-rose-600",
      };
    }
    if (isCancelled) {
      return {
        label: "Cancelled",
        badgeClass: "bg-rose-50 border-rose-200 text-rose-700",
        dotClass: "bg-rose-600",
      };
    }
    if (normalizedStatus === "refunded" || isRefunded) {
      return {
        label: "Refunded",
        badgeClass: "bg-slate-100 border-slate-300 text-slate-700",
        dotClass: "bg-slate-600",
      };
    }
    if (isRto) {
      return {
        label: "Returned (RTO)",
        badgeClass: "bg-rose-50 border-rose-200 text-rose-700",
        dotClass: "bg-rose-600",
      };
    }
    if (normalizedStatus === "pending_verification") {
      return {
        label: "Verification Pending",
        badgeClass: "bg-amber-50 border-amber-200 text-amber-800",
        dotClass: "bg-amber-500 animate-pulse",
      };
    }
    return {
      label: orderResult?.status?.replace(/_/g, " ") || "Order Placed",
      badgeClass: "bg-[var(--color-primary)]/10 border-[var(--color-primary)]/20 text-[var(--color-primary-dark)]",
      dotClass: "bg-[var(--color-primary)] animate-pulse",
    };
  })();

  return (
    <div className="min-h-screen bg-[var(--color-bg-secondary)]/60 pb-20 pt-4 sm:pt-6">
      <SEOHead
        title="Track Your Order"
        description="Check real-time shipping status, courier partner tracking numbers, and delivery updates for your NETRAVA order."
        canonicalPath="/track"
      />

      <Container className="max-w-4xl">
        {/* Breadcrumb Navigation */}
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Track Order", current: true },
          ]}
          className="mb-4 sm:mb-6"
        />

        {/* Page Header */}
        <div className="text-center max-w-xl mx-auto mb-8 sm:mb-10">
          <div className="inline-flex items-center justify-center gap-3 sm:gap-4 mb-2">
            <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-primary)]/15 text-[var(--color-primary-dark)] shadow-2xs">
              <Truck className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--color-text-primary)] text-left">
              Track Your Order
            </h1>
          </div>
          <p className="mt-2 text-xs sm:text-sm text-[var(--color-text-secondary)] leading-relaxed">
            Enter your Order ID (e.g. <strong className="text-slate-700 font-mono">{sampleOrderExample}</strong>) and phone or email to view live dispatch and courier tracking updates.
          </p>
        </div>

        {/* Search Lookup Form Card */}
        <div className="rounded-[var(--radius-card)] border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs mb-8">
          <form onSubmit={handleSearchSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-end">
              <div className="sm:col-span-5">
                <Input
                  label="Order Number"
                  placeholder={`e.g. ${sampleOrderExample}`}
                  required
                  value={orderNumberInput}
                  onChange={(e) => {
                    setOrderNumberInput(e.target.value.toUpperCase());
                    setSearchError(null);
                  }}
                  leftIcon={<Package className="h-4 w-4" />}
                />
              </div>

              <div className="sm:col-span-5">
                <Input
                  label="Phone or Email (Required for guest tracking)"
                  placeholder="e.g. 9876543210 or email@example.com"
                  value={contactInput}
                  onChange={(e) => {
                    setContactInput(e.target.value);
                    setSearchError(null);
                  }}
                  leftIcon={<Phone className="h-4 w-4" />}
                />
              </div>

              <div className="sm:col-span-2">
                <Button
                  type="submit"
                  variant="primary"
                  fullWidth
                  loading={isLoading}
                  leftIcon={<Search className="h-4 w-4" />}
                  className="h-11 text-sm font-bold shadow-sm rounded-[var(--radius-button)]"
                >
                  Track
                </Button>
              </div>
            </div>

            {searchError && (
              <p className="text-xs font-semibold text-red-600 flex items-center gap-1.5 pt-1">
                <AlertCircle className="h-4 w-4" />
                {searchError}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 pt-3 border-t border-slate-100">
              <span>Your Order ID was sent to your registered email & SMS during checkout.</span>
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-slate-500">Quick Test:</span>
                <button
                  type="button"
                  onClick={() => {
                    setOrderNumberInput(sampleOrderExample);
                    fetchOrder(sampleOrderExample, contactInput);
                  }}
                  className="inline-flex items-center font-mono font-bold text-[var(--color-primary)] bg-[var(--color-primary)]/10 hover:bg-[var(--color-primary)]/20 border border-[var(--color-primary)]/20 px-2 py-0.5 rounded transition-colors cursor-pointer"
                >
                  {sampleOrderExample}
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Tracking Results View */}
        {hasSearched && orderResult && (
          <div className="space-y-6 animate-in fade-in-50 duration-300">
            {/* Status Summary Banner */}
            <div className="overflow-hidden rounded-[var(--radius-card)] border border-slate-200/80 bg-white shadow-xs p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 pb-6">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="font-heading text-lg sm:text-xl font-extrabold text-[var(--color-text-primary)]">
                      Order {formatDisplayOrderNumber(orderResult.order_number, orderNumberSettings?.show_hash_prefix ?? true)}
                    </h2>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-[var(--radius-badge)] border px-3 py-0.5 text-xs font-extrabold uppercase tracking-wide",
                        statusBadgeMeta.badgeClass
                      )}
                    >
                      <span className={cn("h-1.5 w-1.5 rounded-full", statusBadgeMeta.dotClass)} />
                      {statusBadgeMeta.label}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--color-text-muted)] mt-1.5 flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    Placed on {orderResult.created_at ? formatDate(orderResult.created_at, "long") : "Recent"}
                  </p>
                </div>

                {orderResult.tracking_number && (
                  <div className="rounded-[var(--radius-card)] bg-[var(--color-bg-secondary)] border border-slate-200/80 p-3.5 text-xs sm:text-right">
                    <span className="text-slate-400 block text-[10px] font-bold uppercase tracking-wider">
                      Carrier & AWB Tracking
                    </span>
                    <span className="font-bold text-[var(--color-text-primary)] mt-0.5 block">
                      {orderResult.carrier || "Courier Partner"}:{" "}
                      <strong className="font-mono text-[var(--color-primary-dark)] bg-[var(--color-primary)]/10 border border-[var(--color-primary)]/20 px-1.5 py-0.5 rounded ml-1">
                        {orderResult.tracking_number}
                      </strong>
                    </span>
                    {orderResult.tracking_url && isSafeExternalUrl(orderResult.tracking_url) && (
                      <a
                        href={orderResult.tracking_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1.5 inline-flex items-center gap-1 font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-dark)] block text-[11px]"
                      >
                        Open Live Courier Portal <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                )}
              </div>

              {/* Visual Multi-Step Progress Timeline */}
              <div className="rounded-[var(--radius-card)] bg-[var(--color-bg-secondary)]/80 border border-slate-200/70 p-5 sm:p-7">
                <div className="flex items-center justify-between mb-6 sm:mb-8">
                  <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                    <Clock className="h-4 w-4 text-[var(--color-primary)]" />
                    Shipment Progress Timeline
                  </h3>
                  {isTerminalException ? (
                    <span
                      className={cn(
                        "text-xs font-semibold border px-2.5 py-0.5 rounded-full",
                        statusBadgeMeta.badgeClass
                      )}
                    >
                      {statusBadgeMeta.label}
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-[var(--color-primary-dark)] bg-[var(--color-primary)]/10 border border-[var(--color-primary)]/20 px-2.5 py-0.5 rounded-full">
                      Step {Math.min(currentStageIndex + 1, TIMELINE_STAGES.length)} of {TIMELINE_STAGES.length}
                    </span>
                  )}
                </div>

                {isTerminalException ? (
                  <div
                    className={cn(
                      "rounded-2xl border p-5 sm:p-6 flex items-start gap-3.5",
                      isCancelled || isRto
                        ? "bg-rose-50/70 border-rose-200 text-rose-900"
                        : "bg-slate-100/80 border-slate-200 text-slate-800"
                    )}
                  >
                    <div
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
                        isCancelled || isRto
                          ? "bg-rose-100 text-rose-600"
                          : "bg-slate-200 text-slate-700"
                      )}
                    >
                      {isRefunded && !isCancelled ? (
                        <RotateCcw className="h-5 w-5" />
                      ) : (
                        <XCircle className="h-5 w-5" />
                      )}
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-heading text-sm sm:text-base font-bold">
                        {isCancelled && isRefunded
                          ? "Order Cancelled & Refunded"
                          : isCancelled
                          ? "Order Cancelled"
                          : isRto
                          ? "Shipment Returned to Origin (RTO)"
                          : "Order Refunded"}
                      </h4>
                      <p className="text-xs leading-relaxed opacity-85">
                        {isCancelled && isRefunded
                          ? "This order was cancelled and your refund has been processed. It typically reflects in your original payment method within 5–7 business days."
                          : isCancelled
                          ? "This order has been cancelled and will not be dispatched."
                          : isRto
                          ? "This shipment could not be delivered and is being returned to our fulfillment center."
                          : "A refund has been issued for this order. It typically reflects in your original payment method within 5–7 business days."}
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Desktop View (Horizontal Stepper with connector bar centered on h-10 circles) */}
                <div className="hidden sm:block py-2">
                  <div className="relative">
                    {/* Connecting Line Track & Progress (Aligned at exact center of 40px/h-10 circle: top-5) */}
                    <div className="absolute top-5 left-[10%] right-[10%] -translate-y-1/2 h-1.5 bg-slate-200 rounded-full z-0">
                      <div
                        className="h-full bg-[var(--color-primary)] rounded-full transition-all duration-500 ease-out"
                        style={{
                          width: `${(currentStageIndex / (TIMELINE_STAGES.length - 1)) * 100}%`,
                        }}
                      />
                    </div>

                    {/* Stage Points */}
                    <div className="grid grid-cols-5 relative z-10">
                    {TIMELINE_STAGES.map((stage, idx) => {
                      const isCompleted = idx < currentStageIndex;
                      const isCurrent = idx === currentStageIndex;

                      return (
                        <div
                          key={stage.key}
                          className="flex flex-col items-center text-center px-1.5"
                        >
                          {/* Node Icon */}
                          <div
                            className={cn(
                              "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 transition-all shadow-xs",
                              isCompleted
                                ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white"
                                : isCurrent
                                ? "border-[var(--color-primary)] bg-white text-[var(--color-primary-dark)] ring-4 ring-[var(--color-primary)]/20 shadow-sm"
                                : "border-slate-300 bg-white text-slate-400"
                            )}
                          >
                            {isCompleted ? (
                              <CheckCircle2 className="h-5 w-5" />
                            ) : (
                              <span className="font-heading text-xs font-bold">{idx + 1}</span>
                            )}
                          </div>

                          {/* Node Details */}
                          <div className="mt-3.5 space-y-1 w-full">
                            <h4
                              className={cn(
                                "font-heading text-xs lg:text-sm font-bold leading-tight",
                                isCurrent
                                  ? "text-[var(--color-primary-dark)]"
                                  : isCompleted
                                  ? "text-[var(--color-text-primary)]"
                                  : "text-slate-400"
                              )}
                            >
                              {stage.label}
                            </h4>
                            <p className="text-[11px] text-slate-500 leading-snug">
                              {stage.desc}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  </div>
                </div>

                {/* Mobile View (Vertical Connected Stepper) */}
                <div className="sm:hidden space-y-0 pt-2">
                  {TIMELINE_STAGES.map((stage, idx) => {
                    const isCompleted = idx < currentStageIndex;
                    const isCurrent = idx === currentStageIndex;
                    const isLast = idx === TIMELINE_STAGES.length - 1;

                    return (
                      <div key={stage.key} className="flex items-start gap-3.5 relative">
                        {/* Timeline Node & Vertical Connector */}
                        <div className="flex flex-col items-center">
                          <div
                            className={cn(
                              "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 transition-all z-10 shadow-xs",
                              isCompleted
                                ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white"
                                : isCurrent
                                ? "border-[var(--color-primary)] bg-white text-[var(--color-primary-dark)] ring-4 ring-[var(--color-primary)]/20"
                                : "border-slate-300 bg-white text-slate-400"
                            )}
                          >
                            {isCompleted ? (
                              <CheckCircle2 className="h-4 w-4" />
                            ) : (
                              <span className="font-heading text-xs font-bold">{idx + 1}</span>
                            )}
                          </div>

                          {/* Vertical line connecting to next step */}
                          {!isLast && (
                            <div
                              className={cn(
                                "w-0.5 my-1 min-h-[36px] flex-1",
                                isCompleted ? "bg-[var(--color-primary)]" : "bg-slate-200"
                              )}
                            />
                          )}
                        </div>

                        {/* Step details */}
                        <div className={cn("min-w-0 flex-1 pt-1", !isLast && "pb-6")}>
                          <div className="flex items-center gap-2">
                            <h4
                              className={cn(
                                "font-heading text-sm font-bold",
                                isCurrent
                                  ? "text-[var(--color-primary-dark)]"
                                  : isCompleted
                                  ? "text-[var(--color-text-primary)]"
                                  : "text-slate-400"
                              )}
                            >
                              {stage.label}
                            </h4>
                            {isCurrent && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--color-primary)]/15 text-[var(--color-primary-dark)]">
                                Current
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">{stage.desc}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
                  </>
                )}
              </div>
            </div>

            {/* Two-Column Details Breakdown: Items + Address */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
              {/* Left Column: Items */}
              <div className="rounded-[var(--radius-card)] border border-slate-200/80 bg-white p-6 shadow-xs space-y-4 md:col-span-7">
                <h3 className="font-heading text-sm font-bold text-[var(--color-text-primary)] border-b border-slate-100 pb-3 flex items-center gap-2">
                  <Package className="h-4 w-4 text-[var(--color-primary)]" />
                  Order Items
                </h3>

                <div className="divide-y divide-slate-100">
                  {orderResult.order_items && orderResult.order_items.length > 0 ? (
                    orderResult.order_items.map((item) => (
                      <div key={item.id} className="flex items-center gap-3 py-3 first:pt-0">
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[var(--radius-button)] bg-[var(--color-bg-secondary)] border border-slate-200/70">
                          <ImageWithFallback
                            src={item.image_url || "/placeholder-product.webp"}
                            alt={item.product_name}
                            aspectRatio="square"
                            className="h-full w-full object-cover"
                          />
                        </div>

                        <div className="flex-1 min-w-0">
                          <h4 className="font-heading text-xs font-bold text-[var(--color-text-primary)] truncate">
                            {item.product_name}
                          </h4>
                          <div className="text-[11px] text-slate-500">
                            Qty: <strong className="text-[var(--color-text-primary)]">{item.quantity}</strong>
                            {item.variant_name && <span className="ml-2">({item.variant_name})</span>}
                          </div>
                        </div>

                        <div className="text-right font-heading text-xs font-bold text-[var(--color-text-primary)]">
                          {formatPrice(item.total_price || item.unit_price * item.quantity)}
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-500 py-2">Item details loaded.</p>
                  )}
                </div>

                <div className="border-t border-slate-100 pt-3 flex justify-between text-xs font-bold text-[var(--color-text-primary)]">
                  <span>
                    {isRefunded
                      ? "Total Amount (Refunded)"
                      : orderResult.payment_method === "cod" && normalizedPaymentStatus !== "paid"
                      ? "Total Payable (COD)"
                      : "Total Amount Paid"}
                  </span>
                  <span className="text-[var(--color-primary-dark)] text-sm">{formatPrice(orderResult.total)}</span>
                </div>
              </div>

              {/* Right Column: Destination Address */}
              <div className="rounded-[var(--radius-card)] border border-slate-200/80 bg-white p-6 shadow-xs space-y-4 md:col-span-5">
                <h3 className="font-heading text-sm font-bold text-[var(--color-text-primary)] border-b border-slate-100 pb-3 flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[var(--color-primary)]" />
                  Delivery Destination
                </h3>

                {orderResult.shipping_address ? (
                  <div className="text-xs text-slate-700 space-y-1">
                    <p className="font-bold text-[var(--color-text-primary)] text-sm">
                      {orderResult.shipping_address.full_name}
                    </p>
                    <p>{orderResult.shipping_address.address_line_1}</p>
                    {orderResult.shipping_address.address_line_2 && (
                      <p>{orderResult.shipping_address.address_line_2}</p>
                    )}
                    <p>
                      {orderResult.shipping_address.city}, {orderResult.shipping_address.state} —{" "}
                      {orderResult.shipping_address.pin_code}
                    </p>
                    {(orderResult.shipping_address.phone || orderResult.phone) && (
                      <p className="text-slate-500 pt-1">
                        📞 {orderResult.shipping_address.phone || orderResult.phone}
                      </p>
                    )}
                  </div>
                ) : orderResult.customer_name ||
                  orderResult.city ||
                  orderResult.state ||
                  orderResult.pin_code ||
                  orderResult.masked_phone ||
                  orderResult.phone ? (
                  <div className="text-xs text-slate-700 space-y-1.5">
                    {orderResult.customer_name && (
                      <p className="font-bold text-[var(--color-text-primary)] text-sm">
                        {orderResult.customer_name}
                      </p>
                    )}
                    {(orderResult.city || orderResult.state || orderResult.pin_code) && (
                      <p className="text-slate-700">
                        {[orderResult.city, orderResult.state].filter(Boolean).join(", ")}
                        {orderResult.pin_code ? ` — ${orderResult.pin_code}` : ""}
                      </p>
                    )}
                    {(orderResult.phone || orderResult.masked_phone) && (
                      <p className="text-slate-500">
                        📞 {orderResult.phone || orderResult.masked_phone}
                      </p>
                    )}
                    {(orderResult.payment_method || orderResult.payment_status) && (
                      <p className="text-[11px] text-slate-500 pt-1">
                        Payment:{" "}
                        <span className="font-semibold text-slate-700 uppercase">
                          {orderResult.payment_method || "Order"}
                        </span>
                        {orderResult.payment_status && (
                          <span className="ml-1.5 capitalize">({orderResult.payment_status})</span>
                        )}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">Address recorded on file.</p>
                )}

                <div className="rounded-[var(--radius-card)] bg-[var(--color-primary)]/5 p-3.5 border border-[var(--color-primary)]/20 text-xs text-slate-700 space-y-1 mt-4">
                  <div className="font-bold text-[var(--color-primary-dark)] flex items-center gap-1.5">
                    <WhatsAppBrandIcon size={16} className="fill-[#25D366]" />
                    Need to modify address or expedite?
                  </div>
                  <p className="text-[11px] text-slate-600">
                    Contact WhatsApp support with your Order ID before fulfillment dispatch.
                  </p>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--color-primary-dark)] hover:underline pt-1"
                  >
                    Chat on WhatsApp <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}
      </Container>
    </div>
  );
};

export default TrackOrderPage;
