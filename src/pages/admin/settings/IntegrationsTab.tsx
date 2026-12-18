import React, { useState, useEffect, useRef, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useUpdateStoreSetting } from "@/hooks/useAdminSettings";
import type { IntegrationsConfig } from "@/types/storeSettings";
import { DEFAULT_INTEGRATIONS_CONFIG } from "@/config/defaultStoreSettings";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  Plug,
  Save,
  Loader2,
  Eye,
  EyeOff,
  AlertTriangle,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  Code2,
  Webhook,
  ExternalLink,
  ShieldAlert,
  Activity,
  Layers,
  Sparkles,
} from "lucide-react";

export function IntegrationsTab() {
  const { data: dbIntegrations, isLoading } =
    useStoreSettings<IntegrationsConfig>("integrations");
  const updateSettingMutation = useUpdateStoreSetting("integrations");

  const [integrations, setIntegrations] = useState<IntegrationsConfig>(() => ({
    ...DEFAULT_INTEGRATIONS_CONFIG,
    ...(dbIntegrations || {}),
    google_analytics: {
      ...DEFAULT_INTEGRATIONS_CONFIG.google_analytics,
      ...(dbIntegrations?.google_analytics || {}),
    },
    google_search_console: {
      ...DEFAULT_INTEGRATIONS_CONFIG.google_search_console,
      ...(dbIntegrations?.google_search_console || {}),
    },
    google_tag_manager: {
      ...DEFAULT_INTEGRATIONS_CONFIG.google_tag_manager,
      ...(dbIntegrations?.google_tag_manager || {}),
    },
    meta_pixel: {
      ...DEFAULT_INTEGRATIONS_CONFIG.meta_pixel,
      ...(dbIntegrations?.meta_pixel || {}),
    },
    razorpay: {
      ...DEFAULT_INTEGRATIONS_CONFIG.razorpay,
      ...(dbIntegrations?.razorpay || {}),
    },
    shiprocket: {
      ...DEFAULT_INTEGRATIONS_CONFIG.shiprocket,
      ...(dbIntegrations?.shiprocket || {}),
    },
    custom_scripts: {
      ...DEFAULT_INTEGRATIONS_CONFIG.custom_scripts,
      ...(dbIntegrations?.custom_scripts || {}),
    },
    webhooks: Array.isArray(dbIntegrations?.webhooks)
      ? dbIntegrations.webhooks
      : DEFAULT_INTEGRATIONS_CONFIG.webhooks,
  }));

  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});
  const [secretStatus, setSecretStatus] = useState<
    Record<string, { isSet: boolean; masked: string }>
  >({});
  const [isSaving, setIsSaving] = useState(false);
  const prevSerializedRef = useRef<string | null>(null);

  const fetchSecretStatus = useCallback(async () => {
    try {
      const { data, error } = await supabase.functions.invoke("manage-integration-secrets", {
        body: { action: "get_status" },
      });
      if (!error && data?.success && data?.status) {
        setSecretStatus(data.status);
      }
    } catch {
      // ignore status lookup failure
    }
  }, []);

  useEffect(() => {
    fetchSecretStatus();
  }, [fetchSecretStatus]);

  useEffect(() => {
    if (dbIntegrations) {
      const serialized = JSON.stringify(dbIntegrations);
      if (prevSerializedRef.current !== serialized) {
        prevSerializedRef.current = serialized;
        setIntegrations({
          ...DEFAULT_INTEGRATIONS_CONFIG,
          ...dbIntegrations,
          google_analytics: {
            ...DEFAULT_INTEGRATIONS_CONFIG.google_analytics,
            ...(dbIntegrations.google_analytics || {}),
          },
          google_search_console: {
            ...DEFAULT_INTEGRATIONS_CONFIG.google_search_console,
            ...(dbIntegrations.google_search_console || {}),
          },
          google_tag_manager: {
            ...DEFAULT_INTEGRATIONS_CONFIG.google_tag_manager,
            ...(dbIntegrations.google_tag_manager || {}),
          },
          meta_pixel: {
            ...DEFAULT_INTEGRATIONS_CONFIG.meta_pixel,
            ...(dbIntegrations.meta_pixel || {}),
          },
          razorpay: {
            ...DEFAULT_INTEGRATIONS_CONFIG.razorpay,
            ...(dbIntegrations.razorpay || {}),
          },
          shiprocket: {
            ...DEFAULT_INTEGRATIONS_CONFIG.shiprocket,
            ...(dbIntegrations.shiprocket || {}),
          },
          custom_scripts: {
            ...DEFAULT_INTEGRATIONS_CONFIG.custom_scripts,
            ...(dbIntegrations.custom_scripts || {}),
          },
          webhooks: Array.isArray(dbIntegrations.webhooks)
            ? dbIntegrations.webhooks
            : DEFAULT_INTEGRATIONS_CONFIG.webhooks,
        });
      }
    }
  }, [dbIntegrations]);

  const toggleSecret = (key: string) => {
    setShowSecrets((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Save any entered integration secrets into server-only vault
      const secretsToSave: Record<string, string> = {};
      if (integrations.razorpay.key_secret_ref?.trim()) {
        secretsToSave.razorpay_key_secret = integrations.razorpay.key_secret_ref.trim();
      }
      if (integrations.razorpay.webhook_secret_ref?.trim()) {
        secretsToSave.razorpay_webhook_secret = integrations.razorpay.webhook_secret_ref.trim();
      }
      if (integrations.shiprocket.password_ref?.trim()) {
        secretsToSave.shiprocket_password = integrations.shiprocket.password_ref.trim();
      }

      if (Object.keys(secretsToSave).length > 0) {
        const { data: secData, error: secErr } = await supabase.functions.invoke(
          "manage-integration-secrets",
          { body: { action: "save_secrets", secrets: secretsToSave } }
        );
        if (secErr || !secData?.success) {
          throw new Error(secData?.error || secErr?.message || "Failed to store integration secrets.");
        }
        await fetchSecretStatus();
      }

      // Persist only non-secret configuration in store_settings
      const sanitizedConfig: IntegrationsConfig = {
        ...integrations,
        razorpay: {
          ...integrations.razorpay,
          key_secret_ref: "",
          webhook_secret_ref: "",
        },
        shiprocket: {
          ...integrations.shiprocket,
          password_ref: "",
        },
      };
      await updateSettingMutation.mutateAsync(sanitizedConfig);
      setIntegrations(sanitizedConfig);
      toast.success("Integrations & API settings saved successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to save integrations");
    } finally {
      setIsSaving(false);
    }
  };

  const addWebhook = () => {
    const randomBytes = new Uint8Array(16);
    crypto.getRandomValues(randomBytes);
    const hexToken = Array.from(randomBytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    setIntegrations((prev) => ({
      ...prev,
      webhooks: [
        ...prev.webhooks,
        {
          event: "order.created",
          url: "https://",
          secret: `whsec_${hexToken}`,
          enabled: true,
        },
      ],
    }));
  };

  const removeWebhook = (index: number) => {
    setIntegrations((prev) => ({
      ...prev,
      webhooks: prev.webhooks.filter((_, i) => i !== index),
    }));
  };

  const updateWebhook = (
    index: number,
    field: "event" | "url" | "secret" | "enabled",
    value: any
  ) => {
    setIntegrations((prev) => {
      const updated = [...prev.webhooks];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, webhooks: updated };
    });
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[300px] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        <p className="text-xs text-slate-500 font-medium">Loading integrations settings...</p>
      </div>
    );
  }

  const ga4Connected =
    integrations.google_analytics.enabled &&
    Boolean(integrations.google_analytics.measurement_id.trim());

  const gscConnected =
    integrations.google_search_console.enabled &&
    Boolean(integrations.google_search_console.verification_token.trim());

  const gtmConnected =
    integrations.google_tag_manager.enabled &&
    Boolean(integrations.google_tag_manager.container_id.trim());

  const metaPixelConnected =
    integrations.meta_pixel.enabled &&
    Boolean(integrations.meta_pixel.pixel_id.trim());

  return (
    <div className="space-y-6">
      {/* ── Tab Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-base font-bold font-heading text-slate-900 flex items-center gap-2">
            <Plug className="h-5 w-5 text-emerald-600" />
            Integrations & Third-Party APIs
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure analytics tracking, search engines, payment gateways, shipping couriers, and webhooks.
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
              <span>Save Integrations</span>
            </>
          )}
        </button>
      </div>

      {/* ── 1. Google Analytics 4 (GA4) ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 border border-amber-200/60">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900">Google Analytics 4 (GA4)</h3>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold",
                    ga4Connected
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-slate-100 text-slate-600"
                  )}
                >
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      ga4Connected ? "bg-emerald-500 animate-pulse" : "bg-slate-400"
                    )}
                  />
                  {ga4Connected ? "Active & Tracking" : "Not Connected"}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Stream real-time traffic, page views, and enhanced ecommerce conversion telemetry.
              </p>
            </div>
          </div>

          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={integrations.google_analytics.enabled}
              onChange={(e) =>
                setIntegrations((prev) => ({
                  ...prev,
                  google_analytics: {
                    ...prev.google_analytics,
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
              Measurement ID
            </label>
            <input
              type="text"
              placeholder="G-XXXXXXXXXX"
              value={integrations.google_analytics.measurement_id}
              onChange={(e) =>
                setIntegrations((prev) => ({
                  ...prev,
                  google_analytics: {
                    ...prev.google_analytics,
                    measurement_id: e.target.value.trim(),
                  },
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-mono font-semibold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
            <span className="text-[10px] text-slate-400 mt-1 block">
              Found under GA4 Property Settings &gt; Data Streams &gt; Measurement ID.
            </span>
          </div>

          <div className="space-y-2.5 pt-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={integrations.google_analytics.send_page_views}
                onChange={(e) =>
                  setIntegrations((prev) => ({
                    ...prev,
                    google_analytics: {
                      ...prev.google_analytics,
                      send_page_views: e.target.checked,
                    },
                  }))
                }
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
              />
              <span className="text-xs font-semibold text-slate-800">
                Automatically track SPA page views on route changes
              </span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={integrations.google_analytics.ecommerce_tracking}
                onChange={(e) =>
                  setIntegrations((prev) => ({
                    ...prev,
                    google_analytics: {
                      ...prev.google_analytics,
                      ecommerce_tracking: e.target.checked,
                    },
                  }))
                }
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
              />
              <span className="text-xs font-semibold text-slate-800">
                Send Enhanced Ecommerce events (view_item, add_to_cart, purchase)
              </span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={integrations.google_analytics.debug_mode}
                onChange={(e) =>
                  setIntegrations((prev) => ({
                    ...prev,
                    google_analytics: {
                      ...prev.google_analytics,
                      debug_mode: e.target.checked,
                    },
                  }))
                }
                className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
              />
              <span className="text-xs font-semibold text-amber-800">
                Enable GA4 DebugView mode (logs events in browser console)
              </span>
            </label>
          </div>
        </div>
      </div>

      {/* ── 2. Google Search Console & Google Tag Manager ── */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        {/* Google Search Console */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900">Google Search Console</h3>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold",
                    gscConnected
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-slate-100 text-slate-600"
                  )}
                >
                  {gscConnected ? "Verified" : "Unverified"}
                </span>
              </div>
              <p className="text-xs text-slate-500">Site ownership HTML verification tag.</p>
            </div>

            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={integrations.google_search_console.enabled}
                onChange={(e) =>
                  setIntegrations((prev) => ({
                    ...prev,
                    google_search_console: {
                      ...prev.google_search_console,
                      enabled: e.target.checked,
                    },
                  }))
                }
                className="sr-only peer"
              />
              <div className="w-10 h-5 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
            </label>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Verification Token / Content Key
            </label>
            <input
              type="text"
              placeholder="e.g. google-site-verification=abc123xyz..."
              value={integrations.google_search_console.verification_token}
              onChange={(e) =>
                setIntegrations((prev) => ({
                  ...prev,
                  google_search_console: {
                    ...prev.google_search_console,
                    verification_token: e.target.value.trim(),
                  },
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-mono text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
            <span className="text-[10px] text-slate-400 mt-1 block">
              Injected into &lt;meta name="google-site-verification" content="..."&gt;
            </span>
          </div>
        </div>

        {/* Google Tag Manager */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900">Google Tag Manager (GTM)</h3>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold",
                    gtmConnected
                      ? "bg-blue-100 text-blue-800"
                      : "bg-slate-100 text-slate-600"
                  )}
                >
                  {gtmConnected ? "Installed" : "Disabled"}
                </span>
              </div>
              <p className="text-xs text-slate-500">Universal tag management container script.</p>
            </div>

            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={integrations.google_tag_manager.enabled}
                onChange={(e) =>
                  setIntegrations((prev) => ({
                    ...prev,
                    google_tag_manager: {
                      ...prev.google_tag_manager,
                      enabled: e.target.checked,
                    },
                  }))
                }
                className="sr-only peer"
              />
              <div className="w-10 h-5 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
            </label>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              GTM Container ID
            </label>
            <input
              type="text"
              placeholder="GTM-XXXXXXX"
              value={integrations.google_tag_manager.container_id}
              onChange={(e) =>
                setIntegrations((prev) => ({
                  ...prev,
                  google_tag_manager: {
                    ...prev.google_tag_manager,
                    container_id: e.target.value.trim(),
                  },
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-mono text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
            <span className="text-[10px] text-slate-400 mt-1 block">
              Injected immediately at high priority in &lt;head&gt; and &lt;noscript&gt; body.
            </span>
          </div>
        </div>
      </div>

      {/* ── 3. Meta Pixel (Facebook Ads) ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-200/60">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900">Meta Pixel (Facebook Ads & CAPI)</h3>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold",
                    metaPixelConnected
                      ? "bg-blue-100 text-blue-800"
                      : "bg-slate-100 text-slate-600"
                  )}
                >
                  {metaPixelConnected ? "Pixel Active" : "Inactive"}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Track ad attribution, PageView, ViewContent, InitiateCheckout, and Purchase events.
              </p>
            </div>
          </div>

          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={integrations.meta_pixel.enabled}
              onChange={(e) =>
                setIntegrations((prev) => ({
                  ...prev,
                  meta_pixel: {
                    ...prev.meta_pixel,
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
              Pixel Dataset ID
            </label>
            <input
              type="text"
              placeholder="123456789012345"
              value={integrations.meta_pixel.pixel_id}
              onChange={(e) =>
                setIntegrations((prev) => ({
                  ...prev,
                  meta_pixel: {
                    ...prev.meta_pixel,
                    pixel_id: e.target.value.trim(),
                  },
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-mono font-semibold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>

          <div className="space-y-2.5 pt-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={integrations.meta_pixel.track_page_views}
                onChange={(e) =>
                  setIntegrations((prev) => ({
                    ...prev,
                    meta_pixel: {
                      ...prev.meta_pixel,
                      track_page_views: e.target.checked,
                    },
                  }))
                }
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
              />
              <span className="text-xs font-semibold text-slate-800">
                Fire `fbq('track', 'PageView')` on every page
              </span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={integrations.meta_pixel.ecommerce_tracking}
                onChange={(e) =>
                  setIntegrations((prev) => ({
                    ...prev,
                    meta_pixel: {
                      ...prev.meta_pixel,
                      ecommerce_tracking: e.target.checked,
                    },
                  }))
                }
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
              />
              <span className="text-xs font-semibold text-slate-800">
                Track full funnel: ViewContent, AddToCart, InitiateCheckout &amp; Purchase
              </span>
            </label>
          </div>
        </div>
      </div>

      {/* ── 4. Razorpay Payment Gateway ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900">Razorpay Payment Gateway</h3>
              {integrations.razorpay.test_mode && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                  Sandbox Test Mode
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              Accept UPI, Cards, Netbanking, Cred, and PayLater across India.
            </p>
          </div>

          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={integrations.razorpay.enabled}
              onChange={(e) =>
                setIntegrations((prev) => ({
                  ...prev,
                  razorpay: {
                    ...prev.razorpay,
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
              Razorpay Key ID
            </label>
            <input
              type="text"
              placeholder="rzp_live_xxxxxxxxxxxxxx"
              value={integrations.razorpay.key_id}
              onChange={(e) =>
                setIntegrations((prev) => ({
                  ...prev,
                  razorpay: {
                    ...prev.razorpay,
                    key_id: e.target.value.trim(),
                  },
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-mono font-semibold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Razorpay Key Secret
            </label>
            <div className="relative">
              <input
                type={showSecrets["rzp_secret"] ? "text" : "password"}
                placeholder={
                  secretStatus.razorpay_key_secret?.isSet
                    ? `Configured (${secretStatus.razorpay_key_secret.masked}) — enter new key to rotate`
                    : "Enter Razorpay Key Secret"
                }
                value={integrations.razorpay.key_secret_ref || ""}
                onChange={(e) =>
                  setIntegrations((prev) => ({
                    ...prev,
                    razorpay: {
                      ...prev.razorpay,
                      key_secret_ref: e.target.value.trim(),
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 pr-10 text-xs font-mono text-slate-900 focus:border-emerald-500 focus:outline-hidden"
              />
              <button
                type="button"
                onClick={() => toggleSecret("rzp_secret")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showSecrets["rzp_secret"] ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-1 border-t border-slate-100">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Razorpay Webhook Secret
            </label>
            <div className="relative">
              <input
                type={showSecrets["rzp_webhook"] ? "text" : "password"}
                placeholder={
                  secretStatus.razorpay_webhook_secret?.isSet
                    ? `Configured (${secretStatus.razorpay_webhook_secret.masked}) — enter new secret to rotate`
                    : "whsec_xxxxxxxxxxxxxxxx"
                }
                value={integrations.razorpay.webhook_secret_ref || ""}
                onChange={(e) =>
                  setIntegrations((prev) => ({
                    ...prev,
                    razorpay: {
                      ...prev.razorpay,
                      webhook_secret_ref: e.target.value.trim(),
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 pr-10 text-xs font-mono text-slate-900 focus:border-emerald-500 focus:outline-hidden"
              />
              <button
                type="button"
                onClick={() => toggleSecret("rzp_webhook")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showSecrets["rzp_webhook"] ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Live Webhook Endpoint URL
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                readOnly
                value="https://cfzyqrnbvyinqeqfnjab.supabase.co/functions/v1/handle-payment-webhook"
                className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-mono text-slate-700"
              />
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(
                    "https://cfzyqrnbvyinqeqfnjab.supabase.co/functions/v1/handle-payment-webhook"
                  );
                  toast.success("Webhook URL copied to clipboard!");
                }}
                className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800 transition cursor-pointer shrink-0"
              >
                Copy
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 pt-1 border-t border-slate-100">
          <input
            type="checkbox"
            id="rzp_test_mode_toggle"
            checked={integrations.razorpay.test_mode}
            onChange={(e) =>
              setIntegrations((prev) => ({
                ...prev,
                razorpay: {
                  ...prev.razorpay,
                  test_mode: e.target.checked,
                },
              }))
            }
            className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
          />
          <label
            htmlFor="rzp_test_mode_toggle"
            className="text-xs font-bold text-amber-800 cursor-pointer"
          >
            Enable Test Mode (Transactions will use Razorpay test sandbox without real debits)
          </label>
        </div>
      </div>

      {/* ── 5. Shiprocket Logistics ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Shiprocket Logistics Integration</h3>
            <p className="text-xs text-slate-500">
              Automated courier assignment, live rates, AWB generation, and tracking.
            </p>
          </div>

          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={integrations.shiprocket.enabled}
              onChange={(e) =>
                setIntegrations((prev) => ({
                  ...prev,
                  shiprocket: {
                    ...prev.shiprocket,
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
              Shiprocket Email
            </label>
            <input
              type="email"
              placeholder="logistics@netrava.in"
              value={integrations.shiprocket.email}
              onChange={(e) =>
                setIntegrations((prev) => ({
                  ...prev,
                  shiprocket: {
                    ...prev.shiprocket,
                    email: e.target.value.trim(),
                  },
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Shiprocket Password
            </label>
            <div className="relative">
              <input
                type={showSecrets["shiprocket_password"] ? "text" : "password"}
                placeholder={
                  secretStatus.shiprocket_password?.isSet
                    ? `Configured (${secretStatus.shiprocket_password.masked}) — enter new password to rotate`
                    : "••••••••••••"
                }
                value={integrations.shiprocket.password_ref || ""}
                onChange={(e) =>
                  setIntegrations((prev) => ({
                    ...prev,
                    shiprocket: {
                      ...prev.shiprocket,
                      password_ref: e.target.value,
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 pr-10 text-xs font-mono text-slate-900 focus:border-emerald-500 focus:outline-hidden"
              />
              <button
                type="button"
                onClick={() => toggleSecret("shiprocket_password")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showSecrets["shiprocket_password"] ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Channel ID
            </label>
            <input
              type="text"
              placeholder="e.g. 123456"
              value={integrations.shiprocket.channel_id}
              onChange={(e) =>
                setIntegrations((prev) => ({
                  ...prev,
                  shiprocket: {
                    ...prev.shiprocket,
                    channel_id: e.target.value.trim(),
                  },
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-mono text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>
        </div>
      </div>

      {/* ── 6. Custom Scripts (Head, Body Start, Body End) ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <Code2 className="h-5 w-5 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">Custom Code &amp; Header Scripts</h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Inject custom CSS, chat widgets, heatmaps (Hotjar/Clarity), or partner conversion pixels.
            </p>
          </div>
        </div>

        {/* Security Alert */}
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-900">
          <ShieldAlert className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-bold block">Security &amp; XSS Warning</span>
            <p className="text-[11px] text-amber-800 leading-relaxed">
              Scripts entered here execute directly in your customer's browser. Avoid pasting untrusted or unverified code snippets to safeguard customer credentials, payment flows, and site performance.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {/* Head Scripts */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800">
                1. Head Scripts (&lt;head&gt; ... &lt;/head&gt;)
              </label>
              <span className="text-[11px] font-mono text-slate-400">
                {integrations.custom_scripts.head_scripts.length} characters
              </span>
            </div>
            <textarea
              rows={4}
              placeholder="<!-- Injected before </head> -->&#10;<script>/* custom script */</script>"
              value={integrations.custom_scripts.head_scripts}
              onChange={(e) =>
                setIntegrations((prev) => ({
                  ...prev,
                  custom_scripts: {
                    ...prev.custom_scripts,
                    head_scripts: e.target.value,
                  },
                }))
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-900 px-3.5 py-2.5 font-mono text-xs text-emerald-400 placeholder-slate-500 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              spellCheck={false}
            />
          </div>

          {/* Body Start Scripts */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800">
                2. Body Start Scripts (Immediately after opening &lt;body&gt;)
              </label>
              <span className="text-[11px] font-mono text-slate-400">
                {integrations.custom_scripts.body_start_scripts.length} characters
              </span>
            </div>
            <textarea
              rows={3}
              placeholder="<!-- Injected right after <body> -->&#10;<noscript><iframe src='...'></iframe></noscript>"
              value={integrations.custom_scripts.body_start_scripts}
              onChange={(e) =>
                setIntegrations((prev) => ({
                  ...prev,
                  custom_scripts: {
                    ...prev.custom_scripts,
                    body_start_scripts: e.target.value,
                  },
                }))
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-900 px-3.5 py-2.5 font-mono text-xs text-emerald-400 placeholder-slate-500 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              spellCheck={false}
            />
          </div>

          {/* Body End Scripts */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800">
                3. Body End Scripts (Before closing &lt;/body&gt;)
              </label>
              <span className="text-[11px] font-mono text-slate-400">
                {integrations.custom_scripts.body_end_scripts.length} characters
              </span>
            </div>
            <textarea
              rows={4}
              placeholder="<!-- Injected right before </body> -->&#10;<script>/* live chat or widget code */</script>"
              value={integrations.custom_scripts.body_end_scripts}
              onChange={(e) =>
                setIntegrations((prev) => ({
                  ...prev,
                  custom_scripts: {
                    ...prev.custom_scripts,
                    body_end_scripts: e.target.value,
                  },
                }))
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-900 px-3.5 py-2.5 font-mono text-xs text-emerald-400 placeholder-slate-500 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
              spellCheck={false}
            />
          </div>
        </div>
      </div>

      {/* ── 7. Webhooks ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <Webhook className="h-5 w-5 text-purple-600" />
              <h3 className="text-sm font-bold text-slate-900">Outbound Webhooks</h3>
            </div>
            <p className="text-xs text-slate-500">
              Notify external services (Zapier, Make, ERP, CRM) on real-time e-commerce triggers.
            </p>
          </div>

          <button
            type="button"
            onClick={addWebhook}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 text-emerald-600" />
            <span>Add Webhook</span>
          </button>
        </div>

        {integrations.webhooks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center">
            <Webhook className="mx-auto h-8 w-8 text-slate-300" />
            <p className="text-xs font-semibold text-slate-600 mt-2">No webhooks configured</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Click "Add Webhook" above to dispatch events to your backend or CRM.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {integrations.webhooks.map((wh, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200/90 bg-slate-50/60 p-3.5 sm:grid-cols-12 sm:items-center hover:border-slate-300 transition"
              >
                {/* Event Selector */}
                <div className="sm:col-span-3">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Event Trigger
                  </label>
                  <select
                    value={wh.event}
                    onChange={(e) => updateWebhook(idx, "event", e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                  >
                    <option value="order.created">order.created</option>
                    <option value="order.paid">order.paid</option>
                    <option value="order.fulfilled">order.fulfilled</option>
                    <option value="order.cancelled">order.cancelled</option>
                    <option value="payment.failed">payment.failed</option>
                    <option value="cart.abandoned">cart.abandoned</option>
                    <option value="*">* (All Events)</option>
                  </select>
                </div>

                {/* Destination URL */}
                <div className="sm:col-span-4">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Target Endpoint URL
                  </label>
                  <input
                    type="url"
                    placeholder="https://api.yourdomain.com/webhook"
                    value={wh.url}
                    onChange={(e) => updateWebhook(idx, "url", e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>

                {/* Secret Key */}
                <div className="sm:col-span-3">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    HMAC Secret
                  </label>
                  <input
                    type="text"
                    value={wh.secret}
                    onChange={(e) => updateWebhook(idx, "secret", e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono text-slate-700 focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>

                {/* Enable Toggle & Delete Button */}
                <div className="flex items-center justify-between sm:col-span-2 sm:justify-end gap-3 pt-1 sm:pt-0">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={wh.enabled}
                      onChange={(e) => updateWebhook(idx, "enabled", e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                    <span className="text-[11px] font-bold text-slate-700">Active</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => removeWebhook(idx)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                    title="Remove webhook"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default IntegrationsTab;

