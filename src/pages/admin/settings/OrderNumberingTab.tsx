import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Hash,
  Sparkles,
  Save,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Loader2,
  Sliders,
  Layers,
  ShieldCheck,
  RefreshCw,
  Barcode as BarcodeIcon,
  History,
  Plus,
  Copy,
  Check,
  Info,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  useOrderNumberSettings,
  useOrderNumberCounters,
  useOrderNumberAuditLog,
  useUpdateOrderNumberSettings,
  useResetOrderNumberCounter,
  useNextOrderNumberEstimate,
} from "@/hooks/useOrderNumberingSettings";
import {
  DEFAULT_ORDER_NUMBER_SETTINGS,
  ORDER_NUMBER_PRESETS,
  ORDER_NUMBER_TOKENS,
  getScopeKeyForCadence,
  previewOrderNumber,
  validateOrderNumberSettings,
} from "@/lib/orderNumbering";
import type {
  OrderChannelKey,
  OrderNumberCasing,
  OrderNumberMode,
  OrderNumberResetCadence,
  OrderNumberSeparator,
  OrderNumberSettings,
} from "@/types/orderNumbering";

const CHANNEL_META: { key: OrderChannelKey; label: string; description: string }[] = [
  {
    key: "checkout",
    label: "Storefront Checkout",
    description: "Online prepaid & COD orders placed by customers",
  },
  {
    key: "admin",
    label: "Admin Manual Orders",
    description: "Phone, wholesale, or replacement orders created in Admin",
  },
  {
    key: "abandoned_cart",
    label: "Abandoned Cart Recovery",
    description: "Orders converted from recovered checkout carts",
  },
  {
    key: "deposit",
    label: "Partial COD Deposit",
    description: "Advance shipping deposit payment references",
  },
];

