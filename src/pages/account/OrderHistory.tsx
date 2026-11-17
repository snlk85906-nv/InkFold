import React, { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { SEOHead } from "@/components/common/SEOHead";
import {
  ShoppingBag,
  Search,
  Filter,
  ChevronRight,
  Package,
  Calendar,
  IndianRupee,
  Truck,
  Sparkles,
  ArrowUpDown,
} from "lucide-react";
import { useUserOrders } from "@/hooks/useUserOrders";
import { AccountLayout } from "@/components/account/AccountLayout";
import { ErrorState } from "@/components/common/ErrorState";
import { formatPrice, formatDate, cn } from "@/lib/utils";
import type { OrderStatus } from "@/types/database";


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

const ITEMS_PER_PAGE = 8;

export default function OrderHistory() {
  const { data: orders = [], isLoading, isPending, isError, refetch } = useUserOrders();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);


  // Filter & Search Logic
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      // 1. Status Filter
      if (selectedStatus !== "all") {
        if (selectedStatus === "active") {
          const activeStatuses = [
            "pending",
            "confirmed",
            "processing",
            "shipped",
            "out_for_delivery",
          ];
          if (!activeStatuses.includes(order.status)) return false;
        } else if (order.status !== selectedStatus) {
          return false;
        }
      }

      // 2. Search Filter (Order # or Item Names)
      if (searchQuery.trim()) {
        const query = searchQuery.trim().toLowerCase();
        const matchesOrderNumber = order.order_number
          ?.toLowerCase()
          .includes(query);
        const matchesItems = order.order_items?.some((item) =>
          item.product_name?.toLowerCase().includes(query)
        );
        if (!matchesOrderNumber && !matchesItems) return false;
      }

      return true;
    });
  }, [orders, selectedStatus, searchQuery]);

  // Pagination Logic
  const totalPages = Math.ceil(filteredOrders.length / ITEMS_PER_PAGE);
  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredOrders.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredOrders, currentPage]);

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "My Account", href: "/account" },
    { label: "Order History", current: true },
  ];

  return (
    <AccountLayout
      activeTab="orders"
      pageTitle="Order History"
      pageSubtitle="View and track your previous medical & wellness purchases"
      breadcrumbItems={breadcrumbs}
    >
      <SEOHead
        title="Order History"
        description="View past Cervical Pro orders, line items, tracking numbers, and delivery statuses."
        canonicalPath="/account/orders"
        noIndex={true}
      />

      <div className="space-y-6">
        {/* Filter & Search Bar */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search by Order # or item name..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-10 pr-4 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/15 transition"
              />
            </div>

            {/* Status Dropdown */}
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-slate-400 hidden sm:block" />
              <select
                value={selectedStatus}
                onChange={(e) => {
                  setSelectedStatus(e.target.value);
                  setCurrentPage(1);
                }}
                className="rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/15 cursor-pointer transition"
              >
                <option value="all">All Orders ({orders.length})</option>
                <option value="active">Active / In Progress</option>
                <option value="shipped">In Transit (Shipped)</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>
        </div>

        {/* Content View */}
        {isLoading || (isPending && orders.length === 0) ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs animate-pulse space-y-4"
              >
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="h-5 w-28 bg-slate-200 rounded" />
                    <div className="h-5 w-24 bg-slate-200 rounded" />
                  </div>
                  <div className="h-6 w-24 bg-slate-200 rounded-full" />
                </div>
                <div className="flex items-center gap-4 py-2">
                  <div className="h-16 w-16 bg-slate-200 rounded-xl shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-1/2 bg-slate-200 rounded" />
                    <div className="h-3 w-1/4 bg-slate-100 rounded" />
                  </div>
                  <div className="h-5 w-20 bg-slate-200 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="rounded-3xl border border-slate-200/80 bg-white py-12 px-4 shadow-xs">
            <ErrorState
              title="Failed to Load Orders"
              message="We were unable to retrieve your purchase history. Please check your internet connection and try again."
              onRetry={() => refetch()}
            />
          </div>
        ) : filteredOrders.length === 0 ? (
          /* Empty State */
          <div className="rounded-3xl border border-slate-200/80 bg-white py-16 px-4 text-center shadow-xs">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 mb-4">
              <ShoppingBag className="h-8 w-8" />
            </div>
            <h3 className="font-heading text-lg font-bold text-slate-900">

              {searchQuery || selectedStatus !== "all"
                ? "No matching orders found"
                : "No orders placed yet"}
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto mt-1 mb-6 leading-relaxed">
              {searchQuery || selectedStatus !== "all"
                ? "Try adjusting your search query or status filter to find what you're looking for."
                : "Ready to start your posture & spine recovery journey? Explore our top-rated collections."}
            </p>
            {searchQuery || selectedStatus !== "all" ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedStatus("all");
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                <span>Clear Filters</span>
              </button>
            ) : (
              <Link
                to="/products"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 px-6 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-md shadow-emerald-600/25 hover:shadow-lg hover:shadow-emerald-600/35 hover:-translate-y-0.5 active:translate-y-0 transition-all"
              >
                <Sparkles className="h-4 w-4" />
                <span>Start Shopping</span>
              </Link>
            )}
          </div>
        ) : (
          /* Orders List */
          <div className="space-y-4">
            {paginatedOrders.map((order) => {
              const badge =
                STATUS_BADGES[order.status] || STATUS_BADGES.processing;
              const itemCount =
                order.order_items?.reduce(
                  (sum, item) => sum + item.quantity,
                  0
                ) || 1;

              return (
                <div
                  key={order.id}
                  className="group rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs hover:border-slate-300 hover:shadow-md transition-all"
                >
                  {/* Order Top Summary Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                    <div className="flex flex-wrap items-center gap-3">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                          Order Number
                        </span>
                        <Link
                          to={`/account/orders/${order.id}`}
                          className="font-mono text-base font-black text-slate-900 hover:text-emerald-600 transition-colors"
                        >
                          {order.order_number}
                        </Link>
                      </div>
                      <div className="hidden sm:block h-6 w-px bg-slate-200" />
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                          Date Placed
                        </span>
                        <span className="text-xs sm:text-sm font-semibold text-slate-700">
                          {formatDate(order.created_at)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border ${badge.bg} ${badge.text} ${badge.border}`}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        {badge.label}
                      </span>
                    </div>
                  </div>

                  {/* Order Line Items Previews */}
                  <div className="py-4 space-y-3">
                    {order.order_items && order.order_items.length > 0 ? (
                      order.order_items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-3 text-sm"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
                              {item.image_url ? (
                                <img
                                  src={item.image_url}
                                  alt={item.product_name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-slate-400">
                                  <Package className="h-5 w-5" />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <h4 className="font-semibold text-slate-900 truncate">
                                {item.product_name}
                              </h4>
                              <p className="text-xs text-slate-500">
                                Qty: {item.quantity}
                                {item.variant_name && ` • ${item.variant_name}`}
                              </p>
                            </div>
                          </div>
                          <div className="font-bold text-slate-900 whitespace-nowrap text-right">
                            {formatPrice(item.total_price || item.unit_price * item.quantity)}
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-slate-500">
                        {itemCount} {itemCount === 1 ? "Item" : "Items"} in order
                      </p>
                    )}
                  </div>

                  {/* Order Footer Actions & Total */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100 text-xs sm:text-sm">
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500">Total Amount:</span>
                      <span className="font-heading text-base sm:text-lg font-black text-slate-900">
                        {formatPrice(order.total)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      {order.tracking_number && (
                        <Link
                          to={`/track?orderId=${order.order_number}`}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                        >
                          <Truck className="h-3.5 w-3.5 text-emerald-600" />
                          <span>Track</span>
                        </Link>
                      )}

                      <Link
                        to={`/account/orders/${order.id}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-1.5 text-xs sm:text-sm font-semibold text-white shadow-sm shadow-emerald-600/25 hover:bg-emerald-700 transition"
                      >
                        <span>View Order Details</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
                >
                  Previous
                </button>
                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                    (pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => setCurrentPage(pageNum)}
                        className={`h-9 w-9 rounded-xl text-xs font-bold transition cursor-pointer ${
                          currentPage === pageNum
                            ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/25"
                            : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {pageNum}
                      </button>
                    )
                  )}
                </div>
                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </AccountLayout>
  );
}
