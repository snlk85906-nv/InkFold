import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  User,
  ShoppingBag,
  MapPin,
  Star,
  MessageSquare,
  Mail,
  Phone,
  Calendar,
  Save,
  CheckCircle2,
  Clock,
  ExternalLink,
  Shield,
  Loader2,
  DollarSign,
} from "lucide-react";
import {
  useAdminCustomerDetail,
  useUpdateCustomerNotes,
} from "@/hooks/useAdminCustomers";
import { formatPrice, cn } from "@/lib/utils";
import { toast } from "sonner";

export default function AdminCustomerDetail() {
  const { id } = useParams<{ id: string }>();
  const { data: customer, isLoading } = useAdminCustomerDetail(id);
  const updateNotesMutation = useUpdateCustomerNotes();

  const [activeTab, setActiveTab] = useState<"orders" | "addresses" | "reviews" | "notes">("orders");
  const [adminNotes, setAdminNotes] = useState("");

  useEffect(() => {
    if (customer?.admin_notes) {
      setAdminNotes(customer.admin_notes);
    }
  }, [customer]);

  const handleSaveNotes = async () => {
    if (!customer) return;
    try {
      await updateNotesMutation.mutateAsync({
        customerId: customer.id,
        notes: adminNotes,
      });
      toast.success("Customer admin notes updated.");
    } catch (err: any) {
      toast.error(err.message || "Failed to update notes.");
    }
  };

  if (isLoading || !customer) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        <p className="text-xs text-slate-500 font-medium">Loading customer profile...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── 1. Top Action Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-4">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/customers"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition shadow-2xs"
            title="Back to customers list"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          {customer.avatar_url ? (
            <img
              src={customer.avatar_url}
              alt={customer.full_name || "Customer"}
              referrerPolicy="no-referrer"
              className="h-11 w-11 rounded-2xl object-cover ring-2 ring-emerald-500/20"
            />
          ) : (
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-800 font-bold text-sm">
              {(customer.full_name || "C").charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold font-heading text-slate-900 tracking-tight">
                {customer.full_name || "Customer Profile"}
              </h1>
              <span
                className={cn(
                  "rounded-md px-2 py-0.5 text-xs font-bold uppercase tracking-wider",
                  customer.role === "admin"
                    ? "bg-purple-100 text-purple-800"
                    : "bg-emerald-100 text-emerald-800"
                )}
              >
                {customer.role}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Customer ID: <span className="font-mono">{customer.id}</span>
            </p>
          </div>
        </div>
      </div>

      {/* ── 2. Profile Summary Metrics ── */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-400 block">Total Lifetime Value</span>
          <span className="text-xl font-extrabold text-emerald-600 mt-0.5 block">
            {formatPrice(customer.total_spent)}
          </span>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-400 block">Total Orders Placed</span>
          <span className="text-xl font-extrabold text-slate-900 mt-0.5 block">
            {customer.total_orders}
          </span>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-400 block">Reviews Authored</span>
          <span className="text-xl font-extrabold text-slate-900 mt-0.5 block">
            {customer.reviews.length}
          </span>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-400 block">Customer Since</span>
          <span className="text-sm font-bold text-slate-900 mt-1 block">
            {new Date(customer.joined_date).toLocaleDateString("en-IN", {
              month: "short",
              year: "numeric",
            })}
          </span>
        </div>
      </div>

      {/* ── 3. Tabs Navigation ── */}
      <div className="flex items-center gap-1 border-b border-slate-200 pb-px">
        {[
          { id: "orders", label: `Order History (${customer.orders.length})`, icon: ShoppingBag },
          { id: "addresses", label: `Saved Addresses (${customer.addresses.length})`, icon: MapPin },
          { id: "reviews", label: `Product Reviews (${customer.reviews.length})`, icon: Star },
          { id: "notes", label: "Admin Staff Notes", icon: MessageSquare },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={cn(
                "flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-bold transition-all cursor-pointer",
                isActive
                  ? "border-emerald-600 text-emerald-600 bg-emerald-50/40 rounded-t-xl"
                  : "border-transparent text-slate-500 hover:text-slate-900"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ── 4. Tab Content Containers ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main Tab Pane (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* TAB 1: ORDERS */}
          {activeTab === "orders" && (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
              <h3 className="text-base font-bold font-heading text-slate-900">
                Customer Orders History
              </h3>

              {customer.orders.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">
                  This customer has not placed any orders yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {customer.orders.map((order) => (
                    <div
                      key={order.id}
                      className="flex items-center justify-between py-3.5 gap-4 hover:bg-slate-50/50 transition rounded-xl px-2"
                    >
                      <div>
                        <Link
                          to={`/admin/orders/${order.id}`}
                          className="font-mono text-xs font-bold text-slate-900 hover:text-emerald-600"
                        >
                          {order.order_number}
                        </Link>
                        <span className="block text-[11px] text-slate-400">
                          {new Date(order.created_at).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <span
                          className={cn(
                            "rounded-md px-2 py-0.5 text-[10px] font-bold uppercase",
                            order.status === "delivered"
                              ? "bg-emerald-100 text-emerald-800"
                              : order.status === "shipped"
                              ? "bg-sky-100 text-sky-800"
                              : "bg-amber-100 text-amber-800"
                          )}
                        >
                          {order.status}
                        </span>
                        <span className="font-bold text-xs text-slate-900">
                          {formatPrice(order.total)}
                        </span>
                        <Link
                          to={`/admin/orders/${order.id}`}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:text-emerald-600 shadow-2xs"
                          title="View order"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: ADDRESSES */}
          {activeTab === "addresses" && (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
              <h3 className="text-base font-bold font-heading text-slate-900">
                Saved Delivery Addresses
              </h3>

              {customer.addresses.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">
                  No saved addresses on file.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {customer.addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-1.5 text-xs text-slate-600"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-slate-900 uppercase tracking-wider text-[11px]">
                          {addr.label || "Address"}
                        </span>
                        {addr.is_default && (
                          <span className="rounded-full bg-emerald-100 text-emerald-800 text-[10px] px-2 py-0.2 font-bold">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="font-semibold text-slate-800">{addr.full_name}</p>
                      <p>{addr.address_line_1}</p>
                      {addr.address_line_2 && <p>{addr.address_line_2}</p>}
                      <p>
                        {addr.city}, {addr.state} - <strong>{addr.pin_code}</strong>
                      </p>
                      <p className="font-mono text-[11px] text-slate-500 pt-1">📞 {addr.phone}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: REVIEWS */}
          {activeTab === "reviews" && (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
              <h3 className="text-base font-bold font-heading text-slate-900">
                Customer Reviews & Ratings
              </h3>

              {customer.reviews.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">
                  This customer has not posted any reviews yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {customer.reviews.map((rev) => (
                    <div key={rev.id} className="py-3.5 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <div className="flex text-amber-400">
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                className={cn(
                                  "h-3.5 w-3.5",
                                  i < rev.rating ? "fill-amber-400" : "text-slate-200"
                                )}
                              />
                            ))}
                          </div>
                          <span className="font-bold text-slate-900">{rev.title}</span>
                        </div>
                        <span
                          className={cn(
                            "rounded-md px-2 py-0.5 text-[10px] font-bold uppercase",
                            rev.is_approved
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          )}
                        >
                          {rev.is_approved ? "Approved" : "Pending"}
                        </span>
                      </div>
                      <p className="text-slate-600 leading-relaxed">{rev.body}</p>
                      <span className="text-[10px] text-slate-400 block">
                        Reviewed on{" "}
                        {new Date(rev.created_at).toLocaleDateString("en-IN", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: ADMIN NOTES */}
          {activeTab === "notes" && (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
              <h3 className="text-base font-bold font-heading text-slate-900">
                Staff CRM Support Notes
              </h3>
              <p className="text-xs text-slate-500">
                Internal notes regarding customer preferences, return logs, and special support instructions.
              </p>

              <textarea
                rows={6}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Type customer notes here..."
                className="w-full rounded-xl border border-slate-200 p-3.5 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-hidden"
              />

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSaveNotes}
                  disabled={updateNotesMutation.isPending}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Save Notes</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Sidebar Customer Bio Card (1 col) */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-100 pb-2">
              Customer Contact Info
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-[11px] text-slate-400 block">Email Address</span>
                <span className="font-semibold text-slate-800 break-all">
                  {customer.email || <span className="text-slate-400 italic font-normal">No email on file</span>}
                </span>
              </div>

              {customer.phone && (
                <div>
                  <span className="text-[11px] text-slate-400 block">Phone Number</span>
                  <span className="font-mono font-semibold text-slate-800">{customer.phone}</span>
                </div>
              )}

              <div>
                <span className="text-[11px] text-slate-400 block">Registered Since</span>
                <span className="font-semibold text-slate-800">
                  {new Date(customer.joined_date).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
