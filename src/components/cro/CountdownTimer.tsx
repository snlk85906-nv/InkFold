import React, { useState, useEffect } from "react";
import { Clock, Flame, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { STORAGE_KEYS } from "@/config/constants";
import { useCROSettings } from "@/hooks/useCROSettings";

export interface CountdownTimerProps {
  targetDate?: string | Date;
  durationMinutes?: number;
  label?: string;
  className?: string;
  compact?: boolean;
  hideWhenExpired?: boolean;
  expiredLabel?: string;
  metadata?: Record<string, any>;
}

export const CountdownTimer: React.FC<CountdownTimerProps> = ({
  targetDate,
  durationMinutes,
  label = "Limited Time Offer Ends In:",
  className,
  compact = false,
  hideWhenExpired = false,
  expiredLabel = "Special Offer Ended",
  metadata,
}) => {
  const { cro, isLoading } = useCROSettings();
  const [isExpired, setIsExpired] = useState(false);
  const [timeLeft, setTimeLeft] = useState<{
    hours: number;
    minutes: number;
    seconds: number;
  }>({
    hours: 0,
    minutes: 15,
    seconds: 0,
  });

  useEffect(() => {
    // If admin toggle disabled, do nothing
    if (!cro.countdownEnabled && !isLoading) {
      return;
    }

    // 1. Resolve Target End Timestamp
    let resolvedEndTime: number | null = null;

    // Check explicit targetDate prop
    if (targetDate) {
      const parsed = new Date(targetDate).getTime();
      if (!isNaN(parsed)) {
        resolvedEndTime = parsed;
      }
    }

    // Check product metadata (e.g. metadata.countdown_end_time)
    if (!resolvedEndTime && metadata?.countdown_end_time) {
      const parsed = new Date(metadata.countdown_end_time).getTime();
      if (!isNaN(parsed)) {
        resolvedEndTime = parsed;
      }
    }

    // Check global store_settings countdown_end_time
    if (!resolvedEndTime && cro.countdownEndTime) {
      const parsed = new Date(cro.countdownEndTime).getTime();
      if (!isNaN(parsed)) {
        resolvedEndTime = parsed;
      }
    }

    // Fallback: Evergreen duration timer persisted in localStorage
    if (!resolvedEndTime) {
      const effectiveMinutes =
        durationMinutes ?? cro.countdownTimerMinutes ?? 15;
      const storageKey = STORAGE_KEYS.COUNTDOWN_TIMER_END;
      const stored = localStorage.getItem(storageKey);
      let parsedStored = stored ? Number(stored) : NaN;

      if (isNaN(parsedStored)) {
        parsedStored = Date.now() + effectiveMinutes * 60 * 1000;
        localStorage.setItem(storageKey, String(parsedStored));
      }
      resolvedEndTime = parsedStored;
    }

    const updateTimer = () => {
      const now = Date.now();
      const difference = Math.max(0, resolvedEndTime! - now);

      if (difference <= 0) {
        setIsExpired(true);
        setTimeLeft({ hours: 0, minutes: 0, seconds: 0 });
        return;
      }

      setIsExpired(false);
      const totalSeconds = Math.floor(difference / 1000);
      const hours = Math.floor(totalSeconds / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      setTimeLeft({ hours, minutes, seconds });
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [
    targetDate,
    durationMinutes,
    cro.countdownEndTime,
    cro.countdownTimerMinutes,
    cro.countdownEnabled,
    isLoading,
    metadata,
  ]);

  // Respect admin disable toggle
  if (!cro.countdownEnabled && !isLoading) {
    return null;
  }

  // Handle Expired State
  if (isExpired) {
    if (hideWhenExpired) return null;

    if (compact) {
      return (
        <div
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg bg-slate-100 border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-500",
            className
          )}
        >
          <AlertCircle className="h-3.5 w-3.5 text-slate-400" />
          <span>{expiredLabel}</span>
        </div>
      );
    }

    return (
      <div
        className={cn(
          "flex items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 shadow-2xs text-slate-600",
          className
        )}
      >
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-200 text-slate-600">
            <Clock className="h-4 w-4" />
          </div>
          <span className="text-xs sm:text-sm font-bold text-slate-700">
            {expiredLabel}
          </span>
        </div>
        <span className="text-xs text-slate-400 font-medium">Regular price applies</span>
      </div>
    );
  }

  const pad = (num: number) => num.toString().padStart(2, "0");

  if (compact) {
    return (
      <div
        className={cn(
          "inline-flex items-center gap-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 px-2.5 py-1 text-xs font-bold text-amber-900",
          className
        )}
      >
        <Flame className="h-3.5 w-3.5 text-amber-600 fill-amber-500" />
        <span>Sale ends:</span>
        <span className="font-mono font-extrabold text-amber-950">
          {timeLeft.hours > 0 && `${pad(timeLeft.hours)}:`}
          {pad(timeLeft.minutes)}:{pad(timeLeft.seconds)}
        </span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-amber-300/80 bg-gradient-to-r from-amber-50 via-amber-50/70 to-orange-50/80 p-3 shadow-2xs",
        className
      )}
    >
      <div className="flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500 text-slate-950">
          <Clock className="h-4 w-4" />
        </div>
        <span className="text-xs sm:text-sm font-bold text-amber-950">
          {label}
        </span>
      </div>

      <div className="flex items-center gap-1 font-mono text-xs sm:text-sm font-extrabold">
        {timeLeft.hours > 0 && (
          <>
            <div className="flex flex-col items-center justify-center rounded-lg bg-slate-900 px-2 py-1 text-white min-w-[32px] text-center shadow-xs">
              <span>{pad(timeLeft.hours)}</span>
            </div>
            <span className="text-amber-800 font-bold">:</span>
          </>
        )}
        <div className="flex flex-col items-center justify-center rounded-lg bg-slate-900 px-2 py-1 text-white min-w-[32px] text-center shadow-xs">
          <span>{pad(timeLeft.minutes)}</span>
        </div>
        <span className="text-amber-800 font-bold">:</span>
        <div className="flex flex-col items-center justify-center rounded-lg bg-amber-600 px-2 py-1 text-white min-w-[32px] text-center shadow-xs animate-pulse">
          <span>{pad(timeLeft.seconds)}</span>
        </div>
      </div>
    </div>
  );
};

export default CountdownTimer;
