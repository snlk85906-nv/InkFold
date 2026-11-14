import React, { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import {
  X,
  Sparkles,
  Gift,
  Copy,
  Check,
  ArrowRight,
  Percent,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import type { CROConfig } from "@/types/storeSettings";
import { toast } from "sonner";

export interface ExitIntentPopupProps {
  className?: string;
  forceShow?: boolean;
}

const STORAGE_SESSION_KEY = "cro_exit_intent_session_shown";
const STORAGE_COOKIE_KEY = "cro_exit_intent_dismissed_until";

export const ExitIntentPopup: React.FC<ExitIntentPopupProps> = ({
  className,
  forceShow = false,
}) => {
  const { data: croConfig, isLoading } = useStoreSettings<CROConfig>("cro_config");
  const config = croConfig?.exit_intent_popup;

  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const inactivityTimerRef = useRef<NodeJS.Timeout | null>(null);
  const hasTriggeredRef = useRef(false);

  // Configuration values with defaults
  const isEnabled = config?.enabled !== false;
  const triggerDelayMs = config?.trigger_delay_ms ?? 3000;
  const title = config?.title || "Wait! Don't Leave Your Health Behind";
  const subtitle =
    config?.subtitle ||
    "Claim an exclusive doctor-approved discount before you go!";
  const couponCode = config?.coupon_code || "RELIEF10";
  const discountText = config?.discount_text || "10% OFF";
  const ctaText = config?.cta_text || "Claim My Discount";
  const ctaLink = config?.cta_link || "/products";
  const imageUrl = config?.image_url;
  const showOncePerSession = config?.show_once_per_session ?? true;
  const cookieDurationDays = config?.cookie_duration_days ?? 7;

  // Session & Cookie expiry validation
  const shouldSuppress = useCallback((): boolean => {
    if (forceShow) return false;

    // Check session storage
    if (showOncePerSession) {
      try {
        if (sessionStorage.getItem(STORAGE_SESSION_KEY) === "true") {
          return true;
        }
      } catch {
        // Fallback if sessionStorage is blocked
      }
    }

    // Check cookie duration (using localStorage with timestamp)
    if (cookieDurationDays > 0) {
      try {
        const dismissedUntil = localStorage.getItem(STORAGE_COOKIE_KEY);
        if (dismissedUntil && Number(dismissedUntil) > Date.now()) {
          return true;
        }
      } catch {
        // Fallback if localStorage is blocked
      }
    }

    return false;
  }, [forceShow, showOncePerSession, cookieDurationDays]);

  // Mark modal as dismissed / shown
  const recordDismissal = useCallback(() => {
    if (showOncePerSession) {
      try {
        sessionStorage.setItem(STORAGE_SESSION_KEY, "true");
      } catch {}
    }

    if (cookieDurationDays > 0) {
      try {
        const expiry = Date.now() + cookieDurationDays * 24 * 60 * 60 * 1000;
        localStorage.setItem(STORAGE_COOKIE_KEY, String(expiry));
      } catch {}
    }
  }, [showOncePerSession, cookieDurationDays]);

  const triggerPopup = useCallback(() => {
    if (hasTriggeredRef.current || shouldSuppress()) return;

    hasTriggeredRef.current = true;
    recordDismissal();
    setIsOpen(true);
  }, [shouldSuppress, recordDismissal]);

  const handleClose = () => {
    setIsOpen(false);
  };

  // 1. Desktop MouseLeave Detection (towards browser tab bar)
  useEffect(() => {
    if (!isEnabled || isLoading) return;
    if (forceShow) {
      setIsOpen(true);
      return;
    }

    const handleMouseLeave = (e: MouseEvent) => {
      if (e.clientY <= 10 && !e.relatedTarget) {
        triggerPopup();
      }
    };

    document.addEventListener("mouseleave", handleMouseLeave);
    return () => {
      document.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [isEnabled, isLoading, triggerPopup, forceShow]);

  // 2. Timer-based Trigger (delay_ms)
  useEffect(() => {
    if (!isEnabled || isLoading || forceShow) return;

    inactivityTimerRef.current = setTimeout(() => {
      triggerPopup();
    }, triggerDelayMs);

    return () => {
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current);
      }
    };
  }, [isEnabled, isLoading, triggerDelayMs, triggerPopup, forceShow]);

  // 3. Escape key dismissal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        handleClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(couponCode);
    setIsCopied(true);
    toast.success("Coupon code copied to clipboard!", {
      description: `Use code ${couponCode} during checkout.`,
    });
    setTimeout(() => setIsCopied(false), 2500);
  };

  const handleSubmitEmail = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSubmitted(true);
      handleCopyCode();
    }, 500);
  };

  if (!isOpen) return null;
  if (!isEnabled && !forceShow) return null;

  return (
    <div
      className={cn(
        "fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6",
        className
      )}
      role="dialog"
      aria-modal="true"
      aria-labelledby="exit-intent-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs transition-opacity animate-fade-in"
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* Modal Dialog using CSS variables */}
      <div
        className="relative w-full max-w-lg overflow-hidden rounded-3xl border shadow-2xl transition-all animate-scale-in z-10 p-6 sm:p-8"
        style={{
          backgroundColor: "var(--color-bg-primary, #ffffff)",
          borderColor: "var(--color-border-light, #e2e8f0)",
          color: "var(--color-text-primary, #0f172a)",
        }}
      >
        {/* Subtle Ambient Glow */}
        <div
          className="absolute -right-20 -top-20 h-48 w-48 rounded-full blur-3xl pointer-events-none opacity-40"
          style={{ backgroundColor: "var(--color-primary-light, #e6f7f0)" }}
        />

        {/* Close Button */}
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close offer popup"
          className="absolute right-4 top-4 rounded-full p-2 text-[var(--color-text-muted)] hover:bg-[var(--color-bg-secondary)] hover:text-[var(--color-text-primary)] transition cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Optional Brand Image */}
        {imageUrl && (
          <div className="mb-4 h-36 w-full overflow-hidden rounded-2xl bg-slate-100">
            <img
              src={imageUrl}
              alt={title}
              className="h-full w-full object-cover"
            />
          </div>
        )}

        <div className="space-y-4 text-center sm:text-left">
          {/* Header pill */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
            <div
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl shadow-lg"
              style={{
                backgroundColor: "var(--color-primary, #00b67a)",
                color: "var(--color-text-inverse, #ffffff)",
              }}
            >
              <Gift className="h-7 w-7" />
            </div>
            <div className="space-y-1">
              <div
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-extrabold uppercase tracking-wider"
                style={{
                  backgroundColor: "var(--color-primary-50, #e6f7f0)",
                  color: "var(--color-primary-800, #006b47)",
                }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Special Offer &bull; {discountText}</span>
              </div>
              <h2
                id="exit-intent-title"
                className="font-heading text-xl sm:text-2xl font-extrabold tracking-tight"
                style={{ color: "var(--color-text-primary, #0f172a)" }}
              >
                {title}
              </h2>
            </div>
          </div>

          <p
            className="text-xs sm:text-sm leading-relaxed"
            style={{ color: "var(--color-text-secondary, #64748b)" }}
          >
            {subtitle}
          </p>

          {!isSubmitted ? (
            /* Email capture / Direct Unlock */
            <form onSubmit={handleSubmitEmail} className="space-y-3 pt-2">
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setErrorMessage(null);
                  }}
                  placeholder="Enter your email to unlock voucher..."
                  disabled={isSubmitting}
                  className="w-full rounded-[var(--radius-button)] border border-slate-200 bg-[var(--color-bg-secondary)]/60 px-4 py-3 text-sm focus:outline-hidden focus:ring-2 focus:ring-[var(--color-primary)] transition"
                  autoFocus
                />
                {errorMessage && (
                  <p className="mt-1 text-xs text-red-500 font-medium">
                    {errorMessage}
                  </p>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 flex items-center justify-center gap-2 rounded-[var(--radius-button)] py-3.5 px-5 font-heading text-sm font-bold shadow-md transition-all active:scale-[0.98] cursor-pointer"
                  style={{
                    backgroundColor: "var(--color-primary, #00b67a)",
                    color: "var(--color-text-inverse, #ffffff)",
                  }}
                >
                  <span>{ctaText}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="rounded-[var(--radius-button)] px-4 py-3 text-xs font-semibold text-slate-500 hover:text-slate-800 transition"
                >
                  No thanks
                </button>
              </div>
            </form>
          ) : (
            /* Unlocked Coupon State */
            <div className="space-y-4 pt-2">
              <div
                className="flex items-center justify-between rounded-2xl border-2 border-dashed p-4"
                style={{
                  borderColor: "var(--color-primary, #00b67a)",
                  backgroundColor: "var(--color-primary-50, #e6f7f0)",
                }}
              >
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Your Promo Code
                  </span>
                  <div
                    className="font-mono text-xl sm:text-2xl font-black tracking-widest"
                    style={{ color: "var(--color-primary-900, #004d33)" }}
                  >
                    {couponCode}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 rounded-[var(--radius-button)] px-3.5 py-2 text-xs font-bold transition shadow-xs cursor-pointer"
                  style={{
                    backgroundColor: isCopied
                      ? "var(--color-secondary, #22c55e)"
                      : "var(--color-primary, #00b67a)",
                    color: "#ffffff",
                  }}
                >
                  {isCopied ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <Link
                  to={ctaLink}
                  onClick={handleClose}
                  className="flex-1 flex items-center justify-center gap-2 rounded-[var(--radius-button)] py-3.5 px-5 font-heading text-sm font-bold shadow-md transition-all active:scale-[0.98] text-center"
                  style={{
                    backgroundColor: "var(--color-primary, #00b67a)",
                    color: "#ffffff",
                  }}
                >
                  <span>Shop Now with {discountText}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  onClick={handleClose}
                  className="rounded-[var(--radius-button)] px-4 py-3 text-xs font-semibold text-slate-500 hover:text-slate-800 transition"
                >
                  Continue Browsing
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ExitIntentPopup;

