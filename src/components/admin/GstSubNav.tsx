import React from "react";
import { Link, useLocation } from "react-router-dom";
import {
  FileSpreadsheet,
  Receipt,
  RotateCcw,
  AlertTriangle,
  Settings,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useGstExceptionsCount, useGstSettings } from "@/hooks/useGstSettings";

export interface GstSubNavProps {
  activeTab?: "register" | "reports" | "credit-notes" | "exceptions" | "settings";
  title?: string;
  description?: string;
  actions?: React.ReactNode;
}

export function GstSubNav({
  activeTab,
  title,
  description,
  actions,
}: GstSubNavProps) {
  const location = useLocation();
  const { data: exceptionsCount = 0 } = useGstExceptionsCount();
  const { data: gstSettings } = useGstSettings();

  const isGstEnabled = gstSettings?.enabled ?? false;

  const tabs = [
    {
      id: "register",
      label: "Live Register",
      href: "/admin/gst/register",
      icon: FileSpreadsheet,
    },
    {
      id: "reports",
      label: "Reports",
      href: "/admin/gst/reports",
      icon: Receipt,
    },
    {
      id: "credit-notes",
      label: "Credit Notes",
      href: "/admin/gst/credit-notes",
      icon: RotateCcw,
    },
    {
      id: "exceptions",
      label: "Exceptions",
      href: "/admin/gst/exceptions",
      icon: AlertTriangle,
      badge: exceptionsCount > 0 ? exceptionsCount : undefined,
    },
    {
      id: "settings",
      label: "GST Settings",
      href: "/admin/gst/settings",
      icon: Settings,
    },
  ];

  const currentTabId =
    activeTab ||
    (location.pathname.includes("/register")
      ? "register"
      : location.pathname.includes("/reports")
      ? "reports"
      : location.pathname.includes("/credit-notes")
      ? "credit-notes"
      : location.pathname.includes("/exceptions")
      ? "exceptions"
      : location.pathname.includes("/settings")
      ? "settings"
      : "register");

  return (
    <div className="mb-6 space-y-4 w-full min-w-0 max-w-full">
      {/* Top Header Row with Title, Master Status & Action Buttons */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between min-w-0 flex-wrap">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200/80 shadow-2xs">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 font-heading truncate">
                  {title || "GST & Tax Records"}
                </h1>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold border shrink-0",
                    isGstEnabled
                      ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                      : "bg-amber-50 text-amber-800 border-amber-300"
                  )}
                >
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      isGstEnabled ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
                    )}
                  />
                  {isGstEnabled ? "Tax Engine Active" : "Disabled (Draft)"}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500 truncate">
                {description ||
                  "Zero-touch tax invoices, Excel-style live register, credit notes & filing summaries"}
              </p>
            </div>
          </div>
        </div>

        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center border-b border-slate-200 overflow-x-auto no-scrollbar scrollbar-none gap-1 sm:gap-2 pt-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = currentTabId === tab.id;

          return (
            <Link
              key={tab.id}
              to={tab.href}
              className={cn(
                "group relative flex items-center gap-2 border-b-2 px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer",
                isActive
                  ? "border-emerald-600 text-emerald-700 font-bold"
                  : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800"
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 transition-transform group-hover:scale-110",
                  isActive ? "text-emerald-600" : "text-slate-400 group-hover:text-slate-600"
                )}
              />
              <span>{tab.label}</span>

              {tab.badge !== undefined && (
                <span
                  className={cn(
                    "ml-1 rounded-full px-2 py-0.2 text-[10px] font-bold shadow-2xs",
                    isActive
                      ? "bg-rose-600 text-white"
                      : "bg-rose-500 text-white animate-pulse"
                  )}
                >
                  {tab.badge}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
