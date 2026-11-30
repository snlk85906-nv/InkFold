import React, { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { SEOHead } from "@/components/common/SEOHead";
import { toast } from "sonner";
import {
  ArrowLeft,
  Package,
  Truck,
  CheckCircle2,
  Clock,
  MapPin,
  CreditCard,
  Download,
  AlertCircle,
  RotateCcw,
  ExternalLink,
  ShieldCheck,
  Phone,
  Mail,
  Loader2,
  X,
  FileText,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useUserOrder, useRequestOrderRefund } from "@/hooks/useUserOrders";
import { AccountLayout } from "@/components/account/AccountLayout";
import { ErrorState } from "@/components/common/ErrorState";
import { formatPrice, formatDate, cn } from "@/lib/utils";
import type { OrderStatus } from "@/types/database";
import { PrintPreviewModal } from "@/components/admin/order/PrintPreviewModal";


const TIMELINE_STAGES = [
  { key: "placed", label: "Order Placed", desc: "Order details received" },
  { key: "confirmed", label: "Confirmed", desc: "Verified & ready for packing" },
  { key: "processing", label: "Processing", desc: "Packed at Mumbai fulfillment hub" },
  { key: "shipped", label: "In Transit", desc: "Handed over to courier partner" },
  { key: "delivered", label: "Delivered", desc: "Delivered to your doorstep" },
] as const;

const STATUS_BADGES: Record<
  OrderStatus,
  { label: string; bg: string; text: string; border: string }
> = {
  pending: {
    label: "Payment Pending",
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
  },
  confirmed: {
    label: "Confirmed",
    bg: "bg-blue-50",
    text: "text-blue-700",
    border: "border-blue-200",
  },
  processing: {
    label: "Processing",
    bg: "bg-indigo-50",
    text: "text-indigo-700",
    border: "border-indigo-200",
  },
  shipped: {
    label: "In Transit",
    bg: "bg-purple-50",
    text: "text-purple-700",
    border: "border-purple-200",
  },
  out_for_delivery: {
    label: "Out for Delivery",
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
  },
  delivered: {
    label: "Delivered",
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
  },
  cancelled: {
    label: "Cancelled",
    bg: "bg-red-50",
    text: "text-red-700",
    border: "border-red-200",
  },
  refunded: {
    label: "Refunded",
    bg: "bg-slate-100",
    text: "text-slate-700",
    border: "border-slate-300",
  },
  pending_verification: {
    label: "Verification Pending",
    bg: "bg-amber-50",
    text: "text-amber-800",
    border: "border-amber-200",
  },
  rto: {
    label: "RTO Returned",
    bg: "bg-rose-50",
    text: "text-rose-700",
    border: "border-rose-200",
  },
};

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: order, isLoading, isPending, isError, refetch } = useUserOrder(id);
  const { mutateAsync: requestRefund, isPending: isRefundPending } =
    useRequestOrderRefund();


  const [isRefundModalOpen, setIsRefundModalOpen] = useState(false);
  const [refundReason, setRefundReason] = useState("Defective / Damaged device");
  const [refundDetails, setRefundDetails] = useState("");
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);

  const getStageIndex = (status?: string): number => {
    switch (status?.toLowerCase()) {
      case "pending":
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
      default:
        return 2;
    }
  };

  const currentStageIndex = getStageIndex(order?.status);

  // Check 30-day return policy eligibility
  const isDelivered = order?.status === "delivered";
  const orderDate = order?.created_at ? new Date(order.created_at) : new Date();
  const daysSinceOrder = Math.floor(
    (Date.now() - orderDate.getTime()) / (1000 * 60 * 60 * 24)
  );
  const isEligibleForReturn = isDelivered && daysSinceOrder <= 30;

  const handleRefundSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;

    try {
      await requestRefund({
        orderId: order.id,
        reason: refundReason,
        details: refundDetails,
      });
      toast.success(
        "Your return/refund request has been submitted. Our team will contact you within 24 hours."
      );
      setIsRefundModalOpen(false);
    } catch {
      toast.error("Failed to submit return request. Please try again or contact support.");
    }
  };

  const handleDownloadInvoice = () => {
    setIsInvoiceModalOpen(true);
  };

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "My Account", href: "/account" },
    { label: "Orders", href: "/account/orders" },
    { label: order?.order_number || "Order Details", current: true },
  ];

  if (isLoading || (isPending && !order)) {
    return (
      <AccountLayout activeTab="orders" breadcrumbItems={breadcrumbs}>
        <div className="space-y-6 animate-pulse">
          {/* Top Banner Skeleton */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8 space-y-4">
            <div className="flex justify-between items-center pb-4 border-b border-slate-100">
              <div className="h-6 w-36 bg-slate-200 rounded-md" />
              <div className="h-6 w-24 bg-slate-200 rounded-full" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
              <div className="h-10 bg-slate-200 rounded-xl" />
              <div className="h-10 bg-slate-200 rounded-xl" />
              <div className="h-10 bg-slate-200 rounded-xl" />
              <div className="h-10 bg-slate-200 rounded-xl" />
            </div>
          </div>

          {/* Timeline Skeleton */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8 space-y-4">
            <div className="h-5 w-40 bg-slate-200 rounded-md" />
            <div className="h-16 bg-slate-100 rounded-2xl" />
          </div>

          {/* Line Items Skeleton */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8 space-y-4">
            <div className="h-5 w-32 bg-slate-200 rounded-md" />
            <div className="h-20 bg-slate-100 rounded-2xl" />
            <div className="h-20 bg-slate-100 rounded-2xl" />
          </div>
        </div>
      </AccountLayout>
    );
  }

  if (isError) {
    return (
      <AccountLayout activeTab="orders" breadcrumbItems={breadcrumbs}>
        <div className="rounded-3xl border border-slate-200/80 bg-white py-12 px-4 shadow-xs">
          <ErrorState
            title="Failed to Load Order Details"
            message="We were unable to retrieve the requested order information. Please check your connection and try again."
            onRetry={() => refetch()}
            homeLink="/account/orders"
          />
        </div>
      </AccountLayout>
    );
  }

  if (!order) {
    return (
      <AccountLayout activeTab="orders" breadcrumbItems={breadcrumbs}>
        <div className="rounded-3xl border border-slate-200/80 bg-white p-12 text-center shadow-xs">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-500 mb-4">
            <AlertCircle className="h-7 w-7" />
          </div>
          <h3 className="font-heading text-lg font-bold text-slate-900">
            Order Not Found
          </h3>

          <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto mt-1 mb-6">
            The order you are trying to view does not exist or does not belong to your account.
          </p>
          <Link
            to="/account/orders"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Orders</span>
          </Link>
        </div>
      </AccountLayout>
    );
  }

  const badge = STATUS_BADGES[order.status] || STATUS_BADGES.processing;

  return (
    <AccountLayout activeTab="orders" breadcrumbItems={breadcrumbs}>
      <SEOHead
        title={`Order ${order.order_number}`}
        description={`Detailed breakdown for order ${order.order_number}`}
        canonicalPath={`/account/orders/${order.id}`}
        noIndex={true}
      />

      <div className="space-y-6">
        {/* ─── 1. TOP HEADER & INVOICE ACTIONS ─── */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-7 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <Link
                to="/account/orders"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition"
                aria-label="Back to orders"
              >
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-heading text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                    Order {order.order_number}
                  </h2>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-bold border ${badge.bg} ${badge.text} ${badge.border}`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                    {badge.label}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Placed on {formatDate(order.created_at)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleDownloadInvoice}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition cursor-pointer"
              >
                <Download className="h-4 w-4 text-slate-500" />
                <span>Invoice / Print</span>
              </button>

              {order.tracking_number && (
                <Link
                  to={`/track?orderId=${order.order_number}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-md shadow-emerald-600/25 hover:shadow-lg transition"
                >
                  <Truck className="h-4 w-4" />
                  <span>Track Shipment</span>
                </Link>
              )}
            </div>
          </div>

          {/* ─── 2. VISUAL STATUS TIMELINE ─── */}
          <div className="pt-6">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-6">
              Delivery Progress
            </h3>

            {/* Desktop Stepper */}
            <div className="hidden md:grid md:grid-cols-5 gap-2 relative">
              {/* Progress Line */}
              <div className="absolute top-5 left-8 right-8 h-1 bg-slate-100 -z-0">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-600 transition-all duration-700"
                  style={{
                    width: `${Math.min(100, (currentStageIndex / (TIMELINE_STAGES.length - 1)) * 100)}%`,
                  }}
                />
              </div>

              {TIMELINE_STAGES.map((stage, idx) => {
                const isPassed = idx <= currentStageIndex;
                const isCurrent = idx === currentStageIndex;

                return (
                  <div
                    key={stage.key}
                    className="relative z-10 flex flex-col items-center text-center px-1"
                  >
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-2xl transition-all duration-300 ${
                        isCurrent
                          ? "bg-gradient-to-br from-emerald-500 to-teal-700 text-white shadow-lg shadow-emerald-600/30 scale-110 ring-4 ring-emerald-100"
                          : isPassed
                          ? "bg-emerald-600 text-white shadow-xs"
                          : "bg-slate-100 text-slate-400 border border-slate-200"
                      }`}
                    >
                      {isPassed ? (
                        <CheckCircle2 className="h-5 w-5 stroke-[2.5]" />
                      ) : (
                        <span className="text-xs font-bold">{idx + 1}</span>
                      )}
                    </div>
                    <span
                      className={`mt-3 font-heading text-xs font-bold ${
                        isCurrent
                          ? "text-emerald-700"
                          : isPassed
                          ? "text-slate-900"
                          : "text-slate-400"
                      }`}
                    >
                      {stage.label}
                    </span>
                    <span className="text-[11px] text-slate-400 mt-0.5 leading-tight">
                      {stage.desc}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Mobile Vertical Stepper */}
            <div className="md:hidden space-y-4 relative pl-8 border-l-2 border-slate-100 ml-3">
              {TIMELINE_STAGES.map((stage, idx) => {
                const isPassed = idx <= currentStageIndex;
                const isCurrent = idx === currentStageIndex;

                return (
                  <div key={stage.key} className="relative">
                    <div
                      className={`absolute -left-[41px] top-0 flex h-7 w-7 items-center justify-center rounded-xl text-xs font-bold ${
                        isCurrent
                          ? "bg-emerald-600 text-white shadow-md ring-4 ring-emerald-100"
                          : isPassed
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-200 text-slate-500"
                      }`}
                    >
                      {isPassed ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                    </div>
                    <div>
                      <h4
                        className={`text-xs font-bold ${
                          isCurrent
                            ? "text-emerald-700"
                            : isPassed
                            ? "text-slate-900"
                            : "text-slate-400"
                        }`}
                      >
                        {stage.label}
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {stage.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Courier Tracking Callout if available */}
            {order.tracking_number && (
              <div className="mt-8 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
                    <Truck className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      Shipped via {order.carrier || "BlueDart Express"}
                    </div>
                    <div className="text-xs font-mono text-slate-600 mt-0.5">
                      AWB Tracking No: <span className="font-bold text-slate-900">{order.tracking_number}</span>
                    </div>
                  </div>
                </div>

                {order.tracking_url && (
                  <a
                    href={order.tracking_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline"
                  >
                    <span>Track with Courier Partner</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ─── 3. ITEMS LIST & ORDER BREAKDOWN ─── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Items List (col-span-8) */}
          <div className="lg:col-span-8 space-y-6">
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
              <h3 className="font-heading text-base font-bold text-slate-900 mb-4">
                Items in this Order ({order.order_items?.length || 1})
              </h3>

              <div className="divide-y divide-slate-100">
                {order.order_items?.map((item) => (
                  <div key={item.id} className="py-4 flex items-start gap-4">
                    <div className="h-16 w-16 sm:h-20 sm:w-20 shrink-0 overflow-hidden rounded-2xl border border-slate-100 bg-slate-50">
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.product_name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-400">
                          <Package className="h-6 w-6" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <h4 className="font-heading text-sm sm:text-base font-bold text-slate-900 truncate">
                        {item.product_name}
                      </h4>
                      {item.variant_name && (
                        <p className="text-xs text-slate-500 mt-0.5">
                          Variant: {item.variant_name}
                        </p>
                      )}
                      <p className="text-xs text-slate-500 mt-0.5">
                        Qty: {item.quantity} × {formatPrice(item.unit_price)}
                      </p>

                      <div className="mt-3 flex items-center gap-3">
                        <Link
                          to="/products"
                          className="text-xs font-bold text-[var(--color-primary)] hover:underline"
                        >
                          Buy Again
                        </Link>
                        {isDelivered && (
                          <>
                            <span className="text-slate-300">•</span>
                            <Link
                              to="/products"
                              className="text-xs font-bold text-slate-600 hover:text-slate-900"
                            >
                              Write Review
                            </Link>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="text-right font-heading text-sm sm:text-base font-black text-slate-900">
                      {formatPrice(item.total_price || item.unit_price * item.quantity)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Return / Refund Request Banner */}
            {isDelivered && (
              <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h4 className="font-heading text-sm font-bold text-slate-900">
                    7-Day Easy Returns
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Need an exchange or refund? Hassle-free returns within 7 days of delivery for unused items.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setIsRefundModalOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100 hover:border-slate-300 transition cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4 text-slate-500" />
                  <span>Request Return / Refund</span>
                </button>
              </div>
            )}
          </div>

          {/* Shipping, Payment & Summary Sidebar (col-span-4) */}
          <div className="lg:col-span-4 space-y-6">
            {/* Price Summary */}
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
              <h3 className="font-heading text-base font-bold text-slate-900 mb-4">
                Payment Summary
              </h3>

              <div className="space-y-2.5 text-xs sm:text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span>{formatPrice(order.subtotal || order.total)}</span>
                </div>

                {order.discount_amount > 0 && (
                  <div className="flex justify-between text-[var(--color-primary)] font-semibold">
                    <span>Discount</span>
                    <span>-{formatPrice(order.discount_amount)}</span>
                  </div>
                )}

                <div className="flex justify-between text-slate-600">
                  <span>Shipping</span>
                  <span>
                    {order.shipping_amount === 0 ? (
                      <span className="font-bold text-[var(--color-primary-dark)] uppercase text-xs">FREE</span>
                    ) : (
                      formatPrice(order.shipping_amount)
                    )}
                  </span>
                </div>

                {order.tax_amount > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Estimated Tax</span>
                    <span>{formatPrice(order.tax_amount)}</span>
                  </div>
                )}

                <div className="pt-3 border-t border-slate-100 flex justify-between font-heading text-base font-black text-slate-900">
                  <span>Total Paid</span>
                  <span className="text-[var(--color-primary-dark)]">{formatPrice(order.total)}</span>
                </div>
              </div>

              {/* Payment Details */}
              <div className="mt-5 pt-4 border-t border-slate-100 flex items-start gap-3 text-xs">
                <CreditCard className="h-4 w-4 text-[var(--color-primary)] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-slate-900 capitalize">
                    {order.payment_method === "razorpay"
                      ? "Razorpay (UPI / Card / NetBanking)"
                      : order.payment_method === "cod"
                      ? "Cash on Delivery (COD)"
                      : order.payment_method}
                  </div>
                  <div className="text-slate-500 mt-0.5">
                    Payment Status: <span className="font-semibold uppercase text-[var(--color-primary)]">{order.payment_status}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Shipping Address Card */}
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
              <h3 className="font-heading text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[var(--color-primary)]" />
                <span>Shipping Address</span>
              </h3>

              <div className="text-xs sm:text-sm text-slate-700 space-y-1">
                <p className="font-bold text-slate-900">
                  {order.shipping_address?.full_name}
                </p>
                <p>{order.shipping_address?.address_line_1}</p>
                {order.shipping_address?.address_line_2 && (
                  <p>{order.shipping_address.address_line_2}</p>
                )}
                <p>
                  {order.shipping_address?.city}, {order.shipping_address?.state} - {order.shipping_address?.pin_code}
                </p>
                <p className="text-slate-500 font-medium pt-1 flex items-center gap-1">
                  <Phone className="h-3 w-3" />
                  {order.shipping_address?.phone || order.phone}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ─── 4. RETURN / REFUND MODAL ─── */}
      {isRefundModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 sm:p-7 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-heading text-lg font-bold text-slate-900">
                Request Return or Refund
              </h3>
              <button
                type="button"
                onClick={() => setIsRefundModalOpen(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleRefundSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Reason for Return
                </label>
                <select
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-sm text-slate-900 outline-none focus:border-[var(--color-primary)] focus:bg-white"
                >
                  <option>Damaged or defective item</option>
                  <option>Incorrect item delivered</option>
                  <option>Item does not match expectations</option>
                  <option>Changed mind / No longer needed</option>
                  <option>Other reason</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Additional Notes (Optional)
                </label>
                <textarea
                  rows={3}
                  placeholder="Provide more context for faster resolution..."
                  value={refundDetails}
                  onChange={(e) => setRefundDetails(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsRefundModalOpen(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isRefundPending}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] px-4 py-2 text-xs font-semibold text-white shadow-md hover:shadow-lg disabled:opacity-60 cursor-pointer"
                >
                  {isRefundPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <RotateCcw className="h-4 w-4" />
                  )}
                  <span>Submit Request</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* ─── 5. TAX INVOICE PRINT PREVIEW MODAL ─── */}
      <PrintPreviewModal
        order={order}
        isOpen={isInvoiceModalOpen}
        onClose={() => setIsInvoiceModalOpen(false)}
        initialTab="invoice"
        allowTemplateSelection={false}
      />
    </AccountLayout>
  );
}
