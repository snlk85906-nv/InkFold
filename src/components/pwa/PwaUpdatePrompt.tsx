import React from "react";
import { RefreshCw, Sparkles, X } from "lucide-react";
import { usePwa } from "@/context/PwaContext";

/**
 * Non-blocking floating card notifying the user when a new Service Worker
 * version is ready to activate.
 */
export const PwaUpdatePrompt: React.FC = () => {
  const { updateAvailable, isApplyingUpdate, applyUpdate, dismissUpdate } = usePwa();

  if (!updateAvailable) return null;

  return (
    <div
      role="dialog"
      aria-label="App update available"
      className="fixed bottom-16 right-3 left-3 sm:left-auto sm:right-5 lg:bottom-5 sm:w-96 z-[70] rounded-[var(--radius-card,16px)] border border-[var(--color-border,#E8E6DD)] bg-white p-4 shadow-[var(--shadow-lift)] animate-slide-in"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary-light,#EEF2FF)] text-[var(--color-primary,#4F46E5)]">
          <Sparkles className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-bold text-[var(--color-text,#1B1B33)] font-heading">
              Update ready
            </h3>
            <button
              type="button"
              onClick={dismissUpdate}
              aria-label="Dismiss update notification"
              className="rounded-md p-1 text-[var(--color-text-secondary,#5C5C75)] hover:bg-[var(--color-surface-muted,#F3F2EC)] transition cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <p className="mt-0.5 text-xs text-[var(--color-text-secondary,#5C5C75)] leading-relaxed">
            A newer version of Inkfold is available with the latest improvements.
          </p>
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              disabled={isApplyingUpdate}
              onClick={applyUpdate}
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-button,10px)] bg-[var(--color-primary,#4F46E5)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--color-primary-hover,#4338CA)] transition cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isApplyingUpdate ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              {isApplyingUpdate ? "Updating…" : "Update now"}
            </button>
            <button
              type="button"
              onClick={dismissUpdate}
              className="rounded-[var(--radius-button,10px)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-secondary,#5C5C75)] hover:bg-[var(--color-surface-muted,#F3F2EC)] transition cursor-pointer"
            >
              Later
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
