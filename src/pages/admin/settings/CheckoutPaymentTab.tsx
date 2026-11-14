import React, { useState, useEffect, useRef } from "react";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useUpdateStoreSetting } from "@/hooks/useAdminSettings";
import type { CheckoutConfig } from "@/types/storeSettings";
import { DEFAULT_CHECKOUT_CONFIG } from "@/config/defaultStoreSettings";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  ShoppingCart,
  Save,
  Loader2,
  Banknote,
  CreditCard,
  Gift,
  FileText,
  CheckCircle2,
  Sparkles,
  Link2,
  ShieldCheck,
  Percent,
} from "lucide-react";

export function CheckoutPaymentTab() {
  const { data: dbCheckout, isLoading } =
    useStoreSettings<CheckoutConfig>("checkout_config");
  const updateSettingMutation = useUpdateStoreSetting("checkout_config");

  const [checkout, setCheckout] = useState<CheckoutConfig>(() => ({
    ...DEFAULT_CHECKOUT_CONFIG,
    ...(dbCheckout || {}),
    success_page: {
      ...DEFAULT_CHECKOUT_CONFIG.success_page,
      ...(dbCheckout?.success_page || {}),
    },
  }));

  const [isSaving, setIsSaving] = useState(false);
  const prevSerializedRef = useRef<string | null>(null);

  useEffect(() => {
    if (dbCheckout) {
      const serialized = JSON.stringify(dbCheckout);
      if (prevSerializedRef.current !== serialized) {
        prevSerializedRef.current = serialized;
        setCheckout({
          ...DEFAULT_CHECKOUT_CONFIG,
          ...dbCheckout,
          success_page: {
            ...DEFAULT_CHECKOUT_CONFIG.success_page,
            ...(dbCheckout.success_page || {}),
          },
        });
      }
    }
  }, [dbCheckout]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateSettingMutation.mutateAsync(checkout);
      toast.success("Checkout & Payment settings saved successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to save checkout settings");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[300px] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        <p className="text-xs text-slate-500 font-medium">Loading checkout settings...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── Tab Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-base font-bold font-heading text-slate-900 flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 text-emerald-600" />
            Checkout Flow &amp; Payment Experience
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure guest purchasing, Cash on Delivery (COD) surcharges, online payment incentives, order limits, and the thank-you page.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving || updateSettingMutation.isPending}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-sm shadow-emerald-700/20 hover:bg-emerald-700 transition cursor-pointer disabled:opacity-50"
        >
          {isSaving || updateSettingMutation.isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Saving...</span>
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              <span>Save Checkout Settings</span>
            </>
          )}
        </button>
      </div>

      {/* ── 1. Authentication & Cash on Delivery (COD) ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200/60">
              <Banknote className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Guest Checkout &amp; Cash on Delivery (COD)</h3>
              <p className="text-xs text-slate-500">
                Frictionless single-page purchase flow and door-step cash collection terms.
              </p>
            </div>
          </div>
        </div>

        {/* Guest Checkout Toggle */}
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <div>
            <span className="font-bold text-xs text-slate-900 block">
              Allow Instant Guest Checkout
            </span>
            <span className="text-xs text-slate-500">
              Shoppers can complete purchases with just phone &amp; address without requiring password setup.
            </span>
          </div>

          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={checkout.guest_checkout_enabled}
              onChange={(e) =>
                setCheckout((prev) => ({
                  ...prev,
                  guest_checkout_enabled: e.target.checked,
                }))
              }
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
          </label>
        </div>

        {/* COD Toggle & Parameters */}
        <div className="rounded-xl border border-slate-200 p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <span className="font-bold text-xs text-slate-900 block">
                Enable Cash on Delivery (COD) Payment
              </span>
              <span className="text-xs text-slate-500">
                Accept cash payments upon package delivery by logistics partner.
              </span>
            </div>

            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={checkout.cod_enabled}
                onChange={(e) =>
                  setCheckout((prev) => ({
                    ...prev,
                    cod_enabled: e.target.checked,
                  }))
                }
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                COD Handling Surcharge (₹)
              </label>
              <input
                type="number"
                min={0}
                value={checkout.cod_fee}
                onChange={(e) =>
                  setCheckout((prev) => ({
                    ...prev,
                    cod_fee: Number(e.target.value),
                  }))
                }
                placeholder="49"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">
                Additional convenience charge added to cart when customer chooses COD. Set 0 for free COD.
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                COD Fee Checkout Line Item Label
              </label>
              <input
                type="text"
                value={checkout.cod_fee_label}
                onChange={(e) =>
                  setCheckout((prev) => ({
                    ...prev,
                    cod_fee_label: e.target.value,
                  }))
                }
                placeholder="COD Convenience Fee"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. Online Payment Prepaid Discount ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-200/60">
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Prepaid / Online Payment Incentive</h3>
              <p className="text-xs text-slate-500">
                Incentivize customers to pay via UPI or card to drastically reduce RTO (Return to Origin).
              </p>
            </div>
          </div>

          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={checkout.online_discount_enabled}
              onChange={(e) =>
                setCheckout((prev) => ({
                  ...prev,
                  online_discount_enabled: e.target.checked,
                }))
              }
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Online Discount Amount (₹)
            </label>
            <input
              type="number"
              min={0}
              value={checkout.online_discount_amount}
              onChange={(e) =>
                setCheckout((prev) => ({
                  ...prev,
                  online_discount_amount: Number(e.target.value),
                }))
              }
              placeholder="49"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
            <span className="text-[10px] text-slate-400 mt-1 block">
              Deducted automatically when customer selects UPI, Card, or Netbanking.
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Discount Badge Label
            </label>
            <input
              type="text"
              value={checkout.online_discount_label}
              onChange={(e) =>
                setCheckout((prev) => ({
                  ...prev,
                  online_discount_label: e.target.value,
                }))
              }
              placeholder="Extra ₹49 OFF on Online Payment"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>
        </div>
      </div>

      {/* ── 3. Order Notes, Gift Wrap, and Order Thresholds ── */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        {/* Additional Order Options */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
            Add-on Order Preferences
          </h3>

          <div className="space-y-3">
            <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-3 cursor-pointer">
              <div>
                <span className="text-xs font-bold text-slate-900 block">Customer Order Notes</span>
                <span className="text-[11px] text-slate-500">Allow delivery instructions or landmark notes</span>
              </div>
              <input
                type="checkbox"
                checked={checkout.order_notes_enabled}
                onChange={(e) =>
                  setCheckout((prev) => ({
                    ...prev,
                    order_notes_enabled: e.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
              />
            </label>

            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-slate-900 block">Gift Wrap Option</span>
                  <span className="text-[11px] text-slate-500">Enable premium festive packaging with greeting card</span>
                </div>
                <input
                  type="checkbox"
                  checked={checkout.gift_wrap_enabled}
                  onChange={(e) =>
                    setCheckout((prev) => ({
                      ...prev,
                      gift_wrap_enabled: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
              </div>

              {checkout.gift_wrap_enabled && (
                <div className="pt-2 border-t border-slate-200/70">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Gift Wrap Fee (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={checkout.gift_wrap_fee}
                    onChange={(e) =>
                      setCheckout((prev) => ({
                        ...prev,
                        gift_wrap_fee: Number(e.target.value),
                      }))
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-900"
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Order Minimum & Maximum Limits */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
            Cart Value Restrictions (₹)
          </h3>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Minimum Allowed Order Value (₹)
              </label>
              <input
                type="number"
                min={0}
                value={checkout.min_order_amount}
                onChange={(e) =>
                  setCheckout((prev) => ({
                    ...prev,
                    min_order_amount: Number(e.target.value),
                  }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">
                0 allows any order value. Prevents micro-orders below operating costs.
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Maximum Allowed Order Value (₹)
              </label>
              <input
                type="number"
                min={0}
                value={checkout.max_order_amount}
                onChange={(e) =>
                  setCheckout((prev) => ({
                    ...prev,
                    max_order_amount: Number(e.target.value),
                  }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">
                Guards against fraudulent bulk orders or unverified high-value attempts.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── 4. Legal Terms & Agreement ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
          Checkout Terms &amp; Conditions Agreement
        </h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Consent Checkbox Text
            </label>
            <input
              type="text"
              value={checkout.terms_checkbox_text}
              onChange={(e) =>
                setCheckout((prev) => ({
                  ...prev,
                  terms_checkbox_text: e.target.value,
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Terms &amp; Policies Link
            </label>
            <input
              type="text"
              value={checkout.terms_link}
              onChange={(e) =>
                setCheckout((prev) => ({
                  ...prev,
                  terms_link: e.target.value,
                }))
              }
              placeholder="/terms"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-mono text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>
        </div>
      </div>

      {/* ── 5. Success / Thank-You Page Configuration ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Sparkles className="h-5 w-5 text-emerald-600" />
          <h3 className="text-sm font-bold text-slate-900">Post-Purchase Order Success Page</h3>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Success Page Title
            </label>
            <input
              type="text"
              value={checkout.success_page.title}
              onChange={(e) =>
                setCheckout((prev) => ({
                  ...prev,
                  success_page: {
                    ...prev.success_page,
                    title: e.target.value,
                  },
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Success Subtitle / Confirmation Note
            </label>
            <input
              type="text"
              value={checkout.success_page.message}
              onChange={(e) =>
                setCheckout((prev) => ({
                  ...prev,
                  success_page: {
                    ...prev.success_page,
                    message: e.target.value,
                  },
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 pt-2">
          <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/50 p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={checkout.success_page.show_confetti}
              onChange={(e) =>
                setCheckout((prev) => ({
                  ...prev,
                  success_page: {
                    ...prev.success_page,
                    show_confetti: e.target.checked,
                  },
                }))
              }
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
            />
            <span className="text-xs font-semibold text-slate-800">
              Celebrate with Confetti Burst 🎉
            </span>
          </label>

          <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/50 p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={checkout.success_page.show_order_tracking}
              onChange={(e) =>
                setCheckout((prev) => ({
                  ...prev,
                  success_page: {
                    ...prev.success_page,
                    show_order_tracking: e.target.checked,
                  },
                }))
              }
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
            />
            <span className="text-xs font-semibold text-slate-800">
              Live Order Status Timeline
            </span>
          </label>

          <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/50 p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={checkout.success_page.cross_sell_enabled}
              onChange={(e) =>
                setCheckout((prev) => ({
                  ...prev,
                  success_page: {
                    ...prev.success_page,
                    cross_sell_enabled: e.target.checked,
                  },
                }))
              }
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
            />
            <span className="text-xs font-semibold text-slate-800">
              One-Click Post-Purchase Cross-Sell
            </span>
          </label>
        </div>
      </div>
    </div>
  );
}

export default CheckoutPaymentTab;

