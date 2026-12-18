import React, { useState, useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import {
  Settings,
  Save,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  Upload,
  Download,
  FileText,
  ShieldCheck,
  Building2,
  Percent,
  Hash,
  Truck,
  Check,
  X,
  Loader2,
  ExternalLink,
  Info,
  Image as ImageIcon,
  Sparkles,
  Receipt,
  HelpCircle,
  History,
  User,
  Clock,
} from "lucide-react";
import { GstSubNav } from "@/components/admin/GstSubNav";
import { useAuth } from "@/hooks/useAuth";
import { useGstAuditLog } from "@/hooks/useGstAuditLog";
import {
  useGstSettings,
  useUpdateGstSettings,
  DEFAULT_GST_SETTINGS,
} from "@/hooks/useGstSettings";
import {
  GST_STATE_CODES,
  isValidGstin,
  getStateNameByCode,
  extractStateCodeFromGstin,
} from "@/lib/gst/stateCodes";
import {
  getCurrentFY,
  formatFY,
  generateInvoiceNumber,
  generateCreditNoteNumber,
} from "@/lib/gst/gstUtils";
import { supabase } from "@/lib/supabase";
import type { GstSettings, TaxModel, RoundingMode, InvoiceTrigger, PlaceOfSupplySource } from "@/types/gst";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { validateUploadedFile } from "@/utils/security";

export default function AdminGstSettings() {
  const { profile } = useAuth();
  const isAdmin = profile?.role === "admin";

  const { data: serverSettings, isLoading, isError, refetch } = useGstSettings();
  const updateMutation = useUpdateGstSettings();
  const { data: auditLogs = [] } = useGstAuditLog(25);

  // Local Form State
  const [form, setForm] = useState<GstSettings>(DEFAULT_GST_SETTINGS);
  const [isDirty, setIsDirty] = useState(false);

  // Sync server data to local form on load
  useEffect(() => {
    if (serverSettings) {
      setForm(serverSettings);
      setIsDirty(false);
    }
  }, [serverSettings]);

  // Track field changes
  const updateField = <K extends keyof GstSettings>(key: K, value: GstSettings[K]) => {
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));
    setIsDirty(true);
  };

  const updateRegAddress = (field: string, value: string) => {
    setForm((prev) => ({
      ...prev,
      reg_address: {
        ...(prev.reg_address || DEFAULT_GST_SETTINGS.reg_address!),
        [field]: value,
      },
    }));
    setIsDirty(true);
  };

  // State selection handler
  const handleStateChange = (code: string) => {
    const stateObj = GST_STATE_CODES.find((s) => s.code === code);
    if (stateObj) {
      setForm((prev) => ({
        ...prev,
        state_code: stateObj.code,
        state_name: stateObj.name,
        reg_address: {
          ...(prev.reg_address || DEFAULT_GST_SETTINGS.reg_address!),
          state: stateObj.name,
          state_code: stateObj.code,
        },
      }));
      setIsDirty(true);
    }
  };

  // GSTIN live validation & state extraction
  const gstinInput = (form.gstin || "").trim().toUpperCase();
  const isGstinValid = useMemo(() => {
    if (!gstinInput) return true; // empty is allowed when disabled
    return isValidGstin(gstinInput);
  }, [gstinInput]);

  const gstinStateName = useMemo(() => {
    if (!gstinInput || gstinInput.length < 2) return null;
    const code = extractStateCodeFromGstin(gstinInput);
    return code ? getStateNameByCode(code) : null;
  }, [gstinInput]);

  // Live numbering previews
  const currentFY = getCurrentFY();
  const invoicePreview = useMemo(() => {
    return generateInvoiceNumber(
      form.invoice_prefix || "INV",
      currentFY,
      (form.invoice_counter || 0) + 1,
      6
    );
  }, [form.invoice_prefix, currentFY, form.invoice_counter]);

  const cnPreview = useMemo(() => {
    return generateCreditNoteNumber(
      form.cn_prefix || "CN",
      currentFY,
      (form.cn_counter || 0) + 1,
      6
    );
  }, [form.cn_prefix, currentFY, form.cn_counter]);

  // Signature Image Upload Handling
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingSignature, setIsUploadingSignature] = useState(false);

  const handleSignatureUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const check = await validateUploadedFile(file, {
      maxSizeBytes: 2 * 1024 * 1024,
    });
    if (!check.valid) {
      toast.error(check.error || "Please upload a valid PNG, JPG, GIF, or WEBP image under 2MB.");
      return;
    }

    setIsUploadingSignature(true);
    try {
      const ext = check.safeExtension || "png";
      const path = `branding/signature_${Date.now()}.${ext}`;

      // Upload to Supabase storage product-images or media bucket
      let publicUrl = "";
      const { data, error } = await supabase.storage
        .from("product-images")
        .upload(path, file, { cacheControl: "3600", upsert: true });

      if (!error && data) {
        publicUrl = supabase.storage.from("product-images").getPublicUrl(path).data.publicUrl;
      } else {
        // Fallback to Data URL for instant local persistence
        publicUrl = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = (ev) => resolve((ev.target?.result as string) || "");
          reader.readAsDataURL(file);
        });
      }

      updateField("signature_url", publicUrl);
      toast.success("Signature uploaded successfully.");
    } catch (err: any) {
      toast.error(err.message || "Failed to upload signature image.");
    } finally {
      setIsUploadingSignature(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // Submit Handler
  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!isAdmin) {
      toast.error("Permission denied: Only Administrators can modify GST settings.");
      return;
    }

    if (form.enabled && gstinInput && !isValidGstin(gstinInput)) {
      toast.error("Please enter a valid 15-character GSTIN before enabling.");
      return;
    }

    try {
      await updateMutation.mutateAsync({
        ...form,
        gstin: gstinInput,
        current_fy: currentFY,
      });
      setIsDirty(false);
      toast.success("GST Settings saved successfully.");
    } catch (err: any) {
      toast.error(err.message || "Failed to save GST settings.");
    }
  };

  // Reset to server values
  const handleReset = () => {
    if (serverSettings) {
      setForm(serverSettings);
      setIsDirty(false);
      toast.info("Settings restored to saved values.");
    }
  };

  // ── Bulk CSV Import State ──
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);
  const csvFileRef = useRef<HTMLInputElement>(null);
  const [csvFileName, setCsvFileName] = useState("");
  const [csvRows, setCsvRows] = useState<Array<{ sku: string; hsn_code: string; gst_rate: number; cess_rate: number; status?: string; error?: string }>>([]);
  const [isImportingCsv, setIsImportingCsv] = useState(false);
  const [csvResult, setCsvResult] = useState<{ updated: number; failed: number } | null>(null);

  const handleCsvSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCsvFileName(file.name);
    setCsvResult(null);

    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      if (!text) return;

      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length < 2) {
        toast.error("CSV file is empty or missing data rows.");
        return;
      }

      const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
      const skuIdx = headers.indexOf("sku");
      const hsnIdx = headers.indexOf("hsn_code");
      const gstIdx = headers.indexOf("gst_rate");
      const cessIdx = headers.indexOf("cess_rate");

      if (skuIdx === -1 || hsnIdx === -1) {
        toast.error("CSV must contain at least 'sku' and 'hsn_code' headers.");
        return;
      }

      const parsed: typeof csvRows = [];
      for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split(",").map((p) => p.trim());
        const sku = parts[skuIdx] || "";
        const hsn = parts[hsnIdx] || "";
        const gst = gstIdx !== -1 && parts[gstIdx] ? parseFloat(parts[gstIdx]) : 18;
        const cess = cessIdx !== -1 && parts[cessIdx] ? parseFloat(parts[cessIdx]) : 0;

        let rowError: string | undefined;
        if (!sku) rowError = "Missing SKU";
        else if (!hsn || !/^\d{4,8}$/.test(hsn)) rowError = "HSN must be 4 to 8 digits";
        else if (isNaN(gst) || gst < 0 || gst > 100) rowError = "Invalid GST rate";

        parsed.push({
          sku,
          hsn_code: hsn,
          gst_rate: isNaN(gst) ? 18 : gst,
          cess_rate: isNaN(cess) ? 0 : cess,
          error: rowError,
        });
      }

      setCsvRows(parsed);
      toast.info(`Loaded ${parsed.length} product rows from CSV.`);
    };
    reader.readAsText(file);
  };

  const handleExecuteCsvImport = async () => {
    if (csvRows.length === 0) return;

    setIsImportingCsv(true);
    let updatedCount = 0;
    let failedCount = 0;

    const updatedRows = [...csvRows];

    for (let i = 0; i < updatedRows.length; i++) {
      const row = updatedRows[i];
      if (row.error) {
        failedCount++;
        row.status = "Failed: " + row.error;
        continue;
      }

      try {
        const { data, error } = await (supabase
          .from("products") as any)
          .update({
            hsn_code: row.hsn_code,
            gst_rate: row.gst_rate,
            cess_rate: row.cess_rate,
          })
          .eq("sku", row.sku)
          .select("id");

        if (error || !data || data.length === 0) {
          failedCount++;
          row.status = "Failed: SKU not found";
        } else {
          updatedCount++;
          row.status = "Updated";
        }
      } catch (err: any) {
        failedCount++;
        row.status = `Error: ${err.message}`;
      }
    }

    setCsvRows(updatedRows);
    setCsvResult({ updated: updatedCount, failed: failedCount });
    setIsImportingCsv(false);

    if (updatedCount > 0) {
      toast.success(`Successfully updated ${updatedCount} products with HSN & GST rates.`);
    } else {
      toast.error(`Import finished with 0 updates (${failedCount} errors).`);
    }
  };

  const downloadSampleCsv = () => {
    const csvContent =
      "sku,hsn_code,gst_rate,cess_rate\n" +
      "CP-TRAC-01,90211000,18,0\n" +
      "CP-LUMB-02,94049000,18,0\n" +
      "CP-PILL-03,94042990,12,0\n" +
      "CP-GUN-04,90191020,18,0\n" +
      "CP-HEAT-05,90191020,18,0\n";

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "gst_product_hsn_sample.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (isLoading && !serverSettings) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
          <span className="text-xs font-semibold text-slate-500">Loading GST settings...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Sub-Navigation Bar */}
      <GstSubNav
        activeTab="settings"
        title="GST & Tax Identity Settings"
        description="Configure your GSTIN, tax model, atomic invoice numbering, and Rule 46 document branding."
        actions={
          <div className="flex items-center gap-2">
            {!isAdmin ? (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5 text-slate-400" />
                <span>View-Only (Manager)</span>
              </span>
            ) : (
              <>
                {isDirty && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleSave()}
                  disabled={updateMutation.isPending}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition cursor-pointer disabled:opacity-50"
                >
                  {updateMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  <span>{isDirty ? "Save Changes*" : "Saved"}</span>
                </button>
              </>
            )}
          </div>
        }
      />

      {/* Manager Role View-Only Notice */}
      {!isAdmin && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 shadow-2xs flex items-center gap-3 text-xs text-amber-900">
          <ShieldCheck className="h-5 w-5 text-amber-600 shrink-0" />
          <div>
            <span className="font-bold block">View-Only Manager Mode</span>
            <span>
              You are signed in with the Manager role. You can review registers, reports, and credit notes, but only Administrators can modify legal GST settings.
            </span>
          </div>
        </div>
      )}

      {/* Unsaved Changes Banner */}
      {isDirty && (
        <div className="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50/90 p-4 shadow-2xs animate-in fade-in duration-200">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
              <AlertCircle className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-amber-900">You have unsaved changes</p>
              <p className="text-[11px] text-amber-700">
                Click &ldquo;Save Changes&rdquo; above to commit your new GST configurations to the database.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleSave()}
            disabled={updateMutation.isPending}
            className="rounded-xl bg-amber-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-amber-700 transition cursor-pointer"
          >
            Save Now
          </button>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <fieldset disabled={!isAdmin} className="space-y-6 disabled:opacity-90">
        {/* ── CARD 1: MASTER ACTIVATION & GSTIN IDENTITY ── */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 font-heading">
                <Building2 className="h-4 w-4 text-emerald-600" />
                GST Identity & Tax Master Status
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Primary GSTIN registration, legal entity details, and master tax engine toggle.
              </p>
            </div>

            {/* Master Toggle */}
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-slate-700">
                {form.enabled ? (
                  <span className="text-emerald-700 font-bold">GST Engine Enabled</span>
                ) : (
                  <span className="text-slate-500">GST Engine Disabled</span>
                )}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={form.enabled}
                onClick={() => updateField("enabled", !form.enabled)}
                className={cn(
                  "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2",
                  form.enabled ? "bg-emerald-600" : "bg-slate-300"
                )}
              >
                <span
                  className={cn(
                    "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out",
                    form.enabled ? "translate-x-5" : "translate-x-0"
                  )}
                />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {/* GSTIN Field with live regex validation */}
            <div className="space-y-1.5 md:col-span-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700">
                  Goods & Services Tax Identification Number (GSTIN) *
                </label>
                {gstinInput && (
                  <span
                    className={cn(
                      "text-[11px] font-semibold flex items-center gap-1",
                      isGstinValid ? "text-emerald-700" : "text-rose-600"
                    )}
                  >
                    {isGstinValid ? (
                      <>
                        <Check className="h-3 w-3" />
                        Valid GSTIN ({gstinStateName || "Registered"})
                      </>
                    ) : (
                      <>
                        <X className="h-3 w-3" />
                        Invalid Format (15 chars: 2 State + 10 PAN + 1 Entity + Z + Check)
                      </>
                    )}
                  </span>
                )}
              </div>
              <div className="relative">
                <input
                  type="text"
                  maxLength={15}
                  value={form.gstin || ""}
                  onChange={(e) => {
                    const val = e.target.value.toUpperCase().replace(/\s/g, "");
                    updateField("gstin", val);
                    // If first 2 characters match state, suggest state code
                    if (val.length >= 2) {
                      const extracted = extractStateCodeFromGstin(val);
                      if (extracted && extracted !== form.state_code) {
                        handleStateChange(extracted);
                      }
                    }
                  }}
                  placeholder="e.g. 27AAAAA0000A1Z5"
                  className={cn(
                    "w-full font-mono uppercase tracking-wider rounded-xl border px-3.5 py-2.5 text-sm transition focus:outline-hidden focus:ring-2",
                    isGstinValid
                      ? "border-slate-300 focus:border-emerald-500 focus:ring-emerald-500/20"
                      : "border-rose-300 bg-rose-50/30 focus:border-rose-500 focus:ring-rose-500/20 text-rose-900"
                  )}
                />
                <div className="absolute right-3 top-2.5">
                  {gstinInput && isGstinValid && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">
                      ✓
                    </span>
                  )}
                </div>
              </div>
              <p className="text-[11px] text-slate-500">
                The 2-digit prefix determines intra-state (CGST + SGST) vs inter-state (IGST) tax split.
              </p>
            </div>

            {/* Legal Entity Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Legal Entity Name *
              </label>
              <input
                type="text"
                value={form.legal_name || ""}
                onChange={(e) => updateField("legal_name", e.target.value)}
                placeholder="e.g. NETRAVA Healthcare Technologies Pvt. Ltd."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20"
              />
              <p className="text-[11px] text-slate-500">Must match your GST Registration Certificate.</p>
            </div>

            {/* Trade Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Trade Name (Brand Name)
              </label>
              <input
                type="text"
                value={form.trade_name || ""}
                onChange={(e) => updateField("trade_name", e.target.value)}
                placeholder="e.g. NETRAVA"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20"
              />
              <p className="text-[11px] text-slate-500">Displayed on the customer tax invoice header.</p>
            </div>

            {/* State Selection Dropdown */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                State & GST State Code *
              </label>
              <select
                value={form.state_code || "27"}
                onChange={(e) => handleStateChange(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 cursor-pointer"
              >
                {GST_STATE_CODES.map((state) => (
                  <option key={state.code} value={state.code}>
                    [{state.code}] {state.name}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500">
                Registered state: <strong>{form.state_name || "Maharashtra"}</strong> (Code: {form.state_code || "27"})
              </p>
            </div>

            {/* PIN Code */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Registered PIN Code
              </label>
              <input
                type="text"
                maxLength={6}
                value={form.reg_address?.pin_code || ""}
                onChange={(e) => updateRegAddress("pin_code", e.target.value.replace(/\D/g, ""))}
                placeholder="e.g. 400001"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            {/* Address Line 1 */}
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-bold text-slate-700">
                Registered Business Address Line 1
              </label>
              <input
                type="text"
                value={form.reg_address?.address_line_1 || ""}
                onChange={(e) => updateRegAddress("address_line_1", e.target.value)}
                placeholder="e.g. Suite 402, Signature Tech Towers, Health District"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            {/* Address Line 2 & City */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Address Line 2 (Optional)
              </label>
              <input
                type="text"
                value={form.reg_address?.address_line_2 || ""}
                onChange={(e) => updateRegAddress("address_line_2", e.target.value)}
                placeholder="e.g. Andheri East"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                City / District
              </label>
              <input
                type="text"
                value={form.reg_address?.city || ""}
                onChange={(e) => updateRegAddress("city", e.target.value)}
                placeholder="e.g. Mumbai"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>
        </div>

        {/* ── CARD 2: TAX ENGINE & COMPUTATION FORMULAS ── */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-6">
          <div className="pb-4 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 font-heading">
              <Percent className="h-4 w-4 text-emerald-600" />
              Tax Engine & Computation Rules (Section 5)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Determines whether storefront prices include tax, default tax slabs, and rounding modes.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Tax Model: Inclusive vs Exclusive */}
            <div className="space-y-2 md:col-span-2">
              <label className="text-xs font-bold text-slate-700">
                Catalog Pricing Tax Model *
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label
                  className={cn(
                    "flex items-start gap-3 rounded-xl border p-3.5 cursor-pointer transition",
                    form.tax_model === "inclusive"
                      ? "border-emerald-500 bg-emerald-50/30 text-emerald-950"
                      : "border-slate-200 hover:bg-slate-50 text-slate-700"
                  )}
                >
                  <input
                    type="radio"
                    name="tax_model"
                    checked={form.tax_model === "inclusive"}
                    onChange={() => updateField("tax_model", "inclusive")}
                    className="mt-1 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                  <div>
                    <span className="text-xs font-bold block">Tax-Inclusive Pricing (Recommended for D2C)</span>
                    <span className="text-[11px] text-slate-500 leading-relaxed block mt-0.5">
                      Storefront prices (e.g. ₹1,499) already include GST. Taxable value is back-calculated
                      per formula: <code className="bg-slate-100 px-1 py-0.2 rounded font-mono text-[10px]">gross / (1 + rate/100)</code>.
                    </span>
                  </div>
                </label>

                <label
                  className={cn(
                    "flex items-start gap-3 rounded-xl border p-3.5 cursor-pointer transition",
                    form.tax_model === "exclusive"
                      ? "border-emerald-500 bg-emerald-50/30 text-emerald-950"
                      : "border-slate-200 hover:bg-slate-50 text-slate-700"
                  )}
                >
                  <input
                    type="radio"
                    name="tax_model"
                    checked={form.tax_model === "exclusive"}
                    onChange={() => updateField("tax_model", "exclusive")}
                    className="mt-1 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                  <div>
                    <span className="text-xs font-bold block">Tax-Exclusive Pricing</span>
                    <span className="text-[11px] text-slate-500 leading-relaxed block mt-0.5">
                      Storefront prices are net taxable values. GST is added on top during checkout.
                    </span>
                  </div>
                </label>
              </div>
            </div>

            {/* Default GST Rate */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Default Storewide GST Rate (%) *
              </label>
              <select
                value={form.default_gst_rate}
                onChange={(e) => updateField("default_gst_rate", parseFloat(e.target.value))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 cursor-pointer"
              >
                <option value={0}>0% (Nil / Exempt)</option>
                <option value={5}>5% (Concessional)</option>
                <option value={12}>12% (Standard Lower)</option>
                <option value={18}>18% (Standard General)</option>
                <option value={28}>28% (Luxury / Higher)</option>
              </select>
              <p className="text-[11px] text-slate-500">
                Applied when a product does not specify an individual rate override.
              </p>
            </div>

            {/* HSN Code Digits Standard */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                HSN Code Length Standard *
              </label>
              <select
                value={form.hsn_digits}
                onChange={(e) => updateField("hsn_digits", parseInt(e.target.value, 10) as 4 | 6)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 cursor-pointer"
              >
                <option value={4}>4 Digits (Turnover &lt; ₹5 Crores)</option>
                <option value={6}>6 Digits (Turnover &gt; ₹5 Crores / B2B Statutory)</option>
              </select>
              <p className="text-[11px] text-slate-500">
                Determines validation strictness for product HSN codes.
              </p>
            </div>

            {/* Shipping Taxability Toggle & Rate */}
            <div className="space-y-3 p-4 rounded-xl border border-slate-200 bg-slate-50/50">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-slate-800 block">Shipping Fee Taxable</span>
                  <span className="text-[11px] text-slate-500 block">
                    Levy GST on shipping handling charges as a separate invoice line item.
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={form.shipping_taxable}
                  onClick={() => updateField("shipping_taxable", !form.shipping_taxable)}
                  className={cn(
                    "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200",
                    form.shipping_taxable ? "bg-emerald-600" : "bg-slate-300"
                  )}
                >
                  <span
                    className={cn(
                      "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md transition duration-200",
                      form.shipping_taxable ? "translate-x-4" : "translate-x-0"
                    )}
                  />
                </button>
              </div>

              {form.shipping_taxable && (
                <div className="space-y-1 pt-2 border-t border-slate-200/80">
                  <label className="text-[11px] font-semibold text-slate-700">
                    Shipping GST Surcharge Rate (%)
                  </label>
                  <select
                    value={form.shipping_gst_rate}
                    onChange={(e) => updateField("shipping_gst_rate", parseFloat(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-emerald-500 focus:outline-hidden"
                  >
                    <option value={0}>0%</option>
                    <option value={5}>5%</option>
                    <option value={12}>12%</option>
                    <option value={18}>18% (Standard Freight)</option>
                    <option value={28}>28%</option>
                  </select>
                </div>
              )}
            </div>

            {/* Rounding Mode */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Invoice Total Rounding Mode
              </label>
              <select
                value={form.rounding_mode}
                onChange={(e) => updateField("rounding_mode", e.target.value as RoundingMode)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 cursor-pointer"
              >
                <option value="round">Standard Round (± ₹0.50 to nearest ₹1)</option>
                <option value="ceil">Ceil (Always round up to nearest ₹1)</option>
                <option value="floor">Floor (Always round down to nearest ₹1)</option>
              </select>
              <p className="text-[11px] text-slate-500">
                Difference is recorded in the statutory <code className="font-mono text-[10px]">round_off</code> column.
              </p>
            </div>
          </div>
        </div>

        {/* ── CARD 3: NUMBERING ENGINE & LIVE PREVIEW ── */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-6">
          <div className="pb-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 font-heading">
                <Hash className="h-4 w-4 text-emerald-600" />
                Consecutive Numbering & Triggers
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Rule 46 mandates consecutive, unique, race-safe sequence numbering with no gaps.
              </p>
            </div>

            {/* Live Badges */}
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-mono font-bold text-emerald-800 border border-emerald-200">
                Active FY: {formatFY(currentFY)}
              </span>
            </div>
          </div>

          {/* LIVE PREVIEW BANNER */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-900 text-white">
            <div className="space-y-1">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block">
                Next Tax Invoice Number Preview
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-lg sm:text-xl font-mono font-bold text-emerald-400">
                  {invoicePreview}
                </span>
                <span className="text-[11px] text-slate-400 font-mono">
                  (counter: {form.invoice_counter})
                </span>
              </div>
            </div>

            <div className="space-y-1 sm:border-l sm:border-slate-800 sm:pl-4">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block">
                Next Credit Note Number Preview
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-lg sm:text-xl font-mono font-bold text-amber-400">
                  {cnPreview}
                </span>
                <span className="text-[11px] text-slate-400 font-mono">
                  (counter: {form.cn_counter})
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Invoice Prefix */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Invoice Series Prefix
              </label>
              <input
                type="text"
                maxLength={6}
                value={form.invoice_prefix}
                onChange={(e) => updateField("invoice_prefix", e.target.value.toUpperCase())}
                placeholder="INV"
                className="w-full font-mono uppercase tracking-wider rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20"
              />
              <p className="text-[11px] text-slate-500">Short identifier prefix, e.g. INV or CP</p>
            </div>

            {/* Credit Note Prefix */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Credit Note Series Prefix
              </label>
              <input
                type="text"
                maxLength={6}
                value={form.cn_prefix}
                onChange={(e) => updateField("cn_prefix", e.target.value.toUpperCase())}
                placeholder="CN"
                className="w-full font-mono uppercase tracking-wider rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20"
              />
              <p className="text-[11px] text-slate-500">Separate sequence for cancellations and RTO returns</p>
            </div>

            {/* Invoice Trigger */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Automated Invoicing Trigger *
              </label>
              <select
                value={form.invoice_trigger}
                onChange={(e) => updateField("invoice_trigger", e.target.value as InvoiceTrigger)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 cursor-pointer"
              >
                <option value="on_order_confirm">On Order Placement (Confirmed)</option>
                <option value="on_payment_success">On Payment Captured / Paid</option>
              </select>
              <p className="text-[11px] text-slate-500">
                Database trigger automatically creates invoice and allocates consecutive sequence.
              </p>
            </div>

            {/* Place of Supply Source */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Place of Supply (POS) Address Source *
              </label>
              <select
                value={form.place_of_supply_source}
                onChange={(e) => updateField("place_of_supply_source", e.target.value as PlaceOfSupplySource)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 cursor-pointer"
              >
                <option value="shipping">Customer Shipping Address (Standard D2C)</option>
                <option value="billing">Customer Billing Address</option>
              </select>
              <p className="text-[11px] text-slate-500">
                Determines the customer state code for CGST/SGST vs IGST apportionment.
              </p>
            </div>

            {/* FY Auto Reset Toggle */}
            <div className="space-y-2 md:col-span-2 p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-slate-800 block">Financial Year Auto-Reset</span>
                <span className="text-[11px] text-slate-500 block">
                  Automatically reset counters to 000001 when rolling over on April 1 (start of new FY series).
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={form.fy_auto_reset}
                onClick={() => updateField("fy_auto_reset", !form.fy_auto_reset)}
                className={cn(
                  "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200",
                  form.fy_auto_reset ? "bg-emerald-600" : "bg-slate-300"
                )}
              >
                <span
                  className={cn(
                    "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md transition duration-200",
                    form.fy_auto_reset ? "translate-x-4" : "translate-x-0"
                  )}
                />
              </button>
            </div>
          </div>
        </div>

        {/* ── CARD 4: B2B TAX CREDIT & CHECKOUT INTEGRATION ── */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 font-heading">
                <Receipt className="h-4 w-4 text-emerald-600" />
                B2B Customer Invoicing (Buyer GSTIN)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Enable businesses to claim Input Tax Credit (ITC) with statutory B2B invoices.
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={form.collect_buyer_gstin}
              onClick={() => updateField("collect_buyer_gstin", !form.collect_buyer_gstin)}
              className={cn(
                "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200",
                form.collect_buyer_gstin ? "bg-emerald-600" : "bg-slate-300"
              )}
            >
              <span
                className={cn(
                  "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition duration-200",
                  form.collect_buyer_gstin ? "translate-x-5" : "translate-x-0"
                )}
              />
            </button>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            When enabled, checkout forms include an optional &ldquo;Have a GSTIN for Business Purchase?&rdquo; field.
            Validated buyer GSTINs are automatically snapshotted into <code className="font-mono text-[11px] bg-slate-100 px-1 py-0.2 rounded">gst_invoices.buyer_snapshot</code> and routed to the <strong>GSTR-1 B2B</strong> report table.
          </p>
        </div>

        {/* ── CARD 5: INVOICE DOCUMENT BRANDING & SIGNATURE ── */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-6">
          <div className="pb-4 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 font-heading">
              <FileText className="h-4 w-4 text-emerald-600" />
              Invoice Document Layout & Signatory (Rule 46)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Custom terms, footer notes, and authorized signatory graphic for printable invoices.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Terms and Conditions */}
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-bold text-slate-700">
                Terms & Conditions / Declarations
              </label>
              <textarea
                rows={3}
                value={form.terms || ""}
                onChange={(e) => updateField("terms", e.target.value)}
                placeholder="e.g. 1. Goods once sold are covered under our 30-day trial policy. 2. Any dispute is subject to Mumbai jurisdiction."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs sm:text-sm focus:border-emerald-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 leading-relaxed"
              />
            </div>

            {/* Footer Notes */}
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-bold text-slate-700">
                Invoice Footer Note
              </label>
              <input
                type="text"
                value={form.footer_notes || ""}
                onChange={(e) => updateField("footer_notes", e.target.value)}
                placeholder="e.g. This is a computer generated invoice and requires no physical signature."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            {/* Authorized Signatory Image */}
            <div className="space-y-2 md:col-span-2 p-4 rounded-xl border border-slate-200 bg-slate-50/50">
              <label className="text-xs font-bold text-slate-800 block">
                Authorized Signatory Digital Stamp / Signature
              </label>
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                {form.signature_url ? (
                  <div className="relative group w-48 h-20 rounded-xl border border-slate-300 bg-white p-2 flex items-center justify-center overflow-hidden">
                    <img
                      src={form.signature_url}
                      alt="Authorized Signature"
                      className="max-h-full max-w-full object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => updateField("signature_url", null)}
                      className="absolute top-1 right-1 h-6 w-6 rounded-full bg-rose-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition cursor-pointer"
                      title="Remove signature"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="w-48 h-20 rounded-xl border border-dashed border-slate-300 bg-white flex flex-col items-center justify-center text-slate-400">
                    <ImageIcon className="h-6 w-6 mb-1 text-slate-300" />
                    <span className="text-[10px]">No signature uploaded</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleSignatureUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={isUploadingSignature}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer disabled:opacity-50"
                  >
                    {isUploadingSignature ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5 text-slate-500" />
                    )}
                    <span>{form.signature_url ? "Change Signature" : "Upload Signature Image"}</span>
                  </button>
                  <p className="text-[11px] text-slate-500">
                    Transparent PNG recommended (max 400x160px). Displayed in invoice Rule 46 signature box.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── CARD 6: PRODUCT HSN & GST BULK MANAGEMENT ── */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 font-heading">
                <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                Product HSN & Rate Bulk Manager
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Bulk import 4/6/8-digit HSN codes and GST rates across your entire product catalog via CSV.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Link
                to="/admin/products"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                Catalog Editor
                <ExternalLink className="h-3 w-3" />
              </Link>

              <button
                type="button"
                onClick={() => setIsCsvModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-slate-800 transition cursor-pointer shadow-xs"
              >
                <Upload className="h-3.5 w-3.5" />
                Bulk CSV Import
              </button>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-slate-800">Standard HSN Code Presets for Orthopedic & Wellness:</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                • <strong>9021.10.00</strong> — Orthopedic appliances & cervical traction (18%)<br />
                • <strong>9404.90.00</strong> — Ergonomic memory foam cushions & supports (18%)<br />
                • <strong>9019.10.20</strong> — Massage therapy & electronic percussion tools (18%)
              </p>
            </div>

            <button
              type="button"
              onClick={downloadSampleCsv}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Download Template CSV
            </button>
          </div>
        </div>

        </fieldset>

        {/* Form Bottom Action Bar */}
        <div className="sticky bottom-4 z-20 flex items-center justify-end gap-3 rounded-2xl border border-slate-200/90 bg-white/95 backdrop-blur-md p-4 shadow-lg">
          {isDirty && (
            <span className="text-xs font-semibold text-amber-700 mr-auto hidden sm:inline">
              ● Unsaved changes detected
            </span>
          )}

          {isDirty && (
            <button
              type="button"
              onClick={handleReset}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              Discard Changes
            </button>
          )}

          <button
            type="submit"
            disabled={!isAdmin || updateMutation.isPending}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-xs sm:text-sm font-bold text-white transition",
              isAdmin
                ? "bg-emerald-600 shadow-md shadow-emerald-900/10 hover:bg-emerald-700 cursor-pointer disabled:opacity-50"
                : "bg-slate-400 cursor-not-allowed opacity-60"
            )}
          >
            {updateMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>{isAdmin ? "Save GST Settings" : "Admin Access Required to Save"}</span>
          </button>
        </div>
      </form>

      {/* ── 9. STATUTORY AUDIT & ACTIVITY TRAIL (Task 4 & Section 8) ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <History className="h-4.5 w-4.5" />
            </div>
            <div>
              <h3 className="text-sm font-bold font-heading text-slate-900">
                GST Statutory Audit &amp; Activity Log
              </h3>
              <p className="text-xs text-slate-500">
                Immutable activity trail recording settings updates, credit note issuances, and exception retries per Section 8.
              </p>
            </div>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600 shrink-0">
            {auditLogs.length} events logged
          </span>
        </div>

        {/* Audit Log Entries List */}
        <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto [scrollbar-width:thin]">
          {auditLogs.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-xs">
              <Clock className="h-6 w-6 text-slate-300 mx-auto mb-1.5" />
              <p>No audit events recorded yet.</p>
            </div>
          ) : (
            auditLogs.map((log) => {
              const actionLabel =
                log.action === "update"
                  ? "Settings Updated"
                  : log.action === "create_credit_note"
                  ? "Credit Note Issued"
                  : log.action === "retry_resolved"
                  ? "Exception Resolved & Invoice Generated"
                  : log.action?.replace(/_/g, " ");

              const entityLabel =
                log.entity === "gst_settings"
                  ? "GST Settings"
                  : log.entity === "gst_credit_notes"
                  ? "Credit Note"
                  : log.entity === "gst_exceptions"
                  ? "Exception Queue"
                  : "Tax Invoice";

              return (
                <div key={log.id} className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
                  <div className="flex items-start gap-2.5">
                    <span
                      className={cn(
                        "mt-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase shrink-0",
                        log.entity === "gst_settings"
                          ? "bg-blue-50 text-blue-700"
                          : log.entity === "gst_credit_notes"
                          ? "bg-amber-50 text-amber-700"
                          : log.entity === "gst_exceptions"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-700"
                      )}
                    >
                      {entityLabel}
                    </span>
                    <div>
                      <p className="font-semibold text-slate-800 capitalize">
                        {actionLabel}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Actor: <strong className="text-slate-600">{log.actor_name}</strong>
                        {log.after?.invoice_number && ` • Invoice ${log.after.invoice_number}`}
                        {log.after?.cn_number && ` • CN ${log.after.cn_number}`}
                      </p>
                    </div>
                  </div>

                  <span className="text-[11px] font-mono text-slate-400 whitespace-nowrap shrink-0">
                    {new Date(log.created_at).toLocaleString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ── BULK CSV IMPORT MODAL ── */}
      {isCsvModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100">
                  <FileSpreadsheet className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold font-heading text-slate-900">
                    Bulk Product HSN & Tax Rate Import
                  </h3>
                  <p className="text-xs text-slate-500">
                    Upload CSV matching columns: <code className="font-mono text-[11px] text-emerald-700">sku, hsn_code, gst_rate, cess_rate</code>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsCsvModalOpen(false);
                  setCsvRows([]);
                  setCsvResult(null);
                }}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* File Upload Selector */}
            <div className="space-y-3">
              <input
                ref={csvFileRef}
                type="file"
                accept=".csv"
                onChange={handleCsvSelect}
                className="hidden"
              />

              <div
                onClick={() => csvFileRef.current?.click()}
                className="border-2 border-dashed border-slate-200 rounded-xl p-6 text-center hover:border-emerald-500 hover:bg-emerald-50/20 transition cursor-pointer"
              >
                <Upload className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-700">
                  {csvFileName ? `Selected: ${csvFileName}` : "Click to select product HSN CSV file"}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">Supports standard CSV format.</p>
              </div>

              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500">
                  {csvRows.length > 0 ? `${csvRows.length} rows loaded` : "No file parsed yet"}
                </span>
                <button
                  type="button"
                  onClick={downloadSampleCsv}
                  className="font-semibold text-emerald-600 hover:underline inline-flex items-center gap-1"
                >
                  <Download className="h-3 w-3" />
                  Download Sample CSV
                </button>
              </div>
            </div>

            {/* Results / Preview Table */}
            {csvRows.length > 0 && (
              <div className="border border-slate-200 rounded-xl overflow-hidden max-h-56 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-700 uppercase font-semibold text-[10px]">
                    <tr>
                      <th className="px-3 py-2">SKU</th>
                      <th className="px-3 py-2">HSN</th>
                      <th className="px-3 py-2">GST %</th>
                      <th className="px-3 py-2">Cess %</th>
                      <th className="px-3 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {csvRows.map((row, idx) => (
                      <tr key={idx} className={row.error ? "bg-rose-50/40 text-rose-900" : "hover:bg-slate-50"}>
                        <td className="px-3 py-1.5 font-mono font-medium">{row.sku}</td>
                        <td className="px-3 py-1.5 font-mono">{row.hsn_code}</td>
                        <td className="px-3 py-1.5">{row.gst_rate}%</td>
                        <td className="px-3 py-1.5">{row.cess_rate}%</td>
                        <td className="px-3 py-1.5">
                          {row.status ? (
                            <span
                              className={cn(
                                "font-semibold text-[11px]",
                                row.status.startsWith("Updated")
                                  ? "text-emerald-700"
                                  : "text-rose-600"
                              )}
                            >
                              {row.status}
                            </span>
                          ) : row.error ? (
                            <span className="text-rose-600 font-semibold">{row.error}</span>
                          ) : (
                            <span className="text-slate-400">Ready</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Summary Banner */}
            {csvResult && (
              <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-700 flex items-center justify-between">
                <span>
                  Update Completed: <strong>{csvResult.updated}</strong> updated,{" "}
                  <strong>{csvResult.failed}</strong> failed.
                </span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setIsCsvModalOpen(false);
                  setCsvRows([]);
                  setCsvResult(null);
                }}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                Close
              </button>

              <button
                type="button"
                onClick={handleExecuteCsvImport}
                disabled={csvRows.length === 0 || isImportingCsv}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition cursor-pointer disabled:opacity-50"
              >
                {isImportingCsv ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                <span>Import & Update Products</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
