import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  ListOrdered,
  CheckCircle2,
  PhoneCall,
  CreditCard,
  Coins,
  XCircle,
  AlertTriangle,
  Search,
  Filter,
  RefreshCw,
  ExternalLink,
  Phone,
  Mail,
  MapPin,
  Clock,
  ShieldAlert,
  Send,
  Copy,
  Check,
  X,
  MessageSquare,
  FileText,
  UserCheck,
  Eye,
  Layers,
} from "lucide-react";
import { RtoSubNav } from "@/components/admin/RtoSubNav";
import { DataTable, type ColumnDef } from "@/components/admin/DataTable";
import {
  useVerificationQueue,
  usePerformVerificationAction,
  type VerificationQueueItem,
  type QueueFilterParams,
} from "@/hooks/useAdminRto";
import { formatPrice, formatDate, cn } from "@/lib/utils";
import type { RtoRiskTier } from "@/types/rto";
import { toast } from "sonner";

export default function AdminVerificationQueue() {
  // Filters & Selection
  const [search, setSearch] = useState("");
  const [riskTier, setRiskTier] = useState<"all" | RtoRiskTier>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "verified" | "failed">("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);

  // Active Action Modals
  const [callModalOrder, setCallModalOrder] = useState<VerificationQueueItem | null>(null);
  const [callNotes, setCallNotes] = useState("");

  const [paymentLinkModalOrder, setPaymentLinkModalOrder] = useState<VerificationQueueItem | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const [depositModalOrder, setDepositModalOrder] = useState<VerificationQueueItem | null>(null);
  const [depositAmount, setDepositAmount] = useState(99);

  const [cancelModalOrder, setCancelModalOrder] = useState<VerificationQueueItem | null>(null);
  const [cancelReason, setCancelReason] = useState("Customer phone unreachable");

  const [bulkCancelOpen, setBulkCancelOpen] = useState(false);
  const [bulkCancelReason, setBulkCancelReason] = useState("Unverified high-risk orders");

  // Query & Mutation Hooks
  const filters: QueueFilterParams = {
    search: search.trim(),
    riskTier,
    status: statusFilter,
  };

  const { data: queueItems = [], isLoading, isFetching, refetch } = useVerificationQueue(filters);
  const performActionMutation = usePerformVerificationAction();

  // Handlers
  const handleApprove = async (orderId: string, orderNumber: string) => {
    try {
      await performActionMutation.mutateAsync({ orderId, action: "approve" });
      toast.success(`Order #${orderNumber} approved & dispatched`);
    } catch {
      toast.error("Failed to approve order");
    }
  };

  const handleCompleteCallVerify = async (approved: boolean) => {
    if (!callModalOrder) return;
    try {
      if (approved) {
        await performActionMutation.mutateAsync({
          orderId: callModalOrder.id,
          action: "approve",
          notes: callNotes,
        });
        toast.success(`Order #${callModalOrder.orderNumber} verified via call and confirmed!`);
      } else {
        await performActionMutation.mutateAsync({
          orderId: callModalOrder.id,
          action: "cancel",
          cancelReason: `Failed Call Verification: ${callNotes || "Customer unconfirmed"}`,
        });
        toast.error(`Order #${callModalOrder.orderNumber} cancelled following call`);
      }
      setCallModalOrder(null);
      setCallNotes("");
    } catch {
      toast.error("Failed to update call verification status");
    }
  };

  const handleSendPaymentLink = async () => {
    if (!paymentLinkModalOrder) return;
    try {
      await performActionMutation.mutateAsync({
        orderId: paymentLinkModalOrder.id,
        action: "send_prepaid_link",
      });
      toast.success(`Prepaid payment link dispatched for #${paymentLinkModalOrder.orderNumber}`);

      // Open WhatsApp Web with prepopulated message
      const phoneClean = paymentLinkModalOrder.customerPhone.replace(/\D/g, "");
      const msg = encodeURIComponent(
        `Hi ${paymentLinkModalOrder.customerName}, your Cervical Pro order #${paymentLinkModalOrder.orderNumber} (₹${paymentLinkModalOrder.orderValue}) is reserved! Complete online payment to unlock express delivery: https://rzp.io/l/cp-${paymentLinkModalOrder.orderNumber.toLowerCase()}`
      );
      window.open(`https://wa.me/${phoneClean}?text=${msg}`, "_blank");
      setPaymentLinkModalOrder(null);
    } catch {
      toast.error("Failed to generate payment link");
    }
  };

  const handleSendDepositLink = async () => {
    if (!depositModalOrder) return;
    try {
      await performActionMutation.mutateAsync({
        orderId: depositModalOrder.id,
        action: "request_deposit",
        depositAmount,
      });
      toast.success(
        `Partial advance deposit link (₹${depositAmount}) dispatched to ${depositModalOrder.customerPhone}`
      );

      const phoneClean = depositModalOrder.customerPhone.replace(/\D/g, "");
      const msg = encodeURIComponent(
        `Hi ${depositModalOrder.customerName}, to confirm your Cervical Pro COD order #${depositModalOrder.orderNumber}, please pay a small advance shipping deposit of ₹${depositAmount}. The remaining ₹${depositModalOrder.orderValue - depositAmount} can be paid on delivery: https://rzp.io/l/dep-${depositModalOrder.orderNumber.toLowerCase()}`
      );
      window.open(`https://wa.me/${phoneClean}?text=${msg}`, "_blank");
      setDepositModalOrder(null);
    } catch {
      toast.error("Failed to request deposit");
    }
  };

  const handleCancelOrder = async () => {
    if (!cancelModalOrder) return;
    try {
      await performActionMutation.mutateAsync({
        orderId: cancelModalOrder.id,
        action: "cancel",
        cancelReason,
      });
      toast.success(`Order #${cancelModalOrder.orderNumber} cancelled (${cancelReason})`);
      setCancelModalOrder(null);
    } catch {
      toast.error("Failed to cancel order");
    }
  };

  // Bulk Handlers
  const handleBulkApprove = async () => {
    if (selectedIds.length === 0) return;
    try {
      await performActionMutation.mutateAsync({
        orderId: selectedIds,
        action: "bulk_approve",
      });
      toast.success(`Approved & confirmed ${selectedIds.length} orders`);
      setSelectedIds([]);
    } catch {
      toast.error("Failed to bulk approve orders");
    }
  };

  const handleBulkCancel = async () => {
    if (selectedIds.length === 0) return;
    try {
      await performActionMutation.mutateAsync({
        orderId: selectedIds,
        action: "bulk_cancel",
        cancelReason: bulkCancelReason,
      });
      toast.success(`Cancelled ${selectedIds.length} orders`);
      setSelectedIds([]);
      setBulkCancelOpen(false);
    } catch {
      toast.error("Failed to bulk cancel orders");
    }
  };

  // ─── Table Columns ────────────────────────────────────────────────
  const columns: ColumnDef<VerificationQueueItem>[] = [
    {
      key: "orderNumber",
      label: "Order #",
      render: (item) => (
        <div className="flex flex-col">
          <Link
            to={`/admin/orders/${item.id}`}
            className="font-mono font-bold text-xs text-emerald-700 hover:text-emerald-900 flex items-center gap-1"
          >
            <span>{item.orderNumber}</span>
            <ExternalLink className="h-3 w-3 opacity-60" />
          </Link>
          <span className="text-[11px] text-slate-500 font-mono font-medium">
            {formatDate(item.createdAt, "short")}
          </span>
        </div>
      ),
    },
    {
      key: "customer",
      label: "Customer",
      render: (item) => (
        <div className="flex flex-col">
          <span className="font-bold text-xs text-slate-900">
            {item.customerName}
          </span>
          <a
            href={`tel:${item.customerPhone}`}
            className="text-[11px] font-mono text-slate-600 hover:text-emerald-700 flex items-center gap-1 font-semibold"
          >
            <Phone className="h-3 w-3" />
            <span>{item.customerPhone}</span>
          </a>
          <span className="text-[11px] text-slate-500 font-medium">
            {item.shippingCity}, {item.shippingState} ({item.shippingPincode})
          </span>
        </div>
      ),
    },
    {
      key: "riskScore",
      label: "Risk Score & Tier",
      render: (item) => {
        const tierBadge = {
          low: { bg: "bg-emerald-50 text-emerald-800 border-emerald-300", label: "Low" },
          medium: { bg: "bg-amber-50 text-amber-800 border-amber-300", label: "Medium" },
          high: { bg: "bg-orange-50 text-orange-800 border-orange-300", label: "High" },
          critical: { bg: "bg-rose-50 text-rose-800 border-rose-300", label: "Critical" },
          blocked: { bg: "bg-slate-900 text-white border-slate-700", label: "Blocked" },
        }[item.riskTier || "high"];

        return (
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-black font-mono text-slate-900">
                {item.riskScore}
                <span className="text-[10px] text-slate-500 font-normal">/100</span>
              </span>
              <span className={cn("rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider", tierBadge.bg)}>
                {tierBadge.label}
              </span>
            </div>
            {/* Risk Mini Bar */}
            <div className="h-2 w-20 rounded-full bg-slate-100 overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full",
                  item.riskScore > 70 ? "bg-rose-500" : item.riskScore > 50 ? "bg-orange-500" : "bg-amber-500"
                )}
                style={{ width: `${item.riskScore}%` }}
              />
            </div>
          </div>
        );
      },
    },
    {
      key: "riskSignals",
      label: "Risk Signals",
      render: (item) => (
        <div className="flex flex-wrap gap-1 max-w-[220px]">
          {item.riskSignals.map((sig, idx) => (
            <span
              key={idx}
              className="inline-flex items-center rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 border border-slate-200"
            >
              {sig}
            </span>
          ))}
        </div>
      ),
    },
    {
      key: "orderValue",
      label: "Value",
      render: (item) => (
        <div className="flex flex-col">
          <span className="font-extrabold text-xs text-slate-900 font-mono">
            {formatPrice(item.orderValue)}
          </span>
          <span className="text-[11px] text-slate-500 truncate max-w-[130px] font-medium" title={item.itemsSummary}>
            {item.itemCount} items ({item.itemsSummary})
          </span>
        </div>
      ),
    },
    {
      key: "status",
      label: "Queue Status",
      render: (item) => (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-300 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
          <Clock className="h-3 w-3" />
          Pending Check
        </span>
      ),
    },
    {
      key: "actions",
      label: "Quick Actions",
      align: "right",
      render: (item) => (
        <div className="flex items-center justify-end gap-1">
          {/* 1. Approve */}
          <button
            onClick={() => handleApprove(item.id, item.orderNumber)}
            className="rounded-lg p-1.5 text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
            title="Force Approve & Dispatch"
          >
            <CheckCircle2 className="h-4 w-4" />
          </button>

          {/* 2. Call & Verify */}
          <button
            onClick={() => {
              setCallModalOrder(item);
              setCallNotes("");
            }}
            className="rounded-lg p-1.5 text-blue-700 hover:bg-blue-50 transition-colors cursor-pointer"
            title="Call Customer & Verify"
          >
            <PhoneCall className="h-4 w-4" />
          </button>

          {/* 3. Send Prepaid Link */}
          <button
            onClick={() => {
              setPaymentLinkModalOrder(item);
              setCopiedLink(false);
            }}
            className="rounded-lg p-1.5 text-indigo-700 hover:bg-indigo-50 transition-colors cursor-pointer"
            title="Send Prepaid Payment Link"
          >
            <CreditCard className="h-4 w-4" />
          </button>

          {/* 4. Request Deposit */}
          <button
            onClick={() => {
              setDepositModalOrder(item);
              setDepositAmount(99);
            }}
            className="rounded-lg p-1.5 text-amber-700 hover:bg-amber-50 transition-colors cursor-pointer"
            title="Request Partial Shipping Deposit (₹99)"
          >
            <Coins className="h-4 w-4" />
          </button>

          {/* 5. Cancel */}
          <button
            onClick={() => {
              setCancelModalOrder(item);
              setCancelReason("Customer phone unreachable");
            }}
            className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
            title="Cancel Suspicious Order"
          >
            <XCircle className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Sub-Navigation Header */}
      <RtoSubNav
        activeTab="queue"
        title="Order Verification Queue"
        description="Review high-risk COD orders, dispatch payment links or manually verify customer delivery intent"
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={() => refetch()}
              disabled={isFetching}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer shadow-2xs"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin text-emerald-600")} />
              <span>Auto-refreshing (30s)</span>
            </button>
          </div>
        }
      />

      {/* ─── 1. FILTERS & SEARCH BAR ─────────────────────────────────── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by Order #, Customer Name, or Phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-medium"
            />
          </div>

          <select
            value={riskTier}
            onChange={(e) => setRiskTier(e.target.value as any)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-hidden cursor-pointer"
          >
            <option value="all">All Risk Tiers</option>
            <option value="critical">Critical Risk (Score 71-100)</option>
            <option value="high">High Risk (Score 51-70)</option>
            <option value="medium">Medium Risk (Score 31-50)</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-hidden cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending Verification</option>
            <option value="sent">Verification Sent</option>
            <option value="failed">Verification Failed</option>
          </select>
        </div>

        {/* Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between rounded-xl bg-slate-950 text-white p-3 text-xs">
            <span className="font-semibold">{selectedIds.length} orders selected</span>
            <div className="flex items-center gap-2">
              <button
                onClick={handleBulkApprove}
                className="rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 font-bold text-white transition-colors cursor-pointer"
              >
                Approve All Selected
              </button>
              <button
                onClick={() => setBulkCancelOpen(true)}
                className="rounded-lg bg-rose-600 hover:bg-rose-700 px-3 py-1.5 font-bold text-white transition-colors cursor-pointer"
              >
                Cancel All Selected
              </button>
              <button
                onClick={() => setSelectedIds([])}
                className="rounded-lg bg-slate-800 hover:bg-slate-700 px-2.5 py-1.5 text-slate-300 transition-colors cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ─── 2. QUEUE DATA TABLE ────────────────────────────────────── */}
      <DataTable
        columns={columns}
        data={queueItems}
        isLoading={isLoading}
        selectable
        selectedIds={selectedIds}
        onSelectRow={(id) => {
          setSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
          );
        }}
        onSelectAll={() => {
          if (selectedIds.length === queueItems.length) {
            setSelectedIds([]);
          } else {
            setSelectedIds(queueItems.map((q) => q.id));
          }
        }}
        emptyMessage="Verification queue is clear!"
        emptyDescription="All incoming COD orders have passed automated risk validation."
      />

      {/* ─── 3. CALL & VERIFY MODAL ─────────────────────────────────── */}
      {callModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 p-5">
              <div className="flex items-center gap-2">
                <PhoneCall className="h-5 w-5 text-blue-600" />
                <h3 className="text-base font-bold text-slate-900 font-heading">
                  Call & Verify Order #{callModalOrder.orderNumber}
                </h3>
              </div>
              <button
                onClick={() => setCallModalOrder(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              {/* Customer summary card */}
              <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-900 text-sm">
                    {callModalOrder.customerName}
                  </span>
                  <a
                    href={`tel:${callModalOrder.customerPhone}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1 font-bold text-white transition-colors"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    <span>Dial {callModalOrder.customerPhone}</span>
                  </a>
                </div>
                <div className="text-slate-600 space-y-0.5">
                  <p>
                    <strong className="text-slate-800">Address:</strong> {callModalOrder.shippingCity},{" "}
                    {callModalOrder.shippingState} - {callModalOrder.shippingPincode}
                  </p>
                  <p>
                    <strong className="text-slate-800">Order Total:</strong> {formatPrice(callModalOrder.orderValue)} (
                    {callModalOrder.itemsSummary})
                  </p>
                  <p className="text-rose-700 font-bold">
                    <strong>Flags:</strong> {callModalOrder.riskSignals.join(" • ")}
                  </p>
                </div>
              </div>

              {/* Call Verification Script */}
              <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3 text-blue-950">
                <span className="font-bold uppercase tracking-wider text-[10px] text-blue-800 block mb-1">
                  Agent Call Script
                </span>
                <p className="italic leading-relaxed font-medium">
                  "Hello {callModalOrder.customerName}, calling from Cervical Pro regarding your Cash on Delivery order for {callModalOrder.itemsSummary} to {callModalOrder.shippingCity}. We are confirming if you will be available at this address for delivery in 2-3 business days?"
                </p>
              </div>

              {/* Notes Input */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Call Notes / Outcome
                </label>
                <textarea
                  rows={3}
                  value={callNotes}
                  onChange={(e) => setCallNotes(e.target.value)}
                  placeholder="e.g. Customer confirmed availability on Friday, verified house landmark"
                  className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-between border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => handleCompleteCallVerify(false)}
                  className="rounded-xl bg-rose-50 text-rose-800 border border-rose-300 hover:bg-rose-100 px-4 py-2 font-bold transition-colors cursor-pointer"
                >
                  Reject & Cancel Order
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCallModalOrder(null)}
                    className="rounded-xl border border-slate-300 px-3.5 py-2 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCompleteCallVerify(true)}
                    className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 font-bold text-white shadow-xs transition-colors cursor-pointer"
                  >
                    Confirm & Dispatch
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── 4. SEND PREPAID PAYMENT LINK MODAL ──────────────────────── */}
      {paymentLinkModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900 font-heading">
                  Send Prepaid Payment Link
                </h3>
              </div>
              <button
                onClick={() => setPaymentLinkModalOrder(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-slate-700 font-medium">
                Generate a secure Razorpay payment link for Order #
                <strong className="text-slate-900">{paymentLinkModalOrder.orderNumber}</strong> ({formatPrice(paymentLinkModalOrder.orderValue)}) and dispatch via WhatsApp.
              </p>

              <div className="rounded-xl bg-slate-50 p-3 border border-slate-200 flex items-center justify-between">
                <span className="font-mono text-emerald-700 font-bold truncate max-w-[240px]">
                  https://rzp.io/l/cp-{paymentLinkModalOrder.orderNumber.toLowerCase()}
                </span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(
                      `https://rzp.io/l/cp-${paymentLinkModalOrder.orderNumber.toLowerCase()}`
                    );
                    setCopiedLink(true);
                    toast.success("Payment link copied to clipboard");
                    setTimeout(() => setCopiedLink(false), 2000);
                  }}
                  className="rounded-lg p-1.5 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                >
                  {copiedLink ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-3">
              <button
                onClick={() => setPaymentLinkModalOrder(null)}
                className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSendPaymentLink}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-bold text-white shadow-xs cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Send via WhatsApp</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── 5. REQUEST PARTIAL DEPOSIT MODAL ───────────────────────── */}
      {depositModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Coins className="h-5 w-5 text-amber-600" />
                <h3 className="text-base font-bold text-slate-900 font-heading">
                  Request Partial Shipping Deposit
                </h3>
              </div>
              <button onClick={() => setDepositModalOrder(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-slate-700 font-medium">
                Ask customer to pay advance shipping deposit. Balance is collected on delivery.
              </p>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Deposit Amount (₹)
                </label>
                <input
                  type="number"
                  min="50"
                  max={depositModalOrder.orderValue}
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(parseInt(e.target.value) || 99)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div className="rounded-xl bg-amber-50 p-3 border border-amber-200 text-amber-950 space-y-1 font-medium">
                <p>
                  <strong className="text-slate-900">Total Order:</strong> {formatPrice(depositModalOrder.orderValue)}
                </p>
                <p>
                  <strong className="text-emerald-700">Advance Online:</strong> {formatPrice(depositAmount)}
                </p>
                <p>
                  <strong className="text-amber-800">Due on Delivery:</strong>{" "}
                  {formatPrice(depositModalOrder.orderValue - depositAmount)}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-3">
              <button
                onClick={() => setDepositModalOrder(null)}
                className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSendDepositLink}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 px-4 py-2 text-xs font-bold text-white shadow-xs cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Send Deposit Link</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── 6. CANCEL ORDER MODAL ──────────────────────────────────── */}
      {cancelModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <XCircle className="h-5 w-5 text-rose-600" />
                <h3 className="text-base font-bold text-slate-900 font-heading">
                  Cancel Order #{cancelModalOrder.orderNumber}
                </h3>
              </div>
              <button onClick={() => setCancelModalOrder(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Cancellation Reason
                </label>
                <select
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden cursor-pointer font-medium"
                >
                  <option value="Customer phone unreachable">Customer phone unreachable</option>
                  <option value="Customer refused verification">Customer refused verification</option>
                  <option value="Suspected fraudulent / bot order">Suspected fraudulent / bot order</option>
                  <option value="Customer requested cancellation">Customer requested cancellation</option>
                  <option value="High RTO pincode refusal">High RTO pincode refusal</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-3">
              <button
                onClick={() => setCancelModalOrder(null)}
                className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Keep Order
              </button>
              <button
                onClick={handleCancelOrder}
                className="rounded-xl bg-rose-600 hover:bg-rose-700 px-4 py-2 text-xs font-bold text-white shadow-xs cursor-pointer"
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── 7. BULK CANCEL MODAL ───────────────────────────────────── */}
      {bulkCancelOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 space-y-4">
            <h3 className="text-base font-bold text-slate-900 font-heading">
              Cancel {selectedIds.length} Selected Orders
            </h3>
            <div className="space-y-3 text-xs">
              <label className="block font-semibold text-slate-700">
                Cancellation Reason
              </label>
              <input
                type="text"
                value={bulkCancelReason}
                onChange={(e) => setBulkCancelReason(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-emerald-500 font-medium"
              />
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-3">
              <button
                onClick={() => setBulkCancelOpen(false)}
                className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Dismiss
              </button>
              <button
                onClick={handleBulkCancel}
                className="rounded-xl bg-rose-600 hover:bg-rose-700 px-4 py-2 text-xs font-bold text-white shadow-xs cursor-pointer"
              >
                Cancel All {selectedIds.length} Orders
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
