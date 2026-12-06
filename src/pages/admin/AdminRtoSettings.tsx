import React, { useEffect } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Settings,
  ShieldAlert,
  Save,
  RotateCcw,
  Power,
  Clock,
  Coins,
  CreditCard,
  MessageSquare,
  Truck,
  Plus,
  Trash2,
  HelpCircle,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { RtoSubNav } from "@/components/admin/RtoSubNav";
import { useRtoSettings, useUpdateRtoSettings } from "@/hooks/useAdminRto";
import { DEFAULT_RTO_CONFIG, type RtoConfig } from "@/types/rto";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// Zod Schema for RTO Settings Form
const rtoSettingsSchema = z.object({
  global_cod_enabled: z.boolean(),
  cod_min_cart_value: z.number().min(0, "Min cart value must be positive"),
  cod_max_cart_value: z.number().min(100, "Max cart value must be at least ₹100"),
  risk_score_thresholds: z.object({
    low_max: z.number().min(1).max(99),
    medium_max: z.number().min(1).max(99),
    high_max: z.number().min(1).max(99),
    critical_max: z.number().min(1).max(99),
  }),
  otp_verification: z.object({
    enabled: z.boolean(),
    method: z.enum(["whatsapp", "sms", "both"]),
    expiry_minutes: z.number().min(1).max(60),
    provider: z.enum(["msg91", "2factor", "firebase", "custom"]),
  }),
  wa_interactive_confirmation: z.object({
    enabled: z.boolean(),
    template_name: z.string().min(1, "Template name required"),
    timeout_hours: z.number().min(1).max(72),
  }),
  prepaid_incentive: z.object({
    enabled: z.boolean(),
    discount_type: z.enum(["fixed", "percentage"]),
    discount_value: z.number().min(1),
    min_risk_score: z.number().min(0).max(100),
    message: z.string().min(1, "Incentive message required"),
  }),
  partial_deposit: z.object({
    enabled: z.boolean(),
    default_amount: z.number().min(1),
    message: z.string().min(1, "Deposit message required"),
  }),
  ndr_automation: z.object({
    enabled: z.boolean(),
    first_attempt_action: z.string(),
    second_attempt_action: z.string(),
    third_attempt_action: z.string(),
    reschedule_window_hours: z.number().min(1),
  }),
  high_risk_time_windows: z.array(
    z.object({
      start: z.string(),
      end: z.string(),
      action: z.string(),
    })
  ),
  auto_rto_cost_per_shipment: z.number().min(0),
});

type RtoSettingsFormValues = z.infer<typeof rtoSettingsSchema>;

