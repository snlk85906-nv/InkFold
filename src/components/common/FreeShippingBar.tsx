import React from "react";
import { Truck, Sparkles } from "lucide-react";
import { cn, formatPrice } from "@/lib/utils";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import type { CROConfig, ShippingConfig } from "@/types/storeSettings";

export interface FreeShippingBarProps {
  cartTotal: number;
  className?: string;
  position?: "top" | "cart";
}

export const FreeShippingBar: React.FC<FreeShippingBarProps> = ({
  cartTotal,
  className,
  position: componentPosition,
}) => {
  const { data: croConfig, isLoading: isCroLoading } =
    useStoreSettings<CROConfig>("cro_config");
  const { data: shippingConfig, isLoading: isShippingLoading } =
    useStoreSettings<ShippingConfig>("shipping_config");

  const config = croConfig?.free_shipping_bar;
  const isEnabled = config?.enabled !== false;

  // Filter based on position if specified in both config and prop
  if (
    componentPosition &&
    config?.position &&
    config.position !== componentPosition
  ) {
    return null;
  }

  const threshold =
    config?.threshold ?? shippingConfig?.free_shipping_threshold ?? 499;
  const barColor = config?.bar_color || "var(--color-accent, #FDE047)";
  const belowTemplate =
    config?.below_text || "Add ₹{remaining} more for FREE shipping ✏️";
  const aboveText =
    config?.above_text || "🎉 You've unlocked FREE shipping across India!";

  if (!isEnabled && !isCroLoading && !isShippingLoading) {
    return null;
  }

  const isUnlocked = cartTotal >= threshold && cartTotal > 0;
  const remaining = Math.max(0, threshold - cartTotal);
  const progressPercent =
    threshold > 0
      ? Math.min(100, Math.round((cartTotal / threshold) * 100))
      : 100;

  // Format message text
  let messageText = aboveText;
  if (!isUnlocked) {
    messageText = belowTemplate
      .replace("{remaining}", formatPrice(remaining))
      .replace("{threshold}", formatPrice(threshold));
  }

  return (
    <div
      className={cn(
        "rounded-[var(--radius-card)] border border-[var(--color-border,#E8E6DD)] bg-[var(--color-paper,#FAF9F5)] p-3 sm:p-3.5 shadow-2xs space-y-2",
        className
      )}
    >
      <div className="flex items-center justify-between text-xs font-bold">
        <div className="flex items-center gap-1.5 min-w-0">
          {isUnlocked ? (
            <Sparkles className="h-4 w-4 text-[var(--color-primary)] shrink-0" />
          ) : (
            <Truck className="h-4 w-4 text-[var(--color-primary)] shrink-0" />
          )}
          <span
            className={cn(
              "truncate",
              isUnlocked ? "text-[var(--color-primary-dark)] font-extrabold" : "text-[var(--color-text,#1B1B33)]"
            )}
          >
            {messageText}
          </span>
        </div>
        <span className="text-[11px] font-bold text-[var(--color-text-secondary,#5C5C75)] shrink-0 ml-2">
          {progressPercent}%
        </span>
      </div>

      {/* Progress Track (paper track with accent-yellow fill) */}
      <div className="h-2 w-full rounded-full bg-white border border-[var(--color-border,#E8E6DD)] overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{
            width: `${progressPercent}%`,
            backgroundColor: isUnlocked ? "var(--color-primary, #4F46E5)" : "var(--color-accent, #FDE047)",
          }}
        />
      </div>
    </div>
  );
};

export default FreeShippingBar;

