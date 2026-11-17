import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  DollarSign,
  ShoppingCart,
  Package,
  Users,
  AlertTriangle,
  ArrowUpRight,
  TrendingUp,
  Clock,
  Eye,
  Plus,
  RefreshCw,
  CheckCircle2,
  Truck,
  RotateCcw,
  Star,
  ChevronRight,
  Tag,
} from "lucide-react";
import { StatsCard } from "@/components/admin/StatsCard";
import { useAdminDashboard, type DailyRevenuePoint } from "@/hooks/useAdminDashboard";
import { formatPrice, formatDate, cn } from "@/lib/utils";

// Status Badge Component for Order Status
function OrderStatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();

  switch (normalized) {
    case "confirmed":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-200/70 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
          <CheckCircle2 className="h-3 w-3" />
          Confirmed
        </span>
      );
    case "processing":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200/70 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
          <Clock className="h-3 w-3" />
          Processing
        </span>
      );
    case "shipped":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200/70 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
          <Truck className="h-3 w-3" />
          Shipped
        </span>
      );
    case "delivered":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200/70 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
          <CheckCircle2 className="h-3 w-3" />
          Delivered
        </span>
      );
    case "cancelled":
    case "refunded":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200/70 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
          <RotateCcw className="h-3 w-3" />
          {status.charAt(0).toUpperCase() + status.slice(1)}
        </span>
      );
    case "pending":
    default:
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
          <Clock className="h-3 w-3" />
          Pending
        </span>
      );
  }
}

// Payment Status Pill
function PaymentStatusBadge({ status }: { status: string }) {
  const isPaid = status === "paid";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider",
        isPaid ? "bg-emerald-100/80 text-emerald-800" : "bg-amber-100/80 text-amber-800"
      )}
    >
      {status}
    </span>
  );
}