export function OrderNumberingTab() {
  const { data: serverSettings, isLoading } = useOrderNumberSettings();
  const { data: counters = [] } = useOrderNumberCounters();
  const { data: auditLogs = [] } = useOrderNumberAuditLog(15);
  const updateMutation = useUpdateOrderNumberSettings();
  const resetCounterMutation = useResetOrderNumberCounter();

  const [form, setForm] = useState<OrderNumberSettings>(DEFAULT_ORDER_NUMBER_SETTINGS);
  const [isDirty, setIsDirty] = useState(false);
  const [copiedPreview, setCopiedPreview] = useState(false);

  // Counter adjustment state
  const [isCounterModalOpen, setIsCounterModalOpen] = useState(false);
  const [nextSeqInput, setNextSeqInput] = useState<string>("1");
  const [counterReason, setCounterReason] = useState<string>("");

  const templateInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (serverSettings) {
      setForm(serverSettings);
      setIsDirty(false);
    }
  }, [serverSettings]);

  const updateField = <K extends keyof OrderNumberSettings>(
    key: K,
    value: OrderNumberSettings[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setIsDirty(true);
  };

  const updateChannelOverride = (
    channel: OrderChannelKey,
    patch: Partial<OrderNumberSettings["channel_overrides"][OrderChannelKey]>
  ) => {
    setForm((prev) => ({
      ...prev,
      channel_overrides: {
        ...prev.channel_overrides,
        [channel]: {
          ...prev.channel_overrides[channel],
          ...patch,
        },
      },
    }));
    setIsDirty(true);
  };

  const handleInsertToken = (token: string) => {
    const input = templateInputRef.current;
    if (!input) {
      updateField("template", `${form.template}${token}`);
      return;
    }
    const start = input.selectionStart ?? form.template.length;
    const end = input.selectionEnd ?? form.template.length;
    const nextVal =
      form.template.slice(0, start) + token + form.template.slice(end);
    updateField("template", nextVal);
    requestAnimationFrame(() => {
      input.focus();
      const cursorPos = start + token.length;
      input.setSelectionRange(cursorPos, cursorPos);
    });
  };

  const handleApplyPreset = (presetPatch: Partial<OrderNumberSettings>) => {
    setForm((prev) => ({
      ...prev,
      ...presetPatch,
    }));
    setIsDirty(true);
    toast.info("Preset loaded into editor — click Save Configuration to apply.");
  };

  const validation = useMemo(() => validateOrderNumberSettings(form), [form]);
  const nextSeqEstimate = useNextOrderNumberEstimate(form, counters, "checkout");

  const activeScopeKey = useMemo(() => {
    const chCfg = form.channel_overrides?.checkout;
    return getScopeKeyForCadence(
      form.reset_cadence,
      "checkout",
      Boolean(chCfg?.enabled && chCfg?.separate_sequence)
    );
  }, [form.reset_cadence, form.channel_overrides]);

  const activeCounterRow = useMemo(
    () => counters.find((c) => c.scope_key === activeScopeKey),
    [counters, activeScopeKey]
  );

  const previews = useMemo(() => {
    const step = Math.max(1, form.increment_step || 1);
    return {
      primary: previewOrderNumber(form, {
        seqValue: nextSeqEstimate,
        channel: "checkout",
        paymentMethod: "razorpay",
        seedIndex: 0,
        includeHashIfConfigured: true,
      }),
      primaryRaw: previewOrderNumber(form, {
        seqValue: nextSeqEstimate,
        channel: "checkout",
        paymentMethod: "razorpay",
        seedIndex: 0,
        includeHashIfConfigured: false,
      }),
      nextThree: [0, 1, 2].map((idx) =>
        previewOrderNumber(form, {
          seqValue: nextSeqEstimate + idx * step,
          channel: "checkout",
          paymentMethod: "razorpay",
          seedIndex: idx,
          includeHashIfConfigured: true,
        })
      ),
      cod: previewOrderNumber(form, {
        seqValue: nextSeqEstimate,
        channel: "checkout",
        paymentMethod: "cod",
        seedIndex: 1,
        includeHashIfConfigured: true,
      }),
      admin: previewOrderNumber(form, {
        seqValue: nextSeqEstimate,
        channel: "admin",
        paymentMethod: "cod",
        seedIndex: 2,
        includeHashIfConfigured: true,
      }),
      deposit: previewOrderNumber(form, {
        seqValue: nextSeqEstimate,
        channel: "deposit",
        paymentMethod: "razorpay",
        seedIndex: 3,
        includeHashIfConfigured: true,
      }),
    };
  }, [form, nextSeqEstimate]);

  const handleSave = async () => {
    if (!validation.valid) {
      toast.error(validation.errors[0] || "Please fix validation errors before saving.");
      return;
    }
    try {
      await updateMutation.mutateAsync(form);
      setIsDirty(false);
      toast.success("Order ID configuration saved!", {
        description: `New orders will be issued using pattern "${previews.primaryRaw}".`,
      });
    } catch (err: any) {
      toast.error(err.message || "Failed to save Order ID settings.");
    }
  };

  const handleDiscard = () => {
    if (serverSettings) {
      setForm(serverSettings);
      setIsDirty(false);
    }
  };

  const handleCopyPreview = () => {
    navigator.clipboard.writeText(previews.primaryRaw);
    setCopiedPreview(true);
    setTimeout(() => setCopiedPreview(false), 1800);
  };

  const handleOpenCounterModal = () => {
    setNextSeqInput(String(nextSeqEstimate));
    setCounterReason("");
    setIsCounterModalOpen(true);
  };

  const handleConfirmCounterReset = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(nextSeqInput, 10);
    if (!Number.isFinite(parsed) || parsed < 1) {
      toast.error("Please enter a valid positive number (>= 1).");
      return;
    }
    try {
      await resetCounterMutation.mutateAsync({
        scopeKey: activeScopeKey,
        nextNumber: parsed,
        reason: counterReason.trim() || undefined,
      });
      toast.success(`Next sequence number updated to ${parsed} for scope "${activeScopeKey}".`);
      setIsCounterModalOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to update sequence counter.");
    }
  };

  if (isLoading && !serverSettings) {
    return (
      <div className="flex min-h-[300px] items-center justify-center rounded-2xl border border-slate-200 bg-white">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── 1. Header & Save Bar ── */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200/60">
              <Hash className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold font-heading text-slate-900">
                Order ID &amp; Numbering Studio
              </h2>
              <p className="text-xs text-slate-500">
                Customize order prefixes, suffixes, date/FY tokens, sequence padding, and per-channel rules. Existing orders remain immutable.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {isDirty && (
            <button
              type="button"
              onClick={handleDiscard}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Discard</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={updateMutation.isPending || !validation.valid}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:from-emerald-700 hover:to-teal-700 transition cursor-pointer disabled:opacity-50"
          >
            {updateMutation.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            <span>Save Configuration</span>
          </button>
        </div>
      </div>

      {/* ── 2. Live Preview & Safety Readiness Card ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 p-5 text-white shadow-sm space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              <Sparkles className="h-3 w-3" />
              Live Order ID Preview
            </span>
            <div className="mt-2 flex items-center gap-2.5">
              <span className="font-mono text-2xl sm:text-3xl font-black tracking-tight text-white">
                {previews.primary}
              </span>
              <button
                type="button"
                onClick={handleCopyPreview}
                className="rounded-lg border border-white/15 bg-white/10 p-1.5 text-slate-300 hover:bg-white/20 hover:text-white transition cursor-pointer"
                title="Copy sample Order ID"
              >
                {copiedPreview ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-col items-start sm:items-end gap-1.5">
            <div className="flex items-center gap-2 text-xs">
              <BarcodeIcon className="h-4 w-4 text-emerald-400" />
              <span
                className={cn(
                  "font-mono font-bold",
                  validation.estimatedLength > 32
                    ? "text-rose-400"
                    : validation.estimatedLength > 24
                    ? "text-amber-300"
                    : "text-emerald-300"
                )}
              >
                {validation.estimatedLength} / 32 chars
              </span>
              <span className="text-slate-400">Code128 &amp; Razorpay safe</span>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] uppercase tracking-wider text-slate-400">Next 3:</span>
              {previews.nextThree.map((sample, i) => (
                <span
                  key={i}
                  className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-200"
                >
                  {sample}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Channel Preview Strip */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 pt-3 border-t border-white/10 text-xs">
          <div className="rounded-xl bg-white/5 px-3 py-2 flex items-center justify-between">
            <span className="text-slate-400">COD Checkout</span>
            <span className="font-mono font-bold text-slate-100">{previews.cod}</span>
          </div>
          <div className="rounded-xl bg-white/5 px-3 py-2 flex items-center justify-between">
            <span className="text-slate-400">Admin Manual</span>
            <span className="font-mono font-bold text-slate-100">{previews.admin}</span>
          </div>
          <div className="rounded-xl bg-white/5 px-3 py-2 flex items-center justify-between">
            <span className="text-slate-400">COD Deposit Ref</span>
            <span className="font-mono font-bold text-slate-100">{previews.deposit}</span>
          </div>
        </div>

        {/* Validation Messages */}
        {validation.errors.length > 0 && (
          <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200 space-y-1">
            {validation.errors.map((err, i) => (
              <div key={i} className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                <span>{err}</span>
              </div>
            ))}
          </div>
        )}
        {validation.warnings.length > 0 && (
          <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200 space-y-1">
            {validation.warnings.map((w, i) => (
              <div key={i} className="flex items-center gap-2">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── 3. Quick Presets ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
            Quick Format Presets
          </h3>
          <span className="text-[11px] text-slate-400">
            Click a preset to populate prefix, suffix &amp; pattern
          </span>
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {ORDER_NUMBER_PRESETS.map((preset) => {
            const isSelected =
              form.template === preset.patch.template &&
              form.prefix === preset.patch.prefix &&
              (preset.patch.suffix ?? form.suffix) === form.suffix;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleApplyPreset(preset.patch)}
                className={cn(
                  "rounded-xl border p-3 text-left transition cursor-pointer",
                  isSelected
                    ? "border-emerald-500 bg-emerald-50/50 ring-1 ring-emerald-500/20"
                    : "border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-white"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900">{preset.name}</span>
                  {isSelected && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />}
                </div>
                <p className="mt-1 text-[11px] text-slate-500 leading-snug">
                  {preset.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── 4. Prefix, Suffix & Dynamic Template Builder ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-5">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Sliders className="h-4 w-4 text-emerald-600" />
          <h3 className="text-sm font-bold font-heading text-slate-900">
            Prefix, Suffix &amp; Pattern Builder
          </h3>
        </div>

        {/* Mode Selector */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
            Generation Mode
          </label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {(
              [
                {
                  id: "sequential",
                  title: "Sequential",
                  desc: "Strictly incrementing atomic counter (e.g. INK-2627-00001)",
                },
                {
                  id: "hybrid",
                  title: "Hybrid (Seq + Salt)",
                  desc: "Sequential + random check token to hide order volume",
                },
                {
                  id: "random",
                  title: "Randomized",
                  desc: "Non-guessable random codes with collision guard",
                },
              ] as { id: OrderNumberMode; title: string; desc: string }[]
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => updateField("mode", m.id)}
                className={cn(
                  "rounded-xl border p-3 text-left transition cursor-pointer",
                  form.mode === m.id
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                )}
              >
                <span className="block text-xs font-bold">{m.title}</span>
                <span
                  className={cn(
                    "mt-0.5 block text-[11px]",
                    form.mode === m.id ? "text-slate-300" : "text-slate-500"
                  )}
                >
                  {m.desc}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Prefix / Suffix / Separator / Casing */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Prefix
            </label>
            <input
              type="text"
              maxLength={16}
              value={form.prefix}
              onChange={(e) => updateField("prefix", e.target.value.replace(/[^A-Za-z0-9/_-]/g, ""))}
              placeholder="e.g. INK"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
            <span className="mt-1 block text-[10px] text-slate-400">
              Used by <code>{"{PREFIX}"}</code> token (leave blank to omit)
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Suffix
            </label>
            <input
              type="text"
              maxLength={16}
              value={form.suffix}
              onChange={(e) => updateField("suffix", e.target.value.replace(/[^A-Za-z0-9/_-]/g, ""))}
              placeholder="e.g. IN or WEB"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
            <span className="mt-1 block text-[10px] text-slate-400">
              Used by <code>{"{SUFFIX}"}</code> token (optional)
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Separator
            </label>
            <select
              value={form.separator}
              onChange={(e) => updateField("separator", e.target.value as OrderNumberSeparator)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
            >
              <option value="-">Hyphen ( - )</option>
              <option value="/">Slash ( / )</option>
              <option value="_">Underscore ( _ )</option>
              <option value="">None (Compact)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Letter Casing
            </label>
            <select
              value={form.casing}
              onChange={(e) => updateField("casing", e.target.value as OrderNumberCasing)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
            >
              <option value="uppercase">UPPERCASE (Recommended)</option>
              <option value="lowercase">lowercase</option>
              <option value="preserve">Preserve Exact Case</option>
            </select>
          </div>
        </div>

        {/* Pattern Input & Token Chips */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
              Format Template Pattern
            </label>
            <button
              type="button"
              onClick={() => updateField("template", "{PREFIX}{SEP}{FY}{SEP}{SEQ}{SEP}{SUFFIX}")}
              className="text-[11px] font-semibold text-emerald-600 hover:text-emerald-700 cursor-pointer"
            >
              Include Prefix &amp; Suffix Tokens
            </button>
          </div>
          <input
            ref={templateInputRef}
            type="text"
            value={form.template}
            onChange={(e) => updateField("template", e.target.value)}
            placeholder="{PREFIX}{SEP}{FY}{SEP}{SEQ}{SEP}{SUFFIX}"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-xs font-mono font-bold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-hidden"
          />

          <div>
            <p className="text-[11px] font-semibold text-slate-500 mb-1.5">
              Click any dynamic token to insert at cursor:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {ORDER_NUMBER_TOKENS.map((t) => (
                <button
                  key={t.token}
                  type="button"
                  onClick={() => handleInsertToken(t.token)}
                  title={`${t.description} (e.g. ${t.example})`}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-mono font-bold text-slate-700 hover:border-emerald-400 hover:bg-emerald-50/60 hover:text-emerald-800 transition cursor-pointer"
                >
                  <Plus className="h-3 w-3 text-emerald-600" />
                  <span>{t.token}</span>
                  <span className="font-sans font-normal text-slate-400">({t.example})</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── 5. Sequence, Padding & Reset Cadence ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <RefreshCw className="h-4 w-4 text-emerald-600" />
            <h3 className="text-sm font-bold font-heading text-slate-900">
              Sequence Counter &amp; Auto-Reset Policy
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-bold text-slate-700">
              Active Scope: {activeScopeKey} • Next #{nextSeqEstimate}
            </span>
            <button
              type="button"
              onClick={handleOpenCounterModal}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              Adjust Counter
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Zero-Padding Digits
            </label>
            <input
              type="number"
              min={3}
              max={10}
              value={form.padding_length}
              onChange={(e) => updateField("padding_length", Math.max(3, Math.min(10, Number(e.target.value) || 5)))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
            <span className="mt-1 block text-[10px] text-slate-400">
              e.g. 5 digits → 00001
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Starting Number
            </label>
            <input
              type="number"
              min={1}
              value={form.start_number}
              onChange={(e) => updateField("start_number", Math.max(1, Number(e.target.value) || 1))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
            <span className="mt-1 block text-[10px] text-slate-400">
              Used when a new period scope starts
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Increment Step
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={form.increment_step}
              onChange={(e) => updateField("increment_step", Math.max(1, Math.min(100, Number(e.target.value) || 1)))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Auto-Reset Cadence
            </label>
            <select
              value={form.reset_cadence}
              onChange={(e) => updateField("reset_cadence", e.target.value as OrderNumberResetCadence)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
            >
              <option value="financial_year">Financial Year (Apr 1st)</option>
              <option value="yearly">Calendar Year (Jan 1st)</option>
              <option value="monthly">Monthly</option>
              <option value="daily">Daily (IST)</option>
              <option value="never">Never (Continuous)</option>
            </select>
          </div>
        </div>

        {/* Random Token Settings */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-3 border-t border-slate-100">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Default Random Token Length (<code>{"{RAND}"}</code>)
            </label>
            <input
              type="number"
              min={2}
              max={10}
              value={form.random_length}
              onChange={(e) => updateField("random_length", Math.max(2, Math.min(10, Number(e.target.value) || 4)))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Random Character Set
            </label>
            <select
              value={form.random_charset}
              onChange={(e) => updateField("random_charset", e.target.value as "numeric" | "alphanumeric")}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
            >
              <option value="alphanumeric">Alphanumeric (omits 0/O/1/I/L for readability)</option>
              <option value="numeric">Numeric Only (0–9)</option>
            </select>
          </div>
        </div>
      </div>

      {/* ── 6. Channel Overrides & Governance ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-5">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Layers className="h-4 w-4 text-emerald-600" />
          <h3 className="text-sm font-bold font-heading text-slate-900">
            Channel Overrides &amp; Admin Governance
          </h3>
        </div>

        {/* Display & Override Toggles */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3.5 cursor-pointer hover:bg-slate-50/70 transition">
            <input
              type="checkbox"
              checked={form.show_hash_prefix}
              onChange={(e) => updateField("show_hash_prefix", e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded text-emerald-600 cursor-pointer"
            />
            <div>
              <span className="block text-xs font-bold text-slate-900">
                Display Leading <code>#</code> in UI
              </span>
              <span className="block text-[11px] text-slate-500 mt-0.5">
                Renders <code>#{previews.primaryRaw}</code> visually while storing clean <code>{previews.primaryRaw}</code> for URLs, barcodes, and Razorpay receipts.
              </span>
            </div>
          </label>

          <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3.5 cursor-pointer hover:bg-slate-50/70 transition">
            <input
              type="checkbox"
              checked={form.allow_admin_override}
              onChange={(e) => updateField("allow_admin_override", e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded text-emerald-600 cursor-pointer"
            />
            <div>
              <span className="block text-xs font-bold text-slate-900">
                Allow Manual Order ID Override
              </span>
              <span className="block text-[11px] text-slate-500 mt-0.5">
                Permits admins creating or editing orders in Admin Order Form to enter a custom Order ID (verified unique).
              </span>
            </div>
          </label>
        </div>

        {/* Per-Channel Prefix/Suffix Overrides */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>Per-Channel Prefix &amp; Suffix Overrides</span>
          </div>

          <div className="space-y-2.5">
            {CHANNEL_META.map((ch) => {
              const cfg = form.channel_overrides?.[ch.key] || {
                enabled: false,
                prefix: form.prefix,
                suffix: "",
                separate_sequence: false,
              };
              return (
                <div
                  key={ch.key}
                  className={cn(
                    "rounded-xl border p-3.5 transition",
                    cfg.enabled
                      ? "border-emerald-200 bg-emerald-50/20"
                      : "border-slate-200 bg-slate-50/40"
                  )}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <label className="flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cfg.enabled}
                        onChange={(e) =>
                          updateChannelOverride(ch.key, { enabled: e.target.checked })
                        }
                        className="h-4 w-4 rounded text-emerald-600 cursor-pointer"
                      />
                      <div>
                        <span className="block text-xs font-bold text-slate-900">
                          {ch.label}
                        </span>
                        <span className="block text-[11px] text-slate-500">
                          {ch.description}
                        </span>
                      </div>
                    </label>

                    {cfg.enabled && (
                      <span className="font-mono text-[11px] font-bold text-emerald-700 bg-emerald-100/70 px-2.5 py-0.5 rounded-md w-fit">
                        {previewOrderNumber(form, {
                          seqValue: nextSeqEstimate,
                          channel: ch.key,
                        })}
                      </span>
                    )}
                  </div>

                  {cfg.enabled && (
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3 pt-3 border-t border-emerald-100">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                          Channel Prefix
                        </label>
                        <input
                          type="text"
                          maxLength={16}
                          value={cfg.prefix ?? ""}
                          onChange={(e) =>
                            updateChannelOverride(ch.key, {
                              prefix: e.target.value.replace(/[^A-Za-z0-9/_-]/g, ""),
                            })
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                          Channel Suffix
                        </label>
                        <input
                          type="text"
                          maxLength={16}
                          value={cfg.suffix ?? ""}
                          onChange={(e) =>
                            updateChannelOverride(ch.key, {
                              suffix: e.target.value.replace(/[^A-Za-z0-9/_-]/g, ""),
                            })
                          }
                          placeholder="Optional"
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                        />
                      </div>
                      <label className="flex items-center gap-2 self-end pb-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(cfg.separate_sequence)}
                          onChange={(e) =>
                            updateChannelOverride(ch.key, {
                              separate_sequence: e.target.checked,
                            })
                          }
                          className="h-3.5 w-3.5 rounded text-emerald-600 cursor-pointer"
                        />
                        <span className="text-[11px] font-semibold text-slate-700">
                          Dedicated Sequence Counter
                        </span>
                      </label>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── 7. Audit Log ── */}
      {auditLogs.length > 0 && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <History className="h-4 w-4 text-slate-500" />
            <h3 className="text-sm font-bold font-heading text-slate-900">
              Recent Numbering Audit Trail
            </h3>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {auditLogs.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between py-2.5 gap-1"
              >
                <div>
                  <span className="font-bold text-slate-800">
                    {entry.action === "counter_reset" ? "Sequence Counter Adjusted" : "Configuration Updated"}
                  </span>
                  {entry.reason && (
                    <span className="text-slate-500"> — {entry.reason}</span>
                  )}
                </div>
                <div className="text-[11px] text-slate-400">
                  {entry.actor_email || "Admin"} •{" "}
                  {new Date(entry.created_at).toLocaleString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Counter Adjustment Modal ── */}
      {isCounterModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <form
            onSubmit={handleConfirmCounterReset}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4"
          >
            <div>
              <h3 className="text-base font-extrabold font-heading text-slate-900">
                Adjust Sequence Counter
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Scope: <code className="font-mono font-bold text-slate-700">{activeScopeKey}</code>{" "}
                (current last issued: {activeCounterRow?.last_value ?? 0})
              </p>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-800 flex items-start gap-2">
              <Info className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
              <span>
                Setting a number lower than already-issued IDs in this scope will automatically skip past existing order numbers to avoid duplicates.
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Next Sequence Number
              </label>
              <input
                type="number"
                min={1}
                required
                value={nextSeqInput}
                onChange={(e) => setNextSeqInput(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Reason (Audit Log)
              </label>
              <input
                type="text"
                value={counterReason}
                onChange={(e) => setCounterReason(e.target.value)}
                placeholder="e.g. Migrating from Shopify starting at 10500"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsCounterModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={resetCounterMutation.isPending}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer disabled:opacity-50"
              >
                {resetCounterMutation.isPending && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                <span>Update Counter</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
