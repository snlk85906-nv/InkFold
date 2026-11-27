import React from "react";
import { RefreshCw, WifiOff } from "lucide-react";
import { usePwa } from "@/context/PwaContext";

/**
 * Slim top status banner shown only when the user loses network connectivity.
 */
export const OfflineStatusBanner: React.FC = () => {
  const { isOnline } = usePwa();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="sticky top-0 z-[75] w-full border-b border-amber-300/70 bg-amber-50 px-3 py-2 text-amber-950 shadow-xs"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 text-xs sm:text-sm">
        <div className="flex items-center gap-2 min-w-0">
          <WifiOff className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <p className="truncate font-medium">
            You’re offline — browsing cached catalog. Checkout requires an internet connection.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100 transition cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Retry
        </button>
      </div>
    </div>
  );
};
