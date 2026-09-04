import React from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ShieldCheck,
  MapPin,
  ListOrdered,
  BarChart3,
  Settings,
  Sparkles,
  Layers,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useRtoDashboard } from "@/hooks/useAdminRto";

interface RtoSubNavProps {
  activeTab?: "dashboard" | "pincodes" | "queue" | "analytics" | "settings";
  title?: string;
  description?: string;
  actions?: React.ReactNode;
}

export function RtoSubNav({ activeTab, title, description, actions }: RtoSubNavProps) {
  const location = useLocation();
  const { data: dashboardData } = useRtoDashboard();

  const pendingCount = dashboardData?.stats?.pendingVerificationsCount ?? 7;
  const isCodActive = dashboardData?.stats?.globalCodEnabled ?? true;

  const tabs = [
    {
      id: "dashboard",
      label: "RTO Dashboard",
      href: "/admin/rto",
      icon: ShieldCheck,
      exact: true,
    },
    {
      id: "pincodes",
      label: "Pincode Manager",
      href: "/admin/rto/pincodes",
      icon: MapPin,
    },
    {
      id: "queue",
      label: "Verification Queue",
      href: "/admin/rto/queue",
      icon: ListOrdered,
      badge: pendingCount > 0 ? pendingCount : undefined,
      badgeVariant: "rose" as const,
    },
    {
      id: "analytics",
      label: "RTO Analytics",
      href: "/admin/rto/analytics",
      icon: BarChart3,
    },
    {
      id: "settings",
      label: "RTO Settings",
      href: "/admin/rto/settings",
      icon: Settings,
    },
  ];

  const currentTabId =
    activeTab ||
    (location.pathname === "/admin/rto"
      ? "dashboard"
      : location.pathname.includes("/pincodes")
      ? "pincodes"
      : location.pathname.includes("/queue")
      ? "queue"
      : location.pathname.includes("/analytics")
      ? "analytics"
      : location.pathname.includes("/settings")
      ? "settings"
      : "dashboard");

  return (
    <div className="mb-6 space-y-4">
      {/* Top Header Row with Title, Master COD Status & Page-Level Action Buttons */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200/80 shadow-2xs">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                  {title || "Return to Origin (RTO) Control"}
                </h1>
                <span
                  className={cn(
                    "hidden sm:inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold border",
                    isCodActive
                      ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                      : "bg-rose-50 text-rose-800 border-rose-300"
                  )}
                >
                  {isCodActive ? (
                    <>
                      <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                      COD System Active
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-3 w-3 text-rose-600" />
                      COD Suspended Storewide
                    </>
                  )}
                </span>
              </div>
              {description && (
                <p className="mt-0.5 text-xs sm:text-sm text-slate-600 font-medium">
                  {description}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Action buttons slot */}
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>

      {/* Navigation Tabs */}
      <div className="flex overflow-x-auto border-b border-slate-200 scrollbar-none">
        <nav className="-mb-px flex space-x-1 sm:space-x-2" aria-label="RTO Navigation Tabs">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = currentTabId === tab.id;

            return (
              <Link
                key={tab.id}
                to={tab.href}
                className={cn(
                  "group relative flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm transition-all",
                  isActive
                    ? "border-emerald-600 text-emerald-700 font-bold"
                    : "border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900 font-medium"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 transition-transform group-hover:scale-110",
                    isActive
                      ? "text-emerald-600"
                      : "text-slate-400 group-hover:text-slate-600"
                  )}
                />
                <span>{tab.label}</span>

                {tab.badge !== undefined && (
                  <span
                    className={cn(
                      "ml-1 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold shadow-xs",
                      isActive
                        ? "bg-emerald-600 text-white"
                        : "bg-rose-500 text-white animate-pulse"
                    )}
                  >
                    {tab.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

export default RtoSubNav;
