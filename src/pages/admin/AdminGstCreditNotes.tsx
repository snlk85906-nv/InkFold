import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  RotateCcw,
  Search,
  Filter,
  Download,
  Plus,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  RefreshCw,
  FileSpreadsheet,
  Check,
  X,
  Copy,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ArrowDownCircle,
  Clock,
  Sparkles,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import { GstSubNav } from "@/components/admin/GstSubNav";
import {
  useGstCreditNotes,
  useCreateManualCreditNote,
  useInvoicesForCreditNote,
  type GstCreditNoteRow,
} from "@/hooks/useGstCreditNotes";
import { exportGstToCsv, exportGstToXlsx, type ExportColumnDef } from "@/lib/gst/gstExports";
import { formatFY, getCurrentFY } from "@/lib/gst/gstUtils";
import type { CreditNoteReason } from "@/types/gst";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const REASON_CONFIG: Record<
  CreditNoteReason,
  { label: string; bg: string; text: string; border: string }
> = {
  order_cancelled: {
    label: "Order Cancelled",
    bg: "bg-rose-50",
    text: "text-rose-700",
    border: "border-rose-200",
  },
  rto_return: {
    label: "RTO Return",
    bg: "bg-orange-50",
    text: "text-orange-700",
    border: "border-orange-200",
  },
  customer_return: {
    label: "Customer Return",
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
  },
  price_correction: {
    label: "Price Correction",
    bg: "bg-sky-50",
    text: "text-sky-700",
    border: "border-sky-200",
  },
};

