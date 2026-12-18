import React, { useState, useEffect, useRef, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useUpdateStoreSetting } from "@/hooks/useAdminSettings";
import type { CheckoutConfig, IntegrationsConfig } from "@/types/storeSettings";
import {
  DEFAULT_CHECKOUT_CONFIG,
  DEFAULT_INTEGRATIONS_CONFIG,
} from "@/config/defaultStoreSettings";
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
  Lock,
  Zap,
  Copy,
  Check,
  AlertTriangle,
  Eye,
  EyeOff,
  RefreshCw,
  Clock,
  Layers,
  Smartphone,
  ShieldAlert,
  ArrowRight,
  ExternalLink,
} from "lucide-react";

export function CheckoutPaymentTab() {
  // Store Settings queries
  const { data: dbCheckout, isLoading: isCheckoutLoading } =
    useStoreSettings<CheckoutConfig>("checkout_config");
  const { data: dbIntegrations, isLoading: isIntegrationsLoading } =
    useStoreSettings<IntegrationsConfig>("integrations");

  const updateCheckoutMutation = useUpdateStoreSetting("checkout_config");
  const updateIntegrationsMutation = useUpdateStoreSetting("integrations");

  // Local State: Checkout Config
  const [checkout, setCheckout] = useState<CheckoutConfig>(() => ({
    ...DEFAULT_CHECKOUT_CONFIG,
    ...(dbCheckout || {}),
    security: {
      ...DEFAULT_CHECKOUT_CONFIG.security,
      ...(dbCheckout?.security || {}),
    },
    flows: {
      ...DEFAULT_CHECKOUT_CONFIG.flows,
      ...(dbCheckout?.flows || {}),
    },
    gateways: {
      ...DEFAULT_CHECKOUT_CONFIG.gateways,
      ...(dbCheckout?.gateways || {}),
    },
    success_page: {
      ...DEFAULT_CHECKOUT_CONFIG.success_page,
      ...(dbCheckout?.success_page || {}),
    },
  }));

  // Helper to extract Razorpay config across both schema conventions
  const getRazorpayFromIntegrations = (integrations: any) => {
    if (!integrations) return null;
    return integrations.razorpay || integrations.payment?.razorpay || null;
  };

  // Local State: Integrations Razorpay Config
  const [razorpayConfig, setRazorpayConfig] = useState(() => {
    const fromDb = getRazorpayFromIntegrations(dbIntegrations);
    return {
      enabled: fromDb?.enabled !== undefined ? Boolean(fromDb.enabled) : true,
      key_id: fromDb?.key_id || "",
      key_secret_ref: "",
      webhook_secret_ref: "",
      test_mode: fromDb?.test_mode !== undefined ? Boolean(fromDb.test_mode) : true,
      auto_capture: fromDb?.auto_capture !== undefined ? Boolean(fromDb.auto_capture) : true,
    };
  });
  const [secretStatus, setSecretStatus] = useState<
    Record<string, { isSet: boolean; masked: string }>
  >({});

  const fetchSecretStatus = useCallback(async () => {
    try {
      const { data, error } = await supabase.functions.invoke("manage-integration-secrets", {
        body: { action: "get_status" },
      });
      if (!error && data?.success && data?.status) {
        setSecretStatus(data.status);
      }
    } catch {
      // ignore status fetch error
    }
  }, []);

  useEffect(() => {
    fetchSecretStatus();
  }, [fetchSecretStatus]);

  // Active Sub-Tab
  const [activeSubTab, setActiveSubTab] = useState<
    "gateways" | "security" | "flows" | "general" | "success"
  >("gateways");

  const [showSecret, setShowSecret] = useState(false);
  const [showWebhookSecret, setShowWebhookSecret] = useState(false);
  const [copiedWebhook, setCopiedWebhook] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Sync state on remote update
  const prevSerializedCheckout = useRef<string | null>(null);
  useEffect(() => {
    if (dbCheckout) {
      const serialized = JSON.stringify(dbCheckout);
      if (prevSerializedCheckout.current !== serialized) {
        prevSerializedCheckout.current = serialized;
        setCheckout({
          ...DEFAULT_CHECKOUT_CONFIG,
          ...dbCheckout,
          security: {
            ...DEFAULT_CHECKOUT_CONFIG.security,
            ...(dbCheckout.security || {}),
          },
          flows: {
            ...DEFAULT_CHECKOUT_CONFIG.flows,
            ...(dbCheckout.flows || {}),
          },
          gateways: {
            ...DEFAULT_CHECKOUT_CONFIG.gateways,
            ...(dbCheckout.gateways || {}),
          },
          success_page: {
            ...DEFAULT_CHECKOUT_CONFIG.success_page,
            ...(dbCheckout.success_page || {}),
          },
        });
      }
    }
  }, [dbCheckout]);

  const prevSerializedIntegrations = useRef<string | null>(null);
  useEffect(() => {
    const fromDb = getRazorpayFromIntegrations(dbIntegrations);
    if (fromDb) {
      const serialized = JSON.stringify(fromDb);
      if (prevSerializedIntegrations.current !== serialized) {
        prevSerializedIntegrations.current = serialized;
        setRazorpayConfig((prev) => ({
          enabled: Boolean(fromDb.enabled),
          key_id: fromDb.key_id || "",
          key_secret_ref: prev.key_secret_ref,
          webhook_secret_ref: prev.webhook_secret_ref,
          test_mode: fromDb.test_mode !== undefined ? Boolean(fromDb.test_mode) : true,
          auto_capture: fromDb.auto_capture !== undefined ? Boolean(fromDb.auto_capture) : true,
        }));
      }
    }
  }, [dbIntegrations]);

  // Webhook URL
  const supabaseUrl =
    typeof import.meta !== "undefined" && import.meta.env
      ? import.meta.env.VITE_SUPABASE_URL || "https://cfzyqrnbvyinqeqfnjab.supabase.co"
      : "https://cfzyqrnbvyinqeqfnjab.supabase.co";
  const webhookEndpointUrl = `${supabaseUrl}/functions/v1/handle-payment-webhook`;

  const handleCopyWebhook = () => {
    navigator.clipboard.writeText(webhookEndpointUrl);
    setCopiedWebhook(true);
    toast.success("Webhook URL copied to clipboard!");
    setTimeout(() => setCopiedWebhook(false), 2000);
  };

  const handleToggleRazorpay = () => {
    const nextEnabled = !razorpayConfig.enabled;
    setRazorpayConfig((prev) => ({ ...prev, enabled: nextEnabled }));
    setCheckout((prev) => ({
      ...prev,
      gateways: {
        ...prev.gateways,
        active_provider: nextEnabled ? "razorpay" : "cod",
      },
    }));
  };

  const handleToggleTestMode = () => {
    setRazorpayConfig((prev) => ({ ...prev, test_mode: !prev.test_mode }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // 1. Save Checkout Config with synchronized active gateway provider
      const updatedCheckout: CheckoutConfig = {
        ...checkout,
        gateways: {
          ...checkout.gateways,
          active_provider: razorpayConfig.enabled ? "razorpay" : "cod",
          auto_capture: razorpayConfig.auto_capture,
        },
      };
      await updateCheckoutMutation.mutateAsync(updatedCheckout);

      // 2. Save newly entered Razorpay secrets ONLY in admin-only integration_secrets vault
      const secretsToSave: Record<string, string> = {};
      if (razorpayConfig.key_secret_ref.trim()) {
        secretsToSave.razorpay_key_secret = razorpayConfig.key_secret_ref.trim();
      }
      if (razorpayConfig.webhook_secret_ref.trim()) {
        secretsToSave.razorpay_webhook_secret = razorpayConfig.webhook_secret_ref.trim();
      }
      if (Object.keys(secretsToSave).length > 0) {
        const { data: secData, error: secErr } = await supabase.functions.invoke(
          "manage-integration-secrets",
          { body: { action: "save_secrets", secrets: secretsToSave } }
        );
        if (secErr || !secData?.success) {
          throw new Error(secData?.error || secErr?.message || "Failed to save gateway secrets securely.");
        }
        setRazorpayConfig((prev) => ({
          ...prev,
          key_secret_ref: "",
          webhook_secret_ref: "",
        }));
        await fetchSecretStatus();
      }

      // 3. Save non-secret public gateway metadata to store_settings
      const currentRaw = (dbIntegrations || {}) as any;
      const updatedIntegrations = {
        ...DEFAULT_INTEGRATIONS_CONFIG,
        ...currentRaw,
        razorpay: {
          enabled: razorpayConfig.enabled,
          key_id: razorpayConfig.key_id.trim(),
          test_mode: razorpayConfig.test_mode,
        },
        payment: {
          ...(currentRaw.payment || {}),
          active_provider: razorpayConfig.enabled ? "razorpay" : "cod",
          razorpay: {
            enabled: razorpayConfig.enabled,
            key_id: razorpayConfig.key_id.trim(),
            test_mode: razorpayConfig.test_mode,
          },
        },
      };
      await updateIntegrationsMutation.mutateAsync(updatedIntegrations);

      toast.success("Payment settings & security configuration saved successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to save settings");
    } finally {
      setIsSaving(false);
    }
  };

  if (isCheckoutLoading || isIntegrationsLoading) {
    return (
      <div className="flex min-h-[300px] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        <p className="text-xs text-slate-500 font-medium">Loading payment configuration...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── Top Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-base font-bold font-heading text-slate-900 flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-emerald-600" />
            Payments, Security &amp; Checkout Flow
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage gateway credentials, webhook security, fraud controls, prepaid incentives, COD advance deposits, and purchase flows.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving || updateCheckoutMutation.isPending || updateIntegrationsMutation.isPending}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-sm shadow-emerald-700/20 hover:bg-emerald-700 transition cursor-pointer disabled:opacity-50"
        >
          {isSaving || updateCheckoutMutation.isPending || updateIntegrationsMutation.isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Saving...</span>
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              <span>Save Payment Settings</span>
            </>
          )}
        </button>
      </div>

      {/* ── Segmented Control Bar ── */}
      <div className="flex flex-wrap gap-2 border-b border-slate-100 pb-2">
        <button
          type="button"
          onClick={() => setActiveSubTab("gateways")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer",
            activeSubTab === "gateways"
              ? "bg-slate-900 text-white shadow-xs"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          )}
        >
          <CreditCard className="h-3.5 w-3.5" />
          <span>Gateways &amp; Credentials</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("security")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer",
            activeSubTab === "security"
              ? "bg-slate-900 text-white shadow-xs"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          )}
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Security &amp; Fraud Shield</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("flows")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer",
            activeSubTab === "flows"
              ? "bg-slate-900 text-white shadow-xs"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          )}
        >
          <Zap className="h-3.5 w-3.5" />
          <span>Payment Flows &amp; CRO</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("general")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer",
            activeSubTab === "general"
              ? "bg-slate-900 text-white shadow-xs"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          )}
        >
          <ShoppingCart className="h-3.5 w-3.5" />
          <span>Checkout Options</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("success")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer",
            activeSubTab === "success"
              ? "bg-slate-900 text-white shadow-xs"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          )}
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Thank-You Page</span>
        </button>
      </div>

      {/* ─────────────────────────────────────────────────────────────────
          SUB-TAB 1: GATEWAYS & CREDENTIALS
      ───────────────────────────────────────────────────────────────── */}
      {activeSubTab === "gateways" && (
        <div className="space-y-6 animate-fade-in">
          {/* Razorpay Master Gateway Card */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700 border border-blue-200/80 font-black text-lg">
                  ₹
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900">Razorpay Payment Gateway</h3>
                    {razorpayConfig.test_mode ? (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                        Sandbox Test Mode
                      </span>
                    ) : (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse" />
                        Live Production
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    Primary gateway for UPI (Google Pay, PhonePe, Paytm), Debit/Credit Cards, NetBanking &amp; Wallets across India.
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={razorpayConfig.enabled}
                onClick={handleToggleRazorpay}
                className={cn(
                  "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden",
                  razorpayConfig.enabled ? "bg-emerald-600" : "bg-slate-300"
                )}
              >
                <span
                  className={cn(
                    "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out",
                    razorpayConfig.enabled ? "translate-x-5" : "translate-x-0"
                  )}
                />
              </button>
            </div>

            {/* Test Mode Switch */}
            <div className="flex items-center justify-between rounded-xl border border-amber-200/80 bg-amber-50/60 p-3.5">
              <div className="space-y-0.5">
                <span className="text-xs font-bold text-amber-950 block flex items-center gap-1.5">
                  <AlertTriangle className="h-4 w-4 text-amber-700" />
                  <span>Sandbox Test Mode</span>
                </span>
                <span className="text-[11px] text-amber-800">
                  When enabled, uses Razorpay test keys (<code className="font-mono">rzp_test_...</code>) for risk-free transactions without charging actual accounts.
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={razorpayConfig.test_mode}
                onClick={handleToggleTestMode}
                className={cn(
                  "relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden",
                  razorpayConfig.test_mode ? "bg-amber-600" : "bg-slate-300"
                )}
              >
                <span
                  className={cn(
                    "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out",
                    razorpayConfig.test_mode ? "translate-x-5" : "translate-x-0"
                  )}
                />
              </button>
            </div>

            {/* Key ID & Key Secret Fields */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Razorpay Key ID
                </label>
                <input
                  type="text"
                  placeholder="rzp_live_xxxxxxxxxxxxxx or rzp_test_xxxxxxxxxxxxxx"
                  value={razorpayConfig.key_id}
                  onChange={(e) =>
                    setRazorpayConfig((prev) => ({ ...prev, key_id: e.target.value.trim() }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-mono font-semibold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Public Key ID generated from Razorpay Dashboard &gt; Settings &gt; API Keys.
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Razorpay Key Secret
                </label>
                <div className="relative">
                  <input
                    type={showSecret ? "text" : "password"}
                    placeholder={
                      secretStatus.razorpay_key_secret?.isSet
                        ? `Configured (${secretStatus.razorpay_key_secret.masked}) — enter new value to rotate`
                        : "Enter Razorpay Key Secret"
                    }
                    value={razorpayConfig.key_secret_ref || ""}
                    onChange={(e) =>
                      setRazorpayConfig((prev) => ({
                        ...prev,
                        key_secret_ref: e.target.value.trim(),
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 pr-10 text-xs font-mono text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSecret(!showSecret)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Private cryptographic secret used server-side in Edge Functions to verify HMAC signatures.
                </span>
              </div>
            </div>

            {/* Webhook Secret & Live Webhook URL Box */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                    Webhook Integration &amp; Signature Secret
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Enables automated reconciliation when customers complete payment or close the checkout window.
                  </p>
                </div>
                <a
                  href="https://dashboard.razorpay.com/#/access/webhooks"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] font-bold text-blue-600 hover:underline inline-flex items-center gap-1"
                >
                  <span>Open Razorpay Webhooks</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Webhook Secret
                  </label>
                  <div className="relative">
                    <input
                      type={showWebhookSecret ? "text" : "password"}
                      placeholder={
                        secretStatus.razorpay_webhook_secret?.isSet
                          ? `Configured (${secretStatus.razorpay_webhook_secret.masked}) — enter new value to rotate`
                          : "e.g. whsec_xxxxxxxxxxxx"
                      }
                      value={razorpayConfig.webhook_secret_ref || ""}
                      onChange={(e) =>
                        setRazorpayConfig((prev) => ({
                          ...prev,
                          webhook_secret_ref: e.target.value.trim(),
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 pr-10 text-xs font-mono text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                    />
                    <button
                      type="button"
                      onClick={() => setShowWebhookSecret(!showWebhookSecret)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showWebhookSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Live Webhook Endpoint URL (Paste into Razorpay Dashboard)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      readOnly
                      value={webhookEndpointUrl}
                      className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-mono text-slate-700"
                    />
                    <button
                      type="button"
                      onClick={handleCopyWebhook}
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 transition cursor-pointer shrink-0"
                    >
                      {copiedWebhook ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copiedWebhook ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="text-[10px] text-slate-500 bg-white rounded-lg p-2 border border-slate-200/80">
                <strong className="text-slate-700">Required Webhook Events in Razorpay:</strong>{" "}
                <code className="font-mono bg-slate-100 px-1 py-0.5 rounded text-blue-700">payment.captured</code>,{" "}
                <code className="font-mono bg-slate-100 px-1 py-0.5 rounded text-blue-700">order.paid</code>,{" "}
                <code className="font-mono bg-slate-100 px-1 py-0.5 rounded text-blue-700">refund.processed</code>
              </div>
            </div>
          </div>

          {/* Cash on Delivery (COD) Gateway Card */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                  <Banknote className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Cash on Delivery (COD)</h3>
                  <p className="text-xs text-slate-500">
                    Accept cash / doorstep UPI collection upon delivery via courier partner.
                  </p>
                </div>
              </div>

              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={checkout.cod_enabled}
                  onChange={(e) =>
                    setCheckout((prev) => ({ ...prev, cod_enabled: e.target.checked }))
                  }
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  COD Convenience Surcharge (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={checkout.cod_fee}
                  onChange={(e) =>
                    setCheckout((prev) => ({ ...prev, cod_fee: Number(e.target.value) }))
                  }
                  placeholder="49"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Handling fee added to order when customer selects COD. Set to 0 for free COD.
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  COD Fee Label at Checkout
                </label>
                <input
                  type="text"
                  value={checkout.cod_fee_label}
                  onChange={(e) =>
                    setCheckout((prev) => ({ ...prev, cod_fee_label: e.target.value }))
                  }
                  placeholder="COD Convenience Fee"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────
          SUB-TAB 2: SECURITY & FRAUD SHIELD
      ───────────────────────────────────────────────────────────────── */}
      {activeSubTab === "security" && (
        <div className="space-y-6 animate-fade-in">
          {/* Cryptographic Security Controls */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-5">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-700 border border-purple-200/80">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Cryptographic Verification &amp; Anti-Fraud Controls</h3>
                <p className="text-xs text-slate-500">
                  Enforce zero-trust validation to block payment tampering, replay attacks, and unauthorized confirmations.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {/* Strict HMAC Signature Verification Toggle */}
              <div className="flex items-center justify-between rounded-xl border border-slate-200 p-4">
                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-slate-900 block flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    <span>Strict HMAC-SHA256 Signature Verification</span>
                  </span>
                  <span className="text-[11px] text-slate-500 block max-w-xl">
                    Every transaction signature returning from Razorpay is cryptographically verified inside Supabase Edge Functions with constant-time comparison before order confirmation.
                  </span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checkout.security?.enforce_signature_verification ?? true}
                    onChange={(e) =>
                      setCheckout((prev) => ({
                        ...prev,
                        security: {
                          ...(prev.security || {
                            idempotency_protection: true,
                            session_timeout_minutes: 30,
                            max_cod_order_limit: 10000,
                            require_otp_for_cod: true,
                          }),
                          enforce_signature_verification: e.target.checked,
                        },
                      }))
                    }
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                </label>
              </div>

              {/* Idempotency Protection */}
              <div className="flex items-center justify-between rounded-xl border border-slate-200 p-4">
                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-slate-900 block flex items-center gap-1.5">
                    <RefreshCw className="h-4 w-4 text-blue-600" />
                    <span>Idempotent Transaction &amp; Double-Charge Prevention</span>
                  </span>
                  <span className="text-[11px] text-slate-500 block max-w-xl">
                    Attaches unique idempotency tokens per checkout session to prevent double-debits caused by slow mobile network retry loops or accidental multi-clicks.
                  </span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checkout.security?.idempotency_protection ?? true}
                    onChange={(e) =>
                      setCheckout((prev) => ({
                        ...prev,
                        security: {
                          ...(prev.security || {
                            enforce_signature_verification: true,
                            session_timeout_minutes: 30,
                            max_cod_order_limit: 10000,
                            require_otp_for_cod: true,
                          }),
                          idempotency_protection: e.target.checked,
                        },
                      }))
                    }
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>

              {/* Session Auto-Expiry */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Unpaid Order Session Auto-Expiry (Minutes)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={1440}
                    value={checkout.security?.session_timeout_minutes ?? 30}
                    onChange={(e) =>
                      setCheckout((prev) => ({
                        ...prev,
                        security: {
                          ...(prev.security || {
                            enforce_signature_verification: true,
                            idempotency_protection: true,
                            max_cod_order_limit: 10000,
                            require_otp_for_cod: true,
                          }),
                          session_timeout_minutes: Number(e.target.value),
                        },
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">
                    Unpaid checkout sessions are automatically released after this time so reserved inventory is returned to active stock.
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Maximum Allowed COD Order Ceiling (₹)
                  </label>
                  <input
                    type="number"
                    min={500}
                    value={checkout.security?.max_cod_order_limit ?? 10000}
                    onChange={(e) =>
                      setCheckout((prev) => ({
                        ...prev,
                        security: {
                          ...(prev.security || {
                            enforce_signature_verification: true,
                            idempotency_protection: true,
                            session_timeout_minutes: 30,
                            require_otp_for_cod: true,
                          }),
                          max_cod_order_limit: Number(e.target.value),
                        },
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">
                    Orders exceeding this amount automatically require online prepaid payment to protect cash logistics.
                  </span>
                </div>
              </div>
            </div>

            {/* Compliance Seals */}
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
              <div className="space-y-1">
                <span className="text-xs font-bold text-slate-800 flex items-center justify-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  PCI-DSS Level 1
                </span>
                <p className="text-[10px] text-slate-500">Zero raw card/CVV data stored on store servers</p>
              </div>
              <div className="space-y-1 sm:border-x sm:border-slate-200">
                <span className="text-xs font-bold text-slate-800 flex items-center justify-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  256-bit SSL Handshake
                </span>
                <p className="text-[10px] text-slate-500">End-to-end TLS 1.3 encrypted browser sessions</p>
              </div>
              <div className="space-y-1">
                <span className="text-xs font-bold text-slate-800 flex items-center justify-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  RBI Tokenization Ready
                </span>
                <p className="text-[10px] text-slate-500">Compliant with Indian central bank mandate</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────
          SUB-TAB 3: PAYMENT FLOWS & CONVERSION (CRO)
      ───────────────────────────────────────────────────────────────── */}
      {activeSubTab === "flows" && (
        <div className="space-y-6 animate-fade-in">
          {/* Flow 1: Online Prepaid Incentivization */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                  <Zap className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Prepaid / Online Payment Incentive Flow</h3>
                  <p className="text-xs text-slate-500">
                    Provides an immediate discount when shoppers choose UPI or Cards over COD, slashing Return-to-Origin (RTO).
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
                  Prepaid Instant Discount Amount (₹)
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
                  Automatically deducted from cart total upon selecting Razorpay / UPI.
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Incentive Badge Text on Checkout Page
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

          {/* Flow 2: Partial Advance Deposit Flow for Risky COD */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700 border border-blue-200/80">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    COD Advance Shipping Deposit Flow (RTO Guard)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Require high-risk postal codes or customers to pay a small advance shipping token via UPI before shipping.
                  </p>
                </div>
              </div>

              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={checkout.flows?.partial_deposit_enabled ?? true}
                  onChange={(e) =>
                    setCheckout((prev) => ({
                      ...prev,
                      flows: {
                        ...(prev.flows || {
                          upi_fast_intent: true,
                          abandoned_payment_recovery: true,
                          allow_payment_retry: true,
                          discount_type: "flat",
                        }),
                        partial_deposit_enabled: e.target.checked,
                        partial_deposit_amount: prev.flows?.partial_deposit_amount ?? 99,
                      },
                    }))
                  }
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Advance Deposit Amount (₹)
                </label>
                <input
                  type="number"
                  min={49}
                  max={500}
                  value={checkout.flows?.partial_deposit_amount ?? 99}
                  onChange={(e) =>
                    setCheckout((prev) => ({
                      ...prev,
                      flows: {
                        ...(prev.flows || {
                          upi_fast_intent: true,
                          partial_deposit_enabled: true,
                          abandoned_payment_recovery: true,
                          allow_payment_retry: true,
                          discount_type: "flat",
                        }),
                        partial_deposit_amount: Number(e.target.value),
                      },
                    }))
                  }
                  placeholder="99"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Customer pays this token amount via Razorpay UPI/Card; remaining balance is collected upon delivery.
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  UPI Fast-Intent Prioritization
                </label>
                <div className="flex items-center justify-between rounded-xl border border-slate-200 p-2.5 bg-slate-50/50">
                  <span className="text-xs text-slate-700 font-medium">
                    Show GPay, PhonePe, Paytm quick apps on mobile
                  </span>
                  <input
                    type="checkbox"
                    checked={checkout.flows?.upi_fast_intent ?? true}
                    onChange={(e) =>
                      setCheckout((prev) => ({
                        ...prev,
                        flows: {
                          ...(prev.flows || {
                            partial_deposit_enabled: true,
                            partial_deposit_amount: 99,
                            abandoned_payment_recovery: true,
                            allow_payment_retry: true,
                            discount_type: "flat",
                          }),
                          upi_fast_intent: e.target.checked,
                        },
                      }))
                    }
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Flow 3: Failed Payment & Retry Links */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
              Payment Retry &amp; Abandonment Recovery
            </h3>
            <div className="space-y-3">
              <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 cursor-pointer">
                <div>
                  <span className="text-xs font-bold text-slate-900 block">
                    Allow Customer Payment Retry on Failed Transactions
                  </span>
                  <span className="text-[11px] text-slate-500">
                    If payment fails or declines, shows an instant retry button with alternative payment methods.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={checkout.flows?.allow_payment_retry ?? true}
                  onChange={(e) =>
                    setCheckout((prev) => ({
                      ...prev,
                      flows: {
                        ...(prev.flows || {
                          upi_fast_intent: true,
                          partial_deposit_enabled: true,
                          partial_deposit_amount: 99,
                          abandoned_payment_recovery: true,
                          discount_type: "flat",
                        }),
                        allow_payment_retry: e.target.checked,
                      },
                    }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────
          SUB-TAB 4: GENERAL CHECKOUT RESTRICTIONS & OPTIONS
      ───────────────────────────────────────────────────────────────── */}
      {activeSubTab === "general" && (
        <div className="space-y-6 animate-fade-in">
          {/* Guest Checkout & Add-ons */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="font-bold text-xs text-slate-900 block">
                  Allow Instant Guest Checkout
                </span>
                <span className="text-xs text-slate-500">
                  Shoppers can complete purchases with just phone &amp; address without requiring prior account registration.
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

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-2">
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

          {/* Cart Value Limits & Legal Links */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
                Cart Value Thresholds (₹)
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
                    Set 0 for no minimum limit.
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
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
                Terms of Service &amp; Consent
              </h3>
              <div className="space-y-4">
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
                    Terms &amp; Conditions Link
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
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────
          SUB-TAB 5: THANK-YOU / SUCCESS PAGE
      ───────────────────────────────────────────────────────────────── */}
      {activeSubTab === "success" && (
        <div className="space-y-6 animate-fade-in">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Sparkles className="h-5 w-5 text-emerald-600" />
              <h3 className="text-sm font-bold text-slate-900">Post-Purchase Order Confirmation Page</h3>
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
                  Confirmation Message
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
      )}
    </div>
  );
}

export default CheckoutPaymentTab;
