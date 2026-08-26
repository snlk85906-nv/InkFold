import React from "react";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

export interface TrendInfo {
  value: number; // percentage e.g. 12.5
  isUp: boolean; // true = up, false = down
  label?: string; // e.g. "vs yesterday", "vs last week"
}

export type StatsCardColor = "emerald" | "blue" | "purple" | "amber" | "rose" | "indigo";

export interface StatsCardProps {
  title: string;
  value: string | number;
  icon: React.ElementType;
  trend?: TrendInfo;
  color?: StatsCardColor;
  subtitle?: string;
  loading?: boolean;
  className?: string;
  onClick?: () => void;
}

const colorVariants: Record<
  StatsCardColor,
  {
    iconBg: string;
    iconColor: string;
    glow: string;
    topBorder: string;
  }
> = {
  emerald: {
    iconBg: "bg-emerald-50 text-emerald-600 border border-emerald-100",
    iconColor: "text-emerald-600",
    glow: "group-hover:shadow-emerald-500/10",
    topBorder: "from-emerald-500",
  },
  blue: {
    iconBg: "bg-blue-50 text-blue-600 border border-blue-100",
    iconColor: "text-blue-600",
    glow: "group-hover:shadow-blue-500/10",
    topBorder: "from-blue-500",
  },
  purple: {
    iconBg: "bg-purple-50 text-purple-600 border border-purple-100",
    iconColor: "text-purple-600",
    glow: "group-hover:shadow-purple-500/10",
    topBorder: "from-purple-500",
  },
  amber: {
    iconBg: "bg-amber-50 text-amber-600 border border-amber-100",
    iconColor: "text-amber-600",
    glow: "group-hover:shadow-amber-500/10",
    topBorder: "from-amber-500",
  },
  rose: {
    iconBg: "bg-rose-50 text-rose-600 border border-rose-100",
    iconColor: "text-rose-600",
    glow: "group-hover:shadow-rose-500/10",
    topBorder: "from-rose-500",
  },
  indigo: {
    iconBg: "bg-indigo-50 text-indigo-600 border border-indigo-100",
    iconColor: "text-indigo-600",
    glow: "group-hover:shadow-indigo-500/10",
    topBorder: "from-indigo-500",
  },
};

export function StatsCard({
  title,
  value,
  icon: Icon,
  trend,
  color = "emerald",
  subtitle,
  loading = false,
  className,
  onClick,
}: StatsCardProps) {
  const styles = colorVariants[color] || colorVariants.emerald;

  if (loading) {
    return (
      <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs animate-pulse">
        <div className="flex items-center justify-between">
          <div className="h-4 w-24 rounded bg-slate-200" />
          <div className="h-10 w-10 rounded-xl bg-slate-200" />
        </div>
        <div className="mt-4 h-8 w-32 rounded bg-slate-200" />
        <div className="mt-3 flex items-center gap-2">
          <div className="h-4 w-16 rounded bg-slate-200" />
          <div className="h-3 w-20 rounded bg-slate-200" />
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={onClick}
      className={cn(
        "group relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg",
        styles.glow,
        onClick && "cursor-pointer",
        className
      )}
    >
      {/* Subtle top color gradient accent */}
      <div
        className={cn(
          "absolute inset-x-0 top-0 h-1 bg-gradient-to-r to-transparent opacity-0 transition-opacity group-hover:opacity-100",
          styles.topBorder
        )}
      />

      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 truncate">
          {title}
        </p>
        <div
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-110",
            styles.iconBg
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>

      <div className="mt-2 flex items-baseline gap-2">
        <span className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          {value}
        </span>
      </div>

      {(trend || subtitle) && (
        <div className="mt-3.5 flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs text-slate-500">
          {trend && (
            <div
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold text-[11px]",
                trend.value === 0
                  ? "bg-slate-100 text-slate-600"
                  : trend.isUp
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200/60"
                  : "bg-rose-50 text-rose-700 border border-rose-200/60"
              )}
            >
              {trend.value === 0 ? (
                <Minus className="h-3 w-3" />
              ) : trend.isUp ? (
                <TrendingUp className="h-3 w-3 stroke-[2.5]" />
              ) : (
                <TrendingDown className="h-3 w-3 stroke-[2.5]" />
              )}
              <span>{Math.abs(trend.value)}%</span>
            </div>
          )}

          {trend?.label ? (
            <span className="text-slate-400 font-medium truncate">{trend.label}</span>
          ) : subtitle ? (
            <span className="text-slate-400 font-medium truncate">{subtitle}</span>
          ) : null}
        </div>
      )}
    </div>
  );
}

export default StatsCard;