export default function AdminRtoSettings() {
  const { data: currentSettings, isLoading } = useRtoSettings();
  const updateSettingsMutation = useUpdateRtoSettings();

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { isDirty, isSubmitting, errors },
  } = useForm<RtoSettingsFormValues>({
    resolver: zodResolver(rtoSettingsSchema),
    defaultValues: DEFAULT_RTO_CONFIG,
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "high_risk_time_windows",
  });

  // Sync loaded remote settings into form
  useEffect(() => {
    if (currentSettings) {
      reset(currentSettings);
    }
  }, [currentSettings, reset]);

  const globalCodWatch = watch("global_cod_enabled");
  const otpEnabledWatch = watch("otp_verification.enabled");
  const prepaidIncentiveWatch = watch("prepaid_incentive.enabled");
  const partialDepositWatch = watch("partial_deposit.enabled");
  const ndrEnabledWatch = watch("ndr_automation.enabled");

  // On Form Submit
  const onSubmit = async (data: RtoSettingsFormValues) => {
    try {
      await updateSettingsMutation.mutateAsync(data as RtoConfig);
      toast.success("RTO control rules updated successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to save settings");
    }
  };

  // Reset to Defaults
  const handleResetDefaults = () => {
    if (window.confirm("Reset all RTO configuration parameters to default recommended values?")) {
      reset(DEFAULT_RTO_CONFIG);
      toast.info("Reset to factory defaults. Click 'Save Changes' to persist.");
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Sub-Navigation */}
      <RtoSubNav
        activeTab="settings"
        title="RTO Rules & Risk Configuration"
        description="Fine-tune algorithmic risk score thresholds, OTP verification triggers, prepaid nudges & NDR automation"
      />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Floating Action Bar */}
        <div className="sticky top-16 z-20 flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white/95 backdrop-blur-md p-4 shadow-md">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "h-2.5 w-2.5 rounded-full",
                isDirty ? "bg-amber-500 animate-pulse" : "bg-emerald-500"
              )}
            />
            <span className="text-xs font-bold text-slate-800">
              {isDirty ? "Unsaved configuration changes" : "All rules up to date"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer shadow-2xs"
            >
              <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
              <span>Defaults</span>
            </button>
            <button
              type="submit"
              disabled={isSubmitting || updateSettingsMutation.isPending}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              <span>{isSubmitting || updateSettingsMutation.isPending ? "Saving..." : "Save Settings"}</span>
            </button>
          </div>
        </div>

        {/* ─── SECTION 1: GLOBAL MASTER COD SWITCH ────────────────────── */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
              <Power className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 font-heading">
                Global Cash on Delivery (COD) Master Switch
              </h3>
              <p className="text-xs text-slate-600 font-medium">
                Instantly enable or suspend COD storewide across all checkout channels
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex items-center justify-between">
            <div>
              <span className="text-sm font-bold text-slate-900 block">
                Enable Cash on Delivery Platform-Wide
              </span>
              <span className="text-xs text-slate-600 font-medium">
                When disabled, all checkouts mandate online UPI, Credit/Debit Card or Netbanking.
              </span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                {...register("global_cod_enabled")}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600" />
            </label>
          </div>
        </div>

        {/* ─── SECTION 2: CART VALUE LIMITS ───────────────────────────── */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700 border border-blue-200">
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 font-heading">
                Cart Value Thresholds (COD Limits)
              </h3>
              <p className="text-xs text-slate-600 font-medium">
                Define the minimum and maximum order totals eligible for COD checkout
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Minimum COD Cart Value (₹)
              </label>
              <input
                type="number"
                {...register("cod_min_cart_value", { valueAsNumber: true })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
              <p className="mt-1 text-[11px] text-slate-500 font-medium">Orders below this amount require online payment.</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Maximum COD Cart Value (₹)
              </label>
              <input
                type="number"
                {...register("cod_max_cart_value", { valueAsNumber: true })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
              <p className="mt-1 text-[11px] text-slate-500 font-medium">Orders above this limit mandate partial deposit or prepaid.</p>
            </div>
          </div>
        </div>

        {/* ─── SECTION 3: RISK SCORE THRESHOLDS ────────────────────────── */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-700 border border-orange-200">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 font-heading">
                Risk Score Tier Boundaries (0 - 100)
              </h3>
              <p className="text-xs text-slate-600 font-medium">
                Upper limit cutoffs for each algorithmic risk classification tier
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-bold text-emerald-800 mb-1">
                🟢 Low Risk Max Score (Auto-Approve)
              </label>
              <input
                type="number"
                {...register("risk_score_thresholds.low_max", { valueAsNumber: true })}
                className="w-full rounded-xl border border-emerald-300 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
              <p className="mt-1 text-[11px] text-slate-500 font-medium">0 to X → Dispatched immediately</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-amber-800 mb-1">
                🟡 Medium Risk Max Score (Require OTP)
              </label>
              <input
                type="number"
                {...register("risk_score_thresholds.medium_max", { valueAsNumber: true })}
                className="w-full rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
              <p className="mt-1 text-[11px] text-slate-500 font-medium">Low to X → OTP verification</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-orange-800 mb-1">
                🟠 High Risk Max Score (Queue &amp; Nudge)
              </label>
              <input
                type="number"
                {...register("risk_score_thresholds.high_max", { valueAsNumber: true })}
                className="w-full rounded-xl border border-orange-300 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
              <p className="mt-1 text-[11px] text-slate-500 font-medium">Med to X → Prepaid discount nudge</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-rose-800 mb-1">
                🔴 Critical Risk Max Score (Deposit)
              </label>
              <input
                type="number"
                {...register("risk_score_thresholds.critical_max", { valueAsNumber: true })}
                className="w-full rounded-xl border border-rose-300 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
              <p className="mt-1 text-[11px] text-slate-500 font-medium">High to X → Advance deposit / Above = Block</p>
            </div>
          </div>
        </div>

        {/* ─── SECTION 4: OTP & WHATSAPP CONFIRMATION ──────────────────── */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* OTP Settings */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Clock className="h-5 w-5 text-emerald-700" />
                <h3 className="text-sm sm:text-base font-bold text-slate-900 font-heading">
                  OTP Verification Gate
                </h3>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" {...register("otp_verification.enabled")} className="sr-only peer" />
                <div className="w-9 h-5 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600" />
              </label>
            </div>

            {otpEnabledWatch && (
              <div className="space-y-3 pt-2">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1">
                      Delivery Channel
                    </label>
                    <select
                      {...register("otp_verification.method")}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden cursor-pointer font-medium"
                    >
                      <option value="whatsapp">WhatsApp (Recommended)</option>
                      <option value="sms">SMS Text Message</option>
                      <option value="both">Both (WhatsApp + SMS)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1">
                      Expiry (Minutes)
                    </label>
                    <input
                      type="number"
                      {...register("otp_verification.expiry_minutes", { valueAsNumber: true })}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    SMS/WhatsApp Provider
                  </label>
                  <select
                    {...register("otp_verification.provider")}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden cursor-pointer font-medium"
                  >
                    <option value="msg91">MSG91 Enterprise Gateway</option>
                    <option value="2factor">2Factor.in SMS / Voice</option>
                    <option value="firebase">Google Firebase Phone Auth</option>
                    <option value="custom">Custom Webhook Gateway</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* WhatsApp Interactive Confirmation */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <MessageSquare className="h-5 w-5 text-emerald-700" />
                <h3 className="text-sm sm:text-base font-bold text-slate-900 font-heading">
                  WhatsApp Interactive Buttons
                </h3>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  {...register("wa_interactive_confirmation.enabled")}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600" />
              </label>
            </div>

            <div className="space-y-3 pt-2">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  WhatsApp Cloud Template Name
                </label>
                <input
                  type="text"
                  {...register("wa_interactive_confirmation.template_name")}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Confirmation Timeout (Hours)
                </label>
                <input
                  type="number"
                  {...register("wa_interactive_confirmation.timeout_hours", { valueAsNumber: true })}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
                <p className="mt-1 text-[11px] text-slate-500 font-medium">Order is routed to verification queue if unconfirmed.</p>
              </div>
            </div>
          </div>
        </div>

        {/* ─── SECTION 5: PREPAID INCENTIVE & PARTIAL DEPOSIT ─────────── */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Prepaid Conversion Incentive */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Sparkles className="h-5 w-5 text-indigo-700" />
                <h3 className="text-sm sm:text-base font-bold text-slate-900 font-heading">
                  Prepaid Conversion Incentive Nudge
                </h3>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" {...register("prepaid_incentive.enabled")} className="sr-only peer" />
                <div className="w-9 h-5 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600" />
              </label>
            </div>

            {prepaidIncentiveWatch && (
              <div className="space-y-3 pt-2">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1">
                      Discount Type
                    </label>
                    <select
                      {...register("prepaid_incentive.discount_type")}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden cursor-pointer font-medium"
                    >
                      <option value="fixed">Fixed Amount (₹)</option>
                      <option value="percentage">Percentage (%)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1">
                      Discount Value
                    </label>
                    <input
                      type="number"
                      {...register("prepaid_incentive.discount_value", { valueAsNumber: true })}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Display Banner Message
                  </label>
                  <input
                    type="text"
                    {...register("prepaid_incentive.message")}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Partial Deposit */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Coins className="h-5 w-5 text-amber-700" />
                <h3 className="text-sm sm:text-base font-bold text-slate-900 font-heading">
                  Partial Advance Shipping Deposit
                </h3>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" {...register("partial_deposit.enabled")} className="sr-only peer" />
                <div className="w-9 h-5 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600" />
              </label>
            </div>

            {partialDepositWatch && (
              <div className="space-y-3 pt-2">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Default Advance Deposit Amount (₹)
                  </label>
                  <input
                    type="number"
                    {...register("partial_deposit.default_amount", { valueAsNumber: true })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Customer Notification Message
                  </label>
                  <textarea
                    rows={2}
                    {...register("partial_deposit.message")}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2 text-xs text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ─── SECTION 6: NDR AUTOMATION & CARRIER COSTS ───────────────── */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-700 border border-purple-200">
                <Truck className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 font-heading">
                  NDR (Non-Delivery Report) Automated Outreach
                </h3>
                <p className="text-xs text-slate-600 font-medium">
                  Carrier webhook integration actions for failed delivery attempts
                </p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" {...register("ndr_automation.enabled")} className="sr-only peer" />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600" />
            </label>
          </div>

          {ndrEnabledWatch && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 pt-2">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  1st Failed Attempt Action
                </label>
                <select
                  {...register("ndr_automation.first_attempt_action")}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-emerald-500 cursor-pointer font-medium"
                >
                  <option value="wa_reschedule">Auto WhatsApp Reschedule Link</option>
                  <option value="sms_reschedule">Auto SMS Reschedule Link</option>
                  <option value="admin_alert">Alert Admin Directly</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  2nd Failed Attempt Action
                </label>
                <select
                  {...register("ndr_automation.second_attempt_action")}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-emerald-500 cursor-pointer font-medium"
                >
                  <option value="sms_and_admin_alert">SMS + Priority Admin Alert</option>
                  <option value="agent_call">Mandatory Agent Phone Call</option>
                  <option value="auto_rto">Initiate Return Immediately</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  3rd Failed Attempt Action
                </label>
                <select
                  {...register("ndr_automation.third_attempt_action")}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-emerald-500 cursor-pointer font-medium"
                >
                  <option value="auto_rto">Auto Initiate RTO to Warehouse</option>
                  <option value="hold_at_hub">Hold at Hub for 48h</option>
                </select>
              </div>
            </div>
          )}
        </div>

        {/* ─── SECTION 7: HIGH-RISK TIME WINDOWS & AUTO RTO COST ───────── */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* High-Risk Time Windows */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 font-heading">
                  High-Risk Time Windows
                </h3>
                <p className="text-xs text-slate-600 font-medium">
                  Enforce strict rules (such as mandatory OTP) during late-night impulse hours
                </p>
              </div>
              <button
                type="button"
                onClick={() => append({ start: "23:00", end: "05:00", action: "require_otp" })}
                className="inline-flex items-center gap-1 rounded-xl bg-slate-100 hover:bg-slate-200 px-3 py-1.5 text-xs font-bold text-slate-800 transition-colors cursor-pointer shadow-2xs"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Window</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {fields.map((field, index) => (
                <div
                  key={field.id}
                  className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 bg-slate-50/70"
                >
                  <div className="flex-1 grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                        Start Time
                      </label>
                      <input
                        type="time"
                        {...register(`high_risk_time_windows.${index}.start` as const)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 font-mono font-medium"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                        End Time
                      </label>
                      <input
                        type="time"
                        {...register(`high_risk_time_windows.${index}.end` as const)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 font-mono font-medium"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                        Action
                      </label>
                      <select
                        {...register(`high_risk_time_windows.${index}.action` as const)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 font-medium cursor-pointer"
                      >
                        <option value="require_otp">Mandate OTP</option>
                        <option value="block_cod">Block COD</option>
                        <option value="require_deposit">Require Deposit</option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => remove(index)}
                    className="rounded-lg p-1.5 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Average RTO Cost per Shipment */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-4 flex flex-col justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 font-heading">
                Logistics Loss Rate
              </h3>
              <p className="text-xs text-slate-600 font-medium">
                Estimated average 2-way forward + reverse courier charge per returned parcel
              </p>

              <div className="mt-4">
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Estimated RTO Cost per Shipment (₹)
                </label>
                <input
                  type="number"
                  {...register("auto_rto_cost_per_shipment", { valueAsNumber: true })}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 p-3 border border-slate-200 text-[11px] text-slate-600 space-y-1 font-medium">
              <p>Used to calculate telemetry cost savings across dashboard &amp; analytics views.</p>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