export default function AdminGstCreditNotes() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlSearch = searchParams.get("search") || "";

  // ── Filters & Search ──
  const [search, setSearch] = useState(urlSearch);
  const [reasonFilter, setReasonFilter] = useState("all");
  const [dateRangePreset, setDateRangePreset] = useState<"all" | "today" | "7days" | "30days" | "this_fy">("all");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 200;

  // Sync search state when URL param changes
  useEffect(() => {
    const param = searchParams.get("search");
    if (param !== null && param !== search) {
      setSearch(param);
      setCurrentPage(1);
    }
  }, [searchParams]);

  // Sorting
  const [sortField, setSortField] = useState("created_at");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  // Selection & Modal State
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);

  // Realtime Arrival
  const [newArrivalCount, setNewArrivalCount] = useState(0);
  const [flashingRowId, setFlashingRowId] = useState<string | null>(null);
  const tableContainerRef = useRef<HTMLDivElement>(null);
  const [isScrolledDown, setIsScrolledDown] = useState(false);

  // Manual Credit Note Modal Form State
  const [invoiceSearchQuery, setInvoiceSearchQuery] = useState("");
  const [selectedInvoice, setSelectedInvoice] = useState<any | null>(null);
  const [manualReason, setManualReason] = useState<CreditNoteReason>("customer_return");

  const createCnMutation = useCreateManualCreditNote();
  const { data: invoiceCandidates = [], isLoading: isLoadingInvoices } =
    useInvoicesForCreditNote(invoiceSearchQuery);

  const handleRealtimeNewCn = useCallback((newCn: GstCreditNoteRow) => {
    if (isScrolledDown) {
      setNewArrivalCount((prev) => prev + 1);
    } else {
      setFlashingRowId(newCn.id);
      setTimeout(() => setFlashingRowId(null), 3000);
    }
  }, [isScrolledDown]);

  const { data, isLoading, isFetching, refetch } = useGstCreditNotes({
    page: currentPage,
    limit: pageSize,
    search,
    reason: reasonFilter,
    dateRange: dateRangePreset,
    sortField,
    sortDirection,
    onNewCnRealtime: handleRealtimeNewCn,
  });

  const rows = data?.rows || [];
  const totalCount = data?.totalCount || 0;
  const totalPages = data?.totalPages || 1;
  const aggregations = data?.aggregations || {
    totalTaxable: 0,
    totalCgst: 0,
    totalSgst: 0,
    totalIgst: 0,
    totalAmount: 0,
    count: 0,
  };

  // Scroll detection
  const handleTableScroll = () => {
    if (tableContainerRef.current) {
      const { scrollTop } = tableContainerRef.current;
      setIsScrolledDown(scrollTop > 100);
      if (scrollTop <= 20) setNewArrivalCount(0);
    }
  };

  const scrollToTop = () => {
    if (tableContainerRef.current) {
      tableContainerRef.current.scrollTo({ top: 0, behavior: "smooth" });
      setNewArrivalCount(0);
    }
  };

  // Selection
  const toggleSelectAll = () => {
    if (selectedIds.size === rows.length && rows.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(rows.map((r) => r.id)));
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const copyCell = (text: string | number) => {
    navigator.clipboard.writeText(String(text));
    toast.success("Copied to clipboard");
  };

  // Sort toggle
  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("desc");
    }
  };

  // Export
  const handleExport = (format: "csv" | "xlsx") => {
    setIsExportMenuOpen(false);
    const exportRows = selectedIds.size > 0
      ? rows.filter((r) => selectedIds.has(r.id))
      : rows;

    const exportCols: ExportColumnDef[] = [
      { key: "cn_number", label: "Credit Note #" },
      {
        key: "created_at",
        label: "Date",
        formatter: (val) => (val ? String(val).split("T")[0] : ""),
      },
      { key: "invoice_number", label: "Original Invoice #" },
      { key: "order_number", label: "Order #" },
      { key: "customer_name", label: "Customer Name" },
      {
        key: "reason",
        label: "Reason",
        formatter: (val) => REASON_CONFIG[val as CreditNoteReason]?.label || String(val),
      },
      { key: "taxable_value", label: "Taxable Value (₹)" },
      { key: "cgst_amount", label: "CGST (₹)" },
      { key: "sgst_amount", label: "SGST (₹)" },
      { key: "igst_amount", label: "IGST (₹)" },
      { key: "total", label: "Total Credited (₹)" },
      { key: "status", label: "Status" },
    ];

    const filename = `gst_credit_notes_${new Date().toISOString().split("T")[0]}.${format}`;
    if (format === "csv") {
      exportGstToCsv(exportRows, exportCols, filename);
    } else {
      exportGstToXlsx(exportRows, exportCols, filename);
    }
    toast.success(`Exported ${exportRows.length} credit notes to ${format.toUpperCase()}`);
  };

  // Submit manual credit note
  const handleSubmitManualCn = async () => {
    if (!selectedInvoice) {
      toast.error("Please select an invoice to issue a credit note for.");
      return;
    }

    try {
      await createCnMutation.mutateAsync({
        invoiceId: selectedInvoice.id,
        reason: manualReason,
      });
      setIsCreateModalOpen(false);
      setSelectedInvoice(null);
      setInvoiceSearchQuery("");
      refetch();
    } catch {}
  };

  return (
    <div className="w-full min-w-0 max-w-full space-y-4">
      {/* ── SubNav Header ── */}
      <GstSubNav
        activeTab="credit-notes"
        title="Credit Notes Register"
        description="Consecutive series CN/2526/000001 for cancellations, RTO returns, and customer exchanges per GST §9B."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => refetch()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              title="Refresh credit notes"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin text-emerald-600")} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            {/* Create Credit Note Trigger */}
            <button
              type="button"
              onClick={() => {
                setSelectedInvoice(null);
                setInvoiceSearchQuery("");
                setIsCreateModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Issue Credit Note</span>
            </button>

            {/* Export Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsExportMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-slate-800 transition cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export</span>
                <ChevronDown className="h-3 w-3" />
              </button>

              {isExportMenuOpen && (
                <div className="absolute right-0 top-full mt-2 z-50 w-48 rounded-xl border border-slate-200 bg-white p-2 shadow-xl space-y-1 animate-in fade-in duration-100">
                  <button
                    type="button"
                    onClick={() => handleExport("csv")}
                    className="w-full text-left rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 cursor-pointer"
                  >
                    Download CSV (.csv)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExport("xlsx")}
                    className="w-full text-left rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 cursor-pointer"
                  >
                    Download Excel (.xlsx)
                  </button>
                </div>
              )}
            </div>
          </div>
        }
      />

      {/* ── Filter Toolbar ── */}
      <div className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-3 sm:p-4 shadow-xs w-full min-w-0">
        {/* Left: Search input */}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search CN number, invoice no, customer..."
            className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2 text-xs sm:text-sm focus:border-emerald-500 focus:outline-hidden"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Right: Date Range Pills & Reason Dropdown */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Date Range Pills */}
          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs">
            {(["all", "today", "7days", "30days", "this_fy"] as const).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setDateRangePreset(preset);
                  setCurrentPage(1);
                }}
                className={cn(
                  "rounded-lg px-2.5 py-1 font-semibold transition cursor-pointer capitalize",
                  dateRangePreset === preset
                    ? "bg-white text-emerald-800 shadow-xs font-bold"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                {preset === "all"
                  ? "All"
                  : preset === "today"
                  ? "Today"
                  : preset === "7days"
                  ? "7D"
                  : preset === "30days"
                  ? "30D"
                  : `FY ${formatFY(getCurrentFY()).replace("FY 20", "")}`}
              </button>
            ))}
          </div>

          {/* Reason Filter Dropdown */}
          <select
            value={reasonFilter}
            onChange={(e) => {
              setReasonFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
          >
            <option value="all">All Reasons</option>
            <option value="order_cancelled">Order Cancelled</option>
            <option value="rto_return">RTO Return</option>
            <option value="customer_return">Customer Return</option>
            <option value="price_correction">Price Correction</option>
          </select>
        </div>
      </div>

      {/* Floating Pill: New CN arrival */}
      {newArrivalCount > 0 && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-40 animate-bounce">
          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xl hover:bg-emerald-700 transition cursor-pointer"
          >
            <ArrowDownCircle className="h-4 w-4" />
            <span>
              {newArrivalCount} new credit note{newArrivalCount > 1 ? "s" : ""} issued ↓
            </span>
          </button>
        </div>
      )}

      {/* ── CREDIT NOTES SPREADSHEET TABLE ── */}
      <div className="relative rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden flex flex-col w-full min-w-0 max-w-full">
        <div
          ref={tableContainerRef}
          onScroll={handleTableScroll}
          className="overflow-x-auto overflow-y-auto max-h-[68vh] w-full min-w-0 [scrollbar-width:thin]"
        >
          <table
            style={{ width: "1600px", minWidth: "100%", tableLayout: "fixed" }}
            className="text-left text-xs border-collapse"
          >
            <thead className="sticky top-0 z-30 bg-slate-900 text-slate-200 text-[11px] font-bold uppercase tracking-wider select-none shadow-sm">
              <tr>
                {/* Row Checkbox */}
                <th className="sticky left-0 z-40 bg-slate-900 w-10 px-3 py-3 text-center border-r border-slate-800">
                  <input
                    type="checkbox"
                    checked={selectedIds.size === rows.length && rows.length > 0}
                    onChange={toggleSelectAll}
                    className="rounded text-emerald-500 focus:ring-emerald-500"
                  />
                </th>

                {/* 1. CN Number (Sticky Left) */}
                <th
                  onClick={() => handleSort("cn_number")}
                  style={{ width: "170px", left: "40px" }}
                  className="sticky z-35 bg-slate-900 px-3 py-3 border-r border-slate-800 cursor-pointer hover:text-white"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Credit Note #</span>
                    {sortField === "cn_number" ? (
                      sortDirection === "asc" ? <ArrowUp className="h-3 w-3 text-emerald-400" /> : <ArrowDown className="h-3 w-3 text-emerald-400" />
                    ) : (
                      <ArrowUpDown className="h-3 w-3 text-slate-600 opacity-40 hover:opacity-100" />
                    )}
                  </div>
                </th>

                {/* 2. Date */}
                <th
                  onClick={() => handleSort("created_at")}
                  style={{ width: "120px" }}
                  className="px-3 py-3 border-r border-slate-800 cursor-pointer hover:text-white"
                >
                  <div className="flex items-center gap-1.5">
                    <span>CN Date</span>
                    {sortField === "created_at" && (
                      sortDirection === "asc" ? <ArrowUp className="h-3 w-3 text-emerald-400" /> : <ArrowDown className="h-3 w-3 text-emerald-400" />
                    )}
                  </div>
                </th>

                {/* 3. Original Invoice */}
                <th style={{ width: "160px" }} className="px-3 py-3 border-r border-slate-800">
                  Original Invoice #
                </th>

                {/* 4. Order ID */}
                <th style={{ width: "130px" }} className="px-3 py-3 border-r border-slate-800">
                  Order ID
                </th>

                {/* 5. Customer */}
                <th style={{ width: "170px" }} className="px-3 py-3 border-r border-slate-800">
                  Customer
                </th>

                {/* 6. Reason */}
                <th style={{ width: "160px" }} className="px-3 py-3 border-r border-slate-800 text-center">
                  Reason
                </th>

                {/* 7. Taxable */}
                <th style={{ width: "130px" }} className="px-3 py-3 border-r border-slate-800 text-right">
                  Taxable (₹)
                </th>

                {/* 8. CGST */}
                <th style={{ width: "110px" }} className="px-3 py-3 border-r border-slate-800 text-right">
                  CGST (₹)
                </th>

                {/* 9. SGST */}
                <th style={{ width: "110px" }} className="px-3 py-3 border-r border-slate-800 text-right">
                  SGST (₹)
                </th>

                {/* 10. IGST */}
                <th style={{ width: "110px" }} className="px-3 py-3 border-r border-slate-800 text-right">
                  IGST (₹)
                </th>

                {/* 11. Total */}
                <th style={{ width: "150px" }} className="px-3 py-3 border-r border-slate-800 text-right">
                  Total Credited (₹)
                </th>

                {/* 12. Status */}
                <th style={{ width: "100px" }} className="px-3 py-3 text-center">
                  Status
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={13} className="py-16 text-center text-slate-500">
                    <RotateCcw className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                    <p className="font-semibold text-slate-700">No Credit Notes Found</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {search || reasonFilter !== "all"
                        ? "No records match your query."
                        : "Credit notes auto-generate on order cancellations or RTO deliveries."}
                    </p>
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const isSelected = selectedIds.has(row.id);
                  const isFlashing = flashingRowId === row.id;
                  const reasonCfg = REASON_CONFIG[row.reason] || {
                    label: row.reason,
                    bg: "bg-slate-100",
                    text: "text-slate-800",
                    border: "border-slate-200",
                  };

                  return (
                    <tr
                      key={row.id}
                      className={cn(
                        "group transition-colors duration-150 hover:bg-slate-50/80",
                        isFlashing && "bg-emerald-100/80 animate-pulse",
                        isSelected && "bg-emerald-50/60"
                      )}
                    >
                      {/* Checkbox */}
                      <td className="sticky left-0 z-20 bg-inherit w-10 px-3 py-2.5 text-center border-r border-slate-100">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectRow(row.id)}
                          className="rounded text-emerald-600 focus:ring-emerald-500"
                        />
                      </td>

                      {/* 1. CN Number */}
                      <td
                        style={{ left: "40px" }}
                        className="sticky z-20 bg-inherit px-3 py-2.5 border-r border-slate-100 whitespace-nowrap shadow-[4px_0_6px_-2px_rgba(0,0,0,0.06)]"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono font-bold text-amber-800">
                            {row.cn_number}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyCell(row.cn_number)}
                            className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-slate-700 p-0.5"
                            title="Copy CN #"
                          >
                            <Copy className="h-3 w-3" />
                          </button>
                        </div>
                      </td>

                      {/* 2. CN Date */}
                      <td className="px-3 py-2.5 border-r border-slate-100 text-slate-600 whitespace-nowrap">
                        {new Date(row.created_at).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>

                      {/* 3. Original Invoice */}
                      <td className="px-3 py-2.5 border-r border-slate-100 whitespace-nowrap">
                        <Link
                          to={`/admin/gst/invoices/${row.invoice_id}`}
                          className="font-mono text-emerald-700 font-semibold hover:underline"
                        >
                          {row.invoice_number}
                        </Link>
                      </td>

                      {/* 4. Order ID */}
                      <td className="px-3 py-2.5 border-r border-slate-100 whitespace-nowrap">
                        <Link
                          to={`/admin/orders/${row.order_id}`}
                          className="font-mono text-slate-700 hover:text-emerald-700 hover:underline"
                        >
                          {row.order_number}
                        </Link>
                      </td>

                      {/* 5. Customer */}
                      <td className="px-3 py-2.5 border-r border-slate-100 truncate whitespace-nowrap">
                        <span className="font-medium text-slate-800 block truncate">
                          {row.customer_name}
                        </span>
                        <span className="text-[10px] text-slate-400 block truncate">
                          {row.customer_phone}
                        </span>
                      </td>

                      {/* 6. Reason Pill */}
                      <td className="px-3 py-2.5 border-r border-slate-100 text-center whitespace-nowrap">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold border",
                            reasonCfg.bg,
                            reasonCfg.text,
                            reasonCfg.border
                          )}
                        >
                          {reasonCfg.label}
                        </span>
                      </td>

                      {/* 7. Taxable */}
                      <td className="px-3 py-2.5 border-r border-slate-100 text-right font-mono text-slate-700">
                        ₹{row.taxable_value.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </td>

                      {/* 8. CGST */}
                      <td className="px-3 py-2.5 border-r border-slate-100 text-right font-mono text-slate-600">
                        ₹{row.cgst_amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </td>

                      {/* 9. SGST */}
                      <td className="px-3 py-2.5 border-r border-slate-100 text-right font-mono text-slate-600">
                        ₹{row.sgst_amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </td>

                      {/* 10. IGST */}
                      <td className="px-3 py-2.5 border-r border-slate-100 text-right font-mono text-slate-600">
                        ₹{row.igst_amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </td>

                      {/* 11. Total */}
                      <td className="px-3 py-2.5 border-r border-slate-100 text-right font-mono font-bold text-slate-900">
                        ₹{row.total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </td>

                      {/* 12. Status */}
                      <td className="px-3 py-2.5 text-center whitespace-nowrap">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold uppercase",
                            row.status === "issued"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-slate-100 text-slate-500 line-through"
                          )}
                        >
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ── STATUS BAR AGGREGATIONS ── */}
        <div className="sticky bottom-0 z-30 border-t border-slate-200 bg-slate-100/95 backdrop-blur-xs px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs font-semibold text-slate-700 w-full min-w-0 overflow-x-auto">
          <div className="flex items-center gap-4 text-[11px] text-slate-600 shrink-0">
            <span>
              Credit Notes: <strong className="text-slate-900">{rows.length}</strong> of {totalCount}
            </span>
            {selectedIds.size > 0 && (
              <span className="text-amber-800 font-bold">
                Selected: {selectedIds.size}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-[11px]">
            <div>
              <span className="text-slate-400 uppercase mr-1">Taxable Credited:</span>
              <strong className="text-slate-800">
                ₹{aggregations.totalTaxable.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </strong>
            </div>

            <div>
              <span className="text-slate-400 uppercase mr-1">CGST Credited:</span>
              <strong className="text-slate-800">
                ₹{aggregations.totalCgst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </strong>
            </div>

            <div>
              <span className="text-slate-400 uppercase mr-1">SGST Credited:</span>
              <strong className="text-slate-800">
                ₹{aggregations.totalSgst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </strong>
            </div>

            <div>
              <span className="text-slate-400 uppercase mr-1">IGST Credited:</span>
              <strong className="text-slate-800">
                ₹{aggregations.totalIgst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </strong>
            </div>

            <div className="border-l border-slate-300 pl-3">
              <span className="text-slate-400 uppercase mr-1">Total Credited:</span>
              <strong className="text-amber-800 text-xs font-bold">
                ₹{aggregations.totalAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* ── Pagination ── */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-slate-600 px-2">
          <span>
            Showing Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong>
          </span>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage(1)}
              className="p-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronsLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => p - 1)}
              className="p-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 font-semibold">
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => p + 1)}
              className="p-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage(totalPages)}
              className="p-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronsRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* ── "ISSUE CREDIT NOTE" ACTION MODAL ── */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
                  <RotateCcw className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Issue Credit Note</h3>
                  <p className="text-[11px] text-slate-500">
                    Generate an atomic GST credit note referencing an issued tax invoice.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Step 1: Select Invoice */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                1. Select Original Invoice
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={invoiceSearchQuery}
                  onChange={(e) => setInvoiceSearchQuery(e.target.value)}
                  placeholder="Type invoice # (e.g. INV/2526/000042)..."
                  className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              {/* Candidates Dropdown List */}
              <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 mt-1 bg-slate-50/50">
                {isLoadingInvoices ? (
                  <div className="p-3 text-center text-xs text-slate-400">Loading invoices...</div>
                ) : invoiceCandidates.length === 0 ? (
                  <div className="p-3 text-center text-xs text-slate-400">
                    {invoiceSearchQuery ? "No issued invoices match query." : "Search or pick from issued invoices."}
                  </div>
                ) : (
                  invoiceCandidates.map((inv: any) => {
                    const isSelected = selectedInvoice?.id === inv.id;
                    return (
                      <div
                        key={inv.id}
                        onClick={() => setSelectedInvoice(inv)}
                        className={cn(
                          "p-2.5 flex items-center justify-between text-xs cursor-pointer transition-colors",
                          isSelected ? "bg-emerald-50 text-emerald-900 font-bold" : "hover:bg-white"
                        )}
                      >
                        <div>
                          <span className="font-mono">{inv.invoice_number}</span>
                          <span className="text-[11px] text-slate-400 ml-2">
                            ({inv.orders?.order_number || "Order"})
                          </span>
                        </div>
                        <span className="font-mono">
                          ₹{Number(inv.invoice_total || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Selected Invoice Details Card */}
            {selectedInvoice && (
              <div className="rounded-xl bg-amber-50/60 border border-amber-200 p-3 space-y-1.5 text-xs">
                <div className="flex items-center justify-between font-semibold text-amber-900">
                  <span>Selected Invoice:</span>
                  <span className="font-mono">{selectedInvoice.invoice_number}</span>
                </div>
                <div className="flex items-center justify-between text-slate-600 text-[11px]">
                  <span>Customer:</span>
                  <span>{selectedInvoice.buyer_snapshot?.name || selectedInvoice.orders?.shipping_address?.full_name || "Customer"}</span>
                </div>
                <div className="flex items-center justify-between text-slate-600 text-[11px]">
                  <span>Taxable Value:</span>
                  <span className="font-mono">₹{Number(selectedInvoice.taxable_value || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex items-center justify-between font-bold text-slate-900 pt-1 border-t border-amber-200">
                  <span>Credit Total:</span>
                  <span className="font-mono">₹{Number(selectedInvoice.invoice_total || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                </div>
              </div>
            )}

            {/* Step 2: Reason Selection */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                2. Credit Reason (GST Section 34 / 9B)
              </label>
              <select
                value={manualReason}
                onChange={(e) => setManualReason(e.target.value as CreditNoteReason)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-500 focus:outline-hidden"
              >
                <option value="customer_return">Customer Return (Product Return / Exchange)</option>
                <option value="rto_return">RTO Return (Courier Non-delivery Return)</option>
                <option value="order_cancelled">Order Cancelled (Pre-shipment Cancellation)</option>
                <option value="price_correction">Price Correction (Tax / Rate Overcharge Adjustment)</option>
              </select>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!selectedInvoice || createCnMutation.isPending}
                onClick={handleSubmitManualCn}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-40 cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                <span>{createCnMutation.isPending ? "Issuing CN..." : "Confirm & Issue CN"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
