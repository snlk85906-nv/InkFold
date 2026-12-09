import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Lock, X, Clock, RefreshCw, CheckCircle2, Zap, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  useOtpVerification,
  type OtpFlow,
  type OtpAlreadyVerifiedInfo,
} from "@/hooks/useOtpVerification";
import { cn, sanitizeMobileNumber } from "@/lib/utils";
import { useSwipeToClose } from "@/hooks/useSwipeToClose";

export interface OtpVerificationModalProps {
  isOpen: boolean;
  phone: string;
  flow?: OtpFlow;
  orderId?: string;
  subtitle?: string;
  submitLabel?: string;
  onClose: () => void;
  onSuccess: (verificationData?: any) => void;
  onAlreadyVerified?: (info: OtpAlreadyVerifiedInfo) => void;
  onSwitchToPrepaid?: () => void;
  prepaidDiscount?: number;
}

export const OtpVerificationModal: React.FC<OtpVerificationModalProps> = ({
  isOpen,
  phone,
  flow = "COD_RTO_VERIFICATION",
  orderId,
  subtitle = "Verify your mobile number to confirm your order",
  submitLabel = "Verify & Place Order",
  onClose,
  onSuccess,
  onAlreadyVerified,
  onSwitchToPrepaid,
  prepaidDiscount = 50,
}) => {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const { dragStyle, touchHandlers } = useSwipeToClose({
    onClose,
    disabled: !isOpen,
  });

  const {
    otpLength,
    activeProvider,
    activeChannel,
    otpDigits,
    setDigit,
    setOtpDigits,
    isComplete,
    resendCooldown,
    canResend,
    isExpired,
    isSending,
    isVerifying,
    isVerified,
    isRateLimited,
    dailyQuotaLimit,
    dailyQuotaUsed,
    remainingDailyQuota,
    error,
    debugOtp,
    sendOtp,
    verifyOtp,
    reset,
    formattedTimer,
  } = useOtpVerification({
    flow,
    phone,
    orderId,
    method: "whatsapp",
    onSuccess: (data) => {
      setTimeout(() => {
        onSuccess(data);
      }, 1000);
    },
    onAlreadyVerified,
  });

  // When modal opens, auto-send OTP
  useEffect(() => {
    if (isOpen) {
      reset();
      sendOtp(phone);
    }
  }, [isOpen, phone]);

  // Keep OTP field auto-focused whenever inputs are enabled
  useEffect(() => {
    if (!isOpen || isSending || isVerifying || isVerified) return;

    const timer = setTimeout(() => {
      const activeEl = document.activeElement;
      const isAnyOtpInputFocused = inputRefs.current.some((el) => el === activeEl);
      if (!isAnyOtpInputFocused) {
        const firstEmptyIndex = otpDigits.findIndex((d) => !d);
        const targetIndex = firstEmptyIndex === -1 ? otpDigits.length - 1 : firstEmptyIndex;
        inputRefs.current[targetIndex]?.focus();
      }
    }, 50);

    return () => clearTimeout(timer);
  }, [isOpen, isSending, isVerifying, isVerified, otpDigits]);

  // Lock body scroll and handle Escape key while modal is open
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("keydown", handleEsc);

    return () => {
      document.body.style.overflow = originalOverflow;
      document.removeEventListener("keydown", handleEsc);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === "undefined") return null;

  const lastIndex = otpLength - 1;

  const applyPastedCode = (rawText: string) => {
    const clean = rawText.replace(/\D/g, "").slice(0, otpLength);
    if (!clean) return;

    const chars = clean.split("");
    const newDigits = Array.from({ length: otpLength }, (_, i) => chars[i] || "");
    setOtpDigits(newDigits);
    const targetFocusIdx = Math.min(chars.length, lastIndex);
    inputRefs.current[targetFocusIdx]?.focus();
  };

  const handleInputChange = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value;
    const clean = rawVal.replace(/\D/g, "");

    if (clean.length > 1) {
      applyPastedCode(clean);
      return;
    }

    setDigit(index, clean);

    if (clean && index < lastIndex) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    applyPastedCode(e.clipboardData.getData("text"));
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < lastIndex) {
      inputRefs.current[index + 1]?.focus();
    } else if (e.key === "Enter" && isComplete) {
      verifyOtp();
    }
  };

  const handleResend = () => {
    if (canResend) {
      const resendMethod =
        activeProvider === "firebase"
          ? undefined
          : activeChannel === "whatsapp"
          ? "whatsapp"
          : "sms";
      sendOtp(phone, resendMethod, "resend", "text");
      inputRefs.current[0]?.focus();
    }
  };

  const handleManualSubmit = () => {
    if (isComplete) {
      verifyOtp();
    }
  };

  const cleanDisplayPhone = sanitizeMobileNumber(phone) || "XXXXXXXXXX";
  const channelLabel =
    activeChannel === "whatsapp" ? "WhatsApp" : activeChannel === "voice" ? "Voice Call" : "SMS";

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="otp-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-[9990] flex items-end sm:items-center justify-center bg-[var(--color-bg-dark-secondary)]/60 p-0 sm:p-4 backdrop-blur-xs animate-fade-in overflow-y-auto"
    >
      <div
        {...touchHandlers}
        style={dragStyle}
        className="relative w-full max-w-md rounded-t-3xl sm:rounded-[var(--radius-card)] bg-white p-5 pb-[max(1.5rem,env(safe-area-inset-bottom,1.5rem))] sm:p-8 shadow-2xl border border-slate-100 space-y-5 sm:space-y-6 sm:my-auto max-h-[92vh] overflow-y-auto touch-pan-y"
      >
        {/* Mobile bottom-drawer drag handle */}
        <div className="mx-auto h-1.5 w-12 rounded-full bg-slate-200 sm:hidden" aria-hidden="true" />
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-button)] bg-[var(--color-primary)]/15 text-[var(--color-primary-dark)] shadow-2xs">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h3 id="otp-modal-title" className="font-heading text-lg font-bold text-[var(--color-text-primary)]">
                Verify Mobile Number
              </h3>
              <p className="text-xs text-[var(--color-text-secondary)]">{subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="hidden sm:inline-flex rounded-[var(--radius-badge)] p-2 text-[var(--color-text-muted)] hover:bg-slate-100 hover:text-slate-600 transition cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content Body */}
        {isVerified ? (
          <div className="py-6 text-center space-y-4 animate-scale-in">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[var(--radius-badge)] bg-[var(--color-primary)]/15 text-[var(--color-primary)] shadow-md">
              <CheckCircle2 className="h-10 w-10 animate-bounce" />
            </div>
            <div className="space-y-1">
              <h4 className="font-heading text-lg font-bold text-[var(--color-text-primary)]">
                Number Verified Successfully!
              </h4>
              <p className="text-xs text-[var(--color-text-secondary)]">Confirming and placing your order now...</p>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="text-center sm:text-left space-y-1">
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                We&apos;ve sent a {otpLength}-digit code via <strong>{channelLabel}</strong> to:
              </p>
              <div className="flex items-center justify-center sm:justify-start gap-1.5 font-mono text-base font-bold text-[var(--color-text-primary)] bg-[var(--color-bg-tertiary)]/80 px-3 py-1.5 rounded-[var(--radius-button)] w-fit">
                <span>+91 {cleanDisplayPhone}</span>
              </div>
            </div>

            {/* Dynamic 4 or 6 Box OTP Input */}
            <div className={cn("flex justify-center py-1", otpLength === 6 ? "gap-2" : "gap-3")}>
              {Array.from({ length: otpLength }, (_, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={1}
                  value={otpDigits[index] || ""}
                  onChange={(e) => handleInputChange(index, e)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  onPaste={handlePaste}
                  disabled={isVerifying || isSending}
                  className={cn(
                    "rounded-2xl border-2 bg-[var(--color-bg-secondary)]/80 text-center font-heading font-extrabold text-[var(--color-text-primary)] transition-all duration-200 focus:bg-white focus:outline-hidden focus:ring-4",
                    otpLength === 6 ? "h-12 w-11 text-xl" : "h-14 w-14 text-2xl",
                    error
                      ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15 text-rose-900"
                      : "border-slate-200 focus:border-[var(--color-primary)] focus:ring-[var(--color-primary)]/15"
                  )}
                />
              ))}
            </div>

            {/* Error Banner */}
            {error && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-800 flex items-center gap-2 animate-fade-in">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
                <span className="font-medium">{error}</span>
              </div>
            )}

            {/* Timers & Resend Controls */}
            <div className="flex items-center justify-between text-xs text-[var(--color-text-secondary)] pt-1">
              <span className="flex items-center gap-1.5 font-medium">
                <Clock className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
                <span>
                  Expires in:{" "}
                  <strong className={cn("font-mono", isExpired ? "text-rose-600" : "text-slate-800")}>
                    {formattedTimer}
                  </strong>
                </span>
              </span>

              {isRateLimited ? (
                <span className="text-rose-600 font-semibold text-[11px]">
                  Daily quota reached ({dailyQuotaLimit}/{dailyQuotaLimit})
                </span>
              ) : canResend ? (
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={isSending}
                    className="flex items-center gap-1 font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] underline cursor-pointer"
                  >
                    <RefreshCw className={cn("h-3 w-3", isSending && "animate-spin")} />
                    <span>Resend {channelLabel}</span>
                  </button>
                  {activeProvider === "msg91" && activeChannel === "whatsapp" && (
                    <button
                      type="button"
                      onClick={() => {
                        if (canResend) {
                          sendOtp(phone, "sms", "resend", "text");
                          inputRefs.current[0]?.focus();
                        }
                      }}
                      disabled={isSending}
                      className="font-semibold text-slate-600 hover:text-slate-900 underline cursor-pointer"
                    >
                      Send via SMS
                    </button>
                  )}
                </div>
              ) : (
                <span className="text-[var(--color-text-muted)] text-[11px]">Resend in {resendCooldown}s</span>
              )}
            </div>

            {dailyQuotaUsed > 0 && !isRateLimited && (
              <p className="text-[11px] text-slate-500 text-right">
                {remainingDailyQuota} of {dailyQuotaLimit} daily OTP attempts remaining
              </p>
            )}

            {/* Dev-only Helper Badge */}
            {import.meta.env.DEV && import.meta.env.VITE_APP_ENV !== "production" && debugOtp && (
              <div className="rounded-xl bg-[var(--color-primary)]/10 border border-[var(--color-primary)]/20 p-2.5 text-[11px] text-[var(--color-primary-dark)] flex items-center justify-between">
                <span>Dev Code:</span>
                <span className="font-mono font-extrabold text-[var(--color-primary-dark)] bg-white px-2 py-0.5 rounded border border-[var(--color-primary)]/20">
                  {debugOtp}
                </span>
              </div>
            )}

            {/* Modal Actions */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <Button
                type="button"
                variant="primary"
                fullWidth
                size="lg"
                loading={isVerifying || isSending}
                disabled={!isComplete || isExpired}
                onClick={handleManualSubmit}
                className="py-3.5 font-bold shadow-md shadow-[var(--color-primary)]/20 rounded-[var(--radius-button)]"
              >
                {submitLabel}
              </Button>

              {onSwitchToPrepaid && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSwitchToPrepaid();
                  }}
                  className="w-full text-center text-xs font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] hover:underline py-1.5 flex items-center justify-center gap-1.5"
                >
                  <Zap className="h-3.5 w-3.5 text-[var(--color-accent)] fill-[var(--color-accent)]" />
                  <span>Skip verification: Pay online & save ₹{prepaidDiscount} →</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};

export default OtpVerificationModal;
