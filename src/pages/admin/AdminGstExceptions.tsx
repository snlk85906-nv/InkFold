import React, { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  RefreshCw,
  Search,
  Filter,
  CheckCircle2,
  ExternalLink,
  Settings,
  Package,
  FileText,
  Clock,
  ArrowRight,
  ShieldCheck,
  RotateCcw,
  Sparkles,
  Check,
  X,
  Play,
  Loader2,
  ChevronRight,
} from "lucide-react";
import { GstSubNav } from "@/components/admin/GstSubNav";
import {
  useGstExceptions,
  useRetryGstException,
  useRetryAllGstExceptions,
  type GstExceptionItem,
} from "@/hooks/useGstExceptions";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const REASON_CONFIG: Record<
  string,
  { label: string; bg: string; text: string; border: string; fixLabel: string; fixHref: (item: GstExceptionItem) => string }
> = {
  missing_gstin: {
    label: "Missing Store GSTIN",
    bg: "bg-amber-50",
    text: "text-amber-800",
    border: "border-amber-200",
    fixLabel: "Open GST Settings",
    fixHref: () => "/admin/gst/settings",
  },
  unmapped_state: {
    label: "Unmapped Delivery State",
    bg: "bg-orange-50",
    text: "text-orange-800",
    border: "border-orange-200",
    fixLabel: "Review Order Address",
    fixHref: (item) => `/admin/orders/${item.order_id}`,
  },
  missing_hsn: {
    label: "Missing Product HSN",
    bg: "bg-purple-50",
    text: "text-purple-800",
    border: "border-purple-200",
    fixLabel: "Edit Product HSN",
    fixHref: () => "/admin/products",
  },
};

