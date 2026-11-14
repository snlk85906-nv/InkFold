import React, { useState, useEffect, useRef } from "react";
import { CheckCircle2, ShoppingBag, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import type { CROConfig } from "@/types/storeSettings";

const DEFAULT_MESSAGES = [
  {
    text: "Rahul from Mumbai just bought",
    product_name: "CervicalPro™ Smart Neck Traction Device",
    time_ago: "2 minutes ago",
  },
  {
    text: "Ananya from Bengaluru purchased",
    product_name: "TheraCurve™ Orthopedic Contour Pillow",
    time_ago: "7 minutes ago",
  },
  {
    text: "Dr. Vikram from Delhi ordered",
    product_name: "ThermaHeat™ Infrared Lumbar Belt",
    time_ago: "14 minutes ago",
  },
  {
    text: "Pooja from Pune just bought",
    product_name: "PosturePro™ Clavicle Support & Brace",
    time_ago: "22 minutes ago",
  },
];

export interface SocialProofToastProps {
  className?: string;
}

export const SocialProofToast: React.FC<SocialProofToastProps> = ({
  className,
}) => {
  const { data: croConfig, isLoading } = useStoreSettings<CROConfig>("cro_config");
  const config = croConfig?.social_proof_toast;

  const isEnabled = config?.enabled !== false;
  const intervalMs = config?.interval_ms ?? 8000;
  const displayDurationMs = config?.display_duration_ms ?? 5000;
  const randomize = config?.randomize ?? false;

  const messages =
    config?.messages && config.messages.length > 0
      ? config.messages
      : DEFAULT_MESSAGES;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!isEnabled || isLoading || isDismissed || messages.length === 0) {
      return;
    }

    let isMounted = true;

    const runCycle = () => {
      // 1. Show toast
      if (isMounted) setIsVisible(true);

      // 2. Hide toast after displayDurationMs
      timerRef.current = setTimeout(() => {
        if (!isMounted) return;
        setIsVisible(false);

        // 3. Wait intervalMs then pick next message
        timerRef.current = setTimeout(() => {
          if (!isMounted) return;
          setCurrentIndex((prev) => {
            if (randomize) {
              let next = Math.floor(Math.random() * messages.length);
              if (next === prev && messages.length > 1) {
                next = (prev + 1) % messages.length;
              }
              return next;
            }
            return (prev + 1) % messages.length;
          });
          runCycle();
        }, intervalMs);
      }, displayDurationMs);
    };

    // Initial slight delay (e.g. 2.5s) before first toast appears
    const initialDelay = setTimeout(() => {
      runCycle();
    }, 2500);

    return () => {
      isMounted = false;
      clearTimeout(initialDelay);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isEnabled, isLoading, isDismissed, intervalMs, displayDurationMs, randomize, messages.length]);

  if (!isEnabled && !isLoading) return null;
  if (isDismissed || messages.length === 0) return null;

  const current = messages[currentIndex] || messages[0];

  return (
    <div
      className={cn(
        "fixed bottom-4 left-4 sm:bottom-6 sm:left-6 z-40 max-w-[340px] sm:max-w-sm rounded-2xl border border-slate-200/90 bg-white/95 backdrop-blur-md p-3.5 shadow-2xl transition-all duration-500 ease-out",
        isVisible
          ? "opacity-100 translate-y-0 pointer-events-auto"
          : "opacity-0 translate-y-4 pointer-events-none",
        className
      )}
      role="status"
      aria-live="polite"
    >
      <div className="flex items-start gap-3">
        {/* Verification Icon Badge */}
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-card)] bg-[var(--color-primary)]/10 text-[var(--color-primary)] border border-[var(--color-primary)]/20 shadow-2xs">
          <ShoppingBag className="h-5 w-5" />
        </div>

        {/* Message Content */}
        <div className="flex-1 min-w-0 pr-1">
          <div className="flex items-center gap-1.5 text-xs text-slate-600">
            <span className="truncate">{current.text}</span>
            <CheckCircle2 className="h-3 w-3 text-[var(--color-primary)] shrink-0" />
          </div>
          <div className="font-heading text-xs sm:text-sm font-bold text-[var(--color-text-primary)] truncate mt-0.5">
            {current.product_name}
          </div>
          <div className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
            {current.time_ago} &bull; <span className="text-[var(--color-primary-dark)] font-semibold">Verified Purchase</span>
          </div>
        </div>

        {/* Dismiss Button */}
        <button
          type="button"
          onClick={() => setIsDismissed(true)}
          className="text-[var(--color-text-muted)] hover:text-slate-600 p-1 -mr-1 -mt-1 rounded-md cursor-pointer transition-colors"
          aria-label="Dismiss notification"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};

export default SocialProofToast;

