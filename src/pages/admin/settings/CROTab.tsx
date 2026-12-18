import React, { useState, useEffect, useRef } from "react";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useUpdateStoreSetting } from "@/hooks/useAdminSettings";
import type { CROConfig } from "@/types/storeSettings";
import { normalizeProductHighlights } from "@/types/product";
import { DEFAULT_CRO_CONFIG } from "@/config/defaultStoreSettings";
import { ProductHighlightsEditor } from "@/components/admin/ProductHighlightsEditor";
import { uploadBrandAsset } from "@/utils/supabaseStorage";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { ExitIntentPopup } from "@/components/common/ExitIntentPopup";
import {
  Zap,
  Save,
  Loader2,
  Clock,
  Eye,
  AlertCircle,
  Sparkles,
  ShoppingBag,
  Truck,
  ShieldCheck,
  MessageCircle,
  Plus,
  Trash2,
  Upload,
  Image as ImageIcon,
  Check,
  HelpCircle,
  ListChecks,
} from "lucide-react";

export function CROTab() {
  const { data: dbCro, isLoading } = useStoreSettings<CROConfig>("cro_config");
  const updateSettingMutation = useUpdateStoreSetting("cro_config");

  const [cro, setCro] = useState<CROConfig>(() => ({
    ...DEFAULT_CRO_CONFIG,
    ...(dbCro || {}),
    countdown_timer: {
      ...DEFAULT_CRO_CONFIG.countdown_timer,
      ...(dbCro?.countdown_timer || {}),
    },
    live_viewers: {
      ...DEFAULT_CRO_CONFIG.live_viewers,
      ...(dbCro?.live_viewers || {}),
    },
    stock_urgency: {
      ...DEFAULT_CRO_CONFIG.stock_urgency,
      ...(dbCro?.stock_urgency || {}),
    },
    exit_intent_popup: {
      ...DEFAULT_CRO_CONFIG.exit_intent_popup,
      ...(dbCro?.exit_intent_popup || {}),
    },
    social_proof_toast: {
      ...DEFAULT_CRO_CONFIG.social_proof_toast,
      ...(dbCro?.social_proof_toast || {}),
      messages: Array.isArray(dbCro?.social_proof_toast?.messages)
        ? dbCro.social_proof_toast.messages
        : DEFAULT_CRO_CONFIG.social_proof_toast.messages,
    },
    free_shipping_bar: {
      ...DEFAULT_CRO_CONFIG.free_shipping_bar,
      ...(dbCro?.free_shipping_bar || {}),
    },
    trust_badges: {
      ...DEFAULT_CRO_CONFIG.trust_badges,
      ...(dbCro?.trust_badges || {}),
      items: Array.isArray(dbCro?.trust_badges?.items)
        ? dbCro.trust_badges.items
        : DEFAULT_CRO_CONFIG.trust_badges.items,
    },
    whatsapp_float: {
      ...DEFAULT_CRO_CONFIG.whatsapp_float,
      ...(dbCro?.whatsapp_float || {}),
    },
    product_highlights: {
      ...(DEFAULT_CRO_CONFIG.product_highlights || { enabled: false, items: [] }),
      ...(dbCro?.product_highlights || {}),
      items: Array.isArray(dbCro?.product_highlights?.items)
        ? dbCro.product_highlights.items
        : DEFAULT_CRO_CONFIG.product_highlights?.items || [],
    },
  }));

  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const prevSerializedRef = useRef<string | null>(null);

  useEffect(() => {
    if (dbCro) {
      const serialized = JSON.stringify(dbCro);
      if (prevSerializedRef.current !== serialized) {
        prevSerializedRef.current = serialized;
        setCro({
          ...DEFAULT_CRO_CONFIG,
          ...dbCro,
          countdown_timer: {
            ...DEFAULT_CRO_CONFIG.countdown_timer,
            ...(dbCro.countdown_timer || {}),
          },
          live_viewers: {
            ...DEFAULT_CRO_CONFIG.live_viewers,
            ...(dbCro.live_viewers || {}),
          },
          stock_urgency: {
            ...DEFAULT_CRO_CONFIG.stock_urgency,
            ...(dbCro.stock_urgency || {}),
          },
          exit_intent_popup: {
            ...DEFAULT_CRO_CONFIG.exit_intent_popup,
            ...(dbCro.exit_intent_popup || {}),
          },
          social_proof_toast: {
            ...DEFAULT_CRO_CONFIG.social_proof_toast,
            ...(dbCro.social_proof_toast || {}),
            messages: Array.isArray(dbCro.social_proof_toast?.messages)
              ? dbCro.social_proof_toast.messages
              : DEFAULT_CRO_CONFIG.social_proof_toast.messages,
          },
          free_shipping_bar: {
            ...DEFAULT_CRO_CONFIG.free_shipping_bar,
            ...(dbCro.free_shipping_bar || {}),
          },
          trust_badges: {
            ...DEFAULT_CRO_CONFIG.trust_badges,
            ...(dbCro.trust_badges || {}),
            items: Array.isArray(dbCro.trust_badges?.items)
              ? dbCro.trust_badges.items
              : DEFAULT_CRO_CONFIG.trust_badges.items,
          },
          whatsapp_float: {
            ...DEFAULT_CRO_CONFIG.whatsapp_float,
            ...(dbCro.whatsapp_float || {}),
          },
          product_highlights: {
            ...(DEFAULT_CRO_CONFIG.product_highlights || { enabled: false, items: [] }),
            ...(dbCro.product_highlights || {}),
            items: Array.isArray(dbCro.product_highlights?.items)
              ? dbCro.product_highlights.items
              : DEFAULT_CRO_CONFIG.product_highlights?.items || [],
          },
        });
      }
    }
  }, [dbCro]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const sanitizedCro: CROConfig = {
        ...cro,
        product_highlights: {
          enabled: Boolean(cro.product_highlights?.enabled),
          items: normalizeProductHighlights(cro.product_highlights?.items),
        },
      };
      await updateSettingMutation.mutateAsync(sanitizedCro);
      toast.success("Conversion Rate Optimization (CRO) settings saved successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to save CRO settings");
    } finally {
      setIsSaving(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingImage(true);
    try {
      const res = await uploadBrandAsset(file, "cro");
      if (res.error) {
        toast.error(res.error);
      } else if (res.url) {
        setCro((prev) => ({
          ...prev,
          exit_intent_popup: {
            ...prev.exit_intent_popup,
            image_url: res.url!,
          },
        }));
        toast.success("Exit popup image uploaded!");
      }
    } catch (err: any) {
      toast.error(err.message || "Upload failed");
    } finally {
      setIsUploadingImage(false);
    }
  };

  const addToastMessage = () => {
    setCro((prev) => ({
      ...prev,
      social_proof_toast: {
        ...prev.social_proof_toast,
        messages: [
          ...prev.social_proof_toast.messages,
          {
            text: "Someone from Bengaluru just purchased",
            product_name: "CervicalPro™ Traction Device",
            time_ago: "3 minutes ago",
          },
        ],
      },
    }));
  };

  const removeToastMessage = (index: number) => {
    setCro((prev) => ({
      ...prev,
      social_proof_toast: {
        ...prev.social_proof_toast,
        messages: prev.social_proof_toast.messages.filter((_, i) => i !== index),
      },
    }));
  };

  const addTrustBadge = () => {
    setCro((prev) => ({
      ...prev,
      trust_badges: {
        ...prev.trust_badges,
        items: [
          ...prev.trust_badges.items,
          {
            icon: "shield-check",
            title: "Doctor Recommended",
            subtitle: "Endorsed by physical therapists",
          },
        ],
      },
    }));
  };

  const removeTrustBadge = (index: number) => {
    setCro((prev) => ({
      ...prev,
      trust_badges: {
        ...prev.trust_badges,
        items: prev.trust_badges.items.filter((_, i) => i !== index),
      },
    }));
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[300px] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        <p className="text-xs text-slate-500 font-medium">Loading CRO settings...</p>
      </div>
    );
  }

  // Format end date for input datetime-local
  const formattedEndDate = cro.countdown_timer.end_date
    ? new Date(cro.countdown_timer.end_date).toISOString().slice(0, 16)
    : "";

  return (
    <div className="space-y-6">
      {/* ── Tab Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-base font-bold font-heading text-slate-900 flex items-center gap-2">
            <Zap className="h-5 w-5 text-amber-500" />
            CRO, Scarcity &amp; Urgency Engine
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Increase checkout velocity with real-time countdowns, active visitor social proof, exit popups, and free shipping progress bars.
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
              <span>Save CRO Settings</span>
            </>
          )}
        </button>
      </div>

      {/* ── 1. Urgency Countdown Timer ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 border border-amber-200/60">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Urgency Countdown Timer</h3>
              <p className="text-xs text-slate-500">
                Displays a synchronized countdown clock for flash sales and limited-time deals.
              </p>
            </div>
          </div>

          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={cro.countdown_timer.enabled}
              onChange={(e) =>
                setCro((prev) => ({
                  ...prev,
                  countdown_timer: {
                    ...prev.countdown_timer,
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
              Timer Banner Headline
            </label>
            <input
              type="text"
              value={cro.countdown_timer.title}
              onChange={(e) =>
                setCro((prev) => ({
                  ...prev,
                  countdown_timer: {
                    ...prev.countdown_timer,
                    title: e.target.value,
                  },
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Target End Date &amp; Time
            </label>
            <input
              type="datetime-local"
              value={formattedEndDate}
              onChange={(e) =>
                setCro((prev) => ({
                  ...prev,
                  countdown_timer: {
                    ...prev.countdown_timer,
                    end_date: e.target.value ? new Date(e.target.value).toISOString() : "",
                  },
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Expired Text
            </label>
            <input
              type="text"
              value={cro.countdown_timer.expired_text}
              onChange={(e) =>
                setCro((prev) => ({
                  ...prev,
                  countdown_timer: {
                    ...prev.countdown_timer,
                    expired_text: e.target.value,
                  },
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Visual Style
              </label>
              <select
                value={cro.countdown_timer.style}
                onChange={(e) =>
                  setCro((prev) => ({
                    ...prev,
                    countdown_timer: {
                      ...prev.countdown_timer,
                      style: e.target.value as any,
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-emerald-500 focus:outline-hidden"
              >
                <option value="minimal">Minimal Pill</option>
                <option value="bold">Bold Solid</option>
                <option value="flip">Flip Clock Cards</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Display Position
              </label>
              <select
                value={cro.countdown_timer.position}
                onChange={(e) =>
                  setCro((prev) => ({
                    ...prev,
                    countdown_timer: {
                      ...prev.countdown_timer,
                      position: e.target.value as any,
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-emerald-500 focus:outline-hidden"
              >
                <option value="both">Both Hero &amp; Product Page</option>
                <option value="hero">Hero Top Banner Only</option>
                <option value="product">Product Details Page Only</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. Live Viewers & Stock Urgency (2 cols) ── */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        {/* Live Viewers Counter */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Eye className="h-5 w-5 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">Live Active Viewers</h3>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={cro.live_viewers.enabled}
                onChange={(e) =>
                  setCro((prev) => ({
                    ...prev,
                    live_viewers: { ...prev.live_viewers, enabled: e.target.checked },
                  }))
                }
                className="sr-only peer"
              />
              <div className="w-10 h-5 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                Min Viewers
              </label>
              <input
                type="number"
                min={1}
                value={cro.live_viewers.min_count}
                onChange={(e) =>
                  setCro((prev) => ({
                    ...prev,
                    live_viewers: { ...prev.live_viewers, min_count: Number(e.target.value) },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                Max Viewers
              </label>
              <input
                type="number"
                min={1}
                value={cro.live_viewers.max_count}
                onChange={(e) =>
                  setCro((prev) => ({
                    ...prev,
                    live_viewers: { ...prev.live_viewers, max_count: Number(e.target.value) },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
              Update Frequency (Milliseconds)
            </label>
            <input
              type="number"
              step={1000}
              min={1000}
              value={cro.live_viewers.update_interval_ms}
              onChange={(e) =>
                setCro((prev) => ({
                  ...prev,
                  live_viewers: {
                    ...prev.live_viewers,
                    update_interval_ms: Number(e.target.value),
                  },
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-900"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
              Text Template (uses <code className="text-emerald-700">{`{count}`}</code>)
            </label>
            <input
              type="text"
              value={cro.live_viewers.text_template}
              onChange={(e) =>
                setCro((prev) => ({
                  ...prev,
                  live_viewers: { ...prev.live_viewers, text_template: e.target.value },
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs text-slate-900"
            />
          </div>
        </div>

        {/* Stock Scarcity & Progress Bar */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <ShoppingBag className="h-5 w-5 text-rose-600" />
              <h3 className="text-sm font-bold text-slate-900">Stock Urgency Warning</h3>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={cro.stock_urgency.enabled}
                onChange={(e) =>
                  setCro((prev) => ({
                    ...prev,
                    stock_urgency: { ...prev.stock_urgency, enabled: e.target.checked },
                  }))
                }
                className="sr-only peer"
              />
              <div className="w-10 h-5 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
            </label>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
              Low Stock Alert Threshold (Units)
            </label>
            <input
              type="number"
              min={1}
              value={cro.stock_urgency.low_stock_threshold}
              onChange={(e) =>
                setCro((prev) => ({
                  ...prev,
                  stock_urgency: {
                    ...prev.stock_urgency,
                    low_stock_threshold: Number(e.target.value),
                  },
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-900"
            />
            <span className="text-[10px] text-slate-400 mt-1 block">
              Activates when inventory falls at or below this amount.
            </span>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
              Text Template (uses <code className="text-emerald-700">{`{count}`}</code>)
            </label>
            <input
              type="text"
              value={cro.stock_urgency.text_template}
              onChange={(e) =>
                setCro((prev) => ({
                  ...prev,
                  stock_urgency: { ...prev.stock_urgency, text_template: e.target.value },
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs text-slate-900"
            />
          </div>

          <div className="pt-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={cro.stock_urgency.show_progress_bar}
                onChange={(e) =>
                  setCro((prev) => ({
                    ...prev,
                    stock_urgency: {
                      ...prev.stock_urgency,
                      show_progress_bar: e.target.checked,
                    },
                  }))
                }
                className="h-4 w-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500 cursor-pointer"
              />
              <span className="text-xs font-semibold text-slate-800">
                Show animated scarcity progress bar beneath stock badge
              </span>
            </label>
          </div>
        </div>
      </div>

      {/* ── 3. Exit Intent Popup ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-amber-500" />
              <h3 className="text-sm font-bold text-slate-900">Exit-Intent Discount Modal</h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Triggers when user moves cursor towards the browser back or close button.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowPreviewModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer shadow-2xs"
            >
              <Eye className="h-3.5 w-3.5 text-emerald-600" />
              <span>Preview Modal</span>
            </button>

            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={cro.exit_intent_popup.enabled}
                onChange={(e) =>
                  setCro((prev) => ({
                    ...prev,
                    exit_intent_popup: {
                      ...prev.exit_intent_popup,
                      enabled: e.target.checked,
                    },
                  }))
                }
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Modal Headline
            </label>
            <input
              type="text"
              value={cro.exit_intent_popup.title}
              onChange={(e) =>
                setCro((prev) => ({
                  ...prev,
                  exit_intent_popup: { ...prev.exit_intent_popup, title: e.target.value },
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Coupon Code to Reveal
            </label>
            <input
              type="text"
              value={cro.exit_intent_popup.coupon_code}
              onChange={(e) =>
                setCro((prev) => ({
                  ...prev,
                  exit_intent_popup: {
                    ...prev.exit_intent_popup,
                    coupon_code: e.target.value.toUpperCase(),
                  },
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-mono font-bold text-emerald-700 bg-emerald-50/50"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Subtitle / Description
            </label>
            <input
              type="text"
              value={cro.exit_intent_popup.subtitle}
              onChange={(e) =>
                setCro((prev) => ({
                  ...prev,
                  exit_intent_popup: { ...prev.exit_intent_popup, subtitle: e.target.value },
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Discount Highlight Badge
            </label>
            <input
              type="text"
              value={cro.exit_intent_popup.discount_text}
              onChange={(e) =>
                setCro((prev) => ({
                  ...prev,
                  exit_intent_popup: {
                    ...prev.exit_intent_popup,
                    discount_text: e.target.value,
                  },
                }))
              }
              placeholder="e.g. 10% OFF"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Button CTA Text
            </label>
            <input
              type="text"
              value={cro.exit_intent_popup.cta_text}
              onChange={(e) =>
                setCro((prev) => ({
                  ...prev,
                  exit_intent_popup: { ...prev.exit_intent_popup, cta_text: e.target.value },
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Button Link
            </label>
            <input
              type="text"
              value={cro.exit_intent_popup.cta_link}
              onChange={(e) =>
                setCro((prev) => ({
                  ...prev,
                  exit_intent_popup: { ...prev.exit_intent_popup, cta_link: e.target.value },
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Trigger Delay (ms)
            </label>
            <input
              type="number"
              step={500}
              min={0}
              value={cro.exit_intent_popup.trigger_delay_ms}
              onChange={(e) =>
                setCro((prev) => ({
                  ...prev,
                  exit_intent_popup: {
                    ...prev.exit_intent_popup,
                    trigger_delay_ms: Number(e.target.value),
                  },
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-900"
            />
          </div>
        </div>

        {/* Modal Image Upload & Frequency Toggles */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Popup Banner Image
            </label>
            <div className="flex items-center gap-3">
              {cro.exit_intent_popup.image_url ? (
                <img
                  src={cro.exit_intent_popup.image_url}
                  alt="Exit intent preview"
                  className="h-12 w-20 rounded-lg object-cover border border-slate-200"
                />
              ) : (
                <div className="flex h-12 w-20 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-slate-400">
                  <ImageIcon className="h-5 w-5" />
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploadingImage}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                {isUploadingImage ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600" />
                ) : (
                  <Upload className="h-3.5 w-3.5 text-emerald-600" />
                )}
                <span>{cro.exit_intent_popup.image_url ? "Change Image" : "Upload Image"}</span>
              </button>

              {cro.exit_intent_popup.image_url && (
                <button
                  type="button"
                  onClick={() =>
                    setCro((prev) => ({
                      ...prev,
                      exit_intent_popup: { ...prev.exit_intent_popup, image_url: "" },
                    }))
                  }
                  className="p-1.5 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                  title="Remove image"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={cro.exit_intent_popup.show_once_per_session}
                onChange={(e) =>
                  setCro((prev) => ({
                    ...prev,
                    exit_intent_popup: {
                      ...prev.exit_intent_popup,
                      show_once_per_session: e.target.checked,
                    },
                  }))
                }
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
              />
              <span className="text-xs font-semibold text-slate-800">
                Show once per user session only
              </span>
            </label>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-600">Cookie Suppression Duration:</span>
              <input
                type="number"
                min={1}
                max={90}
                value={cro.exit_intent_popup.cookie_duration_days}
                onChange={(e) =>
                  setCro((prev) => ({
                    ...prev,
                    exit_intent_popup: {
                      ...prev.exit_intent_popup,
                      cookie_duration_days: Number(e.target.value),
                    },
                  }))
                }
                className="w-16 rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold text-center text-slate-800"
              />
              <span className="text-xs text-slate-500">days</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── 4. Free Shipping Bar ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200/60">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Dynamic Free Shipping Progress Bar</h3>
              <p className="text-xs text-slate-500">
                Visual progress bar motivating shoppers to add more items to reach free delivery.
              </p>
            </div>
          </div>

          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={cro.free_shipping_bar.enabled}
              onChange={(e) =>
                setCro((prev) => ({
                  ...prev,
                  free_shipping_bar: {
                    ...prev.free_shipping_bar,
                    enabled: e.target.checked,
                  },
                }))
              }
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Free Shipping Threshold (₹)
            </label>
            <input
              type="number"
              min={0}
              value={cro.free_shipping_bar.threshold}
              onChange={(e) =>
                setCro((prev) => ({
                  ...prev,
                  free_shipping_bar: {
                    ...prev.free_shipping_bar,
                    threshold: Number(e.target.value),
                  },
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Display Position
            </label>
            <select
              value={cro.free_shipping_bar.position}
              onChange={(e) =>
                setCro((prev) => ({
                  ...prev,
                  free_shipping_bar: {
                    ...prev.free_shipping_bar,
                    position: e.target.value as any,
                  },
                }))
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
            >
              <option value="cart">Cart Drawer &amp; Checkout Only</option>
              <option value="top">Global Header Announcement Bar</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Custom Bar Color (Optional)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={cro.free_shipping_bar.bar_color || "#00b67a"}
                onChange={(e) =>
                  setCro((prev) => ({
                    ...prev,
                    free_shipping_bar: {
                      ...prev.free_shipping_bar,
                      bar_color: e.target.value,
                    },
                  }))
                }
                className="h-9 w-10 cursor-pointer rounded-lg border border-slate-200 bg-transparent p-1"
              />
              <input
                type="text"
                placeholder="#00b67a"
                value={cro.free_shipping_bar.bar_color}
                onChange={(e) =>
                  setCro((prev) => ({
                    ...prev,
                    free_shipping_bar: {
                      ...prev.free_shipping_bar,
                      bar_color: e.target.value,
                    },
                  }))
                }
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono text-slate-800"
              />
            </div>
          </div>

          <div className="sm:col-span-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                Below Threshold Text (uses <code className="text-emerald-700">{`{remaining}`}</code>)
              </label>
              <input
                type="text"
                value={cro.free_shipping_bar.below_text}
                onChange={(e) =>
                  setCro((prev) => ({
                    ...prev,
                    free_shipping_bar: {
                      ...prev.free_shipping_bar,
                      below_text: e.target.value,
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                Threshold Reached Text
              </label>
              <input
                type="text"
                value={cro.free_shipping_bar.above_text}
                onChange={(e) =>
                  setCro((prev) => ({
                    ...prev,
                    free_shipping_bar: {
                      ...prev.free_shipping_bar,
                      above_text: e.target.value,
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── 5. Social Proof Toast Popups ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Recent Purchase Social Proof Toasts</h3>
            <p className="text-xs text-slate-500">
              Discreet floating toasts in the corner showing real or curated customer orders.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={addToastMessage}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 text-emerald-600" />
              <span>Add Notification</span>
            </button>

            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={cro.social_proof_toast.enabled}
                onChange={(e) =>
                  setCro((prev) => ({
                    ...prev,
                    social_proof_toast: {
                      ...prev.social_proof_toast,
                      enabled: e.target.checked,
                    },
                  }))
                }
                className="sr-only peer"
              />
              <div className="w-10 h-5 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pb-2 border-b border-slate-100">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
              Interval Between Toasts (ms)
            </label>
            <input
              type="number"
              step={1000}
              min={2000}
              value={cro.social_proof_toast.interval_ms}
              onChange={(e) =>
                setCro((prev) => ({
                  ...prev,
                  social_proof_toast: {
                    ...prev.social_proof_toast,
                    interval_ms: Number(e.target.value),
                  },
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-800"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
              Toast Display Duration (ms)
            </label>
            <input
              type="number"
              step={500}
              min={2000}
              value={cro.social_proof_toast.display_duration_ms}
              onChange={(e) =>
                setCro((prev) => ({
                  ...prev,
                  social_proof_toast: {
                    ...prev.social_proof_toast,
                    display_duration_ms: Number(e.target.value),
                  },
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-800"
            />
          </div>

          <div className="flex items-center pt-5">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={cro.social_proof_toast.randomize}
                onChange={(e) =>
                  setCro((prev) => ({
                    ...prev,
                    social_proof_toast: {
                      ...prev.social_proof_toast,
                      randomize: e.target.checked,
                    },
                  }))
                }
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
              />
              <span className="text-xs font-semibold text-slate-800">
                Randomize toast display sequence
              </span>
            </label>
          </div>
        </div>

        {/* Message Items List */}
        <div className="space-y-2.5">
          {cro.social_proof_toast.messages.map((msg, i) => (
            <div
              key={i}
              className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 sm:grid-cols-12 sm:items-center"
            >
              <div className="sm:col-span-5">
                <input
                  type="text"
                  placeholder="e.g. Ramesh from Pune purchased"
                  value={msg.text}
                  onChange={(e) => {
                    const updated = [...cro.social_proof_toast.messages];
                    updated[i] = { ...updated[i], text: e.target.value };
                    setCro((prev) => ({
                      ...prev,
                      social_proof_toast: { ...prev.social_proof_toast, messages: updated },
                    }));
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                />
              </div>

              <div className="sm:col-span-4">
                <input
                  type="text"
                  placeholder="Product name"
                  value={msg.product_name}
                  onChange={(e) => {
                    const updated = [...cro.social_proof_toast.messages];
                    updated[i] = { ...updated[i], product_name: e.target.value };
                    setCro((prev) => ({
                      ...prev,
                      social_proof_toast: { ...prev.social_proof_toast, messages: updated },
                    }));
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                />
              </div>

              <div className="sm:col-span-2">
                <input
                  type="text"
                  placeholder="e.g. 5m ago"
                  value={msg.time_ago}
                  onChange={(e) => {
                    const updated = [...cro.social_proof_toast.messages];
                    updated[i] = { ...updated[i], time_ago: e.target.value };
                    setCro((prev) => ({
                      ...prev,
                      social_proof_toast: { ...prev.social_proof_toast, messages: updated },
                    }));
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-600"
                />
              </div>

              <div className="flex justify-end sm:col-span-1">
                <button
                  type="button"
                  onClick={() => removeToastMessage(i)}
                  className="p-1 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── 6. Trust Badges & WhatsApp Float (2 cols) ── */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        {/* Trust Badges */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
              <h3 className="text-sm font-bold text-slate-900">Trust &amp; Security Badges</h3>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={addTrustBadge}
                className="p-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                title="Add badge"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>

              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={cro.trust_badges.enabled}
                  onChange={(e) =>
                    setCro((prev) => ({
                      ...prev,
                      trust_badges: { ...prev.trust_badges, enabled: e.target.checked },
                    }))
                  }
                  className="sr-only peer"
                />
                <div className="w-10 h-5 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
              Badge Placement
            </label>
            <select
              value={cro.trust_badges.position || "both"}
              onChange={(e) =>
                setCro((prev) => ({
                  ...prev,
                  trust_badges: { ...prev.trust_badges, position: e.target.value as any },
                }))
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800"
            >
              <option value="both">Both Below Add to Cart &amp; Product Footer</option>
              <option value="below_atc">Directly Below Add to Cart Button</option>
              <option value="product_footer">Product Footer / Guarantee Block</option>
            </select>
          </div>

          <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
            {cro.trust_badges.items.map((badge, i) => (
              <div
                key={i}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2 text-xs"
              >
                <input
                  type="text"
                  placeholder="icon (shield-check, truck, etc.)"
                  value={badge.icon}
                  onChange={(e) => {
                    const updated = [...cro.trust_badges.items];
                    updated[i] = { ...updated[i], icon: e.target.value };
                    setCro((prev) => ({
                      ...prev,
                      trust_badges: { ...prev.trust_badges, items: updated },
                    }));
                  }}
                  className="w-24 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-mono text-slate-700"
                />

                <input
                  type="text"
                  placeholder="Title"
                  value={badge.title}
                  onChange={(e) => {
                    const updated = [...cro.trust_badges.items];
                    updated[i] = { ...updated[i], title: e.target.value };
                    setCro((prev) => ({
                      ...prev,
                      trust_badges: { ...prev.trust_badges, items: updated },
                    }));
                  }}
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-800"
                />

                <input
                  type="text"
                  placeholder="Subtitle"
                  value={badge.subtitle}
                  onChange={(e) => {
                    const updated = [...cro.trust_badges.items];
                    updated[i] = { ...updated[i], subtitle: e.target.value };
                    setCro((prev) => ({
                      ...prev,
                      trust_badges: { ...prev.trust_badges, items: updated },
                    }));
                  }}
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-600"
                />

                <button
                  type="button"
                  onClick={() => removeTrustBadge(i)}
                  className="p-1 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* WhatsApp Floating Chat Widget */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <MessageCircle className="h-5 w-5 text-emerald-600" />
              <h3 className="text-sm font-bold text-slate-900">WhatsApp Floating Button</h3>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={cro.whatsapp_float.enabled}
                onChange={(e) =>
                  setCro((prev) => ({
                    ...prev,
                    whatsapp_float: { ...prev.whatsapp_float, enabled: e.target.checked },
                  }))
                }
                className="sr-only peer"
              />
              <div className="w-10 h-5 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                Position
              </label>
              <select
                value={cro.whatsapp_float.position}
                onChange={(e) =>
                  setCro((prev) => ({
                    ...prev,
                    whatsapp_float: {
                      ...prev.whatsapp_float,
                      position: e.target.value as any,
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800"
              >
                <option value="bottom-right">Bottom Right Corner</option>
                <option value="bottom-left">Bottom Left Corner</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                Button Size
              </label>
              <select
                value={cro.whatsapp_float.size}
                onChange={(e) =>
                  setCro((prev) => ({
                    ...prev,
                    whatsapp_float: {
                      ...prev.whatsapp_float,
                      size: e.target.value as any,
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800"
              >
                <option value="sm">Small (48px)</option>
                <option value="md">Medium (56px)</option>
                <option value="lg">Large (64px)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
              Tooltip / Hover Message
            </label>
            <input
              type="text"
              value={cro.whatsapp_float.tooltip_text}
              onChange={(e) =>
                setCro((prev) => ({
                  ...prev,
                  whatsapp_float: { ...prev.whatsapp_float, tooltip_text: e.target.value },
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs text-slate-900"
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={cro.whatsapp_float.pulse_animation}
                onChange={(e) =>
                  setCro((prev) => ({
                    ...prev,
                    whatsapp_float: {
                      ...prev.whatsapp_float,
                      pulse_animation: e.target.checked,
                    },
                  }))
                }
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
              />
              <span className="text-xs font-semibold text-slate-800">
                Continuous Pulse Animation
              </span>
            </label>

            <div className="flex items-center gap-1.5">
              <span className="text-xs text-slate-500">Show after scroll:</span>
              <input
                type="number"
                min={0}
                max={100}
                value={cro.whatsapp_float.show_after_scroll_percent}
                onChange={(e) =>
                  setCro((prev) => ({
                    ...prev,
                    whatsapp_float: {
                      ...prev.whatsapp_float,
                      show_after_scroll_percent: Number(e.target.value),
                    },
                  }))
                }
                className="w-14 rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold text-center text-slate-800"
              />
              <span className="text-xs text-slate-500">%</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── 7. Default Product Page Highlights (Fallback) ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-200/60">
              <ListChecks className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Default Product Highlights (PDP Fallback)
              </h3>
              <p className="text-xs text-slate-500">
                Optional store-wide benefit bullets shown below the price box on products that do not define custom highlights in Products → Edit.
              </p>
            </div>
          </div>

          <label className="relative inline-flex items-center cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={Boolean(cro.product_highlights?.enabled)}
              onChange={(e) =>
                setCro((prev) => ({
                  ...prev,
                  product_highlights: {
                    enabled: e.target.checked,
                    items: prev.product_highlights?.items || [],
                  },
                }))
              }
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
          </label>
        </div>

        <ProductHighlightsEditor
          highlights={cro.product_highlights?.items || []}
          onChange={(items) =>
            setCro((prev) => ({
              ...prev,
              product_highlights: {
                enabled: Boolean(prev.product_highlights?.enabled),
                items,
              },
            }))
          }
          emptyMessage="No store-wide default product highlights configured. Products with no custom highlights will not display benefit bullets unless you add defaults here and enable the toggle."
          helperText="Per-product highlights configured in Admin → Products → Edit Product always take priority over these store-wide defaults."
        />
      </div>

      {/* Admin Live Modal Preview */}
      {showPreviewModal && (
        <ExitIntentPopup
          forceShow={true}
          onClose={() => setShowPreviewModal(false)}
        />
      )}
    </div>
  );
}

export default CROTab;