export default function AdminGstExceptions() {
  const [search, setSearch] = useState("");
  const [reasonFilter, setReasonFilter] = useState("all");
  const [showResolved, setShowResolved] = useState(false);
  const [retryingId, setRetryingId] = useState<string | null>(null);

  const { data: exceptions = [], isLoading, isFetching, refetch } = useGstExceptions({
    search,
    reasonCode: reasonFilter,
    showResolved,
  });

  const retrySingleMutation = useRetryGstException();
  const retryAllMutation = useRetryAllGstExceptions();

  // Metrics summary
  const metrics = useMemo(() => {
    const total = exceptions.length;
    const unresolved = exceptions.filter((e) => !e.resolved).length;
    const resolved = total - unresolved;
    const missingGstin = exceptions.filter((e) => !e.resolved && e.reason_code === "missing_gstin").length;
    const unmappedState = exceptions.filter((e) => !e.resolved && e.reason_code === "unmapped_state").length;
    const missingHsn = exceptions.filter((e) => !e.resolved && e.reason_code === "missing_hsn").length;

    return { total, unresolved, resolved, missingGstin, unmappedState, missingHsn };
  }, [exceptions]);

  // Handle single exception retry
  const handleRetrySingle = async (item: GstExceptionItem) => {
    setRetryingId(item.id);
    try {
      const res = await retrySingleMutation.mutateAsync(item.id);
      toast.success(`Generated tax invoice ${res.invoice_number || ""} for order ${item.order_number}`);
    } catch (err: any) {
      toast.error(`Retry failed: ${err.message}`);
    } finally {
      setRetryingId(null);
    }
  };

  // Handle retry all
  const handleRetryAll = async () => {
    try {
      const res = await retryAllMutation.mutateAsync();
      toast.success(`Batch retry complete: ${res.resolved} resolved, ${res.failed} remaining.`);
    } catch (err: any) {
      toast.error(`Bulk retry failed: ${err.message}`);
    }
  };

  return (
    <div className="w-full min-w-0 max-w-full space-y-6">
      {/* ── SubNav Header ── */}
      <GstSubNav
        activeTab="exceptions"
        title="Invoicing Exceptions & Fix Queue"
        description="Orders that failed automated tax invoicing due to missing GSTIN, unmapped state code, or missing product HSN."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => refetch()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              title="Refresh exception queue"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin text-emerald-600")} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={handleRetryAll}
              disabled={metrics.unresolved === 0 || retryAllMutation.isPending}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition cursor-pointer disabled:opacity-40"
              title="Re-run invoicing engine for all open exceptions"
            >
              {retryAllMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RotateCcw className="h-3.5 w-3.5" />
              )}
              <span>Resolve All Retryable ({metrics.unresolved})</span>
            </button>
          </div>
        }
      />

      {/* ── 1. KPI DIAGNOSTIC STRIP ── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Metric 1: Unresolved Exceptions */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4.5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
            <span>Unresolved Exceptions</span>
            <AlertTriangle className={cn("h-4 w-4", metrics.unresolved > 0 ? "text-rose-600 animate-pulse" : "text-slate-400")} />
          </div>
          <div className="flex items-baseline gap-2">
            <span className={cn("text-2xl font-bold font-heading", metrics.unresolved > 0 ? "text-rose-600" : "text-slate-900")}>
              {metrics.unresolved}
            </span>
            <span className="text-xs text-slate-400">orders pending</span>
          </div>
          <p className="text-[11px] text-slate-500 pt-1">
            Blocks GST invoice generation until resolved
          </p>
        </div>

        {/* Metric 2: Missing GSTIN */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4.5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
            <span>Missing Store GSTIN</span>
            <Settings className="h-4 w-4 text-amber-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-heading text-slate-900">
              {metrics.missingGstin}
            </span>
            <span className="text-xs text-slate-400">blocked</span>
          </div>
          <Link
            to="/admin/gst/settings"
            className="text-[11px] font-semibold text-amber-800 hover:underline flex items-center gap-1 pt-1"
          >
            <span>Update Store GSTIN</span>
            <ChevronRight className="h-3 w-3" />
          </Link>
        </div>

        {/* Metric 3: Unmapped State Codes */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4.5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
            <span>Unmapped State Code</span>
            <FileText className="h-4 w-4 text-orange-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-heading text-slate-900">
              {metrics.unmappedState}
            </span>
            <span className="text-xs text-slate-400">orders</span>
          </div>
          <p className="text-[11px] text-slate-500 pt-1">
            Review delivery address on order page
          </p>
        </div>

        {/* Metric 4: Resolved / Auto-cleared */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4.5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
            <span>Successfully Resolved</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-heading text-emerald-700">
              {metrics.resolved}
            </span>
            <span className="text-xs text-slate-400">cleared</span>
          </div>
          <p className="text-[11px] text-slate-500 pt-1">
            Auto-cleared upon invoice issuance
          </p>
        </div>
      </div>

      {/* ── 2. FILTER & SEARCH TOOLBAR ── */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs">
        {/* Search Input */}
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order number, customer, error message..."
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

        {/* Reason Code Dropdown & Show Resolved Toggle */}
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={reasonFilter}
            onChange={(e) => setReasonFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
          >
            <option value="all">All Failure Reasons</option>
            <option value="missing_gstin">Missing Store GSTIN</option>
            <option value="unmapped_state">Unmapped Delivery State</option>
            <option value="missing_hsn">Missing Product HSN</option>
          </select>

          <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showResolved}
              onChange={(e) => setShowResolved(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500"
            />
            <span>Show Resolved</span>
          </label>
        </div>
      </div>

      {/* ── 3. EXCEPTIONS QUEUE TABLE ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto [scrollbar-width:thin]">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-900 text-slate-200 text-[10px] font-bold uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Order Number</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3 text-right">Order Total</th>
                <th className="px-4 py-3">Failure Reason</th>
                <th className="px-4 py-3">Error Diagnostic &amp; Detail</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Occurred At</th>
                <th className="px-4 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {exceptions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-slate-500">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100 mb-3">
                      <CheckCircle2 className="h-7 w-7" />
                    </div>
                    <p className="text-sm font-bold text-slate-900 font-heading">
                      Zero Exceptions in Queue
                    </p>
                    <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                      All orders have been smoothly processed by the automated tax engine with zero statutory discrepancies.
                    </p>
                  </td>
                </tr>
              ) : (
                exceptions.map((item) => {
                  const cfg = REASON_CONFIG[item.reason_code] || {
                    label: item.reason_code?.replace(/_/g, " "),
                    bg: "bg-rose-50",
                    text: "text-rose-800",
                    border: "border-rose-200",
                    fixLabel: "Review Order",
                    fixHref: (it: GstExceptionItem) => `/admin/orders/${it.order_id}`,
                  };
                  const isRetrying = retryingId === item.id;

                  return (
                    <tr
                      key={item.id}
                      className={cn(
                        "transition-colors hover:bg-slate-50/80",
                        item.resolved && "opacity-60 bg-slate-50/40"
                      )}
                    >
                      {/* Order Number */}
                      <td className="px-4 py-3">
                        <Link
                          to={`/admin/orders/${item.order_id}`}
                          className="font-mono font-bold text-emerald-800 hover:text-emerald-950 hover:underline inline-flex items-center gap-1 group"
                        >
                          <span>{item.order_number}</span>
                          <ExternalLink className="h-2.5 w-2.5 text-slate-400 group-hover:text-emerald-700" />
                        </Link>
                      </td>

                      {/* Customer */}
                      <td className="px-4 py-3 text-slate-700 font-medium truncate max-w-[140px]">
                        {item.customer_name}
                      </td>

                      {/* Order Total */}
                      <td className="px-4 py-3 text-right font-mono font-bold text-slate-900">
                        ₹{Number(item.order_total || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </td>

                      {/* Reason Code Badge */}
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold border",
                            cfg.bg,
                            cfg.text,
                            cfg.border
                          )}
                        >
                          {cfg.label}
                        </span>
                      </td>

                      {/* Detail Text */}
                      <td className="px-4 py-3 max-w-xs text-[11px] text-slate-600 leading-normal">
                        {item.detail}
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3 text-center">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold uppercase",
                            item.resolved
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-rose-50 text-rose-700 border border-rose-200"
                          )}
                        >
                          {item.resolved ? "Resolved" : "Unresolved"}
                        </span>
                      </td>

                      {/* Occurred At */}
                      <td className="px-4 py-3 text-right text-[11px] text-slate-500 whitespace-nowrap">
                        {new Date(item.created_at).toLocaleString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Inline Fix Action Link */}
                          {!item.resolved && (
                            <Link
                              to={cfg.fixHref(item)}
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 hover:text-emerald-700 transition"
                              title={cfg.fixLabel}
                            >
                              <span>{cfg.fixLabel}</span>
                            </Link>
                          )}

                          {/* Retry Button */}
                          {!item.resolved && (
                            <button
                              type="button"
                              onClick={() => handleRetrySingle(item)}
                              disabled={isRetrying}
                              className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 shadow-2xs transition cursor-pointer disabled:opacity-50 inline-flex items-center gap-1"
                              title="Re-run invoice engine"
                            >
                              {isRetrying ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <RotateCcw className="h-3 w-3" />
                              )}
                              <span>Retry</span>
                            </button>
                          )}

                          {item.resolved && (
                            <span className="text-[11px] text-slate-400 italic">
                              Invoice Generated
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
