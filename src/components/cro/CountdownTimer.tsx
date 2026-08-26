import React, { useState, useEffect } from "react";
import { Timer, Clock, Flame } from "lucide-react";
import { cn } from "@/lib/utils";
import { CRO_CONFIG } from "@/config/constants";

export interface CountdownTimerProps {
  targetDate?: string | Date;
  durationMinutes?: number;
  label?: string;
  className?: string;
  compact?: boolean;
}

export const CountdownTimer: React.FC<CountdownTimerProps> = ({
  targetDate,
  durationMinutes = CRO_CONFIG.COUNTDOWN_TIMER_MINUTES || 15,
  label = "Limited Time Offer Ends In:",
  className,
  compact = false,
}) => {
  const [timeLeft, setTimeLeft] = useState<{
    hours: number;
    minutes: number;
    seconds: number;
  }>({
    hours: 0,
    minutes: durationMinutes,
    seconds: 0,
  });

  useEffect(() => {
    // If explicit targetDate is supplied, count down to that moment
    if (targetDate) {
      const targetTime = new Date(targetDate).getTime();

      const updateTimer = () => {
        const now = Date.now();
        const difference = Math.max(0, targetTime - now);

        const totalSeconds = Math.floor(difference / 1000);
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;

        setTimeLeft({ hours, minutes, seconds });
      };

      updateTimer();
      const interval = setInterval(updateTimer, 1000);
      return () => clearInterval(interval);
    }

    // Otherwise use evergreen duration timer (e.g. 15 mins) stored in session
    const storageKey = "cervicalpro_deal_timer_end";
    let storedEnd = sessionStorage.getItem(storageKey);

    if (!storedEnd) {
      const endTime = Date.now() + durationMinutes * 60 * 1000;
      sessionStorage.setItem(storageKey, String(endTime));
      storedEnd = String(endTime);
    }

    const interval = setInterval(() => {
      const now = Date.now();
      const difference = Math.max(0, Number(storedEnd) - now);

      if (difference <= 0) {
        // Reset 15 mins cycle
        const nextEnd = Date.now() + durationMinutes * 60 * 1000;
        sessionStorage.setItem(storageKey, String(nextEnd));
        return;
      }

      const totalSeconds = Math.floor(difference / 1000);
      const hours = Math.floor(totalSeconds / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      setTimeLeft({ hours, minutes, seconds });
    }, 1000);

    return () => clearInterval(interval);
  }, [targetDate, durationMinutes]);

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
