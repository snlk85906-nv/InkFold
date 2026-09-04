import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  X,
  Sparkles,
  Gift,
  CheckCircle2,
  Copy,
  Check,
  ArrowRight,
  ShieldCheck,
  Percent,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { STORAGE_KEYS } from "@/config/constants";
import { useCROSettings } from "@/hooks/useCROSettings";
import { toast } from "sonner";

export interface ExitIntentPopupProps {
  className?: string;
  forceShow?: boolean; // For preview or testing
}

export const ExitIntentPopup: React.FC<ExitIntentPopupProps> = ({
  className,
  forceShow = false,
}) => {
  const { cro, isLoading } = useCROSettings();
  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const inactivityTimerRef = useRef<NodeJS.Timeout | null>(null);
  const hasTriggeredRef = useRef(false);

  const couponCode = cro.exitIntent.couponCode || "WELCOME10";
  const offerHeadline =
    cro.exitIntent.discountText || "Wait! Get 10% Off Your First Order";
  const delayMs = (cro.exitIntent.delaySeconds || 30) * 1000;

  // Open modal helper with session persistence
  const triggerPopup = useCallback(() => {
    if (hasTriggeredRef.current) return;

    // Check sessionStorage
    try {
      const alreadyShown = sessionStorage.getItem(STORAGE_KEYS.EXIT_INTENT_SHOWN);
      if (alreadyShown && !forceShow) return;
    } catch {
      // sessionStorage unavailable fallback
    }

    hasTriggeredRef.current = true;
    try {
      sessionStorage.setItem(STORAGE_KEYS.EXIT_INTENT_SHOWN, "true");
    } catch {
      // ignore
    }

    setIsOpen(true);
  }, [forceShow]);

  // Close handler
  const handleClose = () => {
    setIsOpen(false);
  };

  // ─── 1. Desktop MouseLeave Detection ───────────────────────
  useEffect(() => {
    if (!cro.exitIntent.enabled && !isLoading && !forceShow) return;
    if (forceShow) {
      setIsOpen(true);
      return;
    }

    const handleMouseLeave = (e: MouseEvent) => {
      // Trigger when mouse moves past the top of viewport (towards browser tabs/address bar)
      if (e.clientY <= 12 && !e.relatedTarget) {
        triggerPopup();
      }
    };

    document.addEventListener("mouseleave", handleMouseLeave);
    return () => {
      document.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [cro.exitIntent.enabled, isLoading, triggerPopup, forceShow]);

  // ─── 2. Mobile Inactivity Timer (30s) ──────────────────────
  useEffect(() => {
    if (!cro.exitIntent.enabled && !isLoading && !forceShow) return;

    const resetInactivityTimer = () => {
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current);
      }

      if (!hasTriggeredRef.current) {
        inactivityTimerRef.current = setTimeout(() => {
          triggerPopup();
        }, delayMs);
      }
    };

    // Listen to user interaction events to reset timer
    const activityEvents = [
      "scroll",
      "touchstart",
      "touchmove",
      "mousemove",
      "keydown",
      "click",
    ];

    activityEvents.forEach((ev) =>
      window.addEventListener(ev, resetInactivityTimer, { passive: true })
    );

    // Initial start
    resetInactivityTimer();

    return () => {
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current);
      }
      activityEvents.forEach((ev) =>
        window.removeEventListener(ev, resetInactivityTimer)
      );
    };
  }, [cro.exitIntent.enabled, isLoading, delayMs, triggerPopup, forceShow]);

  // ─── 3. Escape Key to Dismiss ──────────────────────────────
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        handleClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  // Submit email handler
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    setIsSubmitting(true);
    // Simulate capture / subscription
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSubmitted(true);
      toast.success("Promo code unlocked!", {
        description: `Use code ${couponCode} at checkout for your discount.`,
      });
    }, 600);
  };

  // Copy coupon handler
  const handleCopyCode = () => {
    navigator.clipboard.writeText(couponCode);
    setIsCopied(true);
    toast.success("Coupon code copied to clipboard!");
    setTimeout(() => setIsCopied(false), 2500);
  };

  if (!isOpen) return null;
  if (!cro.exitIntent.enabled && !isLoading && !forceShow) return null;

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
      {/* Dimmed Backdrop Overlay */}
      <div
        className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm transition-opacity animate-fade-in"
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* Modal Dialog Card */}
      <div className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-emerald-100 bg-white p-6 sm:p-8 shadow-2xl transition-all animate-scale-in z-10">
        {/* Subtle Background Accent Gradient */}
        <div className="absolute -right-20 -top-20 h-48 w-48 rounded-full bg-emerald-100/60 blur-3xl pointer-events-none" />
        <div className="absolute -left-20 -bottom-20 h-48 w-48 rounded-full bg-teal-100/60 blur-3xl pointer-events-none" />

        {/* Close Button */}
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close offer popup"
          className="absolute right-4 top-4 rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        {!isSubmitted ? (
          /* Step 1: Offer Pitch & Email Capture Form */
          <div className="space-y-5 text-center sm:text-left">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white shadow-lg shadow-emerald-600/30">
                <Gift className="h-7 w-7" />
              </div>
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200/60 px-3 py-0.5 text-xs font-extrabold text-emerald-800">
                  <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                  <span>EXCLUSIVE FIRST-TIME OFFER</span>
                </div>
                <h2
                  id="exit-intent-title"
                  className="font-heading text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight"
                >
                  {offerHeadline}
                </h2>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Don't leave your spinal health behind. Enter your email below to receive an instant{" "}
              <strong className="text-emerald-700 font-bold">10% discount voucher</strong> applicable to all physician-engineered cervical devices.
            </p>

            {/* Email Capture Form */}
            <form onSubmit={handleSubmit} className="space-y-3 pt-1">
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setErrorMessage(null);
                  }}
                  placeholder="Enter your best email address..."
                  disabled={isSubmitting}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-hidden focus:ring-3 focus:ring-emerald-500/20 transition"
                  autoFocus
                />
              </div>

              {errorMessage && (
                <p className="text-xs font-semibold text-rose-600 text-left">
                  {errorMessage}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 px-6 text-sm font-extrabold text-white shadow-lg shadow-emerald-700/25 hover:bg-emerald-700 active:scale-98 transition duration-200 cursor-pointer disabled:opacity-60"
              >
                {isSubmitting ? (
                  <span>Unlocking discount...</span>
                ) : (
                  <>
                    <span>Claim Discount & Unlock Code</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              <div className="flex items-center justify-center gap-4 text-[11px] text-slate-400 pt-1">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  100% Privacy Protected
                </span>
                <span>•</span>
                <span>Instant Code Delivery</span>
              </div>
            </form>

            <div className="text-center pt-1">
              <button
                type="button"
                onClick={handleClose}
                className="text-xs text-slate-400 hover:text-slate-600 underline underline-offset-2 transition cursor-pointer"
              >
                No thanks, I'll pay full price
              </button>
            </div>
          </div>
        ) : (
          /* Step 2: Voucher Revealed State */
          <div className="space-y-6 text-center py-2">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-9 w-9" />
            </div>

            <div className="space-y-1.5">
              <h2 className="font-heading text-2xl font-extrabold text-slate-900">
                You're All Set! 🎉
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                Copy your exclusive coupon code below and apply it at checkout:
              </p>
            </div>

            {/* Coupon Code Display Box */}
            <div className="flex items-center justify-between rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/80 p-4">
              <div className="text-left">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 block">
                  Discount Code
                </span>
                <span className="font-mono text-xl sm:text-2xl font-extrabold text-emerald-950 tracking-wider">
                  {couponCode}
                </span>
              </div>

              <button
                type="button"
                onClick={handleCopyCode}
                className={cn(
                  "flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition shadow-xs cursor-pointer",
                  isCopied
                    ? "bg-emerald-600 text-white"
                    : "bg-white text-emerald-800 border border-emerald-200 hover:bg-emerald-50"
                )}
              >
                {isCopied ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Copy Code</span>
                  </>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3.5 text-sm font-bold text-white shadow-md hover:bg-slate-800 active:scale-98 transition cursor-pointer"
            >
              <span>Continue Shopping & Redeem</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ExitIntentPopup;
