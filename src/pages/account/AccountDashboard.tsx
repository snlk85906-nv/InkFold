import React from "react";
import { Link } from "react-router-dom";
import { SEOHead } from "@/components/common/SEOHead";
import {
  ShoppingBag,
  IndianRupee,
  Clock,
  MapPin,
  User,
  Truck,
  ArrowRight,
  Package,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useUserOrders, useUserOrderStats } from "@/hooks/useUserOrders";
import { useUserAddresses } from "@/hooks/useUserAddresses";
import { AccountLayout } from "@/components/account/AccountLayout";
import { formatPrice, formatDate, cn } from "@/lib/utils";
import type { OrderStatus } from "@/types/database";

const STATUS_BADGE_CONFIG: Record<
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

export default function AccountDashboard() {
  const { user, profile } = useAuth();
  const { data: orders = [], isLoading: isOrdersLoading, isPending: isOrdersPending } = useUserOrders();
  const { data: addresses = [], isLoading: isAddressesLoading, isPending: isAddressesPending } = useUserAddresses();
  const stats = useUserOrderStats();

  const displayName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "Member";

  const recentOrders = orders.slice(0, 5);

  return (
    <AccountLayout activeTab="dashboard">
      <SEOHead
        title="Account Dashboard"
        description="Manage your NETRAVA orders, shipping addresses, and personal profile."
        canonicalPath="/account"
        noIndex={true}
      />

      <div className="space-y-8">
        {/* ─── 1. QUICK STATS CARDS ─── */}
        <section aria-label="Account Summary Statistics">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {/* Total Orders */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs hover:border-slate-300 transition-all">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Total Orders
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                  <ShoppingBag className="h-5 w-5" />
                </span>
              </div>
              <div className="mt-3">
                {(isOrdersLoading || isOrdersPending) && orders.length === 0 ? (
                  <div className="h-8 w-16 rounded-md bg-slate-200/60 animate-pulse my-0.5" />
                ) : (
                  <>
                    <span className="font-heading text-2xl sm:text-3xl font-black text-slate-900">
                      {stats.totalOrders}
                    </span>
                    <span className="ml-1.5 text-xs text-slate-400">purchases</span>
                  </>
                )}
              </div>
            </div>

            {/* Total Spent */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs hover:border-slate-300 transition-all">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Total Spent
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                  <IndianRupee className="h-5 w-5" />
                </span>
              </div>
              <div className="mt-3">
                {(isOrdersLoading || isOrdersPending) && orders.length === 0 ? (
                  <div className="h-8 w-24 rounded-md bg-slate-200/60 animate-pulse my-0.5" />
                ) : (
                  <span className="font-heading text-2xl sm:text-3xl font-black text-slate-900">
                    {formatPrice(stats.totalSpent)}
                  </span>
                )}
              </div>
            </div>

            {/* Pending Orders */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs hover:border-slate-300 transition-all">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Active Orders
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <Clock className="h-5 w-5" />
                </span>
              </div>
              <div className="mt-3">
                {(isOrdersLoading || isOrdersPending) && orders.length === 0 ? (
                  <div className="h-8 w-16 rounded-md bg-slate-200/60 animate-pulse my-0.5" />
                ) : (
                  <>
                    <span className="font-heading text-2xl sm:text-3xl font-black text-slate-900">
                      {stats.pendingOrdersCount}
                    </span>
                    <span className="ml-1.5 text-xs text-slate-400">in progress</span>
                  </>
                )}
              </div>
            </div>

            {/* Saved Addresses */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs hover:border-slate-300 transition-all">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Saved Addresses
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <MapPin className="h-5 w-5" />
                </span>
              </div>
              <div className="mt-3">
                {(isAddressesLoading || isAddressesPending) && addresses.length === 0 ? (
                  <div className="h-8 w-16 rounded-md bg-slate-200/60 animate-pulse my-0.5" />
                ) : (
                  <>
                    <span className="font-heading text-2xl sm:text-3xl font-black text-slate-900">
                      {addresses.length}
                    </span>
                    <span className="ml-1.5 text-xs text-slate-400">locations</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ─── 2. RECENT ORDERS SECTION ─── */}
        <section aria-label="Recent Purchases">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-7 shadow-xs">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="font-heading text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
                  Recent Orders
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Your most recent purchases and shipping statuses
                </p>
              </div>
              {orders.length > 0 && (
                <Link
                  to="/account/orders"
                  className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-dark)] transition-colors"
                >
                  <span>View All ({orders.length})</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>

            {isOrdersLoading || (isOrdersPending && orders.length === 0) ? (
              <div className="py-12 flex flex-col items-center justify-center gap-3">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-[var(--color-primary)]/20 border-t-[var(--color-primary)]" />
                <span className="text-xs font-medium text-slate-400">Loading orders...</span>
              </div>
            ) : recentOrders.length === 0 ? (
              /* Empty State */
              <div className="py-12 px-4 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--color-primary)]/10 text-[var(--color-primary)] mb-3.5">
                  <Package className="h-7 w-7" />
                </div>
                <h4 className="font-heading text-base font-bold text-slate-900">
                  No orders placed yet
                </h4>
                <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto mt-1 mb-5 leading-relaxed">
                  Explore our collection of 160 GSM notebooks, gel pens, and desk essentials.
                </p>
                <Link
                  to="/products"
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-md hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 transition-all"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Shop Best Sellers</span>
                </Link>
              </div>
            ) : (
              /* Recent Orders Table / Card List */
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      <th className="pb-3 pl-2">Order #</th>
                      <th className="pb-3">Date</th>
                      <th className="pb-3">Items</th>
                      <th className="pb-3">Total</th>
                      <th className="pb-3">Status</th>
                      <th className="pb-3 pr-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentOrders.map((order) => {
                      const badge =
                        STATUS_BADGE_CONFIG[order.status] ||
                        STATUS_BADGE_CONFIG.processing;
                      const itemCount = order.order_items?.reduce(
                        (sum, item) => sum + item.quantity,
                        0
                      ) || 1;

                      return (
                        <tr
                          key={order.id}
                          className="group hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="py-3.5 pl-2 font-mono font-bold text-slate-900">
                            <Link
                              to={`/account/orders/${order.id}`}
                              className="hover:text-[var(--color-primary)] transition-colors"
                            >
                              {order.order_number}
                            </Link>
                          </td>
                          <td className="py-3.5 text-xs text-slate-500 whitespace-nowrap">
                            {formatDate(order.created_at)}
                          </td>
                          <td className="py-3.5 text-xs text-slate-700">
                            <span className="font-semibold">{itemCount}</span>{" "}
                            {itemCount === 1 ? "item" : "items"}
                          </td>
                          <td className="py-3.5 font-bold text-slate-900 whitespace-nowrap">
                            {formatPrice(order.total)}
                          </td>
                          <td className="py-3.5">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold border ${badge.bg} ${badge.text} ${badge.border}`}
                            >
                              <span className="h-1.5 w-1.5 rounded-full bg-current" />
                              {badge.label}
                            </span>
                          </td>
                          <td className="py-3.5 pr-2 text-right">
                            <Link
                              to={`/account/orders/${order.id}`}
                              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-[var(--color-primary)] hover:bg-[var(--color-primary)]/10 hover:text-[var(--color-primary-dark)] transition-colors"
                            >
                              <span>Details</span>
                              <ChevronRight className="h-3.5 w-3.5" />
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        {/* ─── 3. QUICK SHORTCUTS GRID ─── */}
        <section aria-label="Account Shortcuts">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* My Orders */}
            <Link
              to="/account/orders"
              className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs hover:border-[var(--color-primary)] hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-primary)]/10 text-[var(--color-primary)] group-hover:scale-105 transition-transform">
                  <ShoppingBag className="h-5 w-5" />
                </div>
                <h4 className="font-heading text-base font-bold text-slate-900 mt-3 group-hover:text-[var(--color-primary)] transition-colors">
                  My Orders
                </h4>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  View past invoices, order breakdowns, and reorder.
                </p>
              </div>
              <div className="mt-4 flex items-center text-xs font-bold text-[var(--color-primary)]">
                <span>View Orders</span>
                <ChevronRight className="h-3.5 w-3.5 ml-1 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>

            {/* Saved Addresses */}
            <Link
              to="/account/addresses"
              className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs hover:border-[var(--color-primary)] hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 group-hover:scale-105 transition-transform">
                  <MapPin className="h-5 w-5" />
                </div>
                <h4 className="font-heading text-base font-bold text-slate-900 mt-3 group-hover:text-[var(--color-primary)] transition-colors">
                  Saved Addresses
                </h4>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Manage home and office shipping locations for faster checkout.
                </p>
              </div>
              <div className="mt-4 flex items-center text-xs font-bold text-[var(--color-primary)]">
                <span>Manage Addresses</span>
                <ChevronRight className="h-3.5 w-3.5 ml-1 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>

            {/* Profile Settings */}
            <Link
              to="/account/profile"
              className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs hover:border-[var(--color-primary)] hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-primary)]/10 text-[var(--color-primary)] group-hover:scale-105 transition-transform">
                  <User className="h-5 w-5" />
                </div>
                <h4 className="font-heading text-base font-bold text-slate-900 mt-3 group-hover:text-[var(--color-primary)] transition-colors">
                  Profile & Security
                </h4>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Update contact information, change password & credentials.
                </p>
              </div>
              <div className="mt-4 flex items-center text-xs font-bold text-[var(--color-primary)]">
                <span>Edit Profile</span>
                <ChevronRight className="h-3.5 w-3.5 ml-1 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>

            {/* Track Order */}
            <Link
              to="/track"
              className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs hover:border-[var(--color-primary)] hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-600 group-hover:scale-105 transition-transform">
                  <Truck className="h-5 w-5" />
                </div>
                <h4 className="font-heading text-base font-bold text-slate-900 mt-3 group-hover:text-[var(--color-primary)] transition-colors">
                  Track Shipments
                </h4>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Realtime BlueDart / Delhivery courier live parcel updates.
                </p>
              </div>
              <div className="mt-4 flex items-center text-xs font-bold text-[var(--color-primary)]">
                <span>Track Now</span>
                <ChevronRight className="h-3.5 w-3.5 ml-1 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          </div>
        </section>
      </div>
    </AccountLayout>
  );
}
