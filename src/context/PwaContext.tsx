import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import {
  clearSwCaches,
  isIosSafari,
  isStandaloneMode,
  registerServiceWorker,
  type BeforeInstallPromptEvent,
} from "@/lib/pwa";

const INSTALL_DISMISS_STORAGE_KEY = "inkfold_pwa_install_dismissed_at";
const INSTALL_DISMISS_COOLDOWN_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export type InstallPromptOutcome =
  | "accepted"
  | "dismissed"
  | "ios-instructions"
  | "unavailable";

export interface PwaContextValue {
  isOnline: boolean;
  isInstalled: boolean;
  canInstall: boolean;
  isIos: boolean;
  isInstallBannerDismissed: boolean;
  updateAvailable: boolean;
  isApplyingUpdate: boolean;
  promptInstall: () => Promise<InstallPromptOutcome>;
  dismissInstallBanner: () => void;
  applyUpdate: () => void;
  dismissUpdate: () => void;
  clearOfflineCache: () => Promise<void>;
}

const PwaContext = createContext<PwaContextValue | null>(null);

function isDismissCooldownActive(): boolean {
  if (typeof window === "undefined" || !window.localStorage) return false;
  try {
    const raw = window.localStorage.getItem(INSTALL_DISMISS_STORAGE_KEY);
    if (!raw) return false;
    const timestamp = Number(raw);
    if (!Number.isFinite(timestamp)) return false;
    return Date.now() - timestamp < INSTALL_DISMISS_COOLDOWN_MS;
  } catch {
    return false;
  }
}

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(() => isStandaloneMode());
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstallBannerDismissed, setIsInstallBannerDismissed] =
    useState<boolean>(() => isDismissCooldownActive());
  const [waitingRegistration, setWaitingRegistration] =
    useState<ServiceWorkerRegistration | null>(null);
  const [updateDismissed, setUpdateDismissed] = useState(false);
  const [isApplyingUpdate, setIsApplyingUpdate] = useState(false);

  const wasOfflineRef = useRef(false);
  const isIos = useMemo(() => isIosSafari(), []);

  // Track online / offline transitions
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      if (wasOfflineRef.current) {
        wasOfflineRef.current = false;
        toast.success("Back online", {
          description: "Your internet connection has been restored.",
          duration: 3000,
        });
      }
    };

    const handleOffline = () => {
      wasOfflineRef.current = true;
      setIsOnline(false);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Capture Chromium beforeinstallprompt & appinstalled events
  useEffect(() => {
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      toast.success("Inkfold installed", {
        description: "You can now launch Inkfold right from your home screen.",
      });
    };

    const displayModeQuery = window.matchMedia("(display-mode: standalone)");
    const handleDisplayModeChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setIsInstalled(true);
        setDeferredPrompt(null);
      }
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    displayModeQuery.addEventListener("change", handleDisplayModeChange);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
      displayModeQuery.removeEventListener("change", handleDisplayModeChange);
    };
  }, []);

  // Register Service Worker & handle updates
  useEffect(() => {
    let reloading = false;
    const handleControllerChange = () => {
      if (reloading) return;
      reloading = true;
      window.location.reload();
    };

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.addEventListener(
        "controllerchange",
        handleControllerChange
      );
    }

    const cleanup = registerServiceWorker({
      onUpdateAvailable: (registration) => {
        setWaitingRegistration(registration);
        setUpdateDismissed(false);
      },
    });

    return () => {
      cleanup();
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.removeEventListener(
          "controllerchange",
          handleControllerChange
        );
      }
    };
  }, []);

  const dismissInstallBanner = useCallback(() => {
    setIsInstallBannerDismissed(true);
    try {
      window.localStorage.setItem(
        INSTALL_DISMISS_STORAGE_KEY,
        String(Date.now())
      );
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const promptInstall = useCallback(async (): Promise<InstallPromptOutcome> => {
    if (isInstalled) return "unavailable";

    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        setDeferredPrompt(null);
        if (choice.outcome === "dismissed") {
          dismissInstallBanner();
        }
        return choice.outcome;
      } catch {
        return "unavailable";
      }
    }

    if (isIos) {
      return "ios-instructions";
    }

    return "unavailable";
  }, [deferredPrompt, dismissInstallBanner, isInstalled, isIos]);

  const applyUpdate = useCallback(() => {
    const waiting = waitingRegistration?.waiting;
    if (!waiting) {
      window.location.reload();
      return;
    }

    setIsApplyingUpdate(true);
    waiting.postMessage({ type: "SKIP_WAITING" });
  }, [waitingRegistration]);

  const dismissUpdate = useCallback(() => {
    setUpdateDismissed(true);
  }, []);

  const clearOfflineCache = useCallback(async () => {
    await clearSwCaches();
  }, []);

  const canInstall = !isInstalled && (Boolean(deferredPrompt) || isIos);
  const updateAvailable = Boolean(waitingRegistration?.waiting) && !updateDismissed;

  const value = useMemo<PwaContextValue>(
    () => ({
      isOnline,
      isInstalled,
      canInstall,
      isIos,
      isInstallBannerDismissed,
      updateAvailable,
      isApplyingUpdate,
      promptInstall,
      dismissInstallBanner,
      applyUpdate,
      dismissUpdate,
      clearOfflineCache,
    }),
    [
      isOnline,
      isInstalled,
      canInstall,
      isIos,
      isInstallBannerDismissed,
      updateAvailable,
      isApplyingUpdate,
      promptInstall,
      dismissInstallBanner,
      applyUpdate,
      dismissUpdate,
      clearOfflineCache,
    ]
  );

  return <PwaContext.Provider value={value}>{children}</PwaContext.Provider>;
}

export function usePwa(): PwaContextValue {
  const ctx = useContext(PwaContext);
  if (!ctx) {
    throw new Error("usePwa must be used within a PwaProvider");
  }
  return ctx;
}
