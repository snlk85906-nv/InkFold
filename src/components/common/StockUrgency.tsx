import React from "react";
import { Flame, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import type { CROConfig } from "@/types/storeSettings";

export interface StockUrgencyProps {
  currentStock: number;
  className?: string;
  maxStockRef?: number;
}

export const StockUrgency: React.FC<StockUrgencyProps> = ({
  currentStock,
  className,
  maxStockRef,
}) => {
  const { data: croConfig, isLoading } = useStoreSettings<CROConfig>("cro_config");
  const config = croConfig?.stock_urgency;

  const isEnabled = config?.enabled !== false;
  const threshold = config?.low_stock_threshold ?? 10;
  const showProgressBar = config?.show_progress_bar ?? true;
  const barColor = config?.bar_color || "var(--color-danger, #ef4444)";
  const template = config?.text_template || "Only {count} left in stock — order soon!";

  if (!isEnabled && !isLoading) {
    return null;
  }

  // Only display when stock is positive and below or equal to threshold
  if (currentStock <= 0 || currentStock > threshold) {
    return null;
  }

  const urgencyText = template.replace("{count}", currentStock.toString());

  // Calculate percentage fill for urgency bar
  const baseline = maxStockRef || Math.max(threshold * 1.5, 20);
  const percent = Math.min(100, Math.max(10, Math.round((currentStock / baseline) * 100)));

  return (
    <div
      className={cn(
        "rounded-xl border border-red-200/80 bg-red-50/70 p-3 text-red-900 shadow-2xs space-y-2",
        className
      )}
    >
      <div className="flex items-center gap-2 text-xs font-bold leading-tight">
        <Flame className="h-4 w-4 text-red-600 fill-red-500 animate-pulse shrink-0" />
        <span>{urgencyText}</span>
      </div>

      {showProgressBar && (
        <div className="h-1.5 w-full rounded-full bg-red-200/70 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500 ease-out"
            style={{
              width: `${percent}%`,
              backgroundColor: barColor,
            }}
          />
        </div>
      )}
    </div>
  );
};

export default StockUrgency;

