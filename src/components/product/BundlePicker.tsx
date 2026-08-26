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
      <div className="flex items-center justify-between">
        <label className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
          <Tag className="h-3.5 w-3.5 text-emerald-600" />
          <span>Select Bundle & Save</span>
        </label>
        <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
          Free Shipping Included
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
                "relative flex cursor-pointer items-center justify-between rounded-2xl border-2 p-3.5 sm:p-4 transition-all duration-200 select-none",
                isSelected
                  ? "border-emerald-600 bg-gradient-to-r from-emerald-50/70 via-white to-emerald-50/30 shadow-md shadow-emerald-900/5 ring-1 ring-emerald-600"
                  : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50 shadow-2xs"
              )}
            >
              {/* Badge (Top-Right or Floating) */}
              {bundle.badge && (
                <div className="absolute -top-2.5 right-4 z-10">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white shadow-xs",
                      isPopular
                        ? "bg-gradient-to-r from-amber-500 to-orange-500"
                        : isBestValue
                        ? "bg-gradient-to-r from-emerald-600 to-teal-600"
                        : "bg-slate-900"
                    )}
                  >
                    {isPopular ? (
                      <Flame className="h-3 w-3 fill-amber-200" />
                    ) : (
                      <Sparkles className="h-3 w-3" />
                    )}
                    <span>{bundle.badge}</span>
                  </span>
                </div>
              )}

              {/* Radio Indicator & Details */}
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                    isSelected
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : "border-slate-300 bg-white"
                  )}
                >
                  {isSelected && <div className="h-2 w-2 rounded-full bg-white" />}
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-heading text-sm sm:text-base font-extrabold text-slate-900">
                      {bundle.name}
                    </h4>
                    {savingsPercentage > 0 && (
                      <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-800">
                        SAVE {savingsPercentage}%
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-500 mt-0.5 font-medium">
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
              <div className="text-right pl-2">
                <div className="font-heading text-base sm:text-lg font-extrabold text-slate-900">
                  {formatPrice(bundle.price)}
                </div>
                {compareAt && compareAt > bundle.price && (
                  <div className="text-xs text-slate-400 line-through font-medium">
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
