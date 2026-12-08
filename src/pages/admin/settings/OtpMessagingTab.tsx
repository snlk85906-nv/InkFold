import React, { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ShieldCheck,
  MessageSquare,
  Smartphone,
  Flame,
  Save,
  Loader2,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  Send,
  Copy,
  Check,
  KeyRound,
  RefreshCw,
  Activity,
  AlertTriangle,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useUpdateStoreSetting } from "@/hooks/useAdminSettings";
import {
  DEFAULT_OTP_WHATSAPP_CONFIG,
  type OtpWhatsappConfig,
  type IntegrationSecretStatusMap,
  type OtpProviderId,
  type OtpFallbackProviderId,
  type OtpChannelPriority,
} from "@/types/otpMessaging";
import { toast } from "sonner";
import { cn, sanitizeMobileNumber } from "@/lib/utils";

const PROVIDER_META: Record<
  OtpProviderId,
  { name: string; subtitle: string; badge: string }
> = {
  msg91: {
    name: "MSG91 Enterprise",
    subtitle: "WhatsApp OTP, DLT SMS & Voice Retry",
    badge: "WhatsApp + SMS",
  },
  "2factor": {
    name: "2Factor.in",
    subtitle: "High-deliverability Indian SMS & Voice OTP",
    badge: "SMS + Voice",
  },
  firebase: {
    name: "Google Firebase",
    subtitle: "Client-side Phone Auth + reCAPTCHA (6-digit SMS)",
    badge: "6-Digit SMS",
  },
};

