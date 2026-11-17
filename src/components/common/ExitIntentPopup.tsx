import React, { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import {
  X,
  Sparkles,
  Gift,
  Copy,
  Check,
  ArrowRight,
  Mail,
  ShieldCheck,
  Clock,
  Loader2,
  Lock,
  Tag,
  Percent,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useCart } from "@/context/CartContext";
import type { CROConfig } from "@/types/storeSettings";
import { toast } from "sonner";

export interface ExitIntentPopupProps {
  className?: string;
  forceShow?: boolean;
  onClose?: () => void;
}

const STORAGE_SESSION_KEY = "cro_exit_intent_session_shown";
const STORAGE_COOKIE_KEY = "cro_exit_intent_dismissed_until";

export const ExitIntentPopup: React.FC<ExitIntentPopupProps> = ({
  className,
  forceShow = false,
  onClose,
}) => {
  const { data: croConfig, isLoading } = useStoreSettings<CROConfig>("cro_config");
  const config = croConfig?.exit_intent_popup;
  const { applyCoupon } = useCart();

  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(15 * 60); // 15:00 countdown for unlocked voucher

  const inactivityTimerRef = useRef<NodeJS.Timeout | null>(null);
  const hasTriggeredRef = useRef(false);

  // Configuration values with defaults
  const isEnabled = config?.enabled !== false;
  const triggerDelayMs = config?.trigger_delay_ms ?? 3000;
  const title = config?.title || "Wait! Don't Leave Your Health Behind";
  const subtitle =
    config?.subtitle ||
    "Claim an exclusive doctor-approved discount before you go!";
  const couponCode = (config?.coupon_code || "RELIEF10").toUpperCase();
  const discountText = config?.discount_text || "10% OFF";
  const ctaText = config?.cta_text || "Claim My Discount";
  const ctaLink = config?.cta_link || "/products";
  const imageUrl = config?.image_url;
  const showOncePerSession = config?.show_once_per_session ?? true;
  const cookieDurationDays = config?.cookie_duration_days ?? 7;

  // Countdown timer for unlocked voucher
  useEffect(() => {
    if (!isSubmitted) return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [isSubmitted]);

  const formatCountdown = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Session & Cookie suppression check
  const shouldSuppress = useCallback((): boolean => {
    if (forceShow) return false;

    // Check session storage
    if (showOncePerSession) {
      try {
        if (sessionStorage.getItem(STORAGE_SESSION_KEY) === "true") {
          return true;
        }
      } catch {}
    }

    // Check cookie duration (stored in localStorage with expiry timestamp)
    if (cookieDurationDays > 0) {
      try {
        const dismissedUntil = localStorage.getItem(STORAGE_COOKIE_KEY);
        if (dismissedUntil && Number(dismissedUntil) > Date.now()) {
          return true;
        }
      } catch {}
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
    onClose?.();
  };

  // Immediate show if forceShow is enabled (e.g. admin preview or debug trigger)
  useEffect(() => {
    if (forceShow) {
      setIsOpen(true);
    }
  }, [forceShow]);

  // 1. Desktop MouseLeave Detection (towards browser tab bar)
  useEffect(() => {
    if (!isEnabled || isLoading) return;
    if (forceShow) {
      setIsOpen(true);
      return;
    }

    const handleMouseLeave = (e: MouseEvent) => {
      if (e.clientY <= 12 && !e.relatedTarget) {
        triggerPopup();
      }
    };

    document.addEventListener("mouseleave", handleMouseLeave);
    return () => {
      document.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [isEnabled, isLoading, triggerPopup, forceShow]);

  // 2. Mobile Fast Scroll-Up (Exit-Intent gesture on touch devices)
  useEffect(() => {
    if (!isEnabled || isLoading || forceShow) return;

    let lastScrollY = window.scrollY;
    let lastTime = Date.now();

    const handleTouchScroll = () => {
      const currentScrollY = window.scrollY;
      const currentTime = Date.now();
      const timeDiff = currentTime - lastTime;

      // When mobile user scrolled down past 350px and quickly scrolls back up to the top bar
      if (lastScrollY > 350 && currentScrollY < lastScrollY && timeDiff > 0) {
        const speed = (lastScrollY - currentScrollY) / timeDiff;
        if (speed > 1.2 && currentScrollY < 180) {
          triggerPopup();
        }
      }

      lastScrollY = currentScrollY;
      lastTime = currentTime;
    };

    window.addEventListener("scroll", handleTouchScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleTouchScroll);
  }, [isEnabled, isLoading, triggerPopup, forceShow]);

  // 3. Timer-based Trigger (delay_ms)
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

  // 4. Escape key dismissal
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
      description: `Use code ${couponCode} during checkout for ${discountText}.`,
    });
    setTimeout(() => setIsCopied(false), 3000);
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

    // Auto-apply to cart context if user already has items in cart
    if (applyCoupon && couponCode) {
      applyCoupon(couponCode).catch(() => {});
    }

    setTimeout(() => {
      setIsSubmitting(false);
      setIsSubmitted(true);
      handleCopyCode();
    }, 450);
  };

  if (!isOpen) return null;
  if (!isEnabled && !forceShow) return null;

  return (
    <div
      className={cn(
        "fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 overflow-y-auto",
        className
      )}
      role="dialog"
      aria-modal="true"
      aria-labelledby="exit-intent-title"
    >
      {/* Backdrop with smooth blur */}
      <div
        className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs transition-opacity animate-fade-in"
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* Modal Dialog Container - Perfectly Mobile Responsive */}
      <div
        className="relative w-full max-w-[480px] my-auto overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white shadow-2xl transition-all animate-scale-in z-10 max-h-[92dvh] flex flex-col"
        style={{
          color: "var(--color-text-primary, #0f172a)",
        }}
      >
        {/* Top Gradient Accent Strip */}
        <div
          className="h-1.5 w-full shrink-0"
          style={{
            background:
              "linear-gradient(90deg, var(--color-primary, #00b67a) 0%, #22c55e 50%, #10b981 100%)",
          }}
        />

        {/* Subtle Ambient Decorative Glows */}
        <div
          className="absolute -right-16 -top-16 h-40 w-40 rounded-full blur-3xl pointer-events-none opacity-30"
          style={{ backgroundColor: "var(--color-primary-light, #e6f7f0)" }}
        />
        <div
          className="absolute -left-16 -bottom-16 h-40 w-40 rounded-full blur-3xl pointer-events-none opacity-20"
          style={{ backgroundColor: "var(--color-secondary, #22c55e)" }}
        />

        {/* Mobile-Friendly Close Button with generous tap target */}
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close special offer modal"
          className="absolute right-3.5 top-3.5 z-20 flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-slate-100/90 text-slate-500 hover:bg-slate-200 hover:text-slate-800 active:scale-95 transition cursor-pointer"
        >
          <X className="h-4 w-4 sm:h-5 sm:w-5" />
        </button>

        {/* Scrollable Modal Body for Short Mobile Viewports */}
        <div className="overflow-y-auto px-5 py-6 sm:p-8 space-y-4 sm:space-y-5">
          {/* Optional Brand Image */}
          {imageUrl && (
            <div className="relative mb-2 h-28 sm:h-36 w-full overflow-hidden rounded-xl sm:rounded-2xl bg-slate-100 border border-slate-100">
              <img
                src={imageUrl}
                alt={title}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/40 via-transparent to-transparent" />
            </div>
          )}

          {/* Header Identity & Badges */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              {/* Floating Glowing Gift Icon */}
              <div
                className="flex h-11 w-11 sm:h-13 sm:w-13 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl text-white shadow-md shadow-emerald-500/20"
                style={{
                  background:
                    "linear-gradient(135deg, var(--color-primary, #00b67a) 0%, var(--color-primary-dark, #008a5c) 100%)",
                }}
              >
                <Gift className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>

              {/* Tag Pill Badges */}
              <div className="flex flex-wrap items-center gap-1.5">
                <div
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 sm:px-3 sm:py-1 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider"
                  style={{
                    backgroundColor: "var(--color-primary-50, #e6f7f0)",
                    color: "var(--color-primary-800, #006b47)",
                    border: "1px solid var(--color-primary-100, #ccefe1)",
                  }}
                >
                  <Sparkles className="h-3 w-3 text-amber-500" />
                  <span>SPECIAL OFFER • {discountText}</span>
                </div>

                <div className="hidden xs:inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200/60 uppercase tracking-wider">
                  <span>⚡ Limited Time</span>
                </div>
              </div>
            </div>

            {/* Modal Heading */}
            <h2
              id="exit-intent-title"
              className="font-heading text-lg xs:text-xl sm:text-2xl font-extrabold tracking-tight leading-snug sm:leading-tight text-slate-900"
            >
              {title}
            </h2>

            {/* Subtitle / Promise */}
            <p className="text-xs sm:text-sm leading-relaxed text-slate-600 font-normal">
              {subtitle}
            </p>
          </div>

          {!isSubmitted ? (
            /* ── STATE 1: Email Capture & Offer Unlock ── */
            <div className="space-y-4 pt-1">
              {/* Micro Trust Bullets */}
              <div className="grid grid-cols-3 gap-1.5 sm:gap-2 rounded-xl sm:rounded-2xl bg-slate-50/90 border border-slate-100 p-2 sm:p-2.5 text-center">
                <div className="flex flex-col items-center justify-center p-1">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 mb-0.5" />
                  <span className="text-[10px] sm:text-[11px] font-bold text-slate-800">
                    Doctor Approved
                  </span>
                  <span className="text-[9px] text-slate-500 hidden sm:inline">
                    Clinical grade
                  </span>
                </div>

                <div className="flex flex-col items-center justify-center p-1 border-x border-slate-200/60">
                  <Tag className="h-4 w-4 text-emerald-600 mb-0.5" />
                  <span className="text-[10px] sm:text-[11px] font-bold text-slate-800">
                    Instant Voucher
                  </span>
                  <span className="text-[9px] text-slate-500 hidden sm:inline">
                    Code on screen
                  </span>
                </div>

                <div className="flex flex-col items-center justify-center p-1">
                  <Lock className="h-4 w-4 text-emerald-600 mb-0.5" />
                  <span className="text-[10px] sm:text-[11px] font-bold text-slate-800">
                    100% Privacy
                  </span>
                  <span className="text-[9px] text-slate-500 hidden sm:inline">
                    Zero spam
                  </span>
                </div>
              </div>

              {/* Email Form */}
              <form onSubmit={handleSubmitEmail} className="space-y-3">
                <div className="space-y-1">
                  <div className="relative flex items-center">
                    <Mail className="absolute left-3.5 sm:left-4 h-4 w-4 sm:h-5 sm:w-5 text-slate-400 pointer-events-none" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setErrorMessage(null);
                      }}
                      placeholder="Enter your email to unlock voucher..."
                      disabled={isSubmitting}
                      className={cn(
                        "w-full rounded-xl sm:rounded-2xl border bg-slate-50/80 pl-10 sm:pl-11 pr-4 py-3 sm:py-3.5 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-hidden transition shadow-inner font-medium",
                        errorMessage
                          ? "border-rose-400 focus:ring-2 focus:ring-rose-400/20"
                          : "border-slate-200 focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20"
                      )}
                      autoFocus
                    />
                  </div>
                  {errorMessage && (
                    <p className="px-1 text-xs text-rose-500 font-semibold flex items-center gap-1 animate-fade-in">
                      <span>•</span> {errorMessage}
                    </p>
                  )}
                </div>

                {/* Primary Submit CTA */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full flex items-center justify-center gap-2 rounded-xl sm:rounded-2xl py-3.5 sm:py-4 px-6 font-heading text-sm sm:text-base font-bold text-white shadow-lg transition-all active:scale-[0.99] cursor-pointer hover:opacity-95 disabled:opacity-70"
                  style={{
                    background:
                      "linear-gradient(135deg, var(--color-primary, #00b67a) 0%, var(--color-primary-dark, #008a5c) 100%)",
                    boxShadow: "0 6px 20px -2px rgba(0, 182, 122, 0.4)",
                  }}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 sm:h-5 sm:w-5 animate-spin" />
                      <span>Unlocking Discount...</span>
                    </>
                  ) : (
                    <>
                      <span>{ctaText}</span>
                      <ArrowRight className="h-4 w-4 sm:h-5 sm:w-5 transition-transform group-hover:translate-x-1" />
                    </>
                  )}
                </button>

                {/* Subtle Dismiss Link */}
                <div className="pt-1 text-center">
                  <button
                    type="button"
                    onClick={handleClose}
                    className="text-xs font-semibold text-slate-400 hover:text-slate-600 transition cursor-pointer p-1"
                  >
                    No thanks, I'll pay full price
                  </button>
                </div>
              </form>
            </div>
          ) : (
            /* ── STATE 2: Unlocked Coupon Ticket ── */
            <div className="space-y-4 pt-1 animate-scale-in">
              {/* Unlocked Confirmation Banner */}
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-800">
                <Sparkles className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Success! Your {discountText} voucher is ready.</span>
              </div>

              {/* Stylized Ticket / Coupon Card */}
              <div
                className="relative overflow-hidden rounded-2xl border-2 border-dashed p-4 sm:p-5"
                style={{
                  borderColor: "var(--color-primary, #00b67a)",
                  backgroundColor: "var(--color-primary-50, #e6f7f0)",
                }}
              >
                {/* Ticket Cutout Notches */}
                <div className="absolute -left-2.5 top-1/2 -translate-y-1/2 h-5 w-5 rounded-full bg-white border-r border-slate-200" />
                <div className="absolute -right-2.5 top-1/2 -translate-y-1/2 h-5 w-5 rounded-full bg-white border-l border-slate-200" />

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-center sm:text-left">
                  <div>
                    <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Your Exclusive Promo Code
                    </span>
                    <div
                      className="font-mono text-2xl sm:text-3xl font-black tracking-widest mt-0.5"
                      style={{ color: "var(--color-primary-900, #004d33)" }}
                    >
                      {couponCode}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition shadow-xs cursor-pointer active:scale-95"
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
                        <span>Copied to Clipboard!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        <span>Copy Code</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Urgency Countdown Bar */}
              <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-amber-700 bg-amber-50 rounded-xl py-2 px-3 border border-amber-200/60">
                <Clock className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                <span>
                  Reserved for your session:{" "}
                  <strong className="font-mono font-bold text-amber-900">
                    {formatCountdown(timeLeft)}
                  </strong>
                </span>
              </div>

              {/* CTAs */}
              <div className="space-y-2 pt-1">
                <Link
                  to={ctaLink}
                  onClick={handleClose}
                  className="w-full flex items-center justify-center gap-2 rounded-xl sm:rounded-2xl py-3.5 sm:py-4 px-6 font-heading text-sm sm:text-base font-bold text-white shadow-lg transition-all active:scale-[0.99] text-center cursor-pointer hover:opacity-95"
                  style={{
                    background:
                      "linear-gradient(135deg, var(--color-primary, #00b67a) 0%, var(--color-primary-dark, #008a5c) 100%)",
                    boxShadow: "0 6px 20px -2px rgba(0, 182, 122, 0.4)",
                  }}
                >
                  <span>Shop Now with {discountText}</span>
                  <ArrowRight className="h-4 w-4 sm:h-5 sm:w-5" />
                </Link>

                <div className="text-center">
                  <button
                    type="button"
                    onClick={handleClose}
                    className="text-xs font-semibold text-slate-400 hover:text-slate-600 transition cursor-pointer p-1"
                  >
                    Continue Browsing
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ExitIntentPopup;
