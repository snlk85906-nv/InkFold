import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ShoppingCart,
  ShoppingBag,
  Plus,
  Search,
  Filter,
  Calendar,
  Eye,
  Edit,
  Trash2,
  CreditCard,
  Truck,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  AlertTriangle,
  RotateCcw,
  RefreshCw,
  X,
  ArrowUpDown,
  Download,
  MoreVertical,
  Layers,
  Loader2,
  Hash,
} from "lucide-react";
import { useOrderNumberSettings } from "@/hooks/useOrderNumberingSettings";
import { formatDisplayOrderNumber, previewOrderNumber } from "@/lib/orderNumbering";
import { DataTable, type ColumnDef } from "@/components/admin/DataTable";
import {
  useAdminOrders,
  useDeleteAdminOrder,
  useBulkDeleteAdminOrders,
  useBulkUpdateOrderStatus,
  type AdminOrderListItem,
} from "@/hooks/useAdminOrders";
import { useAbandonedCartCount } from "@/hooks/useAdminAbandonedCarts";
import { formatPrice, cn } from "@/lib/utils";
import type { OrderStatus, PaymentStatus } from "@/types/database";
import { toast } from "sonner";

export default function AdminOrders() {
  const navigate = useNavigate();

  // Filters & Search State
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [paymentStatus, setPaymentStatus] = useState("all");
  const [dateRange, setDateRange] = useState<"all" | "today" | "7days" | "30days">("all");
  const [sortField, setSortField] = useState("created_at");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 25;

  // Bulk Selection State
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Delete Modals
  const [orderToDelete, setOrderToDelete] = useState<AdminOrderListItem | null>(null);
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false);

  // Queries & Mutations
  const { data, isLoading, isFetching, isError, refetch } = useAdminOrders({
    search,
    status,
    paymentStatus,
    dateRange,
    sortField,
    sortDirection,
    page: currentPage,
    limit: pageSize,
  });
  const { data: abandonedCount = 0 } = useAbandonedCartCount();
  const { data: orderNumberSettings } = useOrderNumberSettings();
  const sampleOrderPlaceholder = orderNumberSettings
    ? previewOrderNumber(orderNumberSettings, { seqValue: orderNumberSettings.start_number || 1 })
    : "INK-2627-00001";

  const deleteOrderMutation = useDeleteAdminOrder();
  const bulkDeleteMutation = useBulkDeleteAdminOrders();
  const bulkUpdateStatusMutation = useBulkUpdateOrderStatus();

  const orders = data?.orders || [];
  const totalCount = data?.totalCount || 0;
  const totalPages = data?.totalPages || 1;

  // Sorting handler
  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("desc");
    }
  };

  // Selection handlers
  const handleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    const allIds = orders.map((o) => o.id);
    if (selectedIds.length === allIds.length && allIds.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(allIds);
    }
  };

  // Bulk status update
  const handleBulkStatusChange = async (newStatus: OrderStatus) => {
    if (selectedIds.length === 0) return;
    try {
      await bulkUpdateStatusMutation.mutateAsync({
        orderIds: selectedIds,
        status: newStatus,
      });
      toast.success(`Updated ${selectedIds.length} orders to "${newStatus.toUpperCase()}"`);
      setSelectedIds([]);
    } catch (err: any) {
      toast.error(err.message || "Failed to update orders");
    }
  };

  // Confirm single delete
  const handleConfirmSingleDelete = async () => {
    if (!orderToDelete) return;
    try {
      await deleteOrderMutation.mutateAsync(orderToDelete.id);
      toast.success(`Order ${orderToDelete.order_number} deleted successfully.`);
      setOrderToDelete(null);
      setSelectedIds((prev) => prev.filter((id) => id !== orderToDelete.id));
    } catch (err: any) {
      toast.error(err.message || "Failed to delete order.");
    }
  };

  // Confirm bulk delete
  const handleConfirmBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    try {
      await bulkDeleteMutation.mutateAsync(selectedIds);
      toast.success(`Deleted ${selectedIds.length} orders.`);
      setSelectedIds([]);
      setShowBulkDeleteModal(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete orders.");
    }
  };

  // Export to CSV
  const handleExportCSV = () => {
    if (orders.length === 0) {
      toast.error("No orders to export.");
      return;
    }

    const headers = [
      "Order Number",
      "Date",
      "Customer Name",
      "Customer Email",
      "Customer Phone",
      "Items Count",
      "Subtotal",
      "Discount",
      "Shipping",
      "Tax",
      "Total Amount",
      "Payment Method",
      "Payment Status",
      "Order Status",
      "Tracking Number",
      "Carrier",
    ];

    const rows = orders.map((o) => [
      `"${o.order_number}"`,
      `"${new Date(o.created_at).toISOString()}"`,
      `"${(o.customer_name || "").replace(/"/g, '""')}"`,
      `"${(o.customer_email || "").replace(/"/g, '""')}"`,
      `"${(o.customer_phone || "").replace(/"/g, '""')}"`,
      o.items_count,
      o.subtotal,
      o.discount_amount,
      o.shipping_amount,
      o.tax_amount,
      o.total,
      `"${o.payment_method}"`,
      `"${o.payment_status}"`,
      `"${o.status}"`,
      `"${o.tracking_number || ""}"`,
      `"${(o.carrier || "").replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `orders-export-${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`Exported ${orders.length} orders to CSV.`);
  };

  // Status Badge Rendering Helper
  const renderStatusBadge = (orderStatus: OrderStatus) => {
    switch (orderStatus) {
      case "delivered":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="h-3 w-3" />
            <span>Delivered</span>
          </span>
        );
      case "shipped":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-bold text-sky-700 border border-sky-200">
            <Truck className="h-3 w-3" />
            <span>Shipped</span>
          </span>
        );
      case "processing":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 border border-amber-200">
            <RefreshCw className="h-3 w-3 animate-spin" />
            <span>Processing</span>
          </span>
        );
      case "confirmed":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 border border-blue-200">
            <CheckCircle2 className="h-3 w-3" />
            <span>Confirmed</span>
          </span>
        );
      case "pending":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600 border border-slate-200">
            <Clock className="h-3 w-3" />
            <span>Pending</span>
          </span>
        );
      case "cancelled":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 border border-rose-200">
            <XCircle className="h-3 w-3" />
            <span>Cancelled</span>
          </span>
        );
      case "refunded":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2.5 py-0.5 text-[11px] font-bold text-purple-700 border border-purple-200">
            <RotateCcw className="h-3 w-3" />
            <span>Refunded</span>
          </span>
        );
      default:
        return (
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
            {orderStatus}
          </span>
        );
    }
  };

  // Payment Status Badge
  const renderPaymentBadge = (payStatus: PaymentStatus, method: string) => {
    switch (payStatus) {
      case "paid":
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100/80 px-2 py-0.5 text-[10px] font-bold text-emerald-800 uppercase tracking-wider">
            Paid ({method.toUpperCase()})
          </span>
        );
      case "pending":
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-amber-100/80 px-2 py-0.5 text-[10px] font-bold text-amber-800 uppercase tracking-wider">
            Pending ({method.toUpperCase()})
          </span>
        );
      case "failed":
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-rose-100/80 px-2 py-0.5 text-[10px] font-bold text-rose-800 uppercase tracking-wider">
            Failed
          </span>
        );
      case "refunded":
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-purple-100/80 px-2 py-0.5 text-[10px] font-bold text-purple-800 uppercase tracking-wider">
            Refunded
          </span>
        );
      default:
        return (
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 uppercase">
            {payStatus}
          </span>
        );
    }
  };

  // Columns definition for DataTable
  const columns: ColumnDef<AdminOrderListItem>[] = [
    {
      key: "order_number",
      label: "Order #",
      sortable: true,
      render: (order) => (
        <div>
          <Link
            to={`/admin/orders/${order.id}`}
            className="font-mono text-xs font-bold text-slate-900 hover:text-emerald-600 transition"
          >
            {formatDisplayOrderNumber(order.order_number, orderNumberSettings?.show_hash_prefix)}
          </Link>
          <span className="block text-[10px] text-slate-400">
            {new Date(order.created_at).toLocaleDateString("en-IN", {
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
      render: (order) => (
        <div className="max-w-[200px]">
          <span className="block truncate font-semibold text-slate-800 text-xs">
            {order.customer_name}
          </span>
          <span className="block truncate text-[11px] text-slate-400">
            {order.customer_email}
          </span>
        </div>
      ),
    },
    {
      key: "items_count",
      label: "Items",
      align: "center",
      render: (order) => (
        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
          {order.items_count} {order.items_count === 1 ? "item" : "items"}
        </span>
      ),
    },
    {
      key: "total",
      label: "Total Amount",
      sortable: true,
      render: (order) => (
        <div>
          <span className="font-extrabold text-slate-900 text-xs">
            {formatPrice(order.total)}
          </span>
          {order.discount_amount > 0 && (
            <span className="block text-[10px] text-emerald-600 font-semibold">
              -₹{order.discount_amount} saved
            </span>
          )}
        </div>
      ),
    },
    {
      key: "payment_status",
      label: "Payment",
      render: (order) => renderPaymentBadge(order.payment_status, order.payment_method),
    },
    {
      key: "status",
      label: "Order Status",
      sortable: true,
      render: (order) => renderStatusBadge(order.status),
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      render: (order) => (
        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          <Link
            to={`/admin/orders/${order.id}`}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-emerald-600 transition"
            title="View Order Details"
          >
            <Eye className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">View</span>
          </Link>

          <Link
            to={`/admin/orders/${order.id}/edit`}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-blue-600 transition"
            title="Edit Order"
          >
            <Edit className="h-3.5 w-3.5 text-slate-500" />
            <span className="hidden sm:inline">Edit</span>
          </Link>

          <button
            type="button"
            onClick={() => setOrderToDelete(order)}
            className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-400 shadow-2xs hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
            title="Delete Order"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* ── 1. Page Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1 rounded-xl bg-slate-200/70 p-1 mb-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1 text-xs font-bold text-slate-900 shadow-2xs">
              <ShoppingCart className="h-3.5 w-3.5 text-emerald-600" />
              <span>Confirmed &amp; COD Orders</span>
            </span>
            <Link
              to="/admin/abandoned-carts"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold text-slate-600 hover:text-slate-900 transition"
            >
              <ShoppingBag className="h-3.5 w-3.5 text-amber-600" />
              <span>Abandoned Carts</span>
              {abandonedCount > 0 && (
                <span className="rounded-full bg-amber-100 px-1.5 py-0.2 text-[10px] font-extrabold text-amber-800">
                  {abandonedCount}
                </span>
              )}
            </Link>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-slate-900 tracking-tight">
            Orders Management
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Paid online orders, COD orders, and manual orders. Cancelled/unpaid checkouts appear in Abandoned Carts.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Customize Order IDs Shortcut */}
          <Link
            to="/admin/settings?tab=order_numbering"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-emerald-700 transition"
            title="Customize Order ID prefix, suffix & numbering format"
          >
            <Hash className="h-3.5 w-3.5 text-emerald-600" />
            <span className="hidden sm:inline">Order ID Format</span>
          </Link>

          {/* Create Order Button */}
          <Link
            to="/admin/orders/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:from-emerald-700 hover:to-teal-700 transition"
          >
            <Plus className="h-4 w-4" />
            <span>Create Order</span>
          </Link>

          {/* Export CSV Button */}
          <button
            type="button"
            onClick={handleExportCSV}
            disabled={orders.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-slate-900 transition disabled:opacity-50 cursor-pointer"
            title="Export orders to CSV"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>

          {/* Refresh Button */}
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-slate-900 transition disabled:opacity-50 cursor-pointer"
            title="Refresh orders"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin text-emerald-600")} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* ── 2. Filter Bar & Quick Status Tabs ── */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-none">
          {(
            [
              { id: "all", label: "All Orders", count: data?.allCount },
              { id: "pending", label: "Pending", count: data?.pendingCount },
              { id: "processing", label: "Processing", count: data?.processingCount },
              { id: "shipped", label: "Shipped", count: data?.shippedCount },
              { id: "delivered", label: "Delivered", count: data?.deliveredCount },
              { id: "cancelled", label: "Cancelled / Refunded", count: data?.cancelledCount },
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
              {tab.count !== undefined && (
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

        {/* Secondary Filter Row: Search, Payment Status, Date Presets */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-4 pt-2 border-t border-slate-100">
          {/* Search Box */}
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder={`Search by Order # (e.g. ${sampleOrderPlaceholder}), email, phone...`}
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

          {/* Payment Status Dropdown */}
          <div className="relative">
            <select
              value={paymentStatus}
              onChange={(e) => {
                setPaymentStatus(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 pr-8 text-xs font-medium text-slate-700 hover:bg-slate-100 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
            >
              <option value="all">All Payment Statuses</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
            </select>
            <CreditCard className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </div>

          {/* Date Range Preset */}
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
              <option value="today">Placed Today</option>
              <option value="7days">Last 7 Days</option>
              <option value="30days">Last 30 Days</option>
            </select>
            <Calendar className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </div>
        </div>
      </div>

      {/* ── 3. Bulk Actions Toolbar ── */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-900 p-3.5 text-white shadow-lg animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-xs font-bold text-white">
              {selectedIds.length}
            </span>
            <span className="text-xs font-semibold">
              {selectedIds.length === 1 ? "order selected" : "orders selected"}
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Quick Status Modifiers */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleBulkStatusChange("confirmed")}
                className="rounded-lg bg-slate-800 hover:bg-slate-700 px-2.5 py-1 text-[11px] font-bold text-blue-300 transition cursor-pointer"
              >
                Mark Confirmed
              </button>
              <button
                type="button"
                onClick={() => handleBulkStatusChange("processing")}
                className="rounded-lg bg-slate-800 hover:bg-slate-700 px-2.5 py-1 text-[11px] font-bold text-amber-300 transition cursor-pointer"
              >
                Mark Processing
              </button>
              <button
                type="button"
                onClick={() => handleBulkStatusChange("shipped")}
                className="rounded-lg bg-slate-800 hover:bg-slate-700 px-2.5 py-1 text-[11px] font-bold text-sky-300 transition cursor-pointer"
              >
                Mark Shipped
              </button>
              <button
                type="button"
                onClick={() => handleBulkStatusChange("delivered")}
                className="rounded-lg bg-slate-800 hover:bg-slate-700 px-2.5 py-1 text-[11px] font-bold text-emerald-300 transition cursor-pointer"
              >
                Mark Delivered
              </button>
            </div>

            {/* Bulk Delete */}
            <button
              type="button"
              onClick={() => setShowBulkDeleteModal(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-rose-700 transition cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
              <span>Delete Selected</span>
            </button>

            {/* Deselect All */}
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

      {/* ── 4. Orders DataTable ── */}
      <DataTable
        columns={columns}
        data={orders}
        isLoading={isLoading}
        isError={isError}
        errorMessage="Unable to retrieve order history. Please check your Supabase connection and try again."
        onRetry={() => refetch()}
        sortKey={sortField}
        sortDirection={sortDirection}
        onSort={handleSort}
        selectable={true}
        selectedIds={selectedIds}
        onSelectRow={handleSelectRow}
        onSelectAll={handleSelectAll}
        onRowClick={(item) => navigate(`/admin/orders/${item.id}`)}
        pagination={{
          currentPage,
          totalPages,
          totalItems: totalCount,
          pageSize,
          onPageChange: setCurrentPage,
        }}
        emptyMessage="No orders found"
        emptyDescription={
          search || status !== "all" || paymentStatus !== "all" || dateRange !== "all"
            ? "Try resetting your search query or filter options."
            : "When customers place orders on your store, or when you create manual orders, they will appear here."
        }
      />

      {/* ── 5. Single Order Delete Confirmation Modal ── */}
      {orderToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100">
              <AlertTriangle className="h-6 w-6" />
            </div>

            <div>
              <h3 className="text-lg font-bold font-heading text-slate-900">
                Delete Order {orderToDelete.order_number}?
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Are you sure you want to delete order{" "}
                <strong className="text-slate-900">{orderToDelete.order_number}</strong> for{" "}
                <strong className="text-slate-900">{orderToDelete.customer_name}</strong> (Total: {formatPrice(orderToDelete.total)})? This will remove the order and its purchased items permanently.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setOrderToDelete(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmSingleDelete}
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

      {/* ── 6. Bulk Delete Confirmation Modal ── */}
      {showBulkDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100">
              <Trash2 className="h-6 w-6" />
            </div>

            <div>
              <h3 className="text-lg font-bold font-heading text-slate-900">
                Delete {selectedIds.length} Selected Orders?
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                This action will permanently delete all {selectedIds.length} selected orders and their associated line items. This action cannot be undone.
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
                <span>Delete {selectedIds.length} Orders</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

