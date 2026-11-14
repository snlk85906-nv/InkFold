import React, { useMemo } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ProductVariant } from "@/types/database";

export interface VariantSelectorProps {
  variants: ProductVariant[];
  selectedVariant: ProductVariant | null;
  onVariantChange: (variant: ProductVariant) => void;
  className?: string;
}

// Common color map for known swatch values
const COLOR_HEX_MAP: Record<string, string> = {
  black: "#111827",
  white: "#FFFFFF",
  gray: "#6B7280",
  grey: "#6B7280",
  blue: "#2563EB",
  "navy blue": "#1E3A8A",
  navy: "#1E3A8A",
  teal: "#0D9488",
  emerald: "#059669",
  green: "#16A34A",
  purple: "#7C3AED",
  pink: "#DB2777",
  rose: "#E11D48",
  beige: "#F5F5DC",
  brown: "#78350F",
};

export const VariantSelector: React.FC<VariantSelectorProps> = ({
  variants,
  selectedVariant,
  onVariantChange,
  className,
}) => {
  if (!variants || variants.length <= 1) return null;

  // Extract all distinct option keys (e.g. "Color", "Size")
  const optionKeys = useMemo(() => {
    const keys = new Set<string>();
    variants.forEach((v) => {
      if (v.options && typeof v.options === "object") {
        Object.keys(v.options).forEach((k) => keys.add(k));
      }
    });
    return Array.from(keys);
  }, [variants]);

  // Current selected option map
  const currentOptions: Record<string, string> = useMemo(() => {
    return selectedVariant?.options || (variants[0]?.options ?? {});
  }, [selectedVariant, variants]);

  // Get distinct values for a given option key
  const getDistinctValues = (key: string) => {
    const values = new Set<string>();
    variants.forEach((v) => {
      const val = v.options?.[key];
      if (val) values.add(val);
    });
    return Array.from(values);
  };

  // Find variant matching a new option selection
  const handleOptionSelect = (optionKey: string, optionValue: string) => {
    const nextOptions = {
      ...currentOptions,
      [optionKey]: optionValue,
    };

    // Find exact or best matching variant
    const matched =
      variants.find((v) =>
        Object.entries(nextOptions).every(([k, val]) => v.options?.[k] === val)
      ) ||
      variants.find((v) => v.options?.[optionKey] === optionValue) ||
      variants[0];

    if (matched) {
      onVariantChange(matched);
    }
  };

  // Check if an option value combination has available stock
  const isOptionInStock = (optionKey: string, optionValue: string) => {
    const testOptions = { ...currentOptions, [optionKey]: optionValue };
    const matched = variants.find((v) =>
      Object.entries(testOptions).every(([k, val]) => v.options?.[k] === val)
    );
    return matched ? matched.stock_quantity > 0 : false;
  };

  return (
    <div className={cn("space-y-4", className)}>
      {optionKeys.map((key) => {
        const values = getDistinctValues(key);
        const selectedValue = currentOptions[key];
        const isColorGroup = key.toLowerCase().includes("color");

        return (
          <div key={key} className="space-y-2">
            <div className="flex items-center justify-between text-xs sm:text-sm">
              <span className="font-bold text-[var(--color-text-primary)]">
                {key}:{" "}
                <span className="font-normal text-[var(--color-text-secondary)]">
                  {selectedValue || "Select"}
                </span>
              </span>
            </div>

            {/* Swatches / Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              {values.map((val) => {
                const isSelected = selectedValue === val;
                const inStock = isOptionInStock(key, val);
                const normalizedVal = val.toLowerCase().trim();
                const swatchHex = COLOR_HEX_MAP[normalizedVal];

                if (isColorGroup && swatchHex) {
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => handleOptionSelect(key, val)}
                      title={`${val}${!inStock ? " (Out of stock)" : ""}`}
                      className={cn(
                        "relative flex h-8 w-8 items-center justify-center rounded-full border transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]",
                        isSelected
                          ? "ring-2 ring-[var(--color-primary)] ring-offset-2 scale-110 border-transparent shadow-xs"
                          : "border-slate-300 hover:scale-105 hover:border-slate-400",
                        !inStock && "opacity-40 cursor-not-allowed"
                      )}
                      style={{ backgroundColor: swatchHex }}
                    >
                      {isSelected && (
                        <Check
                          className={cn(
                            "h-4 w-4 stroke-[3]",
                            normalizedVal === "white" ? "text-slate-900" : "text-white"
                          )}
                        />
                      )}
                      {!inStock && (
                        <span className="absolute inset-0 flex items-center justify-center">
                          <span className="h-0.5 w-full bg-red-600 rotate-45" />
                        </span>
                      )}
                    </button>
                  );
                }

                // Text / Pill Swatch (for Size, Style, or Colors without predefined hex)
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => handleOptionSelect(key, val)}
                    disabled={!inStock}
                    className={cn(
                      "relative rounded-[var(--radius-button)] border px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all duration-200 select-none",
                      isSelected
                        ? "border-[var(--color-primary)] bg-[var(--color-primary-light)]/80 text-[var(--color-primary-dark)] font-bold shadow-2xs"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-[var(--color-bg-secondary)]",
                      !inStock &&
                        "border-dashed border-slate-300 text-slate-400 line-through opacity-50 cursor-not-allowed bg-slate-50"
                    )}
                  >
                    {val}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default VariantSelector;
