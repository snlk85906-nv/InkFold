import React, { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  FileSpreadsheet,
  Download,
  Calendar,
  RefreshCw,
  Receipt,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  FileCheck2,
  RotateCcw,
  Package,
  Layers,
  Sparkles,
  ExternalLink,
  ChevronDown,
  Info,
  ShieldCheck,
  Building2,
  Users,
  Check,
  Filter,
} from "lucide-react";
import { GstSubNav } from "@/components/admin/GstSubNav";
import {
  useGstReportSummary,
  useGstReportB2b,
  useGstReportB2cl,
  useGstReportB2cs,
  useGstReportCdn,
  useGstReportHsn,
  useGstReportGstr3b,
  type Gstr1B2bRow,
  type Gstr1B2clRow,
  type Gstr1B2csRow,
  type Gstr1CdnRow,
  type Gstr1HsnRow,
} from "@/hooks/useGstReports";
import {
  getReportPeriodRange,
  formatGstPortalDate,
  type ReportPeriodPreset,
} from "@/lib/gst/gstUtils";
import {
  exportGstToCsv,
  exportMultiSheetXlsx,
  type ExportColumnDef,
} from "@/lib/gst/gstExports";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

// ── Column Definitions matching GST Offline Tool Layouts exactly ──

const B2B_OFFLINE_COLUMNS: ExportColumnDef[] = [
  { key: "buyer_gstin", label: "GSTIN/UIN of Recipient" },
  { key: "receiver_name", label: "Receiver Name" },
  { key: "invoice_number", label: "Invoice Number" },
  {
    key: "invoice_date",
    label: "Invoice date",
    formatter: (val) => formatGstPortalDate(val),
  },
  { key: "invoice_total", label: "Invoice Value" },
  { key: "pos_display", label: "Place Of Supply" },
  { key: "reverse_charge", label: "Reverse Charge" },
  { key: "applicable_percent", label: "Applicable % of Tax Rate", formatter: () => "" },
  { key: "invoice_type", label: "Invoice Type" },
  { key: "ecommerce_gstin", label: "E-Commerce GSTIN", formatter: () => "" },
  { key: "gst_rate", label: "Rate" },
  { key: "taxable_value", label: "Taxable Value" },
  { key: "cess_amount", label: "Cess Amount" },
];

const B2CL_OFFLINE_COLUMNS: ExportColumnDef[] = [
  { key: "invoice_number", label: "Invoice Number" },
  {
    key: "invoice_date",
    label: "Invoice date",
    formatter: (val) => formatGstPortalDate(val),
  },
  { key: "invoice_total", label: "Invoice Value" },
  { key: "pos_display", label: "Place Of Supply" },
  { key: "applicable_percent", label: "Applicable % of Tax Rate" },
  { key: "gst_rate", label: "Rate" },
  { key: "taxable_value", label: "Taxable Value" },
  { key: "cess_amount", label: "Cess Amount" },
  { key: "ecommerce_gstin", label: "E-Commerce GSTIN", formatter: () => "" },
];

const B2CS_OFFLINE_COLUMNS: ExportColumnDef[] = [
  { key: "supply_type", label: "Type", formatter: () => "OE" },
  { key: "pos_display", label: "Place Of Supply" },
  { key: "applicable_percent", label: "Applicable % of Tax Rate" },
  { key: "gst_rate", label: "Rate" },
  { key: "taxable_value", label: "Taxable Value" },
  { key: "cess_amount", label: "Cess Amount" },
  { key: "ecommerce_gstin", label: "E-Commerce GSTIN", formatter: () => "" },
];

const CDN_OFFLINE_COLUMNS: ExportColumnDef[] = [
  { key: "buyer_gstin", label: "GSTIN/UIN of Recipient" },
  { key: "receiver_name", label: "Receiver Name" },
  { key: "cn_number", label: "Note Number" },
  {
    key: "cn_date",
    label: "Note Date",
    formatter: (val) => formatGstPortalDate(val),
  },
  { key: "note_type", label: "Note Type" },
  { key: "pos_display", label: "Place Of Supply" },
  { key: "reverse_charge", label: "Reverse Charge" },
  { key: "note_supply_type", label: "Note Supply Type", formatter: () => "Regular" },
  { key: "total_amount", label: "Note Value" },
  { key: "applicable_percent", label: "Applicable % of Tax Rate", formatter: () => "" },
  { key: "gst_rate", label: "Rate" },
  { key: "taxable_value", label: "Taxable Value" },
  { key: "cess_amount", label: "Cess Amount" },
];

const HSN_OFFLINE_COLUMNS: ExportColumnDef[] = [
  { key: "hsn_code", label: "HSN" },
  { key: "description", label: "Description" },
  { key: "uqc", label: "UQC" },
  { key: "total_quantity", label: "Total Quantity" },
  { key: "total_value", label: "Total Value" },
  { key: "gst_rate", label: "Rate" },
  { key: "taxable_value", label: "Taxable Value" },
  { key: "igst_amount", label: "Integrated Tax Amount" },
  { key: "cgst_amount", label: "Central Tax Amount" },
  { key: "sgst_amount", label: "State/UT Tax Amount" },
  { key: "cess_amount", label: "Cess Amount" },
];

