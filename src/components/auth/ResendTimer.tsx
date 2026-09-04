import React, { useEffect, useState } from "react";
import { RotateCcw, Loader2, AlertCircle } from "lucide-react";

export interface ResendTimerProps {
  cooldownSeconds?: number;
  onResend: () => void | Promise<void>;
  maxResends?: number;
  currentResendCount?: number;
  isLoading?: boolean;
}

export function ResendTimer({
  cooldownSeconds = 60,
  onResend,
  maxResends = 3,
  currentResendCount = 0,
  isLoading = false,
}: ResendTimerProps) {
  const [remainingTime, setRemainingTime] = useState(cooldownSeconds);

  useEffect(() => {
    setRemainingTime(cooldownSeconds);
  }, [cooldownSeconds]);

  useEffect(() => {
    if (remainingTime <= 0) return;
    const interval = setInterval(() => {
      setRemainingTime((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [remainingTime]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const isExhausted = currentResendCount >= maxResends;
  const isCooldownActive = remainingTime > 0;

  if (isExhausted) {
    return (
      <div className="flex items-center justify-center gap-1.5 text-center text-xs font-medium text-red-600 bg-red-50 py-2 px-3 rounded-xl border border-red-100">
        <AlertCircle className="h-4 w-4 flex-shrink-0" />
        <span>OTP limit reached. Try again in 1 hour.</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center gap-1 text-center">
      {isCooldownActive ? (
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
          <RotateCcw className="h-3.5 w-3.5 text-slate-400" />
          <span>
            Resend OTP in{" "}
            <span className="font-semibold text-slate-800">
              {formatTime(remainingTime)}
            </span>
          </span>
          {maxResends > 1 && (
            <span className="text-[11px] text-slate-400">
              ({currentResendCount}/{maxResends})
            </span>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => onResend()}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 hover:text-emerald-700 hover:underline active:scale-95 disabled:opacity-50 transition-all"
        >
          {isLoading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RotateCcw className="h-3.5 w-3.5" />
          )}
          <span>Resend OTP</span>
          {maxResends > 1 && (
            <span className="font-normal text-slate-500">
              ({currentResendCount}/{maxResends})
            </span>
          )}
        </button>
      )}

      <p className="text-[11px] text-slate-400">
        Didn't receive code? Please check your SMS inbox or spam folder.
      </p>
    </div>
  );
}

export default ResendTimer;
