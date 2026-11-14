import React, { useState, useEffect, useRef } from "react";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useUpdateStoreSetting } from "@/hooks/useAdminSettings";
import type { EmailTemplatesConfig } from "@/types/storeSettings";
import { DEFAULT_EMAIL_TEMPLATES } from "@/config/defaultStoreSettings";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  Mail,
  Save,
  Loader2,
  CheckCircle2,
  Truck,
  ShoppingCart,
  Eye,
  Sparkles,
  Palette,
  Clock,
  Tag,
  FileText,
} from "lucide-react";

export function EmailTemplatesTab() {
  const { data: dbEmails, isLoading } =
    useStoreSettings<EmailTemplatesConfig>("email_templates");
  const updateSettingMutation = useUpdateStoreSetting("email_templates");

  const [templates, setTemplates] = useState<EmailTemplatesConfig>(() => ({
    ...DEFAULT_EMAIL_TEMPLATES,
    ...(dbEmails || {}),
    order_confirmation: {
      ...DEFAULT_EMAIL_TEMPLATES.order_confirmation,
      ...(dbEmails?.order_confirmation || {}),
    },
    shipping_notification: {
      ...DEFAULT_EMAIL_TEMPLATES.shipping_notification,
      ...(dbEmails?.shipping_notification || {}),
    },
    abandoned_cart: {
      ...DEFAULT_EMAIL_TEMPLATES.abandoned_cart,
      ...(dbEmails?.abandoned_cart || {}),
    },
  }));

  const [isSaving, setIsSaving] = useState(false);
  const [activePreview, setActivePreview] = useState<"confirmation" | "shipping" | "abandoned">(
    "confirmation"
  );
  const prevSerializedRef = useRef<string | null>(null);

  useEffect(() => {
    if (dbEmails) {
      const serialized = JSON.stringify(dbEmails);
      if (prevSerializedRef.current !== serialized) {
        prevSerializedRef.current = serialized;
        setTemplates({
          ...DEFAULT_EMAIL_TEMPLATES,
          ...dbEmails,
          order_confirmation: {
            ...DEFAULT_EMAIL_TEMPLATES.order_confirmation,
            ...(dbEmails.order_confirmation || {}),
          },
          shipping_notification: {
            ...DEFAULT_EMAIL_TEMPLATES.shipping_notification,
            ...(dbEmails.shipping_notification || {}),
          },
          abandoned_cart: {
            ...DEFAULT_EMAIL_TEMPLATES.abandoned_cart,
            ...(dbEmails.abandoned_cart || {}),
          },
        });
      }
    }
  }, [dbEmails]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateSettingMutation.mutateAsync(templates);
      toast.success("Transactional email templates saved successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to save email templates");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[300px] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        <p className="text-xs text-slate-500 font-medium">Loading email templates...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── Tab Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-base font-bold font-heading text-slate-900 flex items-center gap-2">
            <Mail className="h-5 w-5 text-emerald-600" />
            Transactional Email Templates
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Customize subjects, greeting banners, branding colors, and abandoned cart recovery sequences.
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
              <span>Save Email Templates</span>
            </>
          )}
        </button>
      </div>

      {/* ── Template Navigation Switcher ── */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setActivePreview("confirmation")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer",
            activePreview === "confirmation"
              ? "bg-slate-900 text-white shadow-xs"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          )}
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>Order Confirmation</span>
        </button>

        <button
          type="button"
          onClick={() => setActivePreview("shipping")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer",
            activePreview === "shipping"
              ? "bg-slate-900 text-white shadow-xs"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          )}
        >
          <Truck className="h-4 w-4 text-blue-400" />
          <span>Shipping Notification</span>
        </button>

        <button
          type="button"
          onClick={() => setActivePreview("abandoned")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer",
            activePreview === "abandoned"
              ? "bg-slate-900 text-white shadow-xs"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          )}
        >
          <ShoppingCart className="h-4 w-4 text-amber-400" />
          <span>Abandoned Cart Recovery</span>
        </button>
      </div>

      {/* ── 1. Order Confirmation Template ── */}
      {activePreview === "confirmation" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Edit Form */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
              Order Confirmation Email Settings
            </h3>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Email Subject Line
              </label>
              <input
                type="text"
                value={templates.order_confirmation.subject}
                onChange={(e) =>
                  setTemplates((prev) => ({
                    ...prev,
                    order_confirmation: {
                      ...prev.order_confirmation,
                      subject: e.target.value,
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">
                Supports tokens: <code className="text-emerald-700 font-bold">{`#{order_id}`}</code>, <code className="text-emerald-700 font-bold">{`{customer_name}`}</code>
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Header Greeting Text
              </label>
              <input
                type="text"
                value={templates.order_confirmation.header_text}
                onChange={(e) =>
                  setTemplates((prev) => ({
                    ...prev,
                    order_confirmation: {
                      ...prev.order_confirmation,
                      header_text: e.target.value,
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Footer Disclaimer / Support Text
              </label>
              <textarea
                rows={3}
                value={templates.order_confirmation.footer_text}
                onChange={(e) =>
                  setTemplates((prev) => ({
                    ...prev,
                    order_confirmation: {
                      ...prev.order_confirmation,
                      footer_text: e.target.value,
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
              />
            </div>

            <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={templates.order_confirmation.show_logo}
                  onChange={(e) =>
                    setTemplates((prev) => ({
                      ...prev,
                      order_confirmation: {
                        ...prev.order_confirmation,
                        show_logo: e.target.checked,
                      },
                    }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
                <span className="text-xs font-semibold text-slate-800">
                  Include Brand Logo in Header
                </span>
              </label>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Primary Accent Color
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={templates.order_confirmation.primary_color || "#00b67a"}
                    onChange={(e) =>
                      setTemplates((prev) => ({
                        ...prev,
                        order_confirmation: {
                          ...prev.order_confirmation,
                          primary_color: e.target.value,
                        },
                      }))
                    }
                    className="h-8 w-10 cursor-pointer rounded-lg border border-slate-200 bg-transparent p-1"
                  />
                  <input
                    type="text"
                    value={templates.order_confirmation.primary_color}
                    onChange={(e) =>
                      setTemplates((prev) => ({
                        ...prev,
                        order_confirmation: {
                          ...prev.order_confirmation,
                          primary_color: e.target.value,
                        },
                      }))
                    }
                    className="w-24 rounded-lg border border-slate-200 px-2 py-1 text-xs font-mono text-slate-800"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Live Email Preview Card */}
          <div className="rounded-2xl border border-slate-200/90 bg-slate-100 p-4 shadow-xs space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 px-2">
              <span>Customer Inbox Preview</span>
              <span className="text-[10px] bg-white border border-slate-200 px-2 py-0.5 rounded-full">
                Desktop / Mobile HTML
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <div
                className="h-2 rounded-full"
                style={{ backgroundColor: templates.order_confirmation.primary_color || "#00b67a" }}
              />

              {templates.order_confirmation.show_logo && (
                <div className="text-center py-2 border-b border-slate-100">
                  <span className="font-extrabold text-base tracking-tight text-slate-900">
                    Cervical Pro™
                  </span>
                </div>
              )}

              <div className="text-center py-3 space-y-1">
                <CheckCircle2
                  className="mx-auto h-8 w-8"
                  style={{ color: templates.order_confirmation.primary_color || "#00b67a" }}
                />
                <h4 className="text-base font-bold text-slate-900">
                  {templates.order_confirmation.header_text}
                </h4>
                <p className="text-xs text-slate-500">
                  Order #CP-98241 • November 14, 2026
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 p-4 text-xs space-y-2">
                <div className="flex justify-between font-bold text-slate-800 border-b border-slate-200/60 pb-2">
                  <span>CervicalPro™ Traction Device (Pro Max) × 1</span>
                  <span>₹1,499</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Shipping (Express Air)</span>
                  <span className="text-emerald-700 font-bold">FREE</span>
                </div>
                <div className="flex justify-between font-bold text-sm text-slate-900 pt-1 border-t border-slate-200/60">
                  <span>Total Paid</span>
                  <span>₹1,499</span>
                </div>
              </div>

              <div className="text-center pt-2 border-t border-slate-100">
                <p className="text-[11px] text-slate-400">
                  {templates.order_confirmation.footer_text}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── 2. Shipping Notification Template ── */}
      {activePreview === "shipping" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Edit Form */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
              Shipping &amp; Tracking Notification Email
            </h3>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Email Subject Line
              </label>
              <input
                type="text"
                value={templates.shipping_notification.subject}
                onChange={(e) =>
                  setTemplates((prev) => ({
                    ...prev,
                    shipping_notification: {
                      ...prev.shipping_notification,
                      subject: e.target.value,
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">
                Supports tokens: <code className="text-emerald-700 font-bold">{`#{order_id}`}</code>, <code className="text-emerald-700 font-bold">{`{tracking_number}`}</code>
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Header Headline Text
              </label>
              <input
                type="text"
                value={templates.shipping_notification.header_text}
                onChange={(e) =>
                  setTemplates((prev) => ({
                    ...prev,
                    shipping_notification: {
                      ...prev.shipping_notification,
                      header_text: e.target.value,
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
              />
            </div>
          </div>

          {/* Live Preview */}
          <div className="rounded-2xl border border-slate-200/90 bg-slate-100 p-4 shadow-xs space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 px-2">
              <span>Customer Inbox Preview</span>
              <span className="text-[10px] bg-white border border-slate-200 px-2 py-0.5 rounded-full">
                Desktop / Mobile HTML
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <div className="h-2 rounded-full bg-blue-500" />

              <div className="text-center py-3 space-y-1">
                <Truck className="mx-auto h-8 w-8 text-blue-600" />
                <h4 className="text-base font-bold text-slate-900">
                  {templates.shipping_notification.header_text}
                </h4>
                <p className="text-xs text-slate-500">
                  Dispatched via BlueDart Express Air • AWB #781923812
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 p-4 text-xs space-y-2">
                <div className="flex justify-between text-slate-700">
                  <span className="font-semibold">Estimated Delivery:</span>
                  <span className="font-bold text-slate-900">Saturday, Nov 16 (By 7 PM)</span>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span className="font-semibold">Delivery Address:</span>
                  <span className="text-slate-600 text-right">Indiranagar, Bengaluru</span>
                </div>
              </div>

              <div className="text-center pt-2">
                <button
                  type="button"
                  className="rounded-xl bg-slate-900 px-5 py-2 text-xs font-bold text-white shadow-xs"
                >
                  Track Package Live
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── 3. Abandoned Cart Recovery Sequence ── */}
      {activePreview === "abandoned" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Edit Form */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Abandoned Cart Email Trigger
                </h3>
                <p className="text-xs text-slate-500">
                  Automatically email visitors who added items to cart but left before completing checkout.
                </p>
              </div>

              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={templates.abandoned_cart.enabled}
                  onChange={(e) =>
                    setTemplates((prev) => ({
                      ...prev,
                      abandoned_cart: {
                        ...prev.abandoned_cart,
                        enabled: e.target.checked,
                      },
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
                  Send Delay (Hours)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min={1}
                    max={72}
                    value={templates.abandoned_cart.delay_hours}
                    onChange={(e) =>
                      setTemplates((prev) => ({
                        ...prev,
                        abandoned_cart: {
                          ...prev.abandoned_cart,
                          delay_hours: Number(e.target.value),
                        },
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-semibold">
                    hours
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Recovery Incentive Coupon Code
                </label>
                <input
                  type="text"
                  placeholder="COMEBACK10"
                  value={templates.abandoned_cart.coupon_code || ""}
                  onChange={(e) =>
                    setTemplates((prev) => ({
                      ...prev,
                      abandoned_cart: {
                        ...prev.abandoned_cart,
                        coupon_code: e.target.value.toUpperCase(),
                      },
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-mono font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Email Subject Line
              </label>
              <input
                type="text"
                value={templates.abandoned_cart.subject}
                onChange={(e) =>
                  setTemplates((prev) => ({
                    ...prev,
                    abandoned_cart: {
                      ...prev.abandoned_cart,
                      subject: e.target.value,
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Email Body Copy
              </label>
              <textarea
                rows={3}
                value={templates.abandoned_cart.body_text}
                onChange={(e) =>
                  setTemplates((prev) => ({
                    ...prev,
                    abandoned_cart: {
                      ...prev.abandoned_cart,
                      body_text: e.target.value,
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
              />
            </div>
          </div>

          {/* Live Preview */}
          <div className="rounded-2xl border border-slate-200/90 bg-slate-100 p-4 shadow-xs space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 px-2">
              <span>Customer Inbox Preview</span>
              <span className="text-[10px] bg-white border border-slate-200 px-2 py-0.5 rounded-full">
                Desktop / Mobile HTML
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <div className="h-2 rounded-full bg-amber-500" />

              <div className="text-center py-3 space-y-1">
                <ShoppingCart className="mx-auto h-8 w-8 text-amber-500" />
                <h4 className="text-base font-bold text-slate-900">
                  {templates.abandoned_cart.subject}
                </h4>
                <p className="text-xs text-slate-600 px-4">
                  {templates.abandoned_cart.body_text}
                </p>
              </div>

              {templates.abandoned_cart.coupon_code && (
                <div className="rounded-xl border border-dashed border-emerald-300 bg-emerald-50/60 p-3 text-center space-y-0.5">
                  <span className="text-[10px] uppercase font-bold text-emerald-800 tracking-wider block">
                    Exclusive Discount Code
                  </span>
                  <span className="text-sm font-mono font-extrabold text-emerald-700">
                    {templates.abandoned_cart.coupon_code}
                  </span>
                </div>
              )}

              <div className="text-center pt-2">
                <button
                  type="button"
                  className="rounded-xl bg-emerald-600 px-6 py-2 text-xs font-bold text-white shadow-xs"
                >
                  Return to Cart &amp; Checkout
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default EmailTemplatesTab;