export function OtpMessagingTab() {
  const { data: dbConfig, isLoading } =
    useStoreSettings<OtpWhatsappConfig>("otp_whatsapp_config");
  const updateConfigMutation = useUpdateStoreSetting("otp_whatsapp_config");

  const [config, setConfig] = useState<OtpWhatsappConfig>(DEFAULT_OTP_WHATSAPP_CONFIG);
  const [secretInputs, setSecretInputs] = useState({
    msg91_auth_key: "",
    twofactor_api_key: "",
    meta_whatsapp_access_token: "",
    msg91_webhook_secret: "",
  });
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});
  const [secretStatus, setSecretStatus] = useState<Partial<IntegrationSecretStatusMap>>({});
  const [isLoadingSecrets, setIsLoadingSecrets] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Live Test OTP State
  const [testPhone, setTestPhone] = useState("");
  const [testFlow, setTestFlow] = useState<"auth" | "checkout">("auth");
  const [testProvider, setTestProvider] = useState<"msg91" | "2factor">("msg91");
  const [testChannel, setTestChannel] = useState<"whatsapp" | "sms">("whatsapp");
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "";
  const webhookUrl = supabaseUrl
    ? `${supabaseUrl.replace(/\/$/, "")}/functions/v1/handle-msg91-wa-webhook`
    : "/functions/v1/handle-msg91-wa-webhook";

  useEffect(() => {
    if (dbConfig) {
      setConfig({
        auth_otp: { ...DEFAULT_OTP_WHATSAPP_CONFIG.auth_otp, ...(dbConfig.auth_otp || {}) },
        checkout_otp: {
          ...DEFAULT_OTP_WHATSAPP_CONFIG.checkout_otp,
          ...(dbConfig.checkout_otp || {}),
        },
        msg91: { ...DEFAULT_OTP_WHATSAPP_CONFIG.msg91, ...(dbConfig.msg91 || {}) },
        twofactor: { ...DEFAULT_OTP_WHATSAPP_CONFIG.twofactor, ...(dbConfig.twofactor || {}) },
        firebase: { ...DEFAULT_OTP_WHATSAPP_CONFIG.firebase, ...(dbConfig.firebase || {}) },
        whatsapp_marketing: {
          ...DEFAULT_OTP_WHATSAPP_CONFIG.whatsapp_marketing,
          ...(dbConfig.whatsapp_marketing || {}),
        },
      });
    }
  }, [dbConfig]);

  const fetchSecretStatus = async () => {
    setIsLoadingSecrets(true);
    try {
      const { data, error } = await supabase.functions.invoke("manage-integration-secrets", {
        body: { action: "get_status" },
      });
      if (!error && data?.success && data?.status) {
        setSecretStatus(data.status);
      }
    } catch (err) {
      console.warn("[OtpMessagingTab] Could not fetch secret status:", err);
    } finally {
      setIsLoadingSecrets(false);
    }
  };

  useEffect(() => {
    fetchSecretStatus();
  }, []);

  // 24h OTP Health Stats from otp_audit_log
  const { data: auditStats } = useQuery({
    queryKey: ["admin-otp-audit-24h"],
    queryFn: async () => {
      const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
      const { data, error } = await supabase
        .from("otp_audit_log")
        .select("status, provider")
        .gte("created_at", since)
        .limit(1000);
      if (error || !data) return { sent: 0, verified: 0, failed: 0, rateLimited: 0 };
      let sent = 0;
      let verified = 0;
      let failed = 0;
      let rateLimited = 0;
      for (const row of data as any[]) {
        if (row.status === "sent") sent++;
        else if (row.status === "verified") verified++;
        else if (row.status === "failed") failed++;
        else if (row.status === "rate_limited") rateLimited++;
      }
      return { sent, verified, failed, rateLimited };
    },
  });

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      // 1. Save non-secret routing & template settings to store_settings
      await updateConfigMutation.mutateAsync(config);

      // 2. Save any newly entered secrets to admin-only integration_secrets
      const secretsPayload: Record<string, string> = {};
      for (const [k, v] of Object.entries(secretInputs)) {
        if (v.trim() !== "") {
          secretsPayload[k] = v.trim();
        }
      }

      if (Object.keys(secretsPayload).length > 0) {
        const { data: secRes, error: secErr } = await supabase.functions.invoke(
          "manage-integration-secrets",
          {
            body: { action: "save_secrets", secrets: secretsPayload },
          }
        );
        if (secErr || !secRes?.success) {
          throw new Error(secRes?.error || secErr?.message || "Failed to save API keys");
        }
        setSecretInputs({
          msg91_auth_key: "",
          twofactor_api_key: "",
          meta_whatsapp_access_token: "",
          msg91_webhook_secret: "",
        });
        await fetchSecretStatus();
      }

      toast.success("OTP & WhatsApp provider settings saved!");
    } catch (err: any) {
      toast.error("Failed to save settings", { description: err?.message });
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestOtp = async () => {
    const clean = testPhone.replace(/\D/g, "").slice(-10);
    if (clean.length !== 10) {
      toast.error("Enter a valid 10-digit mobile number for testing.");
      return;
    }

    setIsTesting(true);
    setTestResult(null);
    try {
      const { data, error } = await supabase.functions.invoke("manage-integration-secrets", {
        body: {
          action: "test_otp",
          phone: clean,
          flow: testFlow,
          provider: testProvider,
          channel: testProvider === "2factor" ? "sms" : testChannel,
        },
      });
      if (error) throw error;
      setTestResult(data);
      if (data?.success) {
        toast.success(`Test OTP sent via ${data.providerUsed} (${data.channelUsed})!`);
      } else {
        toast.error("Test OTP failed", { description: data?.error || "Check provider logs" });
      }
    } catch (err: any) {
      toast.error("Test OTP error", { description: err?.message });
    } finally {
      setIsTesting(false);
    }
  };

  const copyWebhookUrl = () => {
    navigator.clipboard?.writeText(webhookUrl);
    setCopiedWebhook(true);
    setTimeout(() => setCopiedWebhook(false), 2000);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-12 bg-white rounded-2xl border border-slate-200">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSaveAll} className="space-y-6">
      {/* 1. 24h OTP Health Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "OTPs Sent (24h)", val: auditStats?.sent ?? 0, tone: "text-slate-900 bg-white" },
          { label: "Verified (24h)", val: auditStats?.verified ?? 0, tone: "text-emerald-700 bg-emerald-50/70" },
          { label: "Failed (24h)", val: auditStats?.failed ?? 0, tone: "text-rose-700 bg-rose-50/70" },
          { label: "Rate Limited", val: auditStats?.rateLimited ?? 0, tone: "text-amber-700 bg-amber-50/70" },
        ].map((stat) => (
          <div
            key={stat.label}
            className={cn("rounded-2xl border border-slate-200/90 p-3.5 shadow-2xs", stat.tone)}
          >
            <div className="text-[11px] font-semibold uppercase tracking-wide opacity-75">
              {stat.label}
            </div>
            <div className="mt-1 text-2xl font-extrabold font-heading">{stat.val}</div>
          </div>
        ))}
      </div>

      {/* 2. Flow Routing Card */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                OTP Provider Routing &amp; Failover
              </h2>
              <p className="text-xs text-slate-500">
                Choose active providers independently for Customer Login/Signup and COD Checkout Verification.
              </p>
            </div>
          </div>
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
          >
            {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            <span>Save Changes</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Auth OTP Flow */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-700">
                Login / Signup / Phone Link (6-Digit)
              </span>
              <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                Auth Flow
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Primary Provider
              </label>
              <select
                value={config.auth_otp.primary_provider}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    auth_otp: {
                      ...prev.auth_otp,
                      primary_provider: e.target.value as OtpProviderId,
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
              >
                {Object.entries(PROVIDER_META).map(([id, meta]) => (
                  <option key={id} value={id}>
                    {meta.name} — {meta.badge}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Auto-Fallback
                </label>
                <select
                  value={config.auth_otp.fallback_provider}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      auth_otp: {
                        ...prev.auth_otp,
                        fallback_provider: e.target.value as OtpFallbackProviderId,
                      },
                    }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
                >
                  <option value="none">No Fallback</option>
                  <option value="msg91">Fallback to MSG91</option>
                  <option value="2factor">Fallback to 2Factor.in</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Channel Priority
                </label>
                <select
                  disabled={config.auth_otp.primary_provider !== "msg91"}
                  value={config.auth_otp.channel_priority}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      auth_otp: {
                        ...prev.auth_otp,
                        channel_priority: e.target.value as OtpChannelPriority,
                      },
                    }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 disabled:opacity-50"
                >
                  <option value="whatsapp_first">WhatsApp → SMS</option>
                  <option value="sms_first">SMS → WhatsApp</option>
                  <option value="whatsapp_only">WhatsApp Only</option>
                  <option value="sms_only">SMS Only</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Expiry (sec)
                </label>
                <input
                  type="number"
                  min={60}
                  max={1800}
                  value={config.auth_otp.expiry_seconds ?? 300}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      auth_otp: { ...prev.auth_otp, expiry_seconds: Number(e.target.value) || 300 },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Cooldown (sec)
                </label>
                <input
                  type="number"
                  min={15}
                  max={300}
                  value={config.auth_otp.resend_cooldown_seconds}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      auth_otp: {
                        ...prev.auth_otp,
                        resend_cooldown_seconds: Number(e.target.value) || 60,
                      },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Max Attempts
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={config.auth_otp.max_attempts}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      auth_otp: { ...prev.auth_otp, max_attempts: Number(e.target.value) || 3 },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>
          </div>

          {/* Checkout / COD Verification Flow */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-700">
                Checkout / COD RTO Verification
              </span>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                Checkout Flow
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Primary Provider
              </label>
              <select
                value={config.checkout_otp.primary_provider}
                onChange={(e) => {
                  const nextProv = e.target.value as OtpProviderId;
                  setConfig((prev) => ({
                    ...prev,
                    checkout_otp: {
                      ...prev.checkout_otp,
                      primary_provider: nextProv,
                      otp_length: nextProv === "firebase" ? 6 : prev.checkout_otp.otp_length,
                    },
                  }));
                }}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
              >
                {Object.entries(PROVIDER_META).map(([id, meta]) => (
                  <option key={id} value={id}>
                    {meta.name} — {meta.badge}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Auto-Fallback
                </label>
                <select
                  value={config.checkout_otp.fallback_provider}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      checkout_otp: {
                        ...prev.checkout_otp,
                        fallback_provider: e.target.value as OtpFallbackProviderId,
                      },
                    }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
                >
                  <option value="none">No Fallback</option>
                  <option value="msg91">Fallback to MSG91</option>
                  <option value="2factor">Fallback to 2Factor.in</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Channel Priority
                </label>
                <select
                  disabled={config.checkout_otp.primary_provider !== "msg91"}
                  value={config.checkout_otp.channel_priority}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      checkout_otp: {
                        ...prev.checkout_otp,
                        channel_priority: e.target.value as OtpChannelPriority,
                      },
                    }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 disabled:opacity-50"
                >
                  <option value="whatsapp_first">WhatsApp → SMS</option>
                  <option value="sms_first">SMS → WhatsApp</option>
                  <option value="whatsapp_only">WhatsApp Only</option>
                  <option value="sms_only">SMS Only</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  OTP Digits
                </label>
                <select
                  disabled={config.checkout_otp.primary_provider === "firebase"}
                  value={
                    config.checkout_otp.primary_provider === "firebase"
                      ? 6
                      : config.checkout_otp.otp_length
                  }
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      checkout_otp: {
                        ...prev.checkout_otp,
                        otp_length: Number(e.target.value) === 6 ? 6 : 4,
                      },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs disabled:opacity-60"
                >
                  <option value={4}>4 Digits</option>
                  <option value={6}>6 Digits</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Expiry (min)
                </label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={config.checkout_otp.expiry_minutes ?? 5}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      checkout_otp: {
                        ...prev.checkout_otp,
                        expiry_minutes: Number(e.target.value) || 5,
                      },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Max Attempts
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={config.checkout_otp.max_attempts}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      checkout_otp: {
                        ...prev.checkout_otp,
                        max_attempts: Number(e.target.value) || 3,
                      },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. MSG91 Configuration Card */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <MessageSquare className="h-5 w-5 text-emerald-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                MSG91 SMS &amp; WhatsApp Configuration
              </h3>
              <p className="text-xs text-slate-500">
                Auth Key is stored in the admin-only secret vault (`integration_secrets`), never exposed to browsers.
              </p>
            </div>
          </div>
          {!isLoadingSecrets && (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold",
                secretStatus.msg91_auth_key?.isSet
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-700"
              )}
            >
              {secretStatus.msg91_auth_key?.isSet ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Key Set ({secretStatus.msg91_auth_key.source})
                </>
              ) : (
                <>
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Auth Key Missing
                </>
              )}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              MSG91 Auth Key {secretStatus.msg91_auth_key?.masked ? `(${secretStatus.msg91_auth_key.masked})` : ""}
            </label>
            <div className="relative">
              <input
                type={showSecrets.msg91 ? "text" : "password"}
                placeholder={
                  secretStatus.msg91_auth_key?.isSet
                    ? "Leave blank to keep existing key"
                    : "Enter MSG91 authkey"
                }
                value={secretInputs.msg91_auth_key}
                onChange={(e) =>
                  setSecretInputs((p) => ({ ...p, msg91_auth_key: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 pr-10 text-xs font-mono"
              />
              <button
                type="button"
                onClick={() => setShowSecrets((s) => ({ ...s, msg91: !s.msg91 }))}
                className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-700"
              >
                {showSecrets.msg91 ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              MSG91 Integrated WhatsApp Number (with country code)
            </label>
            <input
              type="text"
              placeholder="e.g. 919876543210"
              value={config.msg91.whatsapp_number}
              onChange={(e) =>
                setConfig((p) => ({
                  ...p,
                  msg91: { ...p.msg91, whatsapp_number: e.target.value },
                }))
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              WA Auth OTP Template Name
            </label>
            <input
              type="text"
              placeholder="e.g. netrava_auth_otp"
              value={config.msg91.wa_auth_template_name}
              onChange={(e) =>
                setConfig((p) => ({
                  ...p,
                  msg91: { ...p.msg91, wa_auth_template_name: e.target.value },
                }))
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              WA Checkout/RTO OTP Template Name
            </label>
            <input
              type="text"
              placeholder="e.g. netrava_order_otp"
              value={config.msg91.wa_rto_template_name}
              onChange={(e) =>
                setConfig((p) => ({
                  ...p,
                  msg91: { ...p.msg91, wa_rto_template_name: e.target.value },
                }))
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              SMS Auth DLT Template ID
            </label>
            <input
              type="text"
              placeholder="MSG91 DLT Template ID"
              value={config.msg91.sms_auth_template_id}
              onChange={(e) =>
                setConfig((p) => ({
                  ...p,
                  msg91: { ...p.msg91, sms_auth_template_id: e.target.value },
                }))
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              SMS Checkout/RTO DLT Template ID
            </label>
            <input
              type="text"
              placeholder="MSG91 DLT Template ID"
              value={config.msg91.sms_rto_template_id}
              onChange={(e) =>
                setConfig((p) => ({
                  ...p,
                  msg91: { ...p.msg91, sms_rto_template_id: e.target.value },
                }))
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              WA Order Confirmation Template
            </label>
            <input
              type="text"
              placeholder="order_confirm_interactive"
              value={config.msg91.wa_order_confirm_template}
              onChange={(e) =>
                setConfig((p) => ({
                  ...p,
                  msg91: { ...p.msg91, wa_order_confirm_template: e.target.value },
                }))
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              WA NDR Outreach Template
            </label>
            <input
              type="text"
              placeholder="netrava_ndr_reschedule"
              value={config.msg91.wa_ndr_template}
              onChange={(e) =>
                setConfig((p) => ({
                  ...p,
                  msg91: { ...p.msg91, wa_ndr_template: e.target.value },
                }))
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono"
            />
          </div>
        </div>

        {/* MSG91 Webhook URL Copy Box */}
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-slate-700">
              MSG91 WhatsApp Delivery &amp; Inbound Webhook URL
            </div>
            <div className="text-[11px] font-mono text-slate-500 truncate">{webhookUrl}</div>
          </div>
          <button
            type="button"
            onClick={copyWebhookUrl}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 shrink-0 cursor-pointer"
          >
            {copiedWebhook ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copiedWebhook ? "Copied" : "Copy URL"}</span>
          </button>
        </div>
      </div>

      {/* 4. 2Factor.in + Google Firebase Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 2Factor.in */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Smartphone className="h-5 w-5 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">2Factor.in Configuration</h3>
            </div>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[10px] font-bold",
                secretStatus.twofactor_api_key?.isSet
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-slate-100 text-slate-600"
              )}
            >
              {secretStatus.twofactor_api_key?.isSet ? "API Key Set" : "Not Set"}
            </span>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                2Factor API Key {secretStatus.twofactor_api_key?.masked ? `(${secretStatus.twofactor_api_key.masked})` : ""}
              </label>
              <div className="relative">
                <input
                  type={showSecrets.twofactor ? "text" : "password"}
                  placeholder={
                    secretStatus.twofactor_api_key?.isSet
                      ? "Leave blank to keep existing key"
                      : "Enter 2Factor API key"
                  }
                  value={secretInputs.twofactor_api_key}
                  onChange={(e) =>
                    setSecretInputs((p) => ({ ...p, twofactor_api_key: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 pr-10 text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowSecrets((s) => ({ ...s, twofactor: !s.twofactor }))}
                  className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-700"
                >
                  {showSecrets.twofactor ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                DLT Auth OTP Template Name
              </label>
              <input
                type="text"
                placeholder="e.g. AUTH_OTP_TEMPLATE"
                value={config.twofactor.sms_auth_template_name}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    twofactor: { ...p.twofactor, sms_auth_template_name: e.target.value },
                  }))
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                DLT Checkout/RTO Template Name
              </label>
              <input
                type="text"
                placeholder="e.g. COD_OTP_TEMPLATE"
                value={config.twofactor.sms_rto_template_name}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    twofactor: { ...p.twofactor, sms_rto_template_name: e.target.value },
                  }))
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono"
              />
            </div>

            <label className="flex items-center gap-2 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={config.twofactor.enable_voice_fallback}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    twofactor: { ...p.twofactor, enable_voice_fallback: e.target.checked },
                  }))
                }
                className="rounded border-slate-300 text-indigo-600"
              />
              <span className="text-xs font-medium text-slate-700">
                Enable 2Factor Voice OTP fallback when SMS fails
              </span>
            </label>
          </div>
        </div>

        {/* Google Firebase */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-amber-500" />
              <h3 className="text-sm font-bold text-slate-900">Google Firebase Phone Auth</h3>
            </div>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={config.firebase.enabled}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    firebase: { ...p.firebase, enabled: e.target.checked },
                  }))
                }
                className="rounded border-slate-300 text-amber-600"
              />
              <span className="text-xs font-bold text-slate-700">Enabled</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">API Key</label>
              <input
                type="text"
                placeholder="AIzaSy..."
                value={config.firebase.api_key}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    firebase: { ...p.firebase, api_key: e.target.value },
                  }))
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Project ID</label>
              <input
                type="text"
                placeholder="netrava-prod"
                value={config.firebase.project_id}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    firebase: { ...p.firebase, project_id: e.target.value },
                  }))
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Auth Domain</label>
              <input
                type="text"
                placeholder="netrava-prod.firebaseapp.com"
                value={config.firebase.auth_domain}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    firebase: { ...p.firebase, auth_domain: e.target.value },
                  }))
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">App ID</label>
              <input
                type="text"
                placeholder="1:123456:web:abcdef"
                value={config.firebase.app_id}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    firebase: { ...p.firebase, app_id: e.target.value },
                  }))
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                App Check reCAPTCHA Enterprise Site Key (Optional — only if App Check is Enforced)
              </label>
              <input
                type="text"
                placeholder="Leave blank if App Check -> Authentication is Unenforced"
                value={config.firebase.app_check_site_key || ""}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    firebase: { ...p.firebase, app_check_site_key: e.target.value },
                  }))
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono"
              />
            </div>
          </div>

          {config.firebase.enabled &&
            config.auth_otp.primary_provider !== "firebase" &&
            config.checkout_otp.primary_provider !== "firebase" && (
              <div className="rounded-xl bg-amber-50 border border-amber-300 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-900">
                <span>
                  Firebase is enabled, but both <strong>Auth</strong> and <strong>Checkout</strong> routing are still using{" "}
                  <strong>{config.auth_otp.primary_provider.toUpperCase()}</strong>.
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setConfig((p) => ({
                      ...p,
                      auth_otp: {
                        ...p.auth_otp,
                        primary_provider: "firebase",
                        fallback_provider:
                          p.auth_otp.fallback_provider !== "none"
                            ? p.auth_otp.fallback_provider
                            : secretStatus.msg91_auth_key?.isSet
                            ? "msg91"
                            : secretStatus.twofactor_api_key?.isSet
                            ? "2factor"
                            : "none",
                      },
                      checkout_otp: {
                        ...p.checkout_otp,
                        primary_provider: "firebase",
                        fallback_provider:
                          p.checkout_otp.fallback_provider !== "none"
                            ? p.checkout_otp.fallback_provider
                            : secretStatus.msg91_auth_key?.isSet
                            ? "msg91"
                            : secretStatus.twofactor_api_key?.isSet
                            ? "2factor"
                            : "none",
                        otp_length: 6,
                      },
                    }))
                  }
                  className="rounded-lg bg-amber-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-amber-700 shrink-0 cursor-pointer"
                >
                  Use Firebase for Auth &amp; Checkout
                </button>
              </div>
            )}

          <p className="text-[11px] text-slate-500 bg-amber-50/70 border border-amber-200/70 rounded-xl p-2.5">
            In Firebase Console → Authentication → Sign-in method, enable <strong>Phone</strong> and add your storefront domain under <strong>Authorized Domains</strong>.
          </p>
        </div>
      </div>

      {/* 5. Live OTP Test Panel */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Activity className="h-5 w-5 text-emerald-600" />
          <div>
            <h3 className="text-sm font-bold text-slate-900">Live Provider Diagnostics &amp; Test Send</h3>
            <p className="text-xs text-slate-500">
              Save your credentials first, then send a real test OTP to verify delivery &amp; template setup.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Test Mobile Number (10 digits)
            </label>
            <input
              type="tel"
              inputMode="numeric"
              placeholder="9876543210"
              value={testPhone}
              onChange={(e) => setTestPhone(sanitizeMobileNumber(e.target.value))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Provider</label>
            <select
              value={testProvider}
              onChange={(e) => setTestProvider(e.target.value as "msg91" | "2factor")}
              className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs"
            >
              <option value="msg91">MSG91</option>
              <option value="2factor">2Factor.in</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Channel / Flow</label>
            <select
              value={`${testFlow}:${testProvider === "2factor" ? "sms" : testChannel}`}
              onChange={(e) => {
                const [f, c] = e.target.value.split(":");
                setTestFlow(f as "auth" | "checkout");
                setTestChannel(c as "whatsapp" | "sms");
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs"
            >
              <option value="auth:whatsapp">Auth (WhatsApp)</option>
              <option value="auth:sms">Auth (SMS)</option>
              <option value="checkout:whatsapp">Checkout (WhatsApp)</option>
              <option value="checkout:sms">Checkout (SMS)</option>
            </select>
          </div>
          <button
            type="button"
            onClick={handleTestOtp}
            disabled={isTesting}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
          >
            {isTesting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            <span>Send Test</span>
          </button>
        </div>

        {testResult && (
          <div
            className={cn(
              "rounded-xl border p-3 text-xs space-y-1",
              testResult.success
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : "bg-rose-50 border-rose-200 text-rose-900"
            )}
          >
            <div className="font-bold flex items-center justify-between">
              <span>
                {testResult.success ? "Delivery Succeeded" : "Delivery Failed"} —{" "}
                {testResult.providerUsed} / {testResult.channelUsed}
              </span>
              <span className="font-mono">{testResult.latencyMs}ms</span>
            </div>
            {testResult.requestId && (
              <div className="font-mono text-[11px]">Request ID: {testResult.requestId}</div>
            )}
            {testResult.error && <div className="text-[11px]">{testResult.error}</div>}
          </div>
        )}
      </div>
    </form>
  );
}
