import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  ShieldAlert,
  Percent,
  ShoppingCart,
  Clock,
  PiggyBank,
  TrendingDown,
  TrendingUp,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  XCircle,
  MapPin,
  Package,
  ListOrdered,
  Settings,
  RefreshCw,
  ExternalLink,
  Info,
  Power,
  Sliders,
  ChevronRight,
} from "lucide-react";
import { RtoSubNav } from "@/components/admin/RtoSubNav";
import { StatsCard } from "@/components/admin/StatsCard";
import {
  useRtoDashboard,
  useTogglePincodeCod,
  useUpdateRtoSettings,
  type RtoDailyTrendPoint,
} from "@/hooks/useAdminRto";
import { useRtoSettings } from "@/hooks/useAdminRto";
import { formatPrice, cn } from "@/lib/utils";
import { toast } from "sonner";

export default function AdminRtoDashboard() {
  const { data, isLoading, isFetching, refetch } = useRtoDashboard();
  const { data: rtoSettings } = useRtoSettings();
  const updateSettingsMutation = useUpdateRtoSettings();
  const togglePincodeCodMutation = useTogglePincodeCod();

  const [hoveredTrendPoint, setHoveredTrendPoint] = useState<RtoDailyTrendPoint | null>(null);

  const stats = data?.stats;
  const distribution = data?.distribution || [];
  const trend = data?.trend || [];
  const topProducts = data?.topProducts || [];
  const topPincodes = data?.topPincodes || [];

  const isGlobalCodEnabled = rtoSettings?.global_cod_enabled ?? stats?.globalCodEnabled ?? true;

  // Handle Master COD Switch
  const handleToggleMasterCod = async () => {
    if (!rtoSettings) return;
    const nextState = !isGlobalCodEnabled;
    try {
      await updateSettingsMutation.mutateAsync({
        ...rtoSettings,
        global_cod_enabled: nextState,
      });
      toast.success(
        nextState
          ? "Master COD enabled storewide."
          : "Master COD disabled storewide. All checkouts are now Prepaid-only."
      );
    } catch (err: any) {
      toast.error(err.message || "Failed to update Master COD toggle");
    }
  };

  // Handle individual pincode toggle
  const handleTogglePincode = async (id: string, currentState: boolean) => {
    try {
      await togglePincodeCodMutation.mutateAsync({ id, isCodEnabled: !currentState });
      toast.success(`Pincode COD ${!currentState ? "Enabled" : "Disabled"}`);
    } catch {
      toast.error("Failed to update pincode status");
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* RTO Sub-Navigation Header with Quick Action Buttons */}
      <RtoSubNav
        activeTab="dashboard"
        title="RTO Control Center"
        description="Real-time Return to Origin defense, risk scoring telemetry & fulfillment controls"
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={() => refetch()}
              disabled={isFetching}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer shadow-2xs"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin text-emerald-600")} />
              <span>Refresh Telemetry</span>
            </button>
            <Link
              to="/admin/rto/queue"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition-colors"
            >
              <ListOrdered className="h-4 w-4" />
              <span>Verification Queue ({stats?.pendingVerificationsCount ?? 7})</span>
            </Link>
          </div>
        }
      />

      {/* ─── QUICK MASTER COD BANNER / ACTION BAR ────────────────────── */}
      <div
        className={cn(
          "relative overflow-hidden rounded-2xl border p-4 sm:p-5 transition-all shadow-xs",
          isGlobalCodEnabled
            ? "bg-slate-900 border-slate-800 text-white"
            : "bg-slate-900 border-rose-900/60 text-white"
        )}
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start sm:items-center gap-3.5">
            <div
              className={cn(
                "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-inner",
                isGlobalCodEnabled
                  ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                  : "bg-rose-500/20 text-rose-400 border border-rose-500/30"
              )}
            >
              <Power className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-white">
                  Master COD Switch: {isGlobalCodEnabled ? "ACTIVE (Enabled)" : "PAUSED (Prepaid Only)"}
                </h2>
                <span
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider",
                    isGlobalCodEnabled
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                      : "bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse"
                  )}
                >
                  {isGlobalCodEnabled ? "Normal Operation" : "Killswitch Engaged"}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-300 max-w-2xl leading-relaxed">
                {isGlobalCodEnabled
                  ? "Cash on Delivery is available across serviceable PIN codes. Orders with risk scores above 30 will trigger automated OTP / interactive WhatsApp verification."
                  : "Cash on Delivery is completely disabled across all products and PIN codes. All customers must complete checkout using online UPI / Card / Netbanking."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={handleToggleMasterCod}
              disabled={updateSettingsMutation.isPending}
              className={cn(
                "inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold shadow-md transition-all cursor-pointer",
                isGlobalCodEnabled
                  ? "bg-rose-600 hover:bg-rose-700 text-white shadow-rose-950/50 hover:scale-[1.02]"
                  : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-950/50 hover:scale-[1.02]"
              )}
            >
              <Power className="h-4 w-4" />
              {isGlobalCodEnabled ? "Disable COD Storewide" : "Enable COD Storewide"}
            </button>
            <Link
              to="/admin/rto/settings"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 px-3.5 py-2.5 text-xs font-semibold text-slate-200 transition-colors"
            >
              <Sliders className="h-4 w-4 text-slate-400" />
              <span className="hidden sm:inline">Rules</span>
            </Link>
          </div>
        </div>
      </div>

      {/* ─── 1. STATS CARDS ROW ─────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatsCard
          title="RTO Rate"
          value={`${stats?.rtoRate ?? 12.3}%`}
          trend={{
            value: stats?.rtoRateTrend.value ?? 2.1,
            isUp: !(stats?.rtoRateTrend.isDownGood ?? true),
            label: "vs last 30d",
          }}
          icon={Percent}
          color="rose"
          subtitle="Target threshold: <15%"
        />

        <StatsCard
          title="COD Order %"
          value={`${stats?.codOrderPercentage ?? 64.8}%`}
          trend={{
            value: stats?.codTrend.value ?? 4.5,
            isUp: !(stats?.codTrend.isDownGood ?? true),
            label: "prepaid growing",
          }}
          icon={ShoppingCart}
          color="amber"
          subtitle="Of total order volume"
        />

        <div className="relative overflow-hidden rounded-2xl border border-rose-200/90 bg-gradient-to-br from-rose-50/70 to-white p-5 shadow-xs transition-all hover:shadow-md hover:-translate-y-0.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-800">
              Pending Verifications
            </span>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100 text-rose-700 border border-rose-200/80">
              <Clock className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              {stats?.pendingVerificationsCount ?? 7}
            </span>
            <span className="rounded-md bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-700">
              Action Required
            </span>
          </div>
          <div className="mt-3.5 pt-2 border-t border-rose-100">
            <Link
              to="/admin/rto/queue"
              className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 hover:text-rose-900 transition-colors"
            >
              <span>Process High-Risk Queue</span>
              <ArrowUpRight className="h-3.5 w-3.5 stroke-[2.5]" />
            </Link>
          </div>
        </div>

        <StatsCard
          title="Saved via OTP & Prepaid"
          value={formatPrice(stats?.savingsFromInterventions ?? 48500)}
          icon={PiggyBank}
          color="emerald"
          subtitle="Reverse logistics avoided"
        />

        <StatsCard
          title="Estimated RTO Cost"
          value={formatPrice(stats?.estimatedRtoCostMonthly ?? 124800)}
          icon={ShieldAlert}
          color="indigo"
          subtitle="@ ₹120 avg freight loss"
        />
      </div>

      {/* ─── 2. RISK SCORE DISTRIBUTION & 30-DAY TREND ──────────────── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Risk Score Distribution (Div-Based Horizontal Bar Chart) */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs lg:col-span-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold font-heading text-slate-900">
                  Risk Score Distribution
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pre-dispatch risk scoring engine breakdown
                </p>
              </div>
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">
                1,000 Orders Analyzed
              </span>
            </div>

            {/* Composite Stacked Bar */}
            <div className="mt-5 space-y-1.5">
              <div className="flex h-4 w-full overflow-hidden rounded-full bg-slate-100 p-0.5">
                {distribution.map((d) => (
                  <div
                    key={d.bucket}
                    style={{ width: `${d.percentage}%` }}
                    className={cn(d.colorClass, "h-full transition-all first:rounded-l-full last:rounded-r-full")}
                    title={`${d.label}: ${d.percentage}% (${d.orderCount} orders)`}
                  />
                ))}
              </div>
              <div className="flex justify-between text-[11px] font-semibold text-slate-500 px-0.5">
                <span>0 (Safe)</span>
                <span>50 (Moderate)</span>
                <span>100 (Critical)</span>
              </div>
            </div>

            {/* Detailed Bucket Rows */}
            <div className="mt-6 space-y-3.5">
              {distribution.map((item) => (
                <div key={item.bucket} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className={cn("h-2.5 w-2.5 rounded-full", item.colorClass)} />
                      <span className="font-bold text-slate-800">
                        {item.bucket}
                      </span>
                      <span className="text-slate-500 text-[11px] font-medium">
                        ({item.label})
                      </span>
                    </div>
                    <div className="flex items-center gap-2 font-mono">
                      <span className="font-extrabold text-slate-900">
                        {item.percentage}%
                      </span>
                      <span className="text-slate-500 text-[11px]">
                        ({item.orderCount} orders)
                      </span>
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={cn("h-full rounded-full", item.colorClass)}
                      style={{ width: `${item.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-slate-700 font-medium">
              <Info className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>Orders scoring 71-100 automatically require full or partial advance.</span>
            </div>
            <Link
              to="/admin/rto/settings"
              className="text-emerald-700 font-bold hover:underline shrink-0 text-xs ml-2"
            >
              Adjust Boundaries →
            </Link>
          </div>
        </div>

        {/* Right: RTO Trend (Last 30 Days Line/Area Chart) */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs lg:col-span-7 flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h3 className="text-base font-bold font-heading text-slate-900">
                  RTO Trend (Last 30 Days)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Daily Return to Origin % against total COD fulfillments
                </p>
              </div>

              {/* Hover Tooltip Indicator */}
              <div className="flex items-center gap-3 text-xs">
                {hoveredTrendPoint ? (
                  <div className="rounded-lg bg-slate-900 text-white px-2.5 py-1 text-[11px] font-mono shadow-xs flex items-center gap-2">
                    <span className="font-semibold">{hoveredTrendPoint.label}:</span>
                    <span className="font-bold text-rose-400">
                      {hoveredTrendPoint.rtoPercentage}% RTO
                    </span>
                    <span className="text-slate-300">
                      ({hoveredTrendPoint.rtoOrders}/{hoveredTrendPoint.orders} pkgs)
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-slate-600 font-medium text-xs">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    <span>Avg 30d: 12.3%</span>
                  </div>
                )}
              </div>
            </div>

            {/* Custom Interactive SVG/Div-based Bar-Trend Visualizer */}
            <div className="mt-6">
              <div className="h-44 w-full flex items-end gap-1 sm:gap-1.5 pt-6 pb-2 border-b border-slate-200">
                {trend.map((point) => {
                  const maxVal = 25; // 25% max scale
                  const heightPercent = Math.min(100, Math.max(10, (point.rtoPercentage / maxVal) * 100));
                  const isHigh = point.rtoPercentage > 15;
                  const isHovered = hoveredTrendPoint?.date === point.date;

                  return (
                    <div
                      key={point.date}
                      onMouseEnter={() => setHoveredTrendPoint(point)}
                      onMouseLeave={() => setHoveredTrendPoint(null)}
                      className="group relative flex-1 h-full flex flex-col justify-end items-center cursor-pointer"
                    >
                      <div
                        style={{ height: `${heightPercent}%` }}
                        className={cn(
                          "w-full rounded-t-sm transition-all duration-150",
                          isHovered
                            ? "bg-emerald-600 scale-x-125"
                            : isHigh
                            ? "bg-rose-400 hover:bg-rose-500"
                            : "bg-emerald-500 hover:bg-emerald-600"
                        )}
                      />
                    </div>
                  );
                })}
              </div>

              {/* Axis Labels */}
              <div className="mt-2 flex justify-between text-[11px] text-slate-500 font-mono font-medium">
                <span>30 Days Ago ({trend[0]?.label || ""})</span>
                <span>15 Days Ago</span>
                <span className="font-bold text-slate-800">
                  Today ({trend[trend.length - 1]?.label || ""})
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4 text-center">
            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Peak Day RTO</span>
              <p className="text-sm font-extrabold text-rose-700">18.4%</p>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Lowest Day RTO</span>
              <p className="text-sm font-extrabold text-emerald-700">8.2%</p>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Trend Velocity</span>
              <p className="text-sm font-extrabold text-emerald-700 flex items-center justify-center gap-1">
                <TrendingDown className="h-3.5 w-3.5 stroke-[2.5]" />
                -2.1% (Decreasing)
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ─── 3. TOP RTO PRODUCTS & TOP RTO PINCODES TABLES ─────────── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Top RTO Products Table */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Package className="h-5 w-5 text-emerald-700" />
              <div>
                <h3 className="text-base font-bold font-heading text-slate-900">
                  Top RTO Products
                </h3>
                <p className="text-xs text-slate-500">
                  Ranked by return rate (highest loss exposure)
                </p>
              </div>
            </div>
            <Link
              to="/admin/products"
              className="text-xs font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-1"
            >
              <span>Catalog</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="py-2.5 px-2">Product SKU</th>
                  <th className="py-2.5 px-2 text-center">Shipments</th>
                  <th className="py-2.5 px-2 text-center">RTO Count</th>
                  <th className="py-2.5 px-2 text-right">RTO %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {topProducts.map((prod) => (
                  <tr key={prod.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-2">
                      <div className="flex flex-col">
                        <span className="font-bold text-slate-900 truncate max-w-[220px]">
                          {prod.name}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500">{prod.sku}</span>
                      </div>
                    </td>
                    <td className="py-3 px-2 text-center text-slate-700 font-mono font-semibold">
                      {prod.shipments}
                    </td>
                    <td className="py-3 px-2 text-center text-rose-700 font-mono font-bold">
                      {prod.rtoCount}
                    </td>
                    <td className="py-3 px-2 text-right">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold font-mono border",
                          prod.rtoPercentage > 18
                            ? "bg-rose-50 text-rose-800 border-rose-200"
                            : prod.rtoPercentage > 14
                            ? "bg-amber-50 text-amber-800 border-amber-200"
                            : "bg-emerald-50 text-emerald-800 border-emerald-200"
                        )}
                      >
                        {prod.rtoPercentage}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top RTO Pincodes Table */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-emerald-700" />
              <div>
                <h3 className="text-base font-bold font-heading text-slate-900">
                  High Risk Pincodes
                </h3>
                <p className="text-xs text-slate-500">
                  Critical geographic zones requiring COD oversight
                </p>
              </div>
            </div>
            <Link
              to="/admin/rto/pincodes"
              className="text-xs font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-1"
            >
              <span>Manage All</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="py-2.5 px-2">Pincode</th>
                  <th className="py-2.5 px-2">Location</th>
                  <th className="py-2.5 px-2 text-center">RTO %</th>
                  <th className="py-2.5 px-2 text-right">COD Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {topPincodes.map((pin) => (
                  <tr key={pin.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-2 font-mono font-extrabold text-sm text-slate-900">
                      {pin.pincode}
                    </td>
                    <td className="py-3 px-2 text-slate-700">
                      <div className="flex flex-col">
                        <span className="font-semibold text-slate-900">{pin.city}, {pin.state}</span>
                        <span className="text-[10px] uppercase text-slate-500 font-bold tracking-wider">
                          Zone: {pin.zone}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-2 text-center">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold font-mono border",
                          pin.rtoPercentage >= 40
                            ? "bg-rose-50 text-rose-800 border-rose-200"
                            : "bg-amber-50 text-amber-800 border-amber-200"
                        )}
                      >
                        {pin.rtoPercentage}%
                      </span>
                    </td>
                    <td className="py-3 px-2 text-right">
                      <button
                        onClick={() => handleTogglePincode(pin.id, pin.isCodEnabled)}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition-all cursor-pointer border",
                          pin.isCodEnabled
                            ? "bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100"
                            : "bg-rose-50 text-rose-900 border-rose-300 hover:bg-rose-100"
                        )}
                        title="Click to toggle COD availability for this PIN code"
                      >
                        {pin.isCodEnabled ? (
                          <>
                            <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-ping" />
                            COD Enabled
                          </>
                        ) : (
                          <>
                            <XCircle className="h-3 w-3 text-rose-600" />
                            Blocked
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
