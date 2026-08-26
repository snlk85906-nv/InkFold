import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ShoppingCart,
  Search,
  Filter,
  Calendar,
  Eye,
  CreditCard,
  Truck,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  RotateCcw,
  RefreshCw,
  X,
  ArrowUpDown,
  Download,
} from "lucide-react";
import { DataTable, type ColumnDef } from "@/components/admin/DataTable";
import {
  useAdminOrders,
  type AdminOrderListItem,
} from "@/hooks/useAdminOrders";
import { formatPrice, cn } from "@/lib/utils";
import type { OrderStatus, PaymentStatus } from "@/types/database";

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

  const { data, isLoading, isFetching, refetch } = useAdminOrders({
    search,
    status,
    paymentStatus,
    dateRange,
    sortField,
    sortDirection,
    page: currentPage,
    limit: pageSize,
  });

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
            {order.order_number}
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
        <div className="flex items-center justify-end" onClick={(e) => e.stopPropagation()}>
          <Link
            to={`/admin/orders/${order.id}`}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-emerald-600 transition"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Manage</span>
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* ── 1. Page Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-slate-900 tracking-tight">
            Orders Management
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track order fulfillment, assign courier tracking numbers, and manage refunds.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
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
              placeholder="Search by Order # (e.g. ORD-10492), customer..."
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

      {/* ── 3. Orders DataTable ── */}
      <DataTable
        columns={columns}
        data={orders}
        isLoading={isLoading}
        sortKey={sortField}
        sortDirection={sortDirection}
        onSort={handleSort}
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
            : "When customers place orders on your store, they will appear here."
        }
      />
    </div>
  );
}
