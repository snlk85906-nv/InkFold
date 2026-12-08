import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  Printer,
  FileText,
  Truck,
  CheckCircle2,
  Clock,
  XCircle,
  RotateCcw,
  RefreshCw,
  Package,
  User,
  MapPin,
  CreditCard,
  Tag,
  DollarSign,
  AlertTriangle,
  ExternalLink,
  Save,
  MessageSquare,
  ChevronRight,
  ShieldCheck,
  Send,
  Loader2,
  Mail,
  Edit,
  Trash2,
  FileSpreadsheet,
  Copy,
  Check,
} from "lucide-react";
import { useOrderNumberSettings } from "@/hooks/useOrderNumberingSettings";
import { formatDisplayOrderNumber } from "@/lib/orderNumbering";
import {
  useAdminOrderDetail,
  useUpdateOrderStatus,
  useUpdateOrderTracking,
  useUpdateOrderNotes,
  useProcessRefund,
  useDeleteAdminOrder,
  useUpdateOrderAddress,
  useOrderGstRecord,
} from "@/hooks/useAdminOrders";
import { shiprocketProvider, resendProvider } from "@/integrations";
import { formatPrice, cn, sanitizeMobileNumber } from "@/lib/utils";
import type { OrderStatus, PaymentStatus, OrderAddressJson } from "@/types/database";
import { toast } from "sonner";
import {
  PrintPreviewModal,
  type PrintTemplateType,
} from "@/components/admin/order/PrintPreviewModal";

const CARRIERS = [
  "Shiprocket (Multi-carrier)",
  "Delhivery Express",
  "BlueDart Air",
  "India Post (Speed Post)",
  "DTDC Express",
  "Xpressbees",
  "Shadowfax",
  "Other Carrier",
];

const ORDER_STATUS_STEPS: { status: OrderStatus; label: string }[] = [
  { status: "confirmed", label: "Confirmed" },
  { status: "processing", label: "Processing" },
  { status: "shipped", label: "Shipped" },
  { status: "delivered", label: "Delivered" },
];

