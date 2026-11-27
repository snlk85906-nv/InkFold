import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Download, PlusSquare, Share, X } from "lucide-react";
import { usePwa } from "@/context/PwaContext";

const SUPPRESSED_PATH_PREFIXES = [
  "/admin",
  "/checkout",
  "/login",
  "/register",
  "/verify-otp",
  "/forgot-password",
  "/reset-password",
];

/**
 * Dismissible PWA install prompt supporting both native Chromium install
 * (beforeinstallprompt) and iOS Safari "Add to Home Screen" guidance.
 */
export const PwaInstallBanner: React.FC = () => {
  const location = useLocation();
  const {
    isInstalled,
    canInstall,
    isIos,
    isInstallBannerDismissed,
    updateAvailable,
    promptInstall,
    dismissInstallBanner,
  } = usePwa();

  const [isVisibleAfterDelay, setIsVisibleAfterDelay] = useState(false);
  const [showIosSteps, setShowIosSteps] = useState(false);

  const isSuppressedRoute = SUPPRESSED_PATH_PREFIXES.some((prefix) =>
    location.pathname.startsWith(prefix)
  );

  // Delay appearance slightly so it never competes with initial paint / LCP
  useEffect(() => {
    if (isInstalled || !canInstall || isInstallBannerDismissed || isSuppressedRoute) {
      setIsVisibleAfterDelay(false);
      return;
    }

    const timer = window.setTimeout(() => {
      setIsVisibleAfterDelay(true);
    }, 3000);

    return () => window.clearTimeout(timer);
  }, [isInstalled, canInstall, isInstallBannerDismissed, isSuppressedRoute]);

  // Avoid stacking two floating prompts if an update prompt is already visible
  if (!isVisibleAfterDelay || updateAvailable) return null;

  const handleInstallClick = async () => {
    const outcome = await promptInstall();
    if (outcome === "ios-instructions") {
      setShowIosSteps((prev) => !prev);
    }
  };

  return (
    <aside
      aria-label="Install Inkfold app"
      className="fixed bottom-16 left-3 right-3 sm:left-auto sm:right-5 lg:bottom-5 sm:w-[360px] z-[65] rounded-[var(--radius-card,16px)] border border-[var(--color-border,#E8E6DD)] bg-white p-3.5 shadow-[var(--shadow-lift)] animate-slide-in"
    >
      <div className="flex items-center gap-3">
        <img
          src="/icons/icon-192.svg"
          alt="Inkfold app icon"
          width={44}
          height={44}
          className="h-11 w-11 shrink-0 rounded-xl border border-[var(--color-border,#E8E6DD)]"
        />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-[var(--color-text,#1B1B33)] leading-tight">
            Get the Inkfold App
          </p>
          <p className="mt-0.5 text-xs text-[var(--color-text-secondary,#5C5C75)] truncate">
            Faster browsing &amp; offline catalog access
          </p>
        </div>
        <button
          type="button"
          onClick={dismissInstallBanner}
          aria-label="Dismiss install prompt"
          className="rounded-md p-1.5 text-[var(--color-text-secondary,#5C5C75)] hover:bg-[var(--color-surface-muted,#F3F2EC)] transition cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {showIosSteps && isIos ? (
        <div className="mt-3 rounded-xl bg-[var(--color-paper,#FAF9F5)] border border-[var(--color-border,#E8E6DD)] p-3 text-xs text-[var(--color-text,#1B1B33)] space-y-2">
          <p className="font-semibold">Install on iPhone / iPad:</p>
          <ol className="space-y-1.5 text-[var(--color-text-secondary,#5C5C75)]">
            <li className="flex items-center gap-1.5">
              <span>1. Tap the</span>
              <Share className="inline h-3.5 w-3.5 text-[var(--color-primary,#4F46E5)]" aria-hidden="true" />
              <span className="font-medium text-[var(--color-text,#1B1B33)]">Share</span>
              <span>button in Safari.</span>
            </li>
            <li className="flex items-center gap-1.5">
              <span>2. Choose</span>
              <PlusSquare className="inline h-3.5 w-3.5 text-[var(--color-primary,#4F46E5)]" aria-hidden="true" />
              <span className="font-medium text-[var(--color-text,#1B1B33)]">Add to Home Screen</span>.
            </li>
          </ol>
        </div>
      ) : null}

      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={handleInstallClick}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-[var(--radius-button,10px)] bg-[var(--color-primary,#4F46E5)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--color-primary-hover,#4338CA)] transition cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          {isIos ? (showIosSteps ? "Hide steps" : "How to install") : "Install App"}
        </button>
        <button
          type="button"
          onClick={dismissInstallBanner}
          className="rounded-[var(--radius-button,10px)] border border-[var(--color-border,#E8E6DD)] px-3 py-2 text-xs font-medium text-[var(--color-text-secondary,#5C5C75)] hover:bg-[var(--color-surface-muted,#F3F2EC)] transition cursor-pointer"
        >
          Not now
        </button>
      </div>
    </aside>
  );
};