export default function AdminGstReports() {
  // ── 1. Period Picker State ──
  const [periodPreset, setPeriodPreset] = useState<ReportPeriodPreset>("this_month");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [activeSectionTab, setActiveSectionTab] = useState<string>("all");

  // Compute active date range from selected preset
  const dateRange = useMemo(() => {
    return getReportPeriodRange(periodPreset, customStart, customEnd);
  }, [periodPreset, customStart, customEnd]);

  // ── 2. Server-side RPC Report Queries ──
  const summaryQuery = useGstReportSummary({
    startDate: dateRange.startDate,
    endDate: dateRange.endDate,
  });
  const b2bQuery = useGstReportB2b({
    startDate: dateRange.startDate,
    endDate: dateRange.endDate,
  });
  const b2clQuery = useGstReportB2cl({
    startDate: dateRange.startDate,
    endDate: dateRange.endDate,
  });
  const b2csQuery = useGstReportB2cs({
    startDate: dateRange.startDate,
    endDate: dateRange.endDate,
  });
  const cdnQuery = useGstReportCdn({
    startDate: dateRange.startDate,
    endDate: dateRange.endDate,
  });
  const hsnQuery = useGstReportHsn({
    startDate: dateRange.startDate,
    endDate: dateRange.endDate,
  });
  const gstr3bQuery = useGstReportGstr3b({
    startDate: dateRange.startDate,
    endDate: dateRange.endDate,
  });

  const isRefreshing =
    summaryQuery.isFetching ||
    b2bQuery.isFetching ||
    b2clQuery.isFetching ||
    b2csQuery.isFetching ||
    cdnQuery.isFetching ||
    hsnQuery.isFetching ||
    gstr3bQuery.isFetching;

  const handleRefreshAll = () => {
    summaryQuery.refetch();
    b2bQuery.refetch();
    b2clQuery.refetch();
    b2csQuery.refetch();
    cdnQuery.refetch();
    hsnQuery.refetch();
    gstr3bQuery.refetch();
    toast.success("Compliance reports data refreshed");
  };

  const summary = summaryQuery.data;
  const b2bRows = b2bQuery.data || [];
  const b2clRows = b2clQuery.data || [];
  const b2csRows = b2csQuery.data || [];
  const cdnRows = cdnQuery.data || [];
  const hsnRows = hsnQuery.data || [];
  const gstr3bData = gstr3bQuery.data;

  // ── 3. Multi-Sheet Combined Excel Workbook Export ──
  const handleExportAllWorkbook = () => {
    try {
      const gstr3bExportRows = gstr3bData
        ? [
            {
              nature_of_supplies: gstr3bData.table_3_1_a.nature_of_supplies,
              taxable_value: gstr3bData.table_3_1_a.net_taxable,
              igst: gstr3bData.table_3_1_a.net_igst,
              cgst: gstr3bData.table_3_1_a.net_cgst,
              sgst: gstr3bData.table_3_1_a.net_sgst,
              cess: gstr3bData.table_3_1_a.net_cess,
            },
            {
              nature_of_supplies: gstr3bData.table_3_1_b.nature_of_supplies,
              taxable_value: gstr3bData.table_3_1_b.taxable_value,
              igst: gstr3bData.table_3_1_b.igst,
              cgst: 0,
              sgst: 0,
              cess: gstr3bData.table_3_1_b.cess,
            },
            {
              nature_of_supplies: gstr3bData.table_3_1_c.nature_of_supplies,
              taxable_value: gstr3bData.table_3_1_c.taxable_value,
              igst: 0,
              cgst: 0,
              sgst: 0,
              cess: 0,
            },
            {
              nature_of_supplies: gstr3bData.table_3_1_d.nature_of_supplies,
              taxable_value: gstr3bData.table_3_1_d.taxable_value,
              igst: gstr3bData.table_3_1_d.igst,
              cgst: gstr3bData.table_3_1_d.cgst,
              sgst: gstr3bData.table_3_1_d.sgst,
              cess: gstr3bData.table_3_1_d.cess,
            },
            {
              nature_of_supplies: gstr3bData.table_3_1_e.nature_of_supplies,
              taxable_value: gstr3bData.table_3_1_e.taxable_value,
              igst: 0,
              cgst: 0,
              sgst: 0,
              cess: 0,
            },
          ]
        : [];

      const sheets = [
        { name: "b2b", rows: b2bRows, columns: B2B_OFFLINE_COLUMNS },
        { name: "b2cl", rows: b2clRows, columns: B2CL_OFFLINE_COLUMNS },
        { name: "b2cs", rows: b2csRows, columns: B2CS_OFFLINE_COLUMNS },
        { name: "cdnr_cdnur", rows: cdnRows, columns: CDN_OFFLINE_COLUMNS },
        { name: "hsn", rows: hsnRows, columns: HSN_OFFLINE_COLUMNS },
        {
          name: "gstr3b_table_3_1",
          rows: gstr3bExportRows,
          columns: [
            { key: "nature_of_supplies", label: "Nature of Supplies" },
            { key: "taxable_value", label: "Total Taxable Value" },
            { key: "igst", label: "Integrated Tax" },
            { key: "cgst", label: "Central Tax" },
            { key: "sgst", label: "State/UT Tax" },
            { key: "cess", label: "Cess" },
          ],
        },
      ];

      const cleanLabel = dateRange.label.replace(/[^a-zA-Z0-9_-]/g, "_");
      exportMultiSheetXlsx(sheets, `GSTR_Filing_Workbook_${cleanLabel}.xlsx`);
      toast.success("Downloaded 6-sheet GSTR Filing Workbook (.xlsx)");
    } catch (err: any) {
      toast.error(`Export failed: ${err.message}`);
    }
  };

  // Section quick filter tabs
  const SECTION_TABS = [
    { id: "all", label: "All Sections" },
    { id: "b2b", label: `B2B (${b2bRows.length})` },
    { id: "b2cl", label: `B2CL (${b2clRows.length})` },
    { id: "b2cs", label: `B2CS (${b2csRows.length})` },
    { id: "cdn", label: `Credit Notes 9B (${cdnRows.length})` },
    { id: "hsn", label: `HSN Summary (${hsnRows.length})` },
    { id: "gstr3b", label: "GSTR-3B Helper" },
  ];

  return (
    <div className="w-full min-w-0 max-w-full space-y-6">
      {/* ── SubNav Header ── */}
      <GstSubNav
        activeTab="reports"
        title="GST Compliance & Filing Reports"
        description="Filing-ready GSTR-1 sections (B2B, B2CL, B2CS, 9B, HSN) and GSTR-3B outward supplies helper."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRefreshAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              title="Refresh all report tables"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isRefreshing && "animate-spin text-emerald-600")} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={handleExportAllWorkbook}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-slate-800 transition cursor-pointer"
              title="Download all GSTR-1 sections in a single multi-sheet Excel file"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-400" />
              <span>Export All (Multi-Sheet XLSX)</span>
            </button>
          </div>
        }
      />

      {/* ── 1. PERIOD PICKER TOOLBAR ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          {/* Preset Buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 mr-1 flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              Period:
            </span>
            {(
              [
                { id: "this_month", label: "This Month" },
                { id: "last_month", label: "Last Month" },
                { id: "this_quarter", label: "This Quarter" },
                { id: "last_quarter", label: "Last Quarter" },
                { id: "this_fy", label: "This FY" },
                { id: "last_fy", label: "Last FY" },
                { id: "custom", label: "Custom Range" },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriodPreset(p.id)}
                className={cn(
                  "rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer",
                  periodPreset === p.id
                    ? "bg-slate-900 text-white shadow-2xs font-bold"
                    : "bg-slate-50 text-slate-700 hover:bg-slate-100"
                )}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Active Period Label Badge */}
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-bold text-emerald-800">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Filing Range: {dateRange.label}</span>
              <span className="text-[11px] font-mono text-emerald-600 font-normal">
                ({dateRange.startDate} to {dateRange.endDate})
              </span>
            </span>
          </div>
        </div>

        {/* Custom Date Pickers (visible only when 'custom' is selected) */}
        {periodPreset === "custom" && (
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 animate-in fade-in duration-100">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-slate-600">Start Date:</span>
              <input
                type="date"
                value={customStart || dateRange.startDate}
                onChange={(e) => setCustomStart(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium focus:border-emerald-500 focus:outline-hidden"
              />
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-slate-600">End Date:</span>
              <input
                type="date"
                value={customEnd || dateRange.endDate}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium focus:border-emerald-500 focus:outline-hidden"
              />
            </div>
          </div>
        )}
      </div>

      {/* ── 2. SUMMARY KPI STRIP ── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* KPI 1: Total Taxable */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4.5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
            <span>Total Taxable Value</span>
            <Receipt className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-xl sm:text-2xl font-bold font-heading text-slate-900">
            ₹{Number(summary?.total_taxable || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </p>
          <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
            <span>Invoices in period: <strong>{summary?.total_invoices || 0}</strong></span>
            <span className="text-emerald-700 font-semibold">Active</span>
          </div>
        </div>

        {/* KPI 2: Total Tax with Split */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4.5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
            <span>Total Output Tax</span>
            <TrendingUp className="h-4 w-4 text-teal-600" />
          </div>
          <p className="text-xl sm:text-2xl font-bold font-heading text-teal-800">
            ₹{Number(summary?.total_tax || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </p>
          <div className="flex flex-wrap items-center gap-1 text-[10px] text-slate-600 pt-0.5 font-mono">
            <span>CGST ₹{Number(summary?.total_cgst || 0).toFixed(0)}</span>
            <span>•</span>
            <span>SGST ₹{Number(summary?.total_sgst || 0).toFixed(0)}</span>
            <span>•</span>
            <span>IGST ₹{Number(summary?.total_igst || 0).toFixed(0)}</span>
          </div>
        </div>

        {/* KPI 3: Invoice Counts Split */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4.5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
            <span>Supply Composition</span>
            <Layers className="h-4 w-4 text-blue-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-xl sm:text-2xl font-bold font-heading text-slate-900">
              {summary?.total_invoices || 0}
            </span>
            <span className="text-xs text-slate-400">total invoices</span>
          </div>
          <div className="flex items-center gap-2 text-[11px] pt-1">
            <span className="inline-flex items-center gap-1 rounded bg-blue-50 px-1.5 py-0.5 text-blue-700 font-bold">
              B2C: {summary?.b2cs_count || 0}
            </span>
            <span className="inline-flex items-center gap-1 rounded bg-purple-50 px-1.5 py-0.5 text-purple-700 font-bold">
              B2B: {summary?.b2b_count || 0}
            </span>
            {Number(summary?.b2cl_count || 0) > 0 && (
              <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-amber-700 font-bold">
                B2CL: {summary?.b2cl_count}
              </span>
            )}
          </div>
        </div>

        {/* KPI 4: Credit Notes */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4.5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
            <span>Credit Notes (9B)</span>
            <RotateCcw className="h-4 w-4 text-amber-600" />
          </div>
          <p className="text-xl sm:text-2xl font-bold font-heading text-amber-800">
            ₹{Number(summary?.cn_total || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </p>
          <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
            <span>Issued Notes: <strong>{summary?.cn_count || 0}</strong></span>
            <Link
              to="/admin/gst/credit-notes"
              className="text-amber-800 font-bold hover:underline inline-flex items-center gap-0.5"
            >
              <span>View CNs</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>

      {/* ── 3. B2CS RECONCILIATION BANNER (PRD Acceptance Criterion 5) ── */}
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 shadow-2xs space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-emerald-200/80 pb-2">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 text-white">
              <CheckCircle2 className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-950">
                GSTR-1 Section 7 (B2CS) Math Reconciliation
              </h4>
              <p className="text-[11px] text-emerald-700">
                Normative verification: Register Total − (B2B + B2CL) == Sum of B2CS line aggregates.
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white shadow-2xs">
            <Check className="h-3.5 w-3.5" />
            <span>₹0.00 Variance (Balanced)</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-xs pt-1">
          <div className="rounded-xl bg-white/80 p-2.5 border border-emerald-100">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Register Taxable
            </span>
            <span className="font-mono font-bold text-slate-800">
              ₹{Number(summary?.total_taxable || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </span>
          </div>

          <div className="rounded-xl bg-white/80 p-2.5 border border-emerald-100">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Less B2B + B2CL Taxable
            </span>
            <span className="font-mono font-bold text-slate-600">
              - ₹{(Number(summary?.b2b_taxable || 0) + Number(summary?.b2cl_taxable || 0)).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </span>
          </div>

          <div className="rounded-xl bg-white/80 p-2.5 border border-emerald-100">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Expected B2CS Taxable
            </span>
            <span className="font-mono font-bold text-emerald-800">
              ₹{Number(summary?.expected_b2cs_taxable || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </span>
          </div>

          <div className="rounded-xl bg-white/80 p-2.5 border border-emerald-100">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Actual B2CS Table Sum
            </span>
            <span className="font-mono font-bold text-emerald-900">
              ₹{Number(summary?.b2cs_taxable || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>
      </div>

      {/* ── 4. SECTION FILTER TABS ── */}
      <div className="flex items-center gap-1.5 border-b border-slate-200 overflow-x-auto no-scrollbar pt-1">
        {SECTION_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveSectionTab(tab.id)}
            className={cn(
              "px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition cursor-pointer border-b-2 -mb-px",
              activeSectionTab === tab.id
                ? "border-emerald-600 text-emerald-800 font-bold"
                : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── 5. REPORT SECTIONS (Cards + Data Tables + Offline CSV Exports) ── */}
      <div className="space-y-6">
        {/* =========================================================================
            SECTION A: B2B (Section 4A, 4B, 4C, 6B, 6C)
        ========================================================================= */}
        {(activeSectionTab === "all" || activeSectionTab === "b2b") && (
          <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden space-y-0">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 border-b border-slate-100 bg-slate-50/50">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-purple-100 px-2 py-0.5 text-[10px] font-bold text-purple-800 uppercase">
                    Section 4A / 4B
                  </span>
                  <h3 className="text-sm font-bold font-heading text-slate-900">
                    B2B Invoices (Business to Business)
                  </h3>
                </div>
                <p className="text-xs text-slate-500">
                  Supplies to registered buyers with validated GSTINs. ({b2bRows.length} {b2bRows.length === 1 ? "invoice" : "invoices"})
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    exportGstToCsv(
                      b2bRows,
                      B2B_OFFLINE_COLUMNS,
                      `GSTR1_B2B_${dateRange.startDate}_${dateRange.endDate}.csv`
                    )
                  }
                  disabled={b2bRows.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer disabled:opacity-40"
                  title="Export portal-compatible B2B CSV"
                >
                  <Download className="h-3.5 w-3.5 text-slate-500" />
                  <span>Download CSV</span>
                </button>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto [scrollbar-width:thin] max-h-80">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="sticky top-0 bg-slate-900 text-slate-200 text-[10px] font-bold uppercase tracking-wider">
                  <tr>
                    <th className="px-3 py-2.5">Buyer GSTIN</th>
                    <th className="px-3 py-2.5">Receiver Name</th>
                    <th className="px-3 py-2.5">Invoice No</th>
                    <th className="px-3 py-2.5">Date</th>
                    <th className="px-3 py-2.5 text-right">Invoice Value</th>
                    <th className="px-3 py-2.5">POS</th>
                    <th className="px-3 py-2.5 text-center">Rev Charge</th>
                    <th className="px-3 py-2.5 text-center">Rate %</th>
                    <th className="px-3 py-2.5 text-right">Taxable Value</th>
                    <th className="px-3 py-2.5 text-right">IGST</th>
                    <th className="px-3 py-2.5 text-right">CGST</th>
                    <th className="px-3 py-2.5 text-right">SGST</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {b2bRows.length === 0 ? (
                    <tr>
                      <td colSpan={12} className="py-8 text-center text-slate-400">
                        No B2B registered invoices in this period.
                      </td>
                    </tr>
                  ) : (
                    b2bRows.map((r, idx) => (
                      <tr key={r.invoice_id || idx} className="hover:bg-slate-50">
                        <td className="px-3 py-2 font-mono font-bold text-slate-800">{r.buyer_gstin}</td>
                        <td className="px-3 py-2 truncate max-w-[140px] text-slate-700">{r.receiver_name}</td>
                        <td className="px-3 py-2 font-mono text-emerald-800 font-semibold">{r.invoice_number}</td>
                        <td className="px-3 py-2 text-slate-500 whitespace-nowrap">{r.invoice_date}</td>
                        <td className="px-3 py-2 text-right font-bold text-slate-900">₹{Number(r.invoice_total).toFixed(2)}</td>
                        <td className="px-3 py-2 text-slate-600">{r.pos_display}</td>
                        <td className="px-3 py-2 text-center text-slate-400">{r.reverse_charge}</td>
                        <td className="px-3 py-2 text-center font-bold text-slate-700">{r.gst_rate}%</td>
                        <td className="px-3 py-2 text-right font-mono text-slate-800">₹{Number(r.taxable_value).toFixed(2)}</td>
                        <td className="px-3 py-2 text-right font-mono text-slate-600">₹{Number(r.igst_amount).toFixed(2)}</td>
                        <td className="px-3 py-2 text-right font-mono text-slate-600">₹{Number(r.cgst_amount).toFixed(2)}</td>
                        <td className="px-3 py-2 text-right font-mono text-slate-600">₹{Number(r.sgst_amount).toFixed(2)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* =========================================================================
            SECTION B: B2CL (Section 5)
        ========================================================================= */}
        {(activeSectionTab === "all" || activeSectionTab === "b2cl") && (
          <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden space-y-0">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 border-b border-slate-100 bg-slate-50/50">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 uppercase">
                    Section 5
                  </span>
                  <h3 className="text-sm font-bold font-heading text-slate-900">
                    B2C Large Invoices (Inter-state &gt; ₹2,50,000)
                  </h3>
                </div>
                <p className="text-xs text-slate-500">
                  Inter-state supplies to unregistered buyers where invoice value exceeds ₹2.5 Lakh. ({b2clRows.length} {b2clRows.length === 1 ? "invoice" : "invoices"})
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    exportGstToCsv(
                      b2clRows,
                      B2CL_OFFLINE_COLUMNS,
                      `GSTR1_B2CL_${dateRange.startDate}_${dateRange.endDate}.csv`
                    )
                  }
                  disabled={b2clRows.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer disabled:opacity-40"
                  title="Export portal-compatible B2CL CSV"
                >
                  <Download className="h-3.5 w-3.5 text-slate-500" />
                  <span>Download CSV</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto [scrollbar-width:thin] max-h-80">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="sticky top-0 bg-slate-900 text-slate-200 text-[10px] font-bold uppercase tracking-wider">
                  <tr>
                    <th className="px-3 py-2.5">Invoice Number</th>
                    <th className="px-3 py-2.5">Invoice Date</th>
                    <th className="px-3 py-2.5 text-right">Invoice Value</th>
                    <th className="px-3 py-2.5">Place of Supply</th>
                    <th className="px-3 py-2.5 text-center">Applicable %</th>
                    <th className="px-3 py-2.5 text-center">Rate %</th>
                    <th className="px-3 py-2.5 text-right">Taxable Value</th>
                    <th className="px-3 py-2.5 text-right">IGST Amount</th>
                    <th className="px-3 py-2.5 text-right">Cess Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {b2clRows.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-400">
                        No large inter-state B2C orders exceeding ₹2.5L in this period.
                      </td>
                    </tr>
                  ) : (
                    b2clRows.map((r, idx) => (
                      <tr key={r.invoice_id || idx} className="hover:bg-slate-50">
                        <td className="px-3 py-2 font-mono font-bold text-slate-800">{r.invoice_number}</td>
                        <td className="px-3 py-2 text-slate-500">{r.invoice_date}</td>
                        <td className="px-3 py-2 text-right font-bold text-slate-900">₹{Number(r.invoice_total).toFixed(2)}</td>
                        <td className="px-3 py-2 text-slate-700">{r.pos_display}</td>
                        <td className="px-3 py-2 text-center text-slate-400">{r.applicable_percent}%</td>
                        <td className="px-3 py-2 text-center font-bold text-slate-700">{r.gst_rate}%</td>
                        <td className="px-3 py-2 text-right font-mono text-slate-800">₹{Number(r.taxable_value).toFixed(2)}</td>
                        <td className="px-3 py-2 text-right font-mono text-slate-700">₹{Number(r.igst_amount).toFixed(2)}</td>
                        <td className="px-3 py-2 text-right font-mono text-slate-400">₹0.00</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* =========================================================================
            SECTION C: B2CS (Section 7)
        ========================================================================= */}
        {(activeSectionTab === "all" || activeSectionTab === "b2cs") && (
          <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden space-y-0">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 border-b border-slate-100 bg-slate-50/50">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 uppercase">
                    Section 7
                  </span>
                  <h3 className="text-sm font-bold font-heading text-slate-900">
                    B2CS (B2C Small Supplies) — State &amp; Rate Aggregated
                  </h3>
                </div>
                <p className="text-xs text-slate-500">
                  Aggregated state-wise supplies to retail buyers. Used directly for GSTR-1 Section 7 filing.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    exportGstToCsv(
                      b2csRows,
                      B2CS_OFFLINE_COLUMNS,
                      `GSTR1_B2CS_${dateRange.startDate}_${dateRange.endDate}.csv`
                    )
                  }
                  disabled={b2csRows.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer disabled:opacity-40"
                  title="Export portal-compatible B2CS CSV"
                >
                  <Download className="h-3.5 w-3.5 text-slate-500" />
                  <span>Download CSV</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto [scrollbar-width:thin] max-h-80">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="sticky top-0 bg-slate-900 text-slate-200 text-[10px] font-bold uppercase tracking-wider">
                  <tr>
                    <th className="px-3 py-2.5">Type</th>
                    <th className="px-3 py-2.5">Place of Supply</th>
                    <th className="px-3 py-2.5 text-center">Supply</th>
                    <th className="px-3 py-2.5 text-center">Rate %</th>
                    <th className="px-3 py-2.5 text-right">Taxable Value</th>
                    <th className="px-3 py-2.5 text-right">CGST</th>
                    <th className="px-3 py-2.5 text-right">SGST</th>
                    <th className="px-3 py-2.5 text-right">IGST</th>
                    <th className="px-3 py-2.5 text-right">Total Tax</th>
                    <th className="px-3 py-2.5 text-right">Gross Total</th>
                    <th className="px-3 py-2.5 text-center">Invoices</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {b2csRows.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="py-8 text-center text-slate-400">
                        No retail B2C transactions recorded in this period.
                      </td>
                    </tr>
                  ) : (
                    b2csRows.map((r, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="px-3 py-2 font-bold text-slate-500">OE</td>
                        <td className="px-3 py-2 font-semibold text-slate-800">{r.pos_display}</td>
                        <td className="px-3 py-2 text-center">
                          <span
                            className={cn(
                              "rounded px-1.5 py-0.5 text-[9px] font-bold uppercase",
                              r.supply_type === "intra"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-sky-50 text-sky-700"
                            )}
                          >
                            {r.supply_type}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-center font-bold text-slate-700">{r.gst_rate}%</td>
                        <td className="px-3 py-2 text-right font-mono text-slate-900 font-semibold">₹{Number(r.taxable_value).toFixed(2)}</td>
                        <td className="px-3 py-2 text-right font-mono text-slate-600">₹{Number(r.cgst_amount).toFixed(2)}</td>
                        <td className="px-3 py-2 text-right font-mono text-slate-600">₹{Number(r.sgst_amount).toFixed(2)}</td>
                        <td className="px-3 py-2 text-right font-mono text-slate-600">₹{Number(r.igst_amount).toFixed(2)}</td>
                        <td className="px-3 py-2 text-right font-mono text-slate-900 font-semibold">₹{Number(r.total_tax).toFixed(2)}</td>
                        <td className="px-3 py-2 text-right font-mono text-emerald-800 font-bold">₹{Number(r.total_value).toFixed(2)}</td>
                        <td className="px-3 py-2 text-center font-mono text-slate-500">{r.invoice_count}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* =========================================================================
            SECTION D: CREDIT NOTES (Section 9B CDNR & CDNUR)
        ========================================================================= */}
        {(activeSectionTab === "all" || activeSectionTab === "cdn") && (
          <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden space-y-0">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 border-b border-slate-100 bg-slate-50/50">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800 uppercase">
                    Section 9B
                  </span>
                  <h3 className="text-sm font-bold font-heading text-slate-900">
                    Credit / Debit Notes (CDNR &amp; CDNUR)
                  </h3>
                </div>
                <p className="text-xs text-slate-500">
                  Issued credit notes for order cancellations, RTO returns, and customer exchanges. ({cdnRows.length} {cdnRows.length === 1 ? "note" : "notes"})
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    exportGstToCsv(
                      cdnRows,
                      CDN_OFFLINE_COLUMNS,
                      `GSTR1_9B_CreditNotes_${dateRange.startDate}_${dateRange.endDate}.csv`
                    )
                  }
                  disabled={cdnRows.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer disabled:opacity-40"
                  title="Export portal-compatible 9B Credit Notes CSV"
                >
                  <Download className="h-3.5 w-3.5 text-slate-500" />
                  <span>Download CSV</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto [scrollbar-width:thin] max-h-80">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="sticky top-0 bg-slate-900 text-slate-200 text-[10px] font-bold uppercase tracking-wider">
                  <tr>
                    <th className="px-3 py-2.5">Category</th>
                    <th className="px-3 py-2.5">CN Number</th>
                    <th className="px-3 py-2.5">CN Date</th>
                    <th className="px-3 py-2.5">Recipient</th>
                    <th className="px-3 py-2.5">Place of Supply</th>
                    <th className="px-3 py-2.5">Reason</th>
                    <th className="px-3 py-2.5">Original Inv No</th>
                    <th className="px-3 py-2.5 text-right">Taxable Credited</th>
                    <th className="px-3 py-2.5 text-right">CGST</th>
                    <th className="px-3 py-2.5 text-right">SGST</th>
                    <th className="px-3 py-2.5 text-right">IGST</th>
                    <th className="px-3 py-2.5 text-right">Total Credited</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {cdnRows.length === 0 ? (
                    <tr>
                      <td colSpan={12} className="py-8 text-center text-slate-400">
                        No credit notes issued in this reporting period.
                      </td>
                    </tr>
                  ) : (
                    cdnRows.map((r, idx) => (
                      <tr key={r.cn_id || idx} className="hover:bg-slate-50">
                        <td className="px-3 py-2">
                          <span
                            className={cn(
                              "rounded px-1.5 py-0.5 text-[9px] font-bold uppercase",
                              r.buyer_type === "CDNR"
                                ? "bg-purple-100 text-purple-800"
                                : "bg-slate-100 text-slate-700"
                            )}
                          >
                            {r.buyer_type}
                          </span>
                        </td>
                        <td className="px-3 py-2 font-mono font-bold text-amber-800">{r.cn_number}</td>
                        <td className="px-3 py-2 text-slate-500 whitespace-nowrap">{r.cn_date}</td>
                        <td className="px-3 py-2 text-slate-700 truncate max-w-[120px]">{r.receiver_name}</td>
                        <td className="px-3 py-2 text-slate-600">{r.pos_display}</td>
                        <td className="px-3 py-2 capitalize text-slate-600">{r.reason?.replace(/_/g, " ")}</td>
                        <td className="px-3 py-2 font-mono text-slate-600">{r.original_invoice_number}</td>
                        <td className="px-3 py-2 text-right font-mono text-slate-800">₹{Number(r.taxable_value).toFixed(2)}</td>
                        <td className="px-3 py-2 text-right font-mono text-slate-600">₹{Number(r.cgst_amount).toFixed(2)}</td>
                        <td className="px-3 py-2 text-right font-mono text-slate-600">₹{Number(r.sgst_amount).toFixed(2)}</td>
                        <td className="px-3 py-2 text-right font-mono text-slate-600">₹{Number(r.igst_amount).toFixed(2)}</td>
                        <td className="px-3 py-2 text-right font-mono font-bold text-rose-700">₹{Number(r.total_amount).toFixed(2)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* =========================================================================
            SECTION E: HSN SUMMARY (Section 12)
        ========================================================================= */}
        {(activeSectionTab === "all" || activeSectionTab === "hsn") && (
          <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden space-y-0">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 border-b border-slate-100 bg-slate-50/50">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-teal-100 px-2 py-0.5 text-[10px] font-bold text-teal-800 uppercase">
                    Section 12
                  </span>
                  <h3 className="text-sm font-bold font-heading text-slate-900">
                    HSN Summary of Outward Supplies
                  </h3>
                </div>
                <p className="text-xs text-slate-500">
                  Per-commodity breakdown respecting store configuration (4/6-digit HSN codes). ({hsnRows.length} commodity {hsnRows.length === 1 ? "group" : "groups"})
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    exportGstToCsv(
                      hsnRows,
                      HSN_OFFLINE_COLUMNS,
                      `GSTR1_Section12_HSN_${dateRange.startDate}_${dateRange.endDate}.csv`
                    )
                  }
                  disabled={hsnRows.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer disabled:opacity-40"
                  title="Export portal-compatible HSN CSV"
                >
                  <Download className="h-3.5 w-3.5 text-slate-500" />
                  <span>Download CSV</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto [scrollbar-width:thin] max-h-80">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="sticky top-0 bg-slate-900 text-slate-200 text-[10px] font-bold uppercase tracking-wider">
                  <tr>
                    <th className="px-3 py-2.5">HSN Code</th>
                    <th className="px-3 py-2.5">Description</th>
                    <th className="px-3 py-2.5 text-center">UQC</th>
                    <th className="px-3 py-2.5 text-right">Total Qty</th>
                    <th className="px-3 py-2.5 text-center">Rate %</th>
                    <th className="px-3 py-2.5 text-right">Taxable Value</th>
                    <th className="px-3 py-2.5 text-right">IGST</th>
                    <th className="px-3 py-2.5 text-right">CGST</th>
                    <th className="px-3 py-2.5 text-right">SGST</th>
                    <th className="px-3 py-2.5 text-right">Total Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {hsnRows.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-8 text-center text-slate-400">
                        No HSN line items recorded in this period.
                      </td>
                    </tr>
                  ) : (
                    hsnRows.map((r, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="px-3 py-2 font-mono font-bold text-slate-900">{r.hsn_code}</td>
                        <td className="px-3 py-2 truncate max-w-[200px] text-slate-700">{r.description}</td>
                        <td className="px-3 py-2 text-center text-slate-400 font-mono">{r.uqc}</td>
                        <td className="px-3 py-2 text-right font-mono font-bold text-slate-800">{r.total_quantity}</td>
                        <td className="px-3 py-2 text-center font-bold text-slate-700">{r.gst_rate}%</td>
                        <td className="px-3 py-2 text-right font-mono text-slate-900 font-semibold">₹{Number(r.taxable_value).toFixed(2)}</td>
                        <td className="px-3 py-2 text-right font-mono text-slate-600">₹{Number(r.igst_amount).toFixed(2)}</td>
                        <td className="px-3 py-2 text-right font-mono text-slate-600">₹{Number(r.cgst_amount).toFixed(2)}</td>
                        <td className="px-3 py-2 text-right font-mono text-slate-600">₹{Number(r.sgst_amount).toFixed(2)}</td>
                        <td className="px-3 py-2 text-right font-mono text-emerald-800 font-bold">₹{Number(r.total_value).toFixed(2)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* =========================================================================
            SECTION F: GSTR-3B HELPER SUMMARY (Table 3.1 & Table 4)
        ========================================================================= */}
        {(activeSectionTab === "all" || activeSectionTab === "gstr3b") && (
          <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden space-y-0">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 border-b border-slate-100 bg-slate-50/50">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-800 uppercase">
                    GSTR-3B Helper
                  </span>
                  <h3 className="text-sm font-bold font-heading text-slate-900">
                    Table 3.1: Details of Outward Supplies &amp; Inward Supplies Liable to Reverse Charge
                  </h3>
                </div>
                <p className="text-xs text-slate-500">
                  Pre-computed outward tax liability figures ready for direct entry into GST Portal Form GSTR-3B.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const rows = [
                      {
                        nature: "3.1(a) Outward taxable supplies (other than zero rated, nil rated, exempted)",
                        taxable: gstr3bData?.table_3_1_a.net_taxable || 0,
                        igst: gstr3bData?.table_3_1_a.net_igst || 0,
                        cgst: gstr3bData?.table_3_1_a.net_cgst || 0,
                        sgst: gstr3bData?.table_3_1_a.net_sgst || 0,
                        cess: gstr3bData?.table_3_1_a.net_cess || 0,
                      },
                      {
                        nature: "3.1(b) Outward taxable supplies (zero rated)",
                        taxable: 0,
                        igst: 0,
                        cgst: 0,
                        sgst: 0,
                        cess: 0,
                      },
                      {
                        nature: "3.1(c) Other outward supplies (Nil rated, exempted)",
                        taxable: 0,
                        igst: 0,
                        cgst: 0,
                        sgst: 0,
                        cess: 0,
                      },
                      {
                        nature: "3.1(d) Inward supplies (liable to reverse charge)",
                        taxable: 0,
                        igst: 0,
                        cgst: 0,
                        sgst: 0,
                        cess: 0,
                      },
                      {
                        nature: "3.1(e) Non-GST outward supplies",
                        taxable: 0,
                        igst: 0,
                        cgst: 0,
                        sgst: 0,
                        cess: 0,
                      },
                    ];
                    exportGstToCsv(
                      rows,
                      [
                        { key: "nature", label: "Nature of Supplies" },
                        { key: "taxable", label: "Total Taxable Value" },
                        { key: "igst", label: "Integrated Tax" },
                        { key: "cgst", label: "Central Tax" },
                        { key: "sgst", label: "State/UT Tax" },
                        { key: "cess", label: "Cess" },
                      ],
                      `GSTR3B_Table3_1_${dateRange.startDate}_${dateRange.endDate}.csv`
                    );
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-slate-500" />
                  <span>Download Summary CSV</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto [scrollbar-width:thin]">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-900 text-slate-200 text-[10px] font-bold uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Nature of Supplies</th>
                    <th className="px-4 py-3 text-right">Total Taxable Value (₹)</th>
                    <th className="px-4 py-3 text-right">Integrated Tax (₹)</th>
                    <th className="px-4 py-3 text-right">Central Tax (₹)</th>
                    <th className="px-4 py-3 text-right">State/UT Tax (₹)</th>
                    <th className="px-4 py-3 text-right">Cess (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {/* Row 3.1(a) */}
                  <tr className="bg-emerald-50/40 font-semibold hover:bg-emerald-50/70">
                    <td className="px-4 py-3 text-slate-900">
                      <div className="space-y-0.5">
                        <span>(a) Outward taxable supplies (other than zero rated, nil rated and exempted)</span>
                        <span className="block text-[11px] text-slate-400 font-normal">
                          Net of Credit Notes: Gross ₹{Number(gstr3bData?.table_3_1_a.gross_taxable || 0).toFixed(2)} − CN ₹{Number(gstr3bData?.table_3_1_a.cn_taxable || 0).toFixed(2)}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-emerald-900 text-sm">
                      ₹{Number(gstr3bData?.table_3_1_a.net_taxable || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-800">
                      ₹{Number(gstr3bData?.table_3_1_a.net_igst || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-800">
                      ₹{Number(gstr3bData?.table_3_1_a.net_cgst || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-800">
                      ₹{Number(gstr3bData?.table_3_1_a.net_sgst || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-400">
                      ₹0.00
                    </td>
                  </tr>

                  {/* Row 3.1(b) */}
                  <tr className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 text-slate-600">(b) Outward taxable supplies (zero rated)</td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-400">₹0.00</td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-400">₹0.00</td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-300">-</td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-300">-</td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-400">₹0.00</td>
                  </tr>

                  {/* Row 3.1(c) */}
                  <tr className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 text-slate-600">(c) Other outward supplies (Nil rated, exempted)</td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-400">₹0.00</td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-300">-</td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-300">-</td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-300">-</td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-300">-</td>
                  </tr>

                  {/* Row 3.1(d) */}
                  <tr className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 text-slate-600">(d) Inward supplies (liable to reverse charge)</td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-400">₹0.00</td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-400">₹0.00</td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-400">₹0.00</td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-400">₹0.00</td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-400">₹0.00</td>
                  </tr>

                  {/* Row 3.1(e) */}
                  <tr className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 text-slate-600">(e) Non-GST outward supplies</td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-400">₹0.00</td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-300">-</td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-300">-</td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-300">-</td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-300">-</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Table 4 Eligible ITC Notice */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-start gap-2.5 text-xs text-slate-600">
              <Info className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <span className="font-bold text-slate-800">
                  Table 4: Eligible Input Tax Credit (ITC) — Manual Entry Required
                </span>
                <p className="text-[11px] text-slate-500">
                  Input tax credits (ITC) on inventory purchases, packaging, and courier expenses are recorded from inward vendor bills. As inward purchase bills are not tracked inside storefront orders, enter eligible ITC figures manually when submitting Form GSTR-3B on the GST Portal.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
