import React, { useState, useEffect } from "react";
import { Sparkles, Zap, X, ShieldCheck, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn, formatPrice } from "@/lib/utils";

export interface PrepaidIncentiveBannerProps {
  discountAmount?: number;
  message?: string;
  onSwitchToPrepaid: () => void;
  onDismiss?: () => void;
  dismissible?: boolean;
  className?: string;
}

export const PrepaidIncentiveBanner: React.FC<PrepaidIncentiveBannerProps> = ({
  discountAmount = 50,
  message,
  onSwitchToPrepaid,
  onDismiss,
  dismissible = true,
  className,
}) => {
  const [isDismissed, setIsDismissed] = useState(false);

  // If discountAmount changes, ensure it re-appears
  useEffect(() => {
    setIsDismissed(false);
  }, [discountAmount]);

  if (isDismissed) {
    return null;
  }

  const defaultMessage = `Switch to UPI/Card & Save ₹${discountAmount} Instantly!`;
  const displayHeading = message || defaultMessage;

  const handleDismiss = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsDismissed(true);
    if (onDismiss) onDismiss();
  };

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl bg-gradient-to-r from-[var(--color-primary)] via-[var(--color-primary-dark)] to-[var(--color-primary)] p-3 sm:p-4 text-white shadow-md transition-all duration-300 animate-fade-in hover:shadow-[var(--shadow-card-hover)]",
        className
      )}
    >
      {/* Decorative background pulse / glow */}
      <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-white/10 blur-xl pointer-events-none" />
      <div className="absolute -left-8 -bottom-8 h-28 w-28 rounded-full bg-[var(--color-accent)]/20 blur-xl pointer-events-none" />

      <div className="relative flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-4">
        {/* Left Content */}
        <div className="flex items-center gap-2.5 min-w-0 pr-6 sm:pr-0">
          <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-white/20 backdrop-blur-xs ring-1 ring-white/30 shadow-xs">
            <Sparkles className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-amber-300 animate-pulse" />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="rounded-full bg-[var(--color-accent)] px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-slate-900 shadow-2xs">
                Limited Time Deal
              </span>
            </div>

            <h4 className="font-heading text-xs sm:text-sm font-extrabold tracking-tight text-white mt-0.5 leading-snug">
              🎉 {displayHeading}
            </h4>
          </div>
        </div>

        {/* Right CTA Button */}
        <div className="flex w-full sm:w-auto items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onSwitchToPrepaid}
            leftIcon={<Zap className="h-3.5 w-3.5 text-[var(--color-accent)] fill-[var(--color-accent)] shrink-0" />}
            rightIcon={<ArrowRight className="h-3.5 w-3.5 text-[var(--color-primary)] shrink-0" />}
            className="w-full sm:w-auto whitespace-nowrap bg-white text-[var(--color-primary-dark)] hover:bg-[var(--color-primary)]/10 hover:text-[var(--color-primary-dark)] font-extrabold shadow-sm py-2 px-3.5 rounded-xl transition-all duration-200 active:scale-[0.98] border border-white/50 text-xs shrink-0 flex items-center justify-center gap-1.5"
          >
            <span className="whitespace-nowrap">Switch to Prepaid &bull; -{formatPrice(discountAmount)}</span>
          </Button>

          {/* Dismiss button */}
          {dismissible && (
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss banner"
              className="absolute right-2 top-2 p-1 text-white/70 hover:bg-white/15 hover:text-white rounded-lg transition cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default PrepaidIncentiveBanner;
