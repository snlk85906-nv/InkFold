import React from "react";
import { CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCROSettings } from "@/hooks/useCROSettings";
import { DEFAULT_CRO_CONFIG } from "@/config/constants";

export interface StockIndicatorProps {
  stockQuantity: number;
  threshold?: number;
  showProgressBar?: boolean;
  className?: string;
}

export const StockIndicator: React.FC<StockIndicatorProps> = ({
  stockQuantity,
  threshold: propThreshold,
  showProgressBar = true,
  className,
}) => {
  const { cro } = useCROSettings();
  const threshold = propThreshold ?? cro?.stockUrgencyThreshold ?? DEFAULT_CRO_CONFIG.LOW_STOCK_THRESHOLD;
  const isOutOfStock = stockQuantity <= 0;
  const isLowStock = !isOutOfStock && stockQuantity <= threshold;

  if (isOutOfStock) {
    return (
      <div className={cn("space-y-1.5", className)}>
        <div className="flex items-center gap-1.5 text-xs font-bold text-red-600">
          <XCircle className="h-4 w-4 shrink-0" />
          <span>Out of Stock — Check back soon</span>
        </div>
      </div>
    );
  }

  if (isLowStock) {
    const percentageLeft = Math.max(10, Math.min(100, (stockQuantity / threshold) * 100));

    return (
      <div className={cn("space-y-1.5", className)}>
        <div className="flex items-center justify-between text-xs font-bold text-amber-700">
          <div className="flex items-center gap-1.5">
            <AlertTriangle className="h-4 w-4 shrink-0 animate-bounce text-amber-600" />
            <span>Only {stockQuantity} left in stock — order soon!</span>
          </div>
          <span className="text-[11px] font-semibold text-amber-900">Selling fast</span>
        </div>

        {showProgressBar && (
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-amber-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 to-rose-500 transition-all duration-500"
              style={{ width: `${percentageLeft}%` }}
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={cn("flex items-center gap-1.5 text-xs font-bold text-[var(--color-primary-dark)]", className)}>
      <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--color-primary)]" />
      <span>In Stock — Ready to dispatch in 24 hours</span>
    </div>
  );
};

export default StockIndicator;