export default function AdminOrderDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: order, isLoading, refetch } = useAdminOrderDetail(id);
  const { data: gstRecord } = useOrderGstRecord(id);

  const updateStatusMutation = useUpdateOrderStatus();
  const updateTrackingMutation = useUpdateOrderTracking();
  const updateNotesMutation = useUpdateOrderNotes();
  const processRefundMutation = useProcessRefund();
  const deleteOrderMutation = useDeleteAdminOrder();
  const updateAddressMutation = useUpdateOrderAddress();

  // Local Form States
  const [selectedStatus, setSelectedStatus] = useState<OrderStatus>("pending");
  const [carrier, setCarrier] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [trackingUrl, setTrackingUrl] = useState("");
  const [markShippedOnSave, setMarkShippedOnSave] = useState(true);
  const [adminNotes, setAdminNotes] = useState("");

  // Refund Modal State
  const [refundModalOpen, setRefundModalOpen] = useState(false);
  const [refundAmount, setRefundAmount] = useState<number>(0);
  const [refundReason, setRefundReason] = useState("");
  const [gatewayRefund, setGatewayRefund] = useState(true);

  // Delete Modal State
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Print Preview Modal State (Tax Invoice & Shipping Label)
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [printModalTab, setPrintModalTab] = useState<PrintTemplateType>("invoice");

  const handleOpenPrintInvoice = () => {
    setPrintModalTab("invoice");
    setPrintModalOpen(true);
  };

  const handleOpenPrintLabel = () => {
    setPrintModalTab("label");
    setPrintModalOpen(true);
  };

  // Address Quick Edit Modal State
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [editAddress, setEditAddress] = useState<OrderAddressJson>({
    full_name: "",
    phone: "",
    email: "",
    address_line_1: "",
    address_line_2: "",
    city: "",
    state: "Delhi",
    pin_code: "",
    country: "India",
  });

  // Sync state when order data arrives
  useEffect(() => {
    if (order) {
      setSelectedStatus(order.status);
      setCarrier(order.carrier || "Shiprocket (Multi-carrier)");
      setTrackingNumber(order.tracking_number || "");
      setTrackingUrl(order.tracking_url || "");
      setAdminNotes(order.notes || "");
      setRefundAmount(order.total);
      if (order.shipping_address) {
        setEditAddress({
          full_name: order.shipping_address.full_name || "",
          phone: sanitizeMobileNumber(order.shipping_address.phone),
          email: order.shipping_address.email || order.email || "",
          address_line_1: order.shipping_address.address_line_1 || "",
          address_line_2: order.shipping_address.address_line_2 || "",
          city: order.shipping_address.city || "",
          state: order.shipping_address.state || "Delhi",
          pin_code: order.shipping_address.pin_code || "",
          country: order.shipping_address.country || "India",
        });
      }
    }
  }, [order]);

  // Handle Status Update
  const handleStatusChange = async (newStatus: OrderStatus) => {
    if (!order) return;
    setSelectedStatus(newStatus);
    try {
      await updateStatusMutation.mutateAsync({
        orderId: order.id,
        status: newStatus,
      });
      toast.success(`Order status updated to "${newStatus.toUpperCase()}".`);
    } catch (err: any) {
      toast.error(err.message || "Failed to update status.");
      setSelectedStatus(order.status);
    }
  };

  // Handle Tracking Save
  const handleSaveTracking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    if (!trackingNumber.trim()) {
      toast.error("Please enter a valid tracking number.");
      return;
    }

    try {
      await updateTrackingMutation.mutateAsync({
        orderId: order.id,
        trackingNumber: trackingNumber.trim(),
        carrier: carrier.trim(),
        trackingUrl: trackingUrl.trim(),
        markAsShipped: markShippedOnSave && order.status !== "delivered",
      });
      toast.success("Courier tracking details saved & pushed to customer.");
    } catch (err: any) {
      toast.error(err.message || "Failed to save tracking info.");
    }
  };

  // Handle Notes Save
  const handleSaveNotes = async () => {
    if (!order) return;
    try {
      await updateNotesMutation.mutateAsync({
        orderId: order.id,
        notes: adminNotes,
      });
      toast.success("Internal admin notes saved.");
    } catch (err: any) {
      toast.error(err.message || "Failed to save notes.");
    }
  };

  // Handle Refund Process
  const handleConfirmRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    if (!refundAmount || refundAmount <= 0) {
      toast.error("Please specify a valid refund amount.");
      return;
    }

    try {
      const res = await processRefundMutation.mutateAsync({
        orderId: order.id,
        refundAmount,
        reason: refundReason.trim() || "Admin initiated refund",
        paymentId: order.payment_id,
        gatewayRefund: gatewayRefund && Boolean(order.payment_id),
      });
      toast.success(
        `Refund of ₹${refundAmount} recorded successfully.${
          res?.gatewayRefundRef ? ` (${res.gatewayRefundRef})` : ""
        }`
      );
      setRefundModalOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Refund failed.");
    }
  };

  // Handle Address Save
  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    try {
      await updateAddressMutation.mutateAsync({
        orderId: order.id,
        shippingAddress: editAddress,
      });
      toast.success("Shipping address updated successfully.");
      setAddressModalOpen(false);
      refetch();
    } catch (err: any) {
      toast.error(err.message || "Failed to update address.");
    }
  };

  // Handle Order Delete
  const handleDeleteOrder = async () => {
    if (!order) return;
    try {
      await deleteOrderMutation.mutateAsync(order.id);
      toast.success(`Order ${order.order_number} deleted successfully.`);
      navigate("/admin/orders");
    } catch (err: any) {
      toast.error(err.message || "Failed to delete order.");
    }
  };

  // Print Invoice / Order Handler
  const handlePrint = () => {
    handleOpenPrintInvoice();
  };

  // Automatic Logistics Shipment Creation
  const [isCreatingShipment, setIsCreatingShipment] = useState(false);
  const [copiedUuid, setCopiedUuid] = useState(false);
  const { data: orderNumberSettings } = useOrderNumberSettings();
  const handleCreateShipment = async () => {
    if (!order) return;
    setIsCreatingShipment(true);
    try {
      const result = await shiprocketProvider.createShipment(order.id, order);
      if (result.success) {
        setTrackingNumber(result.awb);
        setCarrier(result.courier);
        setTrackingUrl(result.trackingUrl);
        setSelectedStatus("processing");
        toast.success(`Shipment created with AWB: ${result.awb}`, {
          description: `Assigned courier: ${result.courier}`,
        });
        refetch();
      } else {
        toast.error("Failed to create shipment", {
          description: result.message,
        });
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to create shipment");
    } finally {
      setIsCreatingShipment(false);
    }
  };

  // Print / View Shipping Label
  const handleGenerateLabel = () => {
    handleOpenPrintLabel();
  };

  // Transactional Email Dispatcher
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const handleSendEmail = async (templateType: "order_confirmation" | "shipping_update" | "delivery_confirmation" | "review_request") => {
    if (!order) return;
    setIsSendingEmail(true);
    try {
      let res;
      if (templateType === "order_confirmation") {
        res = await resendProvider.sendOrderConfirmation(order.id, order);
      } else if (templateType === "shipping_update") {
        res = await resendProvider.sendShippingUpdate(order.id, {
          awb: order.tracking_number || trackingNumber,
          courier: order.carrier || carrier,
          trackingUrl: order.tracking_url || trackingUrl,
          order_number: order.order_number,
          email: order.email,
        });
      } else if (templateType === "delivery_confirmation") {
        res = await resendProvider.sendDeliveryConfirmation(order.id, {
          order_number: order.order_number,
          name: order.shipping_address?.full_name,
          email: order.email,
        });
      } else {
        res = await resendProvider.sendReviewRequest(order.id, {
          order_number: order.order_number,
          name: order.shipping_address?.full_name,
          email: order.email,
        });
      }

      if (res.success) {
        toast.success(`Email notification sent successfully!`, {
          description: `Sent "${templateType.replace(/_/g, " ").toUpperCase()}" to ${order.email}`,
        });
      } else {
        toast.error("Failed to send email", { description: res.message });
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to send email notification");
    } finally {
      setIsSendingEmail(false);
    }
  };

  if (isLoading || !order) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        <p className="text-xs text-slate-500 font-medium">Loading order fulfillment details...</p>
      </div>
    );
  }

  // Active step index for status stepper
  const currentStepIndex = ORDER_STATUS_STEPS.findIndex((s) => s.status === order.status);
  const isTerminalState = order.status === "cancelled" || order.status === "refunded";
  const displayOrderNo = formatDisplayOrderNumber(
    order.order_number,
    orderNumberSettings?.show_hash_prefix
  );

  return (
    <div className="space-y-6">
      {/* ── 1. Top Action Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-4">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/orders"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition shadow-2xs"
            title="Back to orders list"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-extrabold font-heading text-slate-900 tracking-tight">
                Order {displayOrderNo}
              </h1>
              <span
                className={cn(
                  "rounded-md px-2 py-0.5 text-xs font-bold uppercase tracking-wider",
                  order.payment_status === "paid"
                    ? "bg-emerald-100 text-emerald-800"
                    : order.payment_status === "pending"
                    ? "bg-amber-100 text-amber-800"
                    : "bg-rose-100 text-rose-800"
                )}
              >
                {order.payment_status.toUpperCase()}
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(order.id);
                  setCopiedUuid(true);
                  toast.success("Internal order UUID copied");
                  setTimeout(() => setCopiedUuid(false), 1800);
                }}
                title={`Internal DB UUID: ${order.id} (Click to copy)`}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition cursor-pointer"
              >
                <span>Ref: {order.id.slice(0, 8)}</span>
                {copiedUuid ? (
                  <Check className="h-2.5 w-2.5 text-emerald-600" />
                ) : (
                  <Copy className="h-2.5 w-2.5" />
                )}
              </button>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Placed on{" "}
              {new Date(order.created_at).toLocaleDateString("en-IN", {
                weekday: "short",
                day: "numeric",
                month: "long",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Edit Order CTA */}
          <Link
            to={`/admin/orders/${order.id}/edit`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-blue-600 transition shadow-2xs cursor-pointer"
            title="Edit items, address, or totals"
          >
            <Edit className="h-4 w-4 text-slate-500" />
            <span>Edit Order</span>
          </Link>

          {/* Quick Ship Order CTA */}
          {!order.tracking_number && order.status !== "cancelled" && order.status !== "delivered" && (
            <button
              type="button"
              onClick={handleCreateShipment}
              disabled={isCreatingShipment}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-3.5 py-2 text-xs font-bold text-white hover:from-emerald-700 hover:to-teal-700 transition shadow-xs cursor-pointer disabled:opacity-50"
            >
              {isCreatingShipment ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Truck className="h-3.5 w-3.5" />
              )}
              <span>Create Shipment</span>
            </button>
          )}

          {/* Resend Email Notification */}
          <div className="relative inline-flex items-center">
            <button
              type="button"
              onClick={() => handleSendEmail(order.status === "delivered" ? "delivery_confirmation" : order.tracking_number ? "shipping_update" : "order_confirmation")}
              disabled={isSendingEmail}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100 transition cursor-pointer disabled:opacity-50"
              title="Resend email receipt/update to customer"
            >
              {isSendingEmail ? (
                <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
              ) : (
                <Mail className="h-4 w-4 text-blue-600" />
              )}
              <span>{isSendingEmail ? "Sending Email..." : "Resend Email"}</span>
            </button>
          </div>

          {/* Print Tax Invoice */}
          <button
            type="button"
            onClick={handleOpenPrintInvoice}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-emerald-700 transition shadow-2xs cursor-pointer"
            title="View & Print GST Compliant Tax Invoice"
          >
            <FileText className="h-4 w-4 text-emerald-600" />
            <span>Print Invoice</span>
          </button>

          {/* Print Shipping Label */}
          <button
            type="button"
            onClick={handleOpenPrintLabel}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-blue-700 transition shadow-2xs cursor-pointer"
            title="View & Print 4x6 / A4 Courier Shipping Label"
          >
            <Printer className="h-4 w-4 text-blue-600" />
            <span>Print Label</span>
          </button>

          {/* Issue Refund */}
          {order.payment_status === "paid" && (
            <button
              type="button"
              onClick={() => setRefundModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50 px-3.5 py-2 text-xs font-bold text-purple-700 hover:bg-purple-100 transition cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Process Refund</span>
            </button>
          )}

          {/* Delete Order */}
          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 transition cursor-pointer"
            title="Delete this order"
          >
            <Trash2 className="h-4 w-4" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {/* ── 2. Fulfillment Status Bar & Stepper ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Fulfillment Status:
            </span>
            <span className="font-extrabold text-sm text-slate-900 capitalize">
              {order.status}
            </span>
          </div>

          {/* Quick Status Select */}
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-500">Change Status:</label>
            <select
              value={selectedStatus}
              onChange={(e) => handleStatusChange(e.target.value as OrderStatus)}
              disabled={updateStatusMutation.isPending}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
            >
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="processing">Processing</option>
              <option value="shipped">Shipped</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
              <option value="refunded">Refunded</option>
            </select>
          </div>
        </div>

        {/* Linear Stepper Visualization */}
        {!isTerminalState ? (
          <div className="grid grid-cols-4 gap-2 pt-2">
            {ORDER_STATUS_STEPS.map((step, idx) => {
              const isCompleted = currentStepIndex >= idx;
              const isCurrent = currentStepIndex === idx;

              return (
                <div key={step.status} className="space-y-1.5">
                  <div
                    className={cn(
                      "h-2 rounded-full transition-all duration-300",
                      isCompleted ? "bg-emerald-500" : "bg-slate-100"
                    )}
                  />
                  <div className="flex items-center gap-1.5">
                    <span
                      className={cn(
                        "text-[11px] font-bold",
                        isCurrent
                          ? "text-emerald-700 font-extrabold"
                          : isCompleted
                          ? "text-slate-800"
                          : "text-slate-400"
                      )}
                    >
                      {idx + 1}. {step.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>
              This order has been marked as <strong>{order.status.toUpperCase()}</strong>.
            </span>
          </div>
        )}
      </div>

      {/* ── 3. Main Content Grid (Items + Financials on Left, Tracking & Customer on Right) ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Pane (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Order Items Table */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold font-heading text-slate-900">
                Purchased Items ({order.order_items.length})
              </h2>
            </div>

            <div className="divide-y divide-slate-100">
              {order.order_items.map((item) => (
                <div key={item.id} className="flex items-center justify-between py-3.5 gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={
                        item.image_url ||
                        "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=400&q=80"
                      }
                      alt={item.product_name}
                      className="h-12 w-12 shrink-0 rounded-xl object-cover border border-slate-200 bg-slate-50"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = "none";
                      }}
                    />
                    <div className="overflow-hidden">
                      <p className="truncate text-xs font-bold text-slate-900" title={item.product_name}>
                        {item.product_name}
                      </p>
                      <div className="flex items-center gap-2 text-[11px] text-slate-400">
                        {item.variant_name && (
                          <span className="font-semibold text-slate-600">{item.variant_name}</span>
                        )}
                        {item.sku && <span className="font-mono text-slate-400">SKU: {item.sku}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-xs font-extrabold text-slate-900">
                      {formatPrice(item.total_price)}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {formatPrice(item.unit_price)} × {item.quantity}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Financial Breakdown Card */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-100 pb-2">
              Financial Summary
            </h3>

            <div className="space-y-2 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-semibold text-slate-800">{formatPrice(order.subtotal)}</span>
              </div>

              {order.discount_amount > 0 && (
                <div className="flex justify-between text-emerald-600 font-semibold">
                  <span className="flex items-center gap-1">
                    <Tag className="h-3.5 w-3.5" />
                    <span>Coupon Discount {order.coupon_code ? `(${order.coupon_code})` : ""}</span>
                  </span>
                  <span>-₹{order.discount_amount}</span>
                </div>
              )}

              <div className="flex justify-between">
                <span>Shipping & Handling</span>
                <span className="font-semibold text-slate-800">
                  {order.shipping_amount === 0 ? "FREE" : formatPrice(order.shipping_amount)}
                </span>
              </div>

              <div className="flex justify-between">
                <span>Estimated GST / Tax (Included)</span>
                <span className="font-semibold text-slate-800">{formatPrice(order.tax_amount)}</span>
              </div>

              <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-extrabold text-slate-900">
                <span>Net Total Paid</span>
                <span className="text-emerald-600 text-base">{formatPrice(order.total)}</span>
              </div>
            </div>
          </div>

          {/* Courier Fulfillment & Tracking Management Card */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Truck className="h-5 w-5 text-emerald-600" />
                <h2 className="text-base font-bold font-heading text-slate-900">
                  Shipping & Courier Fulfillment
                </h2>
              </div>

              {/* Logistics Actions */}
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={handleCreateShipment}
                  disabled={isCreatingShipment}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-3.5 py-1.5 text-xs font-bold text-white hover:from-emerald-700 hover:to-teal-700 transition shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {isCreatingShipment ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  <span>{order.tracking_number ? "Re-assign Courier" : "Create Shipment"}</span>
                </button>

                {(trackingNumber || order.tracking_number) && (
                  <>
                    <button
                      type="button"
                      onClick={handleGenerateLabel}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition shadow-2xs cursor-pointer"
                    >
                      <Printer className="h-3.5 w-3.5 text-slate-500" />
                      <span>Generate Label</span>
                    </button>

                    {(trackingUrl || order.tracking_url) && (
                      <a
                        href={trackingUrl || order.tracking_url || undefined}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition shadow-2xs cursor-pointer"
                      >
                        <ExternalLink className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Live Tracking</span>
                      </a>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Display Active AWB Badge if shipment exists */}
            {(trackingNumber || order.tracking_number) && (
              <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/80 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
                <div className="space-y-0.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                    Active Consignment
                  </span>
                  <p className="font-mono text-sm font-extrabold text-slate-900">
                    AWB: {trackingNumber || order.tracking_number}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Carrier: <strong className="text-slate-800 font-semibold">{carrier || order.carrier}</strong>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleGenerateLabel}
                    className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50 shadow-2xs cursor-pointer"
                  >
                    <FileText className="h-3 w-3 text-slate-500" />
                    <span>Download Label PDF</span>
                  </button>
                </div>
              </div>
            )}

            <form onSubmit={handleSaveTracking} className="space-y-4 pt-1">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* Courier / Carrier */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Shipping Carrier
                  </label>
                  <select
                    value={carrier}
                    onChange={(e) => setCarrier(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
                  >
                    {CARRIERS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Tracking Number / AWB */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Tracking # (AWB / Consignment)
                  </label>
                  <input
                    type="text"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    placeholder="e.g. SR-892301923"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Tracking Web URL */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Live Tracking URL (Auto-sent to customer email)
                </label>
                <input
                  type="url"
                  value={trackingUrl}
                  onChange={(e) => setTrackingUrl(e.target.value)}
                  placeholder="https://shiprocket.co/tracking/SR-892301923"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              {/* Auto Mark as Shipped */}
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="mark_shipped"
                    checked={markShippedOnSave}
                    onChange={(e) => setMarkShippedOnSave(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                  <label htmlFor="mark_shipped" className="text-xs font-semibold text-slate-700 cursor-pointer">
                    Automatically mark order as "Shipped" upon saving tracking info
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={updateTrackingMutation.isPending}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition cursor-pointer disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Save Manual Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Pane (1 col) */}
        <div className="space-y-6">
          {/* Customer Details Card */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Customer Details
              </h3>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                {order.user_id ? "Registered" : "Guest Checkout"}
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 font-bold">
                  {order.customer?.full_name?.charAt(0) || "C"}
                </div>
                <div>
                  <span className="font-bold text-slate-900 block">
                    {order.customer?.full_name || "Guest Customer"}
                  </span>
                  <span className="text-slate-400 text-[11px] block">{order.customer?.email}</span>
                </div>
              </div>

              {order.customer?.phone && (
                <div className="pt-2 border-t border-slate-100 text-slate-600">
                  <span className="text-[11px] text-slate-400 block">Phone:</span>
                  <span className="font-mono font-semibold">{order.customer.phone}</span>
                </div>
              )}
            </div>
          </div>

          {/* Shipping Address Card */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-slate-500" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Shipping Address
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAddressModalOpen(true)}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 hover:text-emerald-700 cursor-pointer"
              >
                <Edit className="h-3 w-3" />
                <span>Quick Edit</span>
              </button>
            </div>

            {order.shipping_address ? (
              <div className="text-xs text-slate-600 space-y-1 leading-relaxed">
                <p className="font-bold text-slate-900">
                  {order.shipping_address.full_name}
                </p>
                <p>{order.shipping_address.address_line_1}</p>
                {order.shipping_address.address_line_2 && (
                  <p>{order.shipping_address.address_line_2}</p>
                )}
                <p>
                  {order.shipping_address.city}, {order.shipping_address.state} -{" "}
                  <strong>{order.shipping_address.pin_code}</strong>
                </p>
                <p>{order.shipping_address.country}</p>
                <p className="font-mono text-slate-500 pt-1">
                  📞 {order.shipping_address.phone}
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">No address provided</p>
            )}
          </div>

          {/* Payment Method Card */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-1.5 border-b border-slate-100 pb-2">
              <CreditCard className="h-4 w-4 text-slate-500" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Payment Information
              </h3>
            </div>

            <div className="space-y-1.5 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Method</span>
                <span className="font-bold uppercase text-slate-900">{order.payment_method}</span>
              </div>
              <div className="flex justify-between">
                <span>Status</span>
                <span className="font-bold capitalize text-emerald-600">{order.payment_status}</span>
              </div>
              {order.payment_id && (
                <div className="pt-2 border-t border-slate-100">
                  <span className="text-[11px] text-slate-400 block">Gateway Transaction ID</span>
                  <span className="font-mono text-[11px] text-slate-700 break-all">
                    {order.payment_id}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* GST & Tax Compliance Card */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-1.5">
                <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  GST & Tax Record
                </h3>
              </div>
              <Link
                to="/admin/gst/register"
                className="text-[11px] font-semibold text-emerald-600 hover:text-emerald-700 hover:underline flex items-center gap-0.5"
              >
                <span>Live Register</span>
                <ChevronRight className="h-3 w-3" />
              </Link>
            </div>

            {gstRecord ? (
              <div className="space-y-3 text-xs">
                {/* Invoice Number & Status Row */}
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Tax Invoice No
                    </span>
                    <Link
                      to={`/admin/gst/invoices/${gstRecord.id}`}
                      className="font-mono text-xs font-bold text-slate-900 hover:text-emerald-600 inline-flex items-center gap-1 group"
                      title="View Rule 46 Tax Invoice"
                    >
                      <span>{gstRecord.invoice_number}</span>
                      <ExternalLink className="h-2.5 w-2.5 text-slate-400 group-hover:text-emerald-600" />
                    </Link>
                  </div>

                  <span
                    className={cn(
                      "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                      gstRecord.status === "issued"
                        ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                        : gstRecord.status === "credited"
                        ? "bg-orange-50 text-orange-800 border border-orange-200"
                        : "bg-rose-50 text-rose-800 border border-rose-200"
                    )}
                  >
                    {gstRecord.status === "issued"
                      ? "Issued"
                      : gstRecord.status === "credited"
                      ? "Credited (CN)"
                      : "Cancelled"}
                  </span>
                </div>

                {/* Date & Supply Type */}
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-2.5 text-[11px]">
                  <div>
                    <span className="text-slate-400 block text-[10px]">Invoice Date</span>
                    <span className="font-semibold text-slate-700">
                      {new Date(gstRecord.invoice_date).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Supply Type</span>
                    <span className="font-semibold text-slate-700">
                      {gstRecord.supply_type === "intra" ? "Intra (CGST+SGST)" : "Inter (IGST)"}
                      <span className="text-slate-400 text-[10px] ml-1">
                        ({gstRecord.place_of_supply_code})
                      </span>
                    </span>
                  </div>
                </div>

                {/* Tax Breakdown */}
                <div className="space-y-1 pt-1 border-t border-slate-100 text-[11px] text-slate-600">
                  <div className="flex justify-between">
                    <span>Taxable Value</span>
                    <span className="font-mono font-medium text-slate-800">
                      ₹{Number(gstRecord.taxable_value || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  {gstRecord.supply_type === "intra" ? (
                    <>
                      <div className="flex justify-between">
                        <span>CGST</span>
                        <span className="font-mono text-slate-700">
                          ₹{Number(gstRecord.cgst_amount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>SGST</span>
                        <span className="font-mono text-slate-700">
                          ₹{Number(gstRecord.sgst_amount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="flex justify-between">
                      <span>IGST</span>
                      <span className="font-mono text-slate-700">
                        ₹{Number(gstRecord.igst_amount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  )}
                  {Number(gstRecord.round_off || 0) !== 0 && (
                    <div className="flex justify-between text-slate-400">
                      <span>Round Off</span>
                      <span className="font-mono">
                        {Number(gstRecord.round_off) > 0 ? "+" : ""}
                        {Number(gstRecord.round_off).toFixed(2)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between pt-1 border-t border-slate-100 font-bold text-slate-900">
                    <span>Invoice Total</span>
                    <span className="font-mono text-emerald-700 text-xs">
                      ₹{Number(gstRecord.invoice_total || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>

                {/* Linked Credit Notes Section */}
                {gstRecord.credit_notes && gstRecord.credit_notes.length > 0 && (
                  <div className="mt-2.5 rounded-xl border border-amber-200/90 bg-amber-50/70 p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-900 flex items-center gap-1">
                        <RotateCcw className="h-3 w-3 text-amber-700" />
                        Credit Note Linked
                      </span>
                      <Link
                        to={`/admin/gst/credit-notes?search=${encodeURIComponent(gstRecord.credit_notes[0].cn_number)}`}
                        className="text-[10px] font-bold text-amber-800 hover:text-amber-950 underline inline-flex items-center gap-0.5"
                      >
                        <span>View in Register</span>
                        <ExternalLink className="h-2.5 w-2.5" />
                      </Link>
                    </div>

                    {gstRecord.credit_notes.map((cn) => (
                      <div key={cn.id} className="text-[11px] space-y-0.5 pt-1 border-t border-amber-200/60 first:border-0 first:pt-0">
                        <div className="flex items-center justify-between font-mono font-bold text-amber-900">
                          <span>{cn.cn_number}</span>
                          <span>₹{Number(cn.total_amount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-amber-700 capitalize">
                          <span>Reason: {cn.reason?.replace(/_/g, " ")}</span>
                          <span>{new Date(cn.cn_date).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-xl bg-slate-50 p-3 text-center space-y-1 text-slate-500">
                <p className="text-xs font-medium text-slate-700">No GST Invoice Issued Yet</p>
                <p className="text-[11px] text-slate-400 leading-normal">
                  Invoices are automatically created upon order placement or confirmation per GST Rule 46.
                </p>
                <div className="pt-1.5">
                  <Link
                    to="/admin/gst/settings"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline"
                  >
                    <span>Check GST Settings</span>
                    <ChevronRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Internal Admin Notes Card */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Internal Notes (Staff Only)
              </h3>
            </div>

            <textarea
              rows={4}
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="Add staff notes, customer phone call logs, or special handling instructions..."
              className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-hidden"
            />

            <button
              type="button"
              onClick={handleSaveNotes}
              disabled={updateNotesMutation.isPending}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            >
              Save Internal Notes
            </button>
          </div>
        </div>
      </div>

      {/* ── 4. Refund Processing Modal ── */}
      {refundModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-50 text-purple-600 border border-purple-100">
              <RotateCcw className="h-6 w-6" />
            </div>

            <h3 className="text-lg font-bold font-heading text-slate-900">
              Process Order Refund
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Order Total is <strong className="text-slate-900">₹{order.total}</strong>. Specify the
              refund amount and reason for audit logs.
            </p>

            <form onSubmit={handleConfirmRefund} className="space-y-4 pt-1">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Refund Amount (₹)
                </label>
                <input
                  type="number"
                  max={order.total}
                  min={1}
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-bold text-slate-900 focus:border-purple-500 focus:outline-hidden"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Reason for Refund
                </label>
                <textarea
                  rows={3}
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="e.g. Customer returned parcel due to size mismatch..."
                  className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-800 focus:border-purple-500 focus:outline-hidden"
                  required
                />
              </div>

              {order.payment_id && (
                <div className="rounded-xl border border-purple-200 bg-purple-50/70 p-3 space-y-1.5">
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={gatewayRefund}
                      onChange={(e) => setGatewayRefund(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                    />
                    <div>
                      <span className="text-xs font-bold text-purple-950 block">
                        Trigger Instant Gateway Refund via Razorpay
                      </span>
                      <span className="text-[11px] text-purple-700 block">
                        Reverses ₹{refundAmount} back to source method for Payment ID:{" "}
                        <code className="font-mono font-bold">{order.payment_id}</code>
                      </span>
                    </div>
                  </label>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setRefundModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processRefundMutation.isPending}
                  className="rounded-xl bg-purple-600 px-4 py-2 text-xs font-bold text-white hover:bg-purple-700 transition cursor-pointer disabled:opacity-50"
                >
                  {processRefundMutation.isPending ? "Processing..." : "Confirm Refund"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── 5. Quick Edit Shipping Address Modal ── */}
      {addressModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
                  <MapPin className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold font-heading text-slate-900">
                    Quick Edit Shipping Address
                  </h3>
                  <p className="text-xs text-slate-500">
                    Update delivery details for order {order.order_number}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAddressModalOpen(false)}
                className="rounded-xl p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <XCircle className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAddress} className="space-y-3.5 pt-1">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Recipient Full Name
                </label>
                <input
                  type="text"
                  value={editAddress.full_name}
                  onChange={(e) =>
                    setEditAddress((prev) => ({ ...prev, full_name: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Address Line 1
                </label>
                <input
                  type="text"
                  value={editAddress.address_line_1}
                  onChange={(e) =>
                    setEditAddress((prev) => ({ ...prev, address_line_1: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Address Line 2 (Landmark / Area)
                </label>
                <input
                  type="text"
                  value={editAddress.address_line_2 || ""}
                  onChange={(e) =>
                    setEditAddress((prev) => ({ ...prev, address_line_2: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    value={editAddress.city}
                    onChange={(e) =>
                      setEditAddress((prev) => ({ ...prev, city: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    State
                  </label>
                  <input
                    type="text"
                    value={editAddress.state}
                    onChange={(e) =>
                      setEditAddress((prev) => ({ ...prev, state: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    PIN Code
                  </label>
                  <input
                    type="text"
                    value={editAddress.pin_code}
                    onChange={(e) =>
                      setEditAddress((prev) => ({ ...prev, pin_code: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Phone
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    value={editAddress.phone}
                    onChange={(e) =>
                      setEditAddress((prev) => ({ ...prev, phone: sanitizeMobileNumber(e.target.value) }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                    required
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setAddressModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateAddressMutation.isPending}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition cursor-pointer disabled:opacity-50"
                >
                  {updateAddressMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  <span>Save Address</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── 6. Delete Order Confirmation Modal ── */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100">
              <AlertTriangle className="h-6 w-6" />
            </div>

            <div>
              <h3 className="text-lg font-bold font-heading text-slate-900">
                Delete Order {order.order_number}?
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Are you sure you want to permanently delete order{" "}
                <strong className="text-slate-900">{order.order_number}</strong>? This action cannot be undone and will delete all line items and fulfillment history.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteOrder}
                disabled={deleteOrderMutation.isPending}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 transition cursor-pointer disabled:opacity-50"
              >
                {deleteOrderMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                <span>Confirm Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}
      {/* ── 7. Industry Grade Print Preview Modal (Tax Invoice & Shipping Label) ── */}
      <PrintPreviewModal
        order={order}
        isOpen={printModalOpen}
        onClose={() => setPrintModalOpen(false)}
        initialTab={printModalTab}
      />
    </div>
  );
}

