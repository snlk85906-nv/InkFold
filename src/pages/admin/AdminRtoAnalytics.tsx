import React, { useState } from "react";
import {
  BarChart3,
  Calendar,
  Truck,
  Package,
  MapPin,
  CreditCard,
  ShieldAlert,
  Clock,
  Download,
  Percent,
  PiggyBank,
  DollarSign,
  TrendingDown,
  TrendingUp,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { RtoSubNav } from "@/components/admin/RtoSubNav";
import { StatsCard } from "@/components/admin/StatsCard";
import { useRtoAnalytics } from "@/hooks/useAdminRto";
import { formatPrice, cn } from "@/lib/utils";
import { toast } from "sonner";

export default function AdminRtoAnalytics() {
  const [dateRange, setDateRange] = useState<"7days" | "30days" | "90days" | "custom">("30days");
  const [activeTab, setActiveTab] = useState<
    "carrier" | "product" | "state" | "payment" | "risk_tier" | "time_of_day"
  >("carrier");

  const { data, isLoading } = useRtoAnalytics({ dateRange });

  const kpis = data?.kpis;
  const byCarrier = data?.byCarrier || [];
  const byProduct = data?.byProduct || [];
  const byState = data?.byState || [];
  const byPayment = data?.byPaymentMethod;
  const byRiskTier = data?.byRiskTier || [];
  const byTimeOfDay = data?.byTimeOfDay || [];

  // Export CSV Report
  const handleExportCsv = () => {
    let csvContent = "";
    if (activeTab === "carrier") {
      csvContent = "Carrier,Shipments,Delivered,RTO Count,RTO %\n" +
        byCarrier.map((c) => `${c.name},${c.shipments},${c.delivered},${c.rtoCount},${c.rtoPercentage}%`).join("\n");
    } else if (activeTab === "product") {
      csvContent = "Product,SKU,Shipments,Delivered,RTO Count,RTO %,Estimated Loss\n" +
        byProduct.map((p) => `"${p.productName}",${p.sku},${p.shipments},${p.delivered},${p.rtoCount},${p.rtoPercentage}%,₹${p.estimatedRtoLoss}`).join("\n");
    } else if (activeTab === "state") {
      csvContent = "State,Zone,Shipments,Delivered,RTO Count,RTO %,COD %\n" +
        byState.map((s) => `${s.state},${s.zone},${s.shipments},${s.delivered},${s.rtoCount},${s.rtoPercentage}%,${s.codPercentage}%`).join("\n");
    } else {
      csvContent = "Hour,Label,Orders,RTO %\n" +
        byTimeOfDay.map((t) => `${t.hour},${t.label},${t.ordersCount},${t.rtoPercentage}%`).join("\n");
    }

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `rto_analytics_${activeTab}_${dateRange}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`Exported ${activeTab} analytics report`);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Sub-Navigation */}
      <RtoSubNav
        activeTab="analytics"
        title="RTO Performance Analytics"
        description="Deep dive breakdowns by logistics carrier, product SKU, geographic region, risk tier & hour of day"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {/* Date Range Picker Buttons */}
            <div className="flex items-center rounded-xl border border-slate-300 bg-white p-1 text-xs font-semibold shadow-2xs">
              <button
                onClick={() => setDateRange("7days")}
                className={cn(
                  "rounded-lg px-2.5 py-1 transition-colors cursor-pointer",
                  dateRange === "7days"
                    ? "bg-slate-900 text-white font-bold"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                7 Days
              </button>
              <button
                onClick={() => setDateRange("30days")}
                className={cn(
                  "rounded-lg px-2.5 py-1 transition-colors cursor-pointer",
                  dateRange === "30days"
                    ? "bg-slate-900 text-white font-bold"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                30 Days
              </button>
              <button
                onClick={() => setDateRange("90days")}
                className={cn(
                  "rounded-lg px-2.5 py-1 transition-colors cursor-pointer",
                  dateRange === "90days"
                    ? "bg-slate-900 text-white font-bold"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                90 Days
              </button>
            </div>

            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer shadow-2xs"
            >
              <Download className="h-3.5 w-3.5 text-slate-500" />
              <span>Export View</span>
            </button>
          </div>
        }
      />

      {/* ─── 1. KPI SUMMARY CARDS ───────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Total RTO Cost"
          value={formatPrice(kpis?.totalRtoCost ?? 148800)}
          icon={ShieldAlert}
          color="rose"
          subtitle={`${kpis?.totalRtoShipments ?? 152} returned packages`}
        />

        <StatsCard
          title="RTO Cost Avoided"
          value={formatPrice(kpis?.rtoSavings ?? 62400)}
          icon={PiggyBank}
          color="emerald"
          subtitle="Via OTP & prepaid incentives"
        />

        <StatsCard
          title="Prepaid Conversion Rate"
          value={`${kpis?.prepaidConversionRate ?? 35.2}%`}
          trend={{ value: 4.8, isUp: true, label: "vs baseline" }}
          icon={CreditCard}
          color="indigo"
          subtitle="Customers switching from COD"
        />

        <StatsCard
          title="Average Order Risk Score"
          value={`${kpis?.avgRiskScore ?? 38.4} / 100`}
          icon={Percent}
          color="amber"
          subtitle="Across all checkout attempts"
        />
      </div>

      {/* ─── 2. BREAKDOWN TAB NAVIGATION ────────────────────────────── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
        <div className="flex overflow-x-auto border-b border-slate-200 bg-slate-50/70 px-4 scrollbar-none">
          <div className="flex space-x-2 py-2.5">
            {[
              { id: "carrier", label: "By Carrier", icon: Truck },
              { id: "product", label: "By Product SKU", icon: Package },
              { id: "state", label: "By State / Region", icon: MapPin },
              { id: "payment", label: "COD vs Prepaid", icon: CreditCard },
              { id: "risk_tier", label: "By Risk Tier", icon: ShieldAlert },
              { id: "time_of_day", label: "By Time of Day", icon: Clock },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={cn(
                    "flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer",
                    isActive
                      ? "bg-white text-emerald-800 shadow-xs border border-slate-200 font-bold"
                      : "text-slate-600 hover:text-slate-900"
                  )}
                >
                  <Icon className={cn("h-4 w-4", isActive ? "text-emerald-700" : "text-slate-500")} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ─── TAB CONTENT ──────────────────────────────────────────── */}
        <div className="p-5 sm:p-6">
          {/* TAB 1: BY CARRIER */}
          {activeTab === "carrier" && (
            <div className="space-y-6">
              <div>
                <h3 className="text-base font-bold text-slate-900 font-heading">
                  Carrier Fulfillment &amp; RTO Performance
                </h3>
                <p className="text-xs text-slate-600 font-medium">
                  Compare return rates and speed of delivery across integrated logistics partners
                </p>
              </div>

              {/* Carrier Visual Progress Comparison */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {byCarrier.map((c) => (
                  <div
                    key={c.carrier}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-slate-900">
                        {c.name}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-xs font-mono font-bold border",
                          c.rtoPercentage > 15
                            ? "bg-rose-50 text-rose-800 border-rose-200"
                            : "bg-emerald-50 text-emerald-800 border-emerald-200"
                        )}
                      >
                        {c.rtoPercentage}% RTO
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-slate-600 font-mono font-medium">
                        <span>Delivered: <strong className="text-slate-900">{c.delivered}</strong></span>
                        <span>RTO: <strong className="text-rose-700">{c.rtoCount}</strong></span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className={cn("h-full rounded-full", c.color)}
                          style={{ width: `${100 - c.rtoPercentage}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex justify-between text-[11px] text-slate-500 border-t border-slate-200 pt-2 font-mono font-medium">
                      <span>Shipments: {c.shipments}</span>
                      <span>Avg: {c.avgTransitDays} Days</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Carrier Table */}
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                    <tr>
                      <th className="p-3">Carrier Partner</th>
                      <th className="p-3 text-center">Total Shipments</th>
                      <th className="p-3 text-center">Delivered</th>
                      <th className="p-3 text-center">RTO Count</th>
                      <th className="p-3 text-center">Avg Transit</th>
                      <th className="p-3 text-right">RTO Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {byCarrier.map((c) => (
                      <tr key={c.carrier} className="hover:bg-slate-50/80">
                        <td className="p-3 font-bold text-slate-900 flex items-center gap-2">
                          <span className={cn("h-2.5 w-2.5 rounded-full", c.color)} />
                          {c.name}
                        </td>
                        <td className="p-3 text-center font-mono font-bold text-slate-800">{c.shipments}</td>
                        <td className="p-3 text-center font-mono text-emerald-700 font-bold">{c.delivered}</td>
                        <td className="p-3 text-center font-mono text-rose-700 font-bold">{c.rtoCount}</td>
                        <td className="p-3 text-center font-mono text-slate-600">{c.avgTransitDays} Days</td>
                        <td className="p-3 text-right">
                          <span className="font-mono font-bold text-slate-900">
                            {c.rtoPercentage}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: BY PRODUCT */}
          {activeTab === "product" && (
            <div className="space-y-6">
              <div>
                <h3 className="text-base font-bold text-slate-900 font-heading">
                  Product SKU Return Analysis
                </h3>
                <p className="text-xs text-slate-600 font-medium">
                  Track individual catalog item performance to adjust partial deposits or COD rules
                </p>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                    <tr>
                      <th className="p-3">Product Name</th>
                      <th className="p-3">SKU</th>
                      <th className="p-3 text-center">Shipments</th>
                      <th className="p-3 text-center">Delivered</th>
                      <th className="p-3 text-center">RTO Count</th>
                      <th className="p-3 text-center">RTO %</th>
                      <th className="p-3 text-right">Freight Loss</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {byProduct.map((p) => (
                      <tr key={p.productId} className="hover:bg-slate-50/80">
                        <td className="p-3 font-bold text-slate-900 max-w-[280px]">
                          {p.productName}
                        </td>
                        <td className="p-3 font-mono text-slate-600 font-semibold">{p.sku}</td>
                        <td className="p-3 text-center font-mono font-bold text-slate-800">{p.shipments}</td>
                        <td className="p-3 text-center font-mono text-emerald-700 font-bold">{p.delivered}</td>
                        <td className="p-3 text-center font-mono text-rose-700 font-bold">{p.rtoCount}</td>
                        <td className="p-3 text-center">
                          <span
                            className={cn(
                              "rounded-full px-2.5 py-0.5 text-xs font-mono font-bold border",
                              p.rtoPercentage > 18
                                ? "bg-rose-50 text-rose-800 border-rose-200"
                                : "bg-emerald-50 text-emerald-800 border-emerald-200"
                            )}
                          >
                            {p.rtoPercentage}%
                          </span>
                        </td>
                        <td className="p-3 text-right font-mono font-bold text-rose-700">
                          {formatPrice(p.estimatedRtoLoss)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: BY STATE */}
          {activeTab === "state" && (
            <div className="space-y-6">
              <div>
                <h3 className="text-base font-bold text-slate-900 font-heading">
                  State-wise Geographic RTO Distribution
                </h3>
                <p className="text-xs text-slate-600 font-medium">
                  Regional delivery dynamics across Tier 1, 2, and 3 Indian territories
                </p>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                    <tr>
                      <th className="p-3">State / Union Territory</th>
                      <th className="p-3">Zone Profile</th>
                      <th className="p-3 text-center">Shipments</th>
                      <th className="p-3 text-center">RTO Count</th>
                      <th className="p-3 text-center">RTO %</th>
                      <th className="p-3 text-center">COD Propensity</th>
                      <th className="p-3 text-right">Risk Level</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {byState.map((s) => (
                      <tr key={s.state} className="hover:bg-slate-50/80">
                        <td className="p-3 font-bold text-slate-900">{s.state}</td>
                        <td className="p-3 text-slate-600 font-semibold">{s.zone}</td>
                        <td className="p-3 text-center font-mono font-bold text-slate-800">{s.shipments}</td>
                        <td className="p-3 text-center font-mono text-rose-700 font-bold">{s.rtoCount}</td>
                        <td className="p-3 text-center font-mono font-bold text-slate-900">{s.rtoPercentage}%</td>
                        <td className="p-3 text-center font-mono font-semibold text-slate-700">{s.codPercentage}% COD</td>
                        <td className="p-3 text-right">
                          <span
                            className={cn(
                              "rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase border",
                              s.riskRating === "Critical"
                                ? "bg-rose-50 text-rose-800 border-rose-300"
                                : s.riskRating === "High"
                                ? "bg-orange-50 text-orange-800 border-orange-300"
                                : "bg-emerald-50 text-emerald-800 border-emerald-300"
                            )}
                          >
                            {s.riskRating}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: BY PAYMENT METHOD */}
          {activeTab === "payment" && byPayment && (
            <div className="space-y-6">
              <div>
                <h3 className="text-base font-bold text-slate-900 font-heading">
                  Payment Method Head-to-Head Comparison
                </h3>
                <p className="text-xs text-slate-600 font-medium">
                  Quantifying the profitability gap between Cash on Delivery and Prepaid checkouts
                </p>
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                {/* COD Card */}
                <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-900 text-base font-heading">
                      Cash on Delivery (COD)
                    </span>
                    <span className="rounded-full bg-amber-200 border border-amber-300 text-amber-900 px-2.5 py-0.5 text-xs font-bold font-mono">
                      {byPayment.cod.orders} Orders
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between py-1 border-b border-amber-200/80">
                      <span className="text-slate-600 font-medium">Total Revenue:</span>
                      <span className="font-bold font-mono text-slate-900">{formatPrice(byPayment.cod.revenue)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-amber-200/80">
                      <span className="text-slate-600 font-medium">Average Order Value:</span>
                      <span className="font-bold font-mono text-slate-900">{formatPrice(byPayment.cod.aov)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-amber-200/80">
                      <span className="text-slate-600 font-medium">Successful Deliveries:</span>
                      <span className="font-bold font-mono text-emerald-700">
                        {byPayment.cod.deliveredCount} (82.3%)
                      </span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-600 font-medium">RTO Rate:</span>
                      <span className="font-bold font-mono text-rose-700 text-sm">
                        {byPayment.cod.rtoRate}% ({byPayment.cod.rtoCount} pkgs)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Prepaid Card */}
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-900 text-base font-heading">
                      Prepaid (Online Payment)
                    </span>
                    <span className="rounded-full bg-emerald-200 border border-emerald-300 text-emerald-900 px-2.5 py-0.5 text-xs font-bold font-mono">
                      {byPayment.prepaid.orders} Orders
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between py-1 border-b border-emerald-200/80">
                      <span className="text-slate-600 font-medium">Total Revenue:</span>
                      <span className="font-bold font-mono text-slate-900">{formatPrice(byPayment.prepaid.revenue)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-emerald-200/80">
                      <span className="text-slate-600 font-medium">Average Order Value:</span>
                      <span className="font-bold font-mono text-slate-900">{formatPrice(byPayment.prepaid.aov)} (+14%)</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-emerald-200/80">
                      <span className="text-slate-600 font-medium">Successful Deliveries:</span>
                      <span className="font-bold font-mono text-emerald-700">
                        {byPayment.prepaid.deliveredCount} (97.7%)
                      </span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-600 font-medium">RTO Rate:</span>
                      <span className="font-bold font-mono text-emerald-700 text-sm">
                        {byPayment.prepaid.rtoRate}% ({byPayment.prepaid.rtoCount} pkgs)
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: BY RISK TIER */}
          {activeTab === "risk_tier" && (
            <div className="space-y-6">
              <div>
                <h3 className="text-base font-bold text-slate-900 font-heading">
                  Risk Scoring Engine Model Accuracy
                </h3>
                <p className="text-xs text-slate-600 font-medium">
                  Verifying algorithmic risk tier predictions against actual delivery outcomes
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {byRiskTier.map((t) => (
                  <div
                    key={t.tier}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-slate-900">{t.label}</span>
                      <span className="font-mono text-xs text-slate-600 font-bold">{t.scoreRange}</span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-slate-600 font-mono font-medium">
                        <span>Actual RTO Rate:</span>
                        <span className="font-bold text-slate-900">{t.actualRtoRate}%</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                        <div className={cn("h-full rounded-full", t.color)} style={{ width: `${t.actualRtoRate}%` }} />
                      </div>
                    </div>

                    <div className="flex justify-between text-[11px] text-slate-500 border-t border-slate-200 pt-2 font-mono font-medium">
                      <span>Volume: {t.totalOrders}</span>
                      <span className="text-emerald-700 font-bold">Accuracy: {t.modelAccuracy}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 6: BY TIME OF DAY */}
          {activeTab === "time_of_day" && (
            <div className="space-y-6">
              <div>
                <h3 className="text-base font-bold text-slate-900 font-heading">
                  Hourly RTO Correlation (24-Hour Breakdown)
                </h3>
                <p className="text-xs text-slate-600 font-medium">
                  Identify high-risk impulse buying windows (e.g., 11:00 PM - 5:00 AM) where OTP should be mandated
                </p>
              </div>

              {/* 24-Hour Bar Chart */}
              <div className="mt-4">
                <div className="h-48 w-full flex items-end gap-1 sm:gap-2 pt-6 pb-2 border-b border-slate-200">
                  {byTimeOfDay.map((hour) => {
                    const heightPercent = Math.min(100, Math.max(12, (hour.rtoPercentage / 35) * 100));
                    return (
                      <div
                        key={hour.hour}
                        className="group relative flex-1 h-full flex flex-col justify-end items-center"
                      >
                        <div
                          style={{ height: `${heightPercent}%` }}
                          className={cn(
                            "w-full rounded-t-sm transition-all cursor-pointer",
                            hour.isHighRiskWindow
                              ? "bg-rose-500 hover:bg-rose-600"
                              : "bg-emerald-500/80 hover:bg-emerald-600"
                          )}
                        />
                        {/* Tooltip on hover */}
                        <div className="pointer-events-none absolute bottom-full mb-2 hidden group-hover:block z-20 rounded-md bg-slate-900 text-white px-2 py-1 text-[10px] font-mono whitespace-nowrap shadow-lg">
                          {hour.label}: {hour.rtoPercentage}% RTO ({hour.ordersCount} orders)
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-2 flex justify-between text-[11px] font-mono text-slate-500 font-medium">
                  <span>12 AM (Midnight - High Risk)</span>
                  <span>6 AM</span>
                  <span>12 PM (Noon)</span>
                  <span>6 PM</span>
                  <span>11 PM (Late Night - High Risk)</span>
                </div>
              </div>

              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-950 flex items-center justify-between">
                <div className="flex items-center gap-2 font-medium">
                  <ShieldAlert className="h-4 w-4 text-rose-600 shrink-0" />
                  <span>
                    Orders placed between <strong>11:00 PM and 5:00 AM</strong> experience a <strong>2.4× higher RTO rate</strong>. Automated OTP verification is active for this window.
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
