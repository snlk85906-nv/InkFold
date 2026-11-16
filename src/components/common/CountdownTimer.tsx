import React, { useState, useEffect } from "react";
import { Clock, Flame, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import type { CROConfig } from "@/types/storeSettings";

export interface CountdownTimerProps {
  position?: "hero" | "product";
  targetDate?: string | Date;
  title?: string;
  style?: "minimal" | "bold" | "flip";
  className?: string;
  hideWhenExpired?: boolean;
  metadata?: Record<string, any>;
}

export const CountdownTimer: React.FC<CountdownTimerProps> = ({
  position: componentPosition,
  targetDate,
  title: propTitle,
  style: propStyle,
  className,
  hideWhenExpired = false,
  metadata,
}) => {
  const { data: croConfig, isLoading } = useStoreSettings<CROConfig>("cro_config");
  const config = croConfig?.countdown_timer;

  // Filter based on position setting ('hero', 'product', 'both')
  const configPosition = config?.position || "both";
  if (
    componentPosition &&
    configPosition !== "both" &&
    configPosition !== componentPosition
  ) {
    return null;
  }

  const isEnabled = config?.enabled !== false;
  const style = propStyle || config?.style || "minimal";
  const title = propTitle || config?.title || "Special Offer Ends In:";
  const expiredText = config?.expired_text || "Special Offer Has Ended";

  const [timeLeft, setTimeLeft] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
  }>({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    if (!isEnabled || isLoading) return;

    // 1. Resolve Target End Timestamp
    let resolvedEndTime: number | null = null;

    if (targetDate) {
      const parsed = new Date(targetDate).getTime();
      if (!isNaN(parsed)) resolvedEndTime = parsed;
    }

    if (!resolvedEndTime && metadata?.countdown_end_date) {
      const parsed = new Date(metadata.countdown_end_date).getTime();
      if (!isNaN(parsed)) resolvedEndTime = parsed;
    }

    if (!resolvedEndTime && config?.end_date) {
      const parsed = new Date(config.end_date).getTime();
      if (!isNaN(parsed)) resolvedEndTime = parsed;
    }

    // Fallback: Persistent 24h evergreen timer in localStorage
    if (!resolvedEndTime) {
      const storageKey = "cro_countdown_end_time";
      try {
        const stored = localStorage.getItem(storageKey);
        let parsed = stored ? Number(stored) : NaN;
        if (isNaN(parsed) || parsed < Date.now()) {
          parsed = Date.now() + 24 * 60 * 60 * 1000;
          localStorage.setItem(storageKey, String(parsed));
        }
        resolvedEndTime = parsed;
      } catch {
        resolvedEndTime = Date.now() + 24 * 60 * 60 * 1000;
      }
    }

    const updateTimer = () => {
      const now = Date.now();
      const difference = Math.max(0, resolvedEndTime! - now);

      if (difference <= 0) {
        setIsExpired(true);
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }

      setIsExpired(false);
      const totalSeconds = Math.floor(difference / 1000);
      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      setTimeLeft({ days, hours, minutes, seconds });
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [isEnabled, isLoading, targetDate, metadata, config?.end_date]);

  if (!isEnabled && !isLoading) {
    return null;
  }

  if (isExpired) {
    if (hideWhenExpired) return null;
    return (
      <div
        className={cn(
          "inline-flex items-center gap-2 rounded-xl bg-slate-100 border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600",
          className
        )}
      >
        <AlertCircle className="h-4 w-4 text-slate-400" />
        <span>{expiredText}</span>
      </div>
    );
  }

  const pad = (n: number) => String(n).padStart(2, "0");

  // ─── Style: MINIMAL ──────────────────────────────────────────
  if (style === "minimal") {
    return (
      <div
        className={cn(
          "w-fit max-w-full inline-flex items-center gap-1.5 sm:gap-2 rounded-full border border-amber-200/90 bg-amber-50/90 px-3 py-1 sm:px-3.5 sm:py-1.5 text-[11px] sm:text-xs text-amber-950 font-medium shadow-2xs",
          className
        )}
      >
        <Flame className="h-3.5 w-3.5 text-amber-600 fill-amber-500 animate-pulse shrink-0" />
        <span className="font-semibold text-amber-900 whitespace-nowrap">{title}</span>
        <span className="font-mono font-extrabold tracking-wide text-amber-950 whitespace-nowrap">
          {timeLeft.days > 0 && `${timeLeft.days}d `}
          {pad(timeLeft.hours)}h : {pad(timeLeft.minutes)}m : {pad(timeLeft.seconds)}s
        </span>
      </div>
    );
  }

  // ─── Style: BOLD ─────────────────────────────────────────────
  if (style === "bold") {
    return (
      <div
        className={cn(
          "rounded-2xl border border-slate-200/90 bg-slate-900 text-white p-4 shadow-md",
          className
        )}
      >
        <div className="flex items-center gap-2 mb-3">
          <Flame className="h-4 w-4 text-amber-400 fill-amber-400 animate-pulse" />
          <span className="font-heading text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-200">
            {title}
          </span>
        </div>

        <div className="grid grid-cols-4 gap-2 text-center">
          {/* Days */}
          <div className="rounded-xl bg-slate-800/90 p-2 border border-slate-700/60">
            <div className="font-heading font-black text-lg sm:text-2xl text-emerald-400">
              {pad(timeLeft.days)}
            </div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-0.5">
              Days
            </div>
          </div>
          {/* Hours */}
          <div className="rounded-xl bg-slate-800/90 p-2 border border-slate-700/60">
            <div className="font-heading font-black text-lg sm:text-2xl text-white">
              {pad(timeLeft.hours)}
            </div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-0.5">
              Hours
            </div>
          </div>
          {/* Mins */}
          <div className="rounded-xl bg-slate-800/90 p-2 border border-slate-700/60">
            <div className="font-heading font-black text-lg sm:text-2xl text-white">
              {pad(timeLeft.minutes)}
            </div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-0.5">
              Mins
            </div>
          </div>
          {/* Secs */}
          <div className="rounded-xl bg-slate-800/90 p-2 border border-slate-700/60">
            <div className="font-heading font-black text-lg sm:text-2xl text-amber-400">
              {pad(timeLeft.seconds)}
            </div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-0.5">
              Secs
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ─── Style: FLIP ─────────────────────────────────────────────
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 shadow-sm",
        className
      )}
    >
      <div className="flex items-center gap-2 text-xs font-bold text-slate-800 uppercase tracking-wider">
        <Clock className="h-4 w-4 text-emerald-600 animate-spin-slow" />
        <span>{title}</span>
      </div>

      <div className="flex items-center gap-1.5 ml-auto">
        {timeLeft.days > 0 && (
          <>
            <div className="flex flex-col items-center">
              <div className="relative flex h-10 w-9 items-center justify-center rounded-lg bg-slate-900 font-mono text-base font-black text-white shadow-inner">
                <span className="relative z-10">{pad(timeLeft.days)}</span>
                <span className="absolute inset-x-0 top-1/2 h-px bg-slate-950/70" />
              </div>
              <span className="text-[9px] font-bold text-slate-400 uppercase mt-0.5">
                D
              </span>
            </div>
            <span className="font-bold text-slate-400 mb-3">:</span>
          </>
        )}

        {/* Hours */}
        <div className="flex flex-col items-center">
          <div className="relative flex h-10 w-9 items-center justify-center rounded-lg bg-slate-900 font-mono text-base font-black text-white shadow-inner">
            <span className="relative z-10">{pad(timeLeft.hours)}</span>
            <span className="absolute inset-x-0 top-1/2 h-px bg-slate-950/70" />
          </div>
          <span className="text-[9px] font-bold text-slate-400 uppercase mt-0.5">
            H
          </span>
        </div>
        <span className="font-bold text-slate-400 mb-3">:</span>

        {/* Mins */}
        <div className="flex flex-col items-center">
          <div className="relative flex h-10 w-9 items-center justify-center rounded-lg bg-slate-900 font-mono text-base font-black text-white shadow-inner">
            <span className="relative z-10">{pad(timeLeft.minutes)}</span>
            <span className="absolute inset-x-0 top-1/2 h-px bg-slate-950/70" />
          </div>
          <span className="text-[9px] font-bold text-slate-400 uppercase mt-0.5">
            M
          </span>
        </div>
        <span className="font-bold text-slate-400 mb-3">:</span>

        {/* Secs */}
        <div className="flex flex-col items-center">
          <div className="relative flex h-10 w-9 items-center justify-center rounded-lg bg-emerald-600 font-mono text-base font-black text-white shadow-inner">
            <span className="relative z-10">{pad(timeLeft.seconds)}</span>
            <span className="absolute inset-x-0 top-1/2 h-px bg-emerald-800/70" />
          </div>
          <span className="text-[9px] font-bold text-slate-400 uppercase mt-0.5">
            S
          </span>
        </div>
      </div>
    </div>
  );
};

export default CountdownTimer;

