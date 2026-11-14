import React, { useState, useEffect } from "react";
import { Eye } from "lucide-react";
import { cn } from "@/lib/utils";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import type { CROConfig } from "@/types/storeSettings";

export interface LiveViewersProps {
  min?: number;
  max?: number;
  intervalMs?: number;
  text?: string;
  className?: string;
}

export const LiveViewers: React.FC<LiveViewersProps> = ({
  min: propMin,
  max: propMax,
  intervalMs: propIntervalMs,
  text: propText,
  className,
}) => {
  const { data: croConfig, isLoading } = useStoreSettings<CROConfig>("cro_config");
  const config = croConfig?.live_viewers;

  const isEnabled = config?.enabled !== false;
  const min = propMin ?? config?.min_count ?? 12;
  const max = propMax ?? config?.max_count ?? 48;
  const intervalMs = propIntervalMs ?? config?.update_interval_ms ?? 5000;
  const template =
    propText ||
    config?.text_template ||
    "{count} people viewing this right now";

  // Initial random count
  const [count, setCount] = useState<number>(() => {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  });

  // Keep within bounds when min or max changes
  useEffect(() => {
    setCount((prev) => Math.min(Math.max(prev, min), max));
  }, [min, max]);

  // Periodic random adjustment
  useEffect(() => {
    if (!isEnabled || isLoading) return;

    const interval = setInterval(() => {
      setCount((prev) => {
        // Step -2 to +2
        const delta = Math.floor(Math.random() * 5) - 2;
        const next = prev + delta;
        return Math.min(Math.max(next, min), max);
      });
    }, intervalMs);

    return () => clearInterval(interval);
  }, [isEnabled, isLoading, intervalMs, min, max]);

  if (!isEnabled && !isLoading) {
    return null;
  }

  const displayText = template.replace("{count}", count.toString());

  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-slate-50/90 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs select-none transition-colors",
        className
      )}
    >
      <div className="relative flex items-center justify-center">
        <Eye className="h-4 w-4 text-emerald-600" />
        <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
        </span>
      </div>
      <span className="leading-none">{displayText}</span>
    </div>
  );
};

export default LiveViewers;

