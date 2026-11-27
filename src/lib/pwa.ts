export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export interface SwStatus {
  version: string;
  caches: Record<string, number>;
}

export interface RegisterSwOptions {
  onUpdateAvailable?: (registration: ServiceWorkerRegistration) => void;
  onRegistered?: (registration: ServiceWorkerRegistration) => void;
  onError?: (error: unknown) => void;
}

const UPDATE_CHECK_INTERVAL_MS = 1000 * 60 * 60; // 1 hour

/**
 * Returns true when running as an installed standalone PWA.
 */
export function isStandaloneMode(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: minimal-ui)").matches ||
    nav.standalone === true
  );
}

/**
 * Detects iOS Safari (where beforeinstallprompt is unavailable and
 * users install via Share -> Add to Home Screen).
 */
export function isIosSafari(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  const isIosDevice = /iPad|iPhone|iPod/.test(ua);
  const isWebKit = /WebKit/.test(ua);
  const isOtherIosBrowser = /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  return isIosDevice && isWebKit && !isOtherIosBrowser;
}

/**
 * Registers the production service worker (/sw.js).
 * In development, unregisters any stale service workers so Vite HMR is unaffected.
 */
export function registerServiceWorker(options: RegisterSwOptions = {}): () => void {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return () => {};
  }

  const enableInDev = import.meta.env.VITE_ENABLE_PWA_DEV === "true";
  if (!import.meta.env.PROD && !enableInDev) {
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => Promise.all(regs.map((r) => r.unregister())))
      .catch(() => {});
    return () => {};
  }

  let intervalId: number | null = null;
  let cancelled = false;

  const handleVisibilityChange = () => {
    if (document.visibilityState === "visible") {
      navigator.serviceWorker.getRegistration("/").then((reg) => {
        reg?.update().catch(() => {});
      });
    }
  };

  const register = async () => {
    try {
      const registration = await navigator.serviceWorker.register("/sw.js", {
        scope: "/",
        updateViaCache: "none",
      });

      if (cancelled) return;
      options.onRegistered?.(registration);

      // An updated SW may already be waiting from a previous visit
      if (registration.waiting && navigator.serviceWorker.controller) {
        options.onUpdateAvailable?.(registration);
      }

      registration.addEventListener("updatefound", () => {
        const newWorker = registration.installing;
        if (!newWorker) return;

        newWorker.addEventListener("statechange", () => {
          if (
            newWorker.state === "installed" &&
            navigator.serviceWorker.controller
          ) {
            options.onUpdateAvailable?.(registration);
          }
        });
      });

      intervalId = window.setInterval(() => {
        registration.update().catch(() => {});
      }, UPDATE_CHECK_INTERVAL_MS);

      document.addEventListener("visibilitychange", handleVisibilityChange);
    } catch (error) {
      options.onError?.(error);
    }
  };

  if (document.readyState === "complete") {
    void register();
  } else {
    window.addEventListener("load", () => void register(), { once: true });
  }

  return () => {
    cancelled = true;
    if (intervalId !== null) {
      window.clearInterval(intervalId);
    }
    document.removeEventListener("visibilitychange", handleVisibilityChange);
  };
}

/**
 * Sends a message to the active or waiting service worker and awaits a reply.
 */
export function sendSwMessage<T = unknown>(
  message: { type: string; payload?: unknown },
  target?: ServiceWorker | null,
  timeoutMs = 3000
): Promise<T | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return Promise.resolve(null);
  }

  const worker = target ?? navigator.serviceWorker.controller;
  if (!worker) return Promise.resolve(null);

  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const timer = window.setTimeout(() => resolve(null), timeoutMs);

    channel.port1.onmessage = (event) => {
      window.clearTimeout(timer);
      resolve((event.data as T) ?? null);
    };

    try {
      worker.postMessage(message, [channel.port2]);
    } catch {
      window.clearTimeout(timer);
      resolve(null);
    }
  });
}

/**
 * Clears all Inkfold service worker caches.
 */
export async function clearSwCaches(): Promise<void> {
  if (typeof window === "undefined") return;

  await sendSwMessage({ type: "CLEAR_CACHES" });

  if ("caches" in window) {
    try {
      const keys = await window.caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith("inkfold-"))
          .map((key) => window.caches.delete(key))
      );
    } catch {
      // Ignore cache API errors in restricted contexts
    }
  }
}
