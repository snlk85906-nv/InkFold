import React, { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { useCROSettings } from "@/hooks/useCROSettings";

export interface LiveViewersProps {
  min?: number;
  max?: number;
  className?: string;
  text?: string;
}

export const LiveViewers: React.FC<LiveViewersProps> = ({
  min: propMin,
  max: propMax,
  className,
  text = "people viewing this right now",
}) => {
  const { cro, isLoading } = useCROSettings();

  const min = propMin ?? cro.liveViewersMin ?? 14;
  const max = propMax ?? cro.liveViewersMax ?? 38;

  // Target viewer count and animated display viewer count
  const [targetViewers, setTargetViewers] = useState<number>(() => {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  });
  const [displayViewers, setDisplayViewers] = useState<number>(targetViewers);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const animationFrameRef = useRef<number | null>(null);

  // Update target when min/max changes
  useEffect(() => {
    setTargetViewers((prev) => Math.min(Math.max(prev, min), max));
  }, [min, max]);

  // Periodic fluctuation
  useEffect(() => {
    if (!cro.liveViewersEnabled && !isLoading) return;

    const interval = setInterval(() => {
      setTargetViewers((prev) => {
        const delta = Math.floor(Math.random() * 5) - 2; // -2 to +2
        const next = prev + delta;
        return Math.min(Math.max(next, min), max);
      });
    }, 14000 + Math.random() * 6000); // 14-20 seconds

    return () => clearInterval(interval);
  }, [min, max, cro.liveViewersEnabled, isLoading]);

  // Smooth number interpolation animation between values
  useEffect(() => {
    if (displayViewers === targetViewers) return;

    setIsTransitioning(true);
    const startValue = displayViewers;
    const endValue = targetViewers;
    const startTime = performance.now();
    const duration = 600; // 600ms smooth transition

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const easedProgress = 1 - Math.pow(1 - progress, 3);
      const currentVal = Math.round(
        startValue + (endValue - startValue) * easedProgress
      );

      setDisplayViewers(currentVal);

      if (progress < 1) {
        animationFrameRef.current = requestAnimationFrame(animate);
      } else {
        setDisplayViewers(endValue);
        setIsTransitioning(false);
      }
    };

    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [targetViewers]);

  // Respect admin disable toggle
  if (!cro.liveViewersEnabled && !isLoading) {
    return null;
  }

  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 rounded-full bg-slate-900/5 px-3 py-1.5 text-xs font-semibold text-slate-700 select-none border border-slate-200/60 shadow-2xs transition-colors duration-300",
        className
      )}
    >
      <span className="relative flex h-2.5 w-2.5 items-center justify-center shrink-0">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
        <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-600" />
      </span>
      <span className="tabular-nums flex items-center gap-1">
        <strong
          className={cn(
            "font-extrabold text-slate-900 transition-transform duration-200 inline-block",
            isTransitioning && "scale-110 text-emerald-700"
          )}
        >
          {displayViewers}
        </strong>
        <span>{text}</span>
      </span>
    </div>
  );
};

export default LiveViewers;
