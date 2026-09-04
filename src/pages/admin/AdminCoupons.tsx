import React, { useState } from "react";
import {
  Tag,
  Plus,
  Edit,
  Trash2,
  Calendar,
  Percent,
  DollarSign,
  CheckCircle2,
  XCircle,
  X,
  AlertTriangle,
  Layers,
  Sparkles,
  Loader2,
  Copy,
} from "lucide-react";
import { DataTable, type ColumnDef } from "@/components/admin/DataTable";
import {
  useAdminCoupons,
  useUpsertCoupon,
  useDeleteCoupon,
  useToggleCouponStatus,
  type AdminCouponItem,
  type UpsertCouponPayload,
} from "@/hooks/useAdminCoupons";
import { useCategories } from "@/hooks/useCategories";
import { formatPrice, cn } from "@/lib/utils";
import { toast } from "sonner";
import type { CouponType, CouponAppliesTo } from "@/types/database";

export default function AdminCoupons() {
  const { data: coupons = [], isLoading, isError, refetch } = useAdminCoupons();
  const { data: categories = [] } = useCategories();


  const upsertMutation = useUpsertCoupon();
  const deleteMutation = useDeleteCoupon();
  const toggleMutation = useToggleCouponStatus();

  // Modals state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<AdminCouponItem | null>(null);
  const [couponToDelete, setCouponToDelete] = useState<AdminCouponItem | null>(null);

  // Form State
  const [formCode, setFormCode] = useState("");
  const [formType, setFormType] = useState<CouponType>("percentage");
  const [formValue, setFormValue] = useState(10);
  const [formMinOrder, setFormMinOrder] = useState(999);
  const [formMaxUses, setFormMaxUses] = useState<number | undefined>(undefined);
  const [formStartDate, setFormStartDate] = useState("");
  const [formExpiryDate, setFormExpiryDate] = useState("");
  const [formAppliesTo, setFormAppliesTo] = useState<CouponAppliesTo>("all");
  const [formTargetCategory, setFormTargetCategory] = useState("");
  const [formIsActive, setFormIsActive] = useState(true);

  const handleOpenAddModal = () => {
    setEditingCoupon(null);
    setFormCode("");
    setFormType("percentage");
    setFormValue(10);
    setFormMinOrder(999);
    setFormMaxUses(undefined);
    setFormStartDate(new Date().toISOString().split("T")[0]);
    setFormExpiryDate(new Date(Date.now() + 90 * 86400000).toISOString().split("T")[0]);
    setFormAppliesTo("all");
    setFormTargetCategory("");
    setFormIsActive(true);
    setModalOpen(true);
  };

  const handleOpenEditModal = (coup: AdminCouponItem) => {
    setEditingCoupon(coup);
    setFormCode(coup.code);
    setFormType(coup.type);
    setFormValue(coup.value);
    setFormMinOrder(coup.min_order_amount);
    setFormMaxUses(coup.max_uses || undefined);
    setFormStartDate(coup.starts_at ? coup.starts_at.split("T")[0] : "");
    setFormExpiryDate(coup.expires_at ? coup.expires_at.split("T")[0] : "");
    setFormAppliesTo(coup.applies_to);
    setFormTargetCategory(coup.target_ids?.[0] || "");
    setFormIsActive(coup.is_active);
    setModalOpen(true);
  };

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCode.trim()) {
      toast.error("Promo code is required.");
      return;
    }

    const payload: UpsertCouponPayload = {
      id: editingCoupon ? editingCoupon.id : undefined,
      code: formCode.trim().toUpperCase(),
      type: formType,
      value: Number(formValue),
      min_order_amount: Number(formMinOrder) || 0,
      max_uses: formMaxUses ? Number(formMaxUses) : null,
      starts_at: formStartDate ? new Date(formStartDate).toISOString() : null,
      expires_at: formExpiryDate ? new Date(formExpiryDate).toISOString() : null,
      is_active: formIsActive,
      applies_to: formAppliesTo,
      target_ids: formAppliesTo === "category" && formTargetCategory ? [formTargetCategory] : [],
    };

    try {
      await upsertMutation.mutateAsync(payload);
      toast.success(
        editingCoupon
          ? `Coupon "${payload.code}" updated.`
          : `Coupon "${payload.code}" created successfully.`
      );
      setModalOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to save coupon.");
    }
  };

  const handleDeleteCoupon = async () => {
    if (!couponToDelete) return;
    try {
      await deleteMutation.mutateAsync(couponToDelete.id);
      toast.success(`Coupon "${couponToDelete.code}" deleted.`);
      setCouponToDelete(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete coupon.");
    }
  };

  const handleToggleActive = async (coup: AdminCouponItem) => {
    try {
      await toggleMutation.mutateAsync({
        couponId: coup.id,
        isActive: !coup.is_active,
      });
      toast.success(`Coupon "${coup.code}" is now ${!coup.is_active ? "active" : "disabled"}.`);
    } catch (err: any) {
      toast.error(err.message || "Failed to toggle status.");
    }
  };

  const columns: ColumnDef<AdminCouponItem>[] = [
    {
      key: "code",
      label: "Promo Code",
      render: (coup) => (
        <div className="flex items-center gap-2">
          <span className="font-mono font-extrabold text-xs text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 tracking-wider">
            {coup.code}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              navigator.clipboard.writeText(coup.code);
              toast.success(`Copied "${coup.code}" to clipboard!`);
            }}
            className="text-slate-400 hover:text-slate-700"
            title="Copy promo code"
          >
            <Copy className="h-3 w-3" />
          </button>
        </div>
      ),
    },
    {
      key: "value",
      label: "Discount",
      render: (coup) => (
        <span className="font-bold text-xs text-slate-900">
          {coup.type === "percentage" ? `${coup.value}% OFF` : `₹${coup.value} FLAT`}
        </span>
      ),
    },
    {
      key: "min_order_amount",
      label: "Min Order",
      render: (coup) => (
        <span className="text-xs text-slate-700 font-semibold">
          {coup.min_order_amount > 0 ? formatPrice(coup.min_order_amount) : "No minimum"}
        </span>
      ),
    },
    {
      key: "used_count",
      label: "Usage",
      render: (coup) => {
        const isMaxed = coup.max_uses ? coup.used_count >= coup.max_uses : false;
        return (
          <div className="text-xs">
            <span className={cn("font-bold", isMaxed ? "text-rose-600" : "text-slate-800")}>
              {coup.used_count} {coup.max_uses ? `/ ${coup.max_uses}` : "times"}
            </span>
            <span className="block text-[10px] text-slate-400">
              Est. Gen: {formatPrice(coup.revenue_generated)}
            </span>
          </div>
        );
      },
    },
    {
      key: "expires_at",
      label: "Validity",
      render: (coup) => {
        const isExpired = coup.expires_at ? new Date(coup.expires_at) < new Date() : false;
        return (
          <div className="text-xs">
            {coup.expires_at ? (
              <span className={cn("font-medium", isExpired ? "text-rose-600 font-bold" : "text-slate-600")}>
                {new Date(coup.expires_at).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </span>
            ) : (
              <span className="text-slate-400 italic">Never expires</span>
            )}
            {isExpired && (
              <span className="block text-[10px] text-rose-500 font-bold uppercase">Expired</span>
            )}
          </div>
        );
      },
    },
    {
      key: "is_active",
      label: "Status",
      render: (coup) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleToggleActive(coup);
          }}
          className={cn(
            "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden",
            coup.is_active ? "bg-emerald-600" : "bg-slate-300"
          )}
          title={coup.is_active ? "Active" : "Disabled"}
        >
          <span
            className={cn(
              "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out",
              coup.is_active ? "translate-x-4" : "translate-x-0"
            )}
          />
        </button>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      render: (coup) => (
        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => handleOpenEditModal(coup)}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-emerald-600 transition cursor-pointer"
            title="Edit coupon"
          >
            <Edit className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setCouponToDelete(coup)}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-rose-500 hover:bg-rose-50 hover:text-rose-700 transition cursor-pointer"
            title="Delete coupon"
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
          <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-slate-900 tracking-tight">
            Coupons & Discounts
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Create promotional discount vouchers, cart threshold codes, and track usage revenue.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAddModal}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-emerald-700/20 hover:bg-emerald-700 transition cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Create Coupon</span>
        </button>
      </div>

      {/* ── 2. Coupons DataTable ── */}
      <DataTable
        columns={columns}
        data={coupons}
        isLoading={isLoading}
        isError={isError}
        errorMessage="Unable to load store coupons. Please check your Supabase connection and try again."
        onRetry={() => refetch()}
        emptyMessage="No coupons created"

        emptyDescription="Create your first promotional discount coupon code for your storefront."
        emptyAction={
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition"
          >
            <Plus className="h-4 w-4" />
            <span>Create First Coupon</span>
          </button>
        }
      />

      {/* ── 3. Create / Edit Coupon Modal ── */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
                  <Tag className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold font-heading text-slate-900">
                  {editingCoupon ? `Edit: ${editingCoupon.code}` : "Create Promo Coupon"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCoupon} className="space-y-4">
              {/* Code */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Coupon Code <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formCode}
                  onChange={(e) => setFormCode(e.target.value.toUpperCase())}
                  placeholder="e.g. WELCOME10"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-mono font-bold uppercase text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:outline-hidden"
                  required
                />
              </div>

              {/* Type & Value */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Discount Type
                  </label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value as CouponType)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
                  >
                    <option value="percentage">Percentage Discount (%)</option>
                    <option value="fixed_amount">Flat Rupee Amount (₹)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Discount Value ({formType === "percentage" ? "%" : "₹"}) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={formType === "percentage" ? 100 : 10000}
                    value={formValue}
                    onChange={(e) => setFormValue(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                    required
                  />
                </div>
              </div>

              {/* Min Order & Max Uses */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Min Order Subtotal (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formMinOrder}
                    onChange={(e) => setFormMinOrder(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Max Redemptions (Limit)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={formMaxUses || ""}
                    onChange={(e) => setFormMaxUses(e.target.value ? Number(e.target.value) : undefined)}
                    placeholder="Unlimited"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Start & Expiry Dates */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={formStartDate}
                    onChange={(e) => setFormStartDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Expiry Date
                  </label>
                  <input
                    type="date"
                    value={formExpiryDate}
                    onChange={(e) => setFormExpiryDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
                  />
                </div>
              </div>

              {/* Applicable Scope */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Applies To
                </label>
                <select
                  value={formAppliesTo}
                  onChange={(e) => setFormAppliesTo(e.target.value as CouponAppliesTo)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
                >
                  <option value="all">Entire Store (All Products)</option>
                  <option value="category">Specific Category</option>
                  <option value="product">Specific Product Only</option>
                </select>
              </div>

              {formAppliesTo === "category" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Select Target Category
                  </label>
                  <select
                    value={formTargetCategory}
                    onChange={(e) => setFormTargetCategory(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
                    required
                  >
                    <option value="">-- Choose Category --</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Active Toggle */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="coupon_is_active"
                  checked={formIsActive}
                  onChange={(e) => setFormIsActive(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
                <label htmlFor="coupon_is_active" className="text-xs font-bold text-slate-800 cursor-pointer">
                  Activate this promo code immediately
                </label>
              </div>

              {/* Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={upsertMutation.isPending}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition cursor-pointer disabled:opacity-50"
                >
                  {upsertMutation.isPending ? "Saving..." : editingCoupon ? "Update Coupon" : "Save Coupon"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── 4. Delete Modal ── */}
      {couponToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100">
              <AlertTriangle className="h-6 w-6" />
            </div>

            <h3 className="text-lg font-bold font-heading text-slate-900">
              Delete Coupon: {couponToDelete.code}?
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Are you sure you want to permanently delete this discount coupon? Existing orders that used this code will maintain their audit records, but new checkouts will no longer accept it.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setCouponToDelete(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteCoupon}
                disabled={deleteMutation.isPending}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 transition cursor-pointer disabled:opacity-50"
              >
                {deleteMutation.isPending ? "Deleting..." : "Delete Permanently"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
