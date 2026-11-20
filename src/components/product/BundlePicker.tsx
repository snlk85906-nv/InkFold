import React from "react";
import { CheckCircle2, Sparkles, Tag, Flame } from "lucide-react";
import { cn, formatPrice } from "@/lib/utils";
import type { BundleConfig } from "@/types/database";

export interface BundlePickerProps {
  bundles: BundleConfig[];
  selectedBundle: BundleConfig | null;
  onBundleSelect: (bundle: BundleConfig) => void;
  basePrice?: number;
  className?: string;
}

export const BundlePicker: React.FC<BundlePickerProps> = ({
  bundles,
  selectedBundle,
  onBundleSelect,
  basePrice = 1499,
  className,
}) => {
  if (!bundles || bundles.length === 0) return null;

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-center justify-between gap-2">
        <label className="text-[11px] sm:text-xs md:text-sm font-bold uppercase tracking-wide text-[var(--color-text-primary)] flex items-center gap-1.5 whitespace-nowrap">
          <Tag className="h-3.5 w-3.5 text-[var(--color-primary)] shrink-0" />
          <span>Select Bundle & Save</span>
        </label>
        <span className="shrink-0 text-[10px] sm:text-[11px] font-semibold text-[var(--color-primary-dark)] bg-[var(--color-primary-light)] px-1.5 sm:px-2 py-0.5 rounded-[var(--radius-badge)] border border-[var(--color-primary)]/30 whitespace-nowrap">
          Free Shipping<span className="hidden sm:inline"> Included</span>
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2.5">
        {bundles.map((bundle) => {
          const isSelected = selectedBundle?.id === bundle.id;
          const pricePerItem = Math.round(bundle.price / Math.max(1, bundle.quantity));
          const compareAt =
            bundle.compare_at_price ||
            (basePrice * bundle.quantity > bundle.price ? basePrice * bundle.quantity : null);
          const totalSavings = compareAt ? compareAt - bundle.price : 0;
          const savingsPercentage = compareAt
            ? Math.round(((compareAt - bundle.price) / compareAt) * 100)
            : 0;

          const isPopular =
            bundle.badge?.toLowerCase().includes("popular") ||
            bundle.badge?.toLowerCase().includes("best seller");
          const isBestValue =
            bundle.badge?.toLowerCase().includes("value") ||
            bundle.badge?.toLowerCase().includes("savings");

          return (
            <div
              key={bundle.id}
              onClick={() => onBundleSelect(bundle)}
              className={cn(
                "relative flex cursor-pointer items-center justify-between rounded-[var(--radius-card)] border-2 px-2.5 py-2.5 sm:p-4 transition-all duration-200 select-none",
                isSelected
                  ? "border-[var(--color-primary)] bg-gradient-to-r from-[var(--color-primary-light)]/70 via-white to-[var(--color-primary-light)]/30 shadow-md ring-1 ring-[var(--color-primary)]"
                  : "border-slate-200 bg-white hover:border-slate-300 hover:bg-[var(--color-bg-secondary)]/50 shadow-2xs"
              )}
            >
              {/* Badge (Top-Right or Floating) */}
              {bundle.badge && (
                <div className="absolute -top-2.5 right-2 sm:right-4 z-10">
                  <span
                    className={cn(
                      "inline-flex items-center gap-0.5 sm:gap-1 rounded-[var(--radius-badge)] px-1.5 sm:px-2.5 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wide text-white shadow-xs",
                      isPopular
                        ? "bg-gradient-to-r from-[var(--color-accent)] to-orange-500"
                        : isBestValue
                        ? "bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-primary-dark)]"
                        : "bg-[var(--color-bg-dark)]"
                    )}
                  >
                    {isPopular ? (
                      <Flame className="h-2.5 w-2.5 sm:h-3 sm:w-3 fill-amber-200" />
                    ) : (
                      <Sparkles className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    )}
                    <span>{bundle.badge}</span>
                  </span>
                </div>
              )}

              {/* Radio Indicator & Details */}
              <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 mr-1.5 sm:mr-2">
                <div
                  className={cn(
                    "flex h-4.5 w-4.5 sm:h-5 sm:w-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                    isSelected
                      ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white"
                      : "border-slate-300 bg-white"
                  )}
                >
                  {isSelected && <div className="h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full bg-white" />}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                    <h4 className="font-heading text-xs sm:text-sm md:text-base font-extrabold text-[var(--color-text-primary)] leading-snug">
                      {bundle.name}
                    </h4>
                    {savingsPercentage > 0 && (
                      <span className="inline-flex items-center shrink-0 rounded bg-[var(--color-primary-light)] px-1 sm:px-1.5 py-0.5 text-[9px] sm:text-[10px] font-extrabold text-[var(--color-primary-dark)] whitespace-nowrap leading-none">
                        SAVE {savingsPercentage}%
                      </span>
                    )}
                  </div>

                  <p className="text-[11px] sm:text-xs text-[var(--color-text-secondary)] mt-0.5 font-medium leading-tight">
                    {bundle.quantity > 1 ? (
                      <>
                        {formatPrice(pricePerItem)} / each &bull; {bundle.quantity} units
                      </>
                    ) : (
                      "Standard 1-pack edition"
                    )}
                  </p>
                </div>
              </div>

              {/* Price Column */}
              <div className="shrink-0 text-right pl-1 sm:pl-2">
                <div className="font-heading text-sm sm:text-base md:text-lg font-extrabold text-[var(--color-text-primary)] leading-tight">
                  {formatPrice(bundle.price)}
                </div>
                {compareAt && compareAt > bundle.price && (
                  <div className="text-[10px] sm:text-xs text-[var(--color-text-muted)] line-through font-medium">
                    {formatPrice(compareAt)}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default BundlePicker;
