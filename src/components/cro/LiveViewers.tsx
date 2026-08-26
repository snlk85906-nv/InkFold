import React, { useState, useEffect } from "react";
import { Eye } from "lucide-react";
import { cn } from "@/lib/utils";
import { CRO_CONFIG } from "@/config/constants";

export interface LiveViewersProps {
  min?: number;
  max?: number;
  className?: string;
}

export const LiveViewers: React.FC<LiveViewersProps> = ({
  min = CRO_CONFIG.LIVE_VIEWER_MIN || 16,
  max = CRO_CONFIG.LIVE_VIEWER_MAX || 44,
  className,
}) => {
  const [viewers, setViewers] = useState<number>(() => {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  });

  useEffect(() => {
    // Fluctuate viewers slightly every 12 to 24 seconds
    const interval = setInterval(() => {
      setViewers((prev) => {
        const delta = Math.floor(Math.random() * 5) - 2; // -2 to +2
        const next = prev + delta;
        return Math.min(Math.max(next, min), max);
      });
    }, 15000);

    return () => clearInterval(interval);
  }, [min, max]);

  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 rounded-full bg-slate-900/5 px-3 py-1.5 text-xs font-semibold text-slate-700 select-none border border-slate-200/60 shadow-2xs",
        className
      )}
    >
      <span className="relative flex h-2.5 w-2.5 items-center justify-center">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
        <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-600" />
      </span>
      <span>
        <strong className="font-extrabold text-slate-900">{viewers}</strong> people viewing this right now
      </span>
    </div>
  );
};

export default LiveViewers;