export default function AdminDashboard() {
  const { data, isLoading, isFetching, refetch } = useAdminDashboard();
  const [activeChartHover, setActiveChartHover] = useState<DailyRevenuePoint | null>(null);

  const stats = data?.stats;
  const recentOrders = data?.recentOrders || [];
  const lowStockAlerts = data?.lowStockAlerts || [];
  const topSellingProducts = data?.topSellingProducts || [];
  const revenueChartData = data?.revenueChartData || [];

  // Calculate maximum revenue in chart data for bar scaling
  const maxRevenue = Math.max(...revenueChartData.map((d) => d.revenue), 10000);
  const totalWeeklyRevenue = revenueChartData.reduce((acc, curr) => acc + curr.revenue, 0);

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* ── 1. Header Banner & Quick Actions ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-slate-900 tracking-tight">
            Dashboard Overview
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Real-time performance metrics, sales figures, and inventory alerts.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-slate-900 transition-all disabled:opacity-50 cursor-pointer"
            title="Refresh dashboard data"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin text-emerald-600")} />
            <span>{isFetching ? "Refreshing..." : "Refresh"}</span>
          </button>

          <Link
            to="/admin/products/new"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-emerald-700/20 hover:bg-emerald-700 transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Product</span>
          </Link>
        </div>
      </div>

      {/* ── 2. Primary KPI Stats Row ── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Revenue Today"
          value={formatPrice(stats?.revenueToday ?? 0)}
          icon={DollarSign}
          color="emerald"
          trend={stats?.revenueTrend}
          loading={isLoading}
        />
        <StatsCard
          title="Orders Today"
          value={stats?.ordersToday ?? 0}
          icon={ShoppingCart}
          color="blue"
          trend={stats?.ordersTrend}
          loading={isLoading}
        />
        <StatsCard
          title="Total Products"
          value={stats?.totalProductsActive ?? 0}
          icon={Package}
          color="purple"
          subtitle={`${stats?.totalProducts ?? 0} total in catalog`}
          loading={isLoading}
        />
        <StatsCard
          title="Total Customers"
          value={stats?.totalCustomers ?? 0}
          icon={Users}
          color="amber"
          subtitle="Registered accounts"
          loading={isLoading}
        />
      </div>

      {/* ── 3. Revenue Chart & Low Stock Alerts Row ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Revenue Performance Chart (2 cols) */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-6">
              <div>
                <h2 className="text-base font-bold font-heading text-slate-900">
                  Revenue Trend (Last 7 Days)
                </h2>
                <p className="text-xs text-slate-500">Daily sales breakdown and volume</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block">
                    7-Day Total
                  </span>
                  <span className="text-base font-bold font-heading text-emerald-600">
                    {formatPrice(totalWeeklyRevenue)}
                  </span>
                </div>
              </div>
            </div>

            {/* Visual Bar Chart using CSS Div Heights */}
            <div className="h-56 w-full flex items-end justify-between gap-2 sm:gap-4 pt-6 pb-2 border-b border-slate-100">
              {revenueChartData.map((item, index) => {
                const heightPercentage = item.revenue > 0
                  ? Math.max(8, Math.round((item.revenue / maxRevenue) * 100))
                  : 4;
                const isHovered = activeChartHover?.date === item.date;

                return (
                  <div
                    key={item.date}
                    onMouseEnter={() => setActiveChartHover(item)}
                    onMouseLeave={() => setActiveChartHover(null)}
                    className="relative flex-1 flex flex-col items-center h-full justify-end group cursor-pointer"
                  >
                    {/* Hover Floating Tooltip */}
                    <div
                      className={cn(
                        "absolute -top-12 z-20 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-center shadow-lg transition-all duration-150 pointer-events-none",
                        isHovered || (index === revenueChartData.length - 1 && !activeChartHover)
                          ? "opacity-100 scale-100"
                          : "opacity-0 scale-95"
                      )}
                    >
                      <p className="text-[11px] font-bold text-white">{formatPrice(item.revenue)}</p>
                      <p className="text-[9px] text-slate-400">{item.orders} orders</p>
                    </div>

                    {/* Bar visual */}
                    <div className="w-full max-w-[48px] bg-slate-100 rounded-t-lg overflow-hidden flex flex-col justify-end h-full">
                      <div
                        style={{ height: `${heightPercentage}%` }}
                        className={cn(
                          "w-full rounded-t-lg transition-all duration-300",
                          item.revenue > 0
                            ? index === revenueChartData.length - 1
                              ? "bg-gradient-to-t from-emerald-600 to-emerald-400 group-hover:from-emerald-700 group-hover:to-emerald-500 shadow-xs"
                              : "bg-gradient-to-t from-slate-400 to-slate-300 group-hover:from-emerald-500 group-hover:to-emerald-300"
                            : "bg-slate-200 group-hover:bg-slate-300"
                        )}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* X-Axis Day Labels */}
            <div className="flex justify-between gap-2 sm:gap-4 mt-2">
              {revenueChartData.map((item) => (
                <div key={item.date} className="flex-1 text-center">
                  <span className="text-[11px] font-semibold text-slate-500 block truncate">
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 inline-block" />
              <span>Today highlighted</span>
            </span>
            <Link
              to="/admin/orders"
              className="font-medium text-emerald-600 hover:text-emerald-700 inline-flex items-center gap-1"
            >
              <span>View full order analytics</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Low Stock Alerts Widget (1 col) */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600 border border-rose-100">
                  <AlertTriangle className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold font-heading text-slate-900">Low Stock Alerts</h2>
                  <p className="text-xs text-slate-500">Inventory threshold alerts</p>
                </div>
              </div>
              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-700">
                {lowStockAlerts.length}
              </span>
            </div>

            <div className="space-y-3 mt-4">
              {lowStockAlerts.length === 0 ? (
                <div className="rounded-xl bg-slate-50 p-6 text-center text-xs text-slate-400">
                  All inventory healthy. No low stock items.
                </div>
              ) : (
                lowStockAlerts.map((product) => (
                  <div
                    key={product.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 hover:bg-slate-100/80 transition-colors"
                  >
                    <div className="flex items-center gap-3 overflow-hidden">
                      {product.imageUrl ? (
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="h-10 w-10 shrink-0 rounded-lg object-cover bg-white border border-slate-200"
                        />
                      ) : (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-slate-500 font-bold text-xs">
                          CP
                        </div>
                      )}
                      <div className="overflow-hidden">
                        <Link
                          to={`/admin/products/${product.id}/edit`}
                          className="block truncate text-xs font-bold text-slate-800 hover:text-emerald-600 transition-colors"
                          title={product.name}
                        >
                          {product.name}
                        </Link>
                        <p className="text-[11px] text-slate-400 truncate">
                          {product.sku || "No SKU"} • {formatPrice(product.price)}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="inline-flex items-center rounded-full bg-rose-50 border border-rose-200 px-2 py-0.5 text-xs font-extrabold text-rose-600">
                        {product.stockQuantity} left
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <Link
            to="/admin/products"
            className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-slate-600 hover:text-emerald-600 transition"
          >
            <span>Manage Product Catalog</span>
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* ── 4. Recent Orders Table & Top Selling Products ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent Orders (2 cols) */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold font-heading text-slate-900">Recent Orders</h2>
              <p className="text-xs text-slate-500">Latest 10 transactions across the store</p>
            </div>
            <Link
              to="/admin/orders"
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 inline-flex items-center gap-1"
            >
              <span>View All</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto -mx-6 px-6">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/50 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-3">Order #</th>
                  <th className="py-3 px-3">Customer</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3">Total</th>
                  <th className="py-3 px-3">Payment</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      No orders placed yet.
                    </td>
                  </tr>
                ) : (
                  recentOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-slate-50/80 transition-colors group">
                      <td className="py-3.5 px-3 font-semibold text-slate-900">
                        <Link
                          to={`/admin/orders/${order.id}`}
                          className="text-emerald-700 hover:text-emerald-900 font-bold"
                        >
                          {order.orderNumber}
                        </Link>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="font-semibold text-slate-800 truncate max-w-[140px]">
                          {order.customerName}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate max-w-[140px]">
                          {order.customerEmail}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-slate-500 whitespace-nowrap">
                        {formatDate(order.createdAt, "short")}
                      </td>
                      <td className="py-3.5 px-3 font-bold text-slate-900">
                        {formatPrice(order.total)}
                      </td>
                      <td className="py-3.5 px-3">
                        <PaymentStatusBadge status={order.paymentStatus} />
                      </td>
                      <td className="py-3.5 px-3">
                        <OrderStatusBadge status={order.status} />
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        <Link
                          to={`/admin/orders/${order.id}`}
                          className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 hover:text-emerald-600 transition"
                          title="View order details"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Selling Products (1 col) */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold font-heading text-slate-900">
                  Top Selling Products
                </h2>
                <p className="text-xs text-slate-500">Ranked by volume sold</p>
              </div>
              <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                Top 5
              </span>
            </div>

            <div className="space-y-3.5 mt-4">
              {topSellingProducts.length === 0 ? (
                <div className="rounded-xl bg-slate-50 p-6 text-center text-xs text-slate-400">
                  No sales recorded yet.
                </div>
              ) : (
                topSellingProducts.map((product, idx) => {
                  const rank = idx + 1;
                  return (
                    <div
                      key={product.id}
                      className="flex items-center justify-between gap-3 p-2 rounded-xl hover:bg-slate-50 transition"
                    >
                      <div className="flex items-center gap-3 overflow-hidden">
                        {/* Rank badge */}
                        <span
                          className={cn(
                            "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-black",
                            rank === 1
                              ? "bg-amber-400 text-amber-950 shadow-xs"
                              : rank === 2
                              ? "bg-slate-300 text-slate-800"
                              : rank === 3
                              ? "bg-amber-700/30 text-amber-900"
                              : "bg-slate-100 text-slate-500"
                          )}
                        >
                          {rank}
                        </span>

                        {/* Image */}
                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="h-10 w-10 shrink-0 rounded-lg object-cover bg-white border border-slate-200"
                          />
                        ) : (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 text-xs font-bold">
                            CP
                          </div>
                        )}

                        <div className="overflow-hidden">
                          <Link
                            to={`/admin/products/${product.id}/edit`}
                            className="block truncate text-xs font-bold text-slate-900 hover:text-emerald-600 transition"
                            title={product.name}
                          >
                            {product.name}
                          </Link>
                          <div className="flex items-center gap-2 text-[11px] text-slate-400">
                            <span>{formatPrice(product.basePrice)}</span>
                            <span>•</span>
                            <span className="flex items-center gap-0.5 text-amber-500 font-semibold">
                              <Star className="h-3 w-3 fill-amber-400" />
                              {product.avgRating}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-xs font-extrabold text-slate-900 block">
                          {product.salesCount} sold
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {formatPrice(product.salesCount * product.basePrice)}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <Link
            to="/admin/products"
            className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-slate-600 hover:text-emerald-600 transition"
          >
            <span>View All Products</span>
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
