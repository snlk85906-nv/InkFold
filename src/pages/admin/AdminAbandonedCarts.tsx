import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ShoppingBag,
  ShoppingCart,
  Search,
  Calendar,
  Eye,
  Mail,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  RefreshCw,
  Trash2,
  Download,
  Phone,
  MapPin,
  ArrowRight,
  X,
  Loader2,
  IndianRupee,
  TrendingUp,
} from "lucide-react";
import { DataTable, type ColumnDef } from "@/components/admin/DataTable";
import { WhatsAppBrandIcon } from "@/components/icons/BrandIcons";
import {
  useAdminAbandonedCarts,
  useSendAbandonedCartRecoveryEmail,
  useConvertAbandonedCartToOrder,
  useDeleteAbandonedCart,
  useBulkDeleteAbandonedCarts,
} from "@/hooks/useAdminAbandonedCarts";
import { formatPrice, cn } from "@/lib/utils";
import type { AbandonedCart, AbandonedCartStatus } from "@/types/database";
import { toast } from "sonner";

export default function AdminAbandonedCarts() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all_unrecovered" | "all" | AbandonedCartStatus>(
    "all_unrecovered"
  );
  const [dateRange, setDateRange] = useState<"all" | "today" | "7days" | "30days">("all");
  const [sortField, setSortField] = useState("abandoned_at");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 25;

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [detailCart, setDetailCart] = useState<AbandonedCart | null>(null);
  const [cartToDelete, setCartToDelete] = useState<AbandonedCart | null>(null);
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false);

  const { data, isLoading, isFetching, isError, refetch } = useAdminAbandonedCarts({
    search,
    status,
    dateRange,
    sortField,
    sortDirection,
    page: currentPage,
    limit: pageSize,
  });

  const sendEmailMutation = useSendAbandonedCartRecoveryEmail();
  const convertToOrderMutation = useConvertAbandonedCartToOrder();
  const deleteCartMutation = useDeleteAbandonedCart();
  const bulkDeleteMutation = useBulkDeleteAbandonedCarts();

  const carts = data?.carts || [];
  const totalCount = data?.totalCount || 0;
  const totalPages = data?.totalPages || 1;
  const metrics = data?.metrics || {
    unrecoveredCount: 0,
    potentialRevenue: 0,
    cancelledCount: 0,
    failedCount: 0,
    initiatedCount: 0,
    recoveredCount: 0,
    recoveryRate: 0,
  };

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("desc");
    }
  };

  const handleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    const allIds = carts.map((c) => c.id);
    if (selectedIds.length === allIds.length && allIds.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(allIds);
    }
  };

  const handleSendRecoveryEmail = async (cart: AbandonedCart) => {
    try {
      await sendEmailMutation.mutateAsync(cart);
      toast.success(`Recovery email sent to ${cart.email}`);
    } catch (err: any) {
      toast.error(err.message || "Failed to send recovery email.");
    }
  };

  const handleWhatsAppFollowUp = (cart: AbandonedCart) => {
    const cleanPhone = (cart.phone || "").replace(/\D/g, "");
    if (!cleanPhone) {
      toast.error("No phone number available for this customer.");
      return;
    }
    const intlPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    const customerName = cart.customer_name || cart.shipping_address?.full_name || "there";
    const itemsSummary = (cart.items || [])
      .map((i) => `${i.product_name} (x${i.quantity})`)
      .slice(0, 3)
      .join(", ");
    const msg = `Hi ${customerName}, we noticed your checkout for ${itemsSummary || "your cart"} (${formatPrice(cart.total)}) was interrupted before payment. Would you like to complete it via UPI or Cash on Delivery? Reply here for instant help!`;
    window.open(`https://wa.me/${intlPhone}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
  };

  const handleConvertToCod = async (cart: AbandonedCart) => {
    try {
      const order = await convertToOrderMutation.mutateAsync(cart);
      toast.success(`Converted to COD Order #${order.order_number}`);
      setDetailCart(null);
      navigate(`/admin/orders/${order.id}`);
    } catch (err: any) {
      toast.error(err.message || "Failed to convert abandoned cart to order.");
    }
  };

  const handleConfirmSingleDelete = async () => {
    if (!cartToDelete) return;
    try {
      await deleteCartMutation.mutateAsync(cartToDelete.id);
      toast.success("Abandoned cart deleted.");
      setCartToDelete(null);
      setSelectedIds((prev) => prev.filter((id) => id !== cartToDelete.id));
    } catch (err: any) {
      toast.error(err.message || "Failed to delete abandoned cart.");
    }
  };

  const handleConfirmBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    try {
      await bulkDeleteMutation.mutateAsync(selectedIds);
      toast.success(`Deleted ${selectedIds.length} abandoned carts.`);
      setSelectedIds([]);
      setShowBulkDeleteModal(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete selected carts.");
    }
  };

  const handleExportCSV = () => {
    if (carts.length === 0) {
      toast.error("No abandoned carts to export.");
      return;
    }

    const headers = [
      "Abandoned At",
      "Session Ref",
      "Customer Name",
      "Email",
      "Phone",
      "Phone Verified",
      "Items Count",
      "Total Value",
      "Payment Method",
      "Status",
      "Failure Reason",
      "Recovery Attempts",
    ];

    const rows = carts.map((c) => [
      `"${new Date(c.abandoned_at).toISOString()}"`,
      `"${c.session_token}"`,
      `"${(c.customer_name || c.shipping_address?.full_name || "").replace(/"/g, '""')}"`,
      `"${(c.email || "").replace(/"/g, '""')}"`,
      `"${(c.phone || "").replace(/"/g, '""')}"`,
      c.phone_verified ? "Yes" : "No",
      c.items?.length || 0,
      c.total,
      `"${c.payment_method}"`,
      `"${c.status}"`,
      `"${(c.failure_reason || "").replace(/"/g, '""')}"`,
      c.recovery_attempts || 0,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `abandoned-carts-${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`Exported ${carts.length} abandoned carts to CSV.`);
  };

  const renderStatusBadge = (cartStatus: AbandonedCartStatus) => {
    switch (cartStatus) {
      case "payment_cancelled":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 border border-amber-200">
            <XCircle className="h-3 w-3" />
            <span>Payment Cancelled</span>
          </span>
        );
      case "payment_failed":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 border border-rose-200">
            <AlertTriangle className="h-3 w-3" />
            <span>Payment Failed</span>
          </span>
        );
      case "payment_initiated":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-bold text-sky-700 border border-sky-200">
            <Clock className="h-3 w-3" />
            <span>Payment Initiated</span>
          </span>
        );
      case "recovered":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="h-3 w-3" />
            <span>Recovered</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600 border border-slate-200">
            <Clock className="h-3 w-3" />
            <span>{cartStatus.replace(/_/g, " ")}</span>
          </span>
        );
    }
  };

  const columns: ColumnDef<AbandonedCart>[] = [
    {
      key: "abandoned_at",
      label: "Abandoned At",
      sortable: true,
      render: (cart) => (
        <div>
          <span className="block font-mono text-xs font-bold text-slate-800">
            #{cart.session_token.slice(-8).toUpperCase()}
          </span>
          <span className="block text-[10px] text-slate-400">
            {new Date(cart.abandoned_at || cart.created_at).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        </div>
      ),
    },
    {
      key: "customer_name",
      label: "Customer",
      render: (cart) => (
        <div className="max-w-[210px]">
          <div className="flex items-center gap-1.5">
            <span className="truncate font-semibold text-slate-800 text-xs">
              {cart.customer_name || cart.shipping_address?.full_name || "Guest Shopper"}
            </span>
            {cart.phone_verified && (
              <span
                className="inline-flex items-center rounded bg-emerald-50 px-1 py-0.5 text-[9px] font-bold text-emerald-700 border border-emerald-200 shrink-0"
                title="OTP Verified Mobile"
              >
                OTP ✓
              </span>
            )}
          </div>
          <span className="block truncate text-[11px] text-slate-500">{cart.phone}</span>
          <span className="block truncate text-[10px] text-slate-400">{cart.email}</span>
        </div>
      ),
    },
    {
      key: "items",
      label: "Cart Items",
      render: (cart) => {
        const itemsList = cart.items || [];
        const totalQty = itemsList.reduce((sum, i) => sum + Number(i.quantity || 1), 0);
        const firstItem = itemsList[0]?.product_name || "Cart items";
        return (
          <div className="max-w-[200px]">
            <span className="block truncate text-xs font-semibold text-slate-800">
              {firstItem}
            </span>
            <span className="text-[10px] text-slate-400">
              {totalQty} {totalQty === 1 ? "unit" : "units"}
              {itemsList.length > 1 ? ` across ${itemsList.length} products` : ""}
            </span>
          </div>
        );
      },
    },
    {
      key: "total",
      label: "Cart Value",
      sortable: true,
      render: (cart) => (
        <div>
          <span className="font-extrabold text-slate-900 text-xs">
            {formatPrice(cart.total)}
          </span>
          {cart.coupon_code && (
            <span className="block text-[10px] text-emerald-600 font-semibold">
              Code: {cart.coupon_code}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "status",
      label: "Drop-off Status",
      sortable: true,
      render: (cart) => (
        <div className="space-y-1">
          {renderStatusBadge(cart.status)}
          {cart.failure_reason && cart.status !== "recovered" && (
            <span className="block max-w-[190px] truncate text-[10px] text-slate-500" title={cart.failure_reason}>
              {cart.failure_reason}
            </span>
          )}
          {cart.recovered_order_id && (
            <Link
              to={`/admin/orders/${cart.recovered_order_id}`}
              onClick={(e) => e.stopPropagation()}
              className="block text-[10px] font-bold text-emerald-600 hover:underline"
            >
              View Recovered Order →
            </Link>
          )}
        </div>
      ),
    },
    {
      key: "actions",
      label: "Recovery Actions",
      align: "right",
      render: (cart) => (
        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => setDetailCart(cart)}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-emerald-600 transition cursor-pointer"
            title="Inspect Cart Details"
          >
            <Eye className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">View</span>
          </button>

          {cart.status !== "recovered" && (
            <>
              <button
                type="button"
                onClick={() => handleSendRecoveryEmail(cart)}
                disabled={sendEmailMutation.isPending}
                className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-600 shadow-2xs hover:bg-blue-50 hover:text-blue-600 transition cursor-pointer"
                title="Send Recovery Email"
              >
                <Mail className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => handleWhatsAppFollowUp(cart)}
                className="rounded-xl border border-slate-200 bg-white p-1.5 text-[#25D366] shadow-2xs hover:bg-emerald-50 transition cursor-pointer"
                title="WhatsApp Follow-up"
              >
                <WhatsAppBrandIcon size={14} className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setCartToDelete(cart)}
            className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-400 shadow-2xs hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
            title="Delete Record"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* ── 1. Page Header & Orders / Abandoned Carts Switcher ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1 rounded-xl bg-slate-200/70 p-1 mb-2">
            <Link
              to="/admin/orders"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold text-slate-600 hover:text-slate-900 transition"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              <span>Confirmed &amp; COD Orders</span>
            </Link>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1 text-xs font-bold text-slate-900 shadow-2xs">
              <ShoppingBag className="h-3.5 w-3.5 text-amber-600" />
              <span>Abandoned Carts</span>
              {metrics.unrecoveredCount > 0 && (
                <span className="rounded-full bg-amber-100 px-1.5 py-0.2 text-[10px] font-extrabold text-amber-800">
                  {metrics.unrecoveredCount}
                </span>
              )}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-slate-900 tracking-tight">
            Abandoned Carts
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Customers who verified OTP or opened payment but cancelled or failed before completing payment.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={handleExportCSV}
            disabled={carts.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-slate-900 transition disabled:opacity-50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-slate-900 transition disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin text-emerald-600")} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* ── 2. Summary KPI Cards ── */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Unrecovered Carts</span>
            <ShoppingBag className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{metrics.unrecoveredCount}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {metrics.cancelledCount} cancelled · {metrics.failedCount} failed
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Potential Revenue</span>
            <IndianRupee className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {formatPrice(metrics.potentialRevenue)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">Across unrecovered carts</p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Recovered Orders</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-emerald-700">{metrics.recoveredCount}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">Converted to Paid or COD</p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Recovery Rate</span>
            <TrendingUp className="h-4 w-4 text-blue-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{metrics.recoveryRate}%</p>
          <p className="mt-0.5 text-[11px] text-slate-400">Recovered / total attempts</p>
        </div>
      </div>

      {/* ── 3. Filter Bar & Status Tabs ── */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
        <div className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-none">
          {(
            [
              { id: "all_unrecovered", label: "Unrecovered", count: metrics.unrecoveredCount },
              { id: "payment_cancelled", label: "Payment Cancelled", count: metrics.cancelledCount },
              { id: "payment_failed", label: "Payment Failed", count: metrics.failedCount },
              { id: "payment_initiated", label: "Payment Initiated", count: metrics.initiatedCount },
              { id: "recovered", label: "Recovered", count: metrics.recoveredCount },
              { id: "all", label: "All Records" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setStatus(tab.id);
                setCurrentPage(1);
              }}
              className={cn(
                "flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap",
                status === tab.id
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100"
              )}
            >
              <span>{tab.label}</span>
              {"count" in tab && tab.count !== undefined && (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.2 text-[10px]",
                    status === tab.id ? "bg-white/20 text-white" : "bg-slate-200/80 text-slate-700"
                  )}
                >
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 pt-2 border-t border-slate-100">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by customer name, phone, email, or session ref..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pl-9 pr-3 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-hidden"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="relative">
            <select
              value={dateRange}
              onChange={(e) => {
                setDateRange(e.target.value as any);
                setCurrentPage(1);
              }}
              className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 pr-8 text-xs font-medium text-slate-700 hover:bg-slate-100 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
            >
              <option value="all">All Time</option>
              <option value="today">Today</option>
              <option value="7days">Last 7 Days</option>
              <option value="30days">Last 30 Days</option>
            </select>
            <Calendar className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </div>
        </div>
      </div>

      {/* ── 4. Bulk Toolbar ── */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-900 p-3.5 text-white shadow-lg">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-500 text-xs font-bold text-white">
              {selectedIds.length}
            </span>
            <span className="text-xs font-semibold">
              {selectedIds.length === 1 ? "cart selected" : "carts selected"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowBulkDeleteModal(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-rose-700 transition cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
              <span>Delete Selected</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:text-white transition cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* ── 5. DataTable ── */}
      <DataTable
        columns={columns}
        data={carts}
        isLoading={isLoading}
        isError={isError}
        errorMessage="Unable to retrieve abandoned carts. Please check your connection and try again."
        onRetry={() => refetch()}
        sortKey={sortField}
        sortDirection={sortDirection}
        onSort={handleSort}
        selectable={true}
        selectedIds={selectedIds}
        onSelectRow={handleSelectRow}
        onSelectAll={handleSelectAll}
        onRowClick={(item) => setDetailCart(item)}
        pagination={{
          currentPage,
          totalPages,
          totalItems: totalCount,
          pageSize,
          onPageChange: setCurrentPage,
        }}
        emptyMessage="No abandoned carts found"
        emptyDescription={
          search || status !== "all_unrecovered" || dateRange !== "all"
            ? "Try adjusting your search or status filter."
            : "When customers verify their phone or open payment and cancel before paying, their cart will appear here."
        }
      />

      {/* ── 6. Cart Detail Modal ── */}
      {detailCart && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setDetailCart(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in duration-150"
        >
          <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold font-heading text-slate-900">
                    Abandoned Cart #{detailCart.session_token.slice(-8).toUpperCase()}
                  </h3>
                  {renderStatusBadge(detailCart.status)}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Captured on {new Date(detailCart.abandoned_at || detailCart.created_at).toLocaleString("en-IN")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailCart(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              {detailCart.failure_reason && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block font-bold">Drop-off Reason</strong>
                    <span>{detailCart.failure_reason}</span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-xl border border-slate-200 p-4 space-y-1.5 text-xs">
                  <div className="font-bold text-slate-900 flex items-center gap-1.5 mb-1">
                    <Phone className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Customer Contact</span>
                  </div>
                  <p className="font-semibold text-slate-800">
                    {detailCart.customer_name || detailCart.shipping_address?.full_name || "Guest"}
                  </p>
                  <p className="text-slate-600">
                    {detailCart.phone}{" "}
                    {detailCart.phone_verified && (
                      <span className="ml-1 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                        OTP Verified ✓
                      </span>
                    )}
                  </p>
                  <p className="text-slate-600">{detailCart.email}</p>
                  {detailCart.recovery_email_sent_at && (
                    <p className="text-[11px] text-blue-600 pt-1">
                      Last recovery email: {new Date(detailCart.recovery_email_sent_at).toLocaleString("en-IN")}
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 p-4 space-y-1 text-xs">
                  <div className="font-bold text-slate-900 flex items-center gap-1.5 mb-1">
                    <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Shipping Address</span>
                  </div>
                  <p className="text-slate-700">{detailCart.shipping_address?.address_line_1}</p>
                  {detailCart.shipping_address?.address_line_2 && (
                    <p className="text-slate-600">{detailCart.shipping_address.address_line_2}</p>
                  )}
                  <p className="text-slate-700">
                    {detailCart.shipping_address?.city}, {detailCart.shipping_address?.state} -{" "}
                    {detailCart.shipping_address?.pin_code}
                  </p>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Cart Line Items
                </h4>
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {(detailCart.items || []).map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between gap-3 p-3 text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800 truncate">{item.product_name}</p>
                        <p className="text-[11px] text-slate-400">
                          {item.variant_name ? `${item.variant_name} · ` : ""}Qty: {item.quantity} × {formatPrice(item.unit_price)}
                        </p>
                      </div>
                      <span className="font-bold text-slate-900 shrink-0">
                        {formatPrice(item.total_price)}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between bg-slate-50 p-3 text-xs font-extrabold text-slate-900">
                    <span>Total Cart Value</span>
                    <span>{formatPrice(detailCart.total)}</span>
                  </div>
                </div>
              </div>
            </div>

            {detailCart.status !== "recovered" ? (
              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 bg-slate-50 px-6 py-4">
                <button
                  type="button"
                  onClick={() => handleSendRecoveryEmail(detailCart)}
                  disabled={sendEmailMutation.isPending}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition cursor-pointer disabled:opacity-50"
                >
                  <Mail className="h-3.5 w-3.5" />
                  <span>Send Recovery Email</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleWhatsAppFollowUp(detailCart)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition cursor-pointer"
                >
                  <WhatsAppBrandIcon size={14} className="h-3.5 w-3.5 text-[#25D366]" />
                  <span>WhatsApp Follow-up</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleConvertToCod(detailCart)}
                  disabled={convertToOrderMutation.isPending}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 transition cursor-pointer disabled:opacity-50"
                >
                  {convertToOrderMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ArrowRight className="h-3.5 w-3.5" />
                  )}
                  <span>Convert to COD Order</span>
                </button>
              </div>
            ) : (
              detailCart.recovered_order_id && (
                <div className="flex items-center justify-end border-t border-slate-100 bg-emerald-50 px-6 py-4">
                  <Link
                    to={`/admin/orders/${detailCart.recovered_order_id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition"
                  >
                    <span>Open Recovered Order</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )
            )}
          </div>
        </div>
      )}

      {/* ── 7. Single Delete Confirmation ── */}
      {cartToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold font-heading text-slate-900">
                Delete Abandoned Cart?
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Are you sure you want to delete the abandoned cart for{" "}
                <strong className="text-slate-900">
                  {cartToDelete.customer_name || cartToDelete.phone || cartToDelete.email}
                </strong>{" "}
                ({formatPrice(cartToDelete.total)})?
              </p>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setCartToDelete(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmSingleDelete}
                disabled={deleteCartMutation.isPending}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 transition cursor-pointer disabled:opacity-50"
              >
                {deleteCartMutation.isPending ? (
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

      {/* ── 8. Bulk Delete Confirmation ── */}
      {showBulkDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100">
              <Trash2 className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold font-heading text-slate-900">
                Delete {selectedIds.length} Selected Carts?
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                This will permanently remove {selectedIds.length} abandoned cart records.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowBulkDeleteModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmBulkDelete}
                disabled={bulkDeleteMutation.isPending}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 transition cursor-pointer disabled:opacity-50"
              >
                {bulkDeleteMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                <span>Delete {selectedIds.length} Carts</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
