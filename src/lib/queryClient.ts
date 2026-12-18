import {
  QueryClient,
  dehydrate,
  hydrate,
  type DehydratedState,
} from "@tanstack/react-query";

export const QUERY_CACHE_STORAGE_KEY = "cervicalpro_query_cache_v2";

/**
 * 24-hour maximum age for cached records in localStorage.
 */
const MAX_CACHE_AGE_MS = 1000 * 60 * 60 * 24;

interface PersistedPayload {
  timestamp: number;
  clientState: DehydratedState;
}

/**
 * Save dehydrated query client state into localStorage with debouncing.
 */
let debounceTimeout: NodeJS.Timeout | null = null;

export function savePersistedCache(client: QueryClient): void {
  if (typeof window === "undefined" || !window.localStorage) return;

  if (debounceTimeout) {
    clearTimeout(debounceTimeout);
  }

  debounceTimeout = setTimeout(() => {
    try {
      const dehydrated = dehydrate(client, {
        shouldDehydrateQuery: (query) => {
          // Only persist non-sensitive, successfully resolved public storefront queries
          const isSuccess = query.state.status === "success";
          const queryKey = query.queryKey;
          if (!Array.isArray(queryKey)) return isSuccess;
          const head = String(queryKey[0] || "");
          if (head === "auth-transient" || head === "admin") return false;
          if (
            head === "store-settings" &&
            (queryKey[1] === "integrations" || queryKey[1] === "email_templates")
          ) {
            return false;
          }
          return isSuccess;
        },
      });

      const payload: PersistedPayload = {
        timestamp: Date.now(),
        clientState: dehydrated,
      };

      localStorage.setItem(QUERY_CACHE_STORAGE_KEY, JSON.stringify(payload));
    } catch (err) {
      console.warn("[QueryClient] Failed to persist query cache to localStorage:", err);
    }
  }, 300);
}

/**
 * Synchronously load and hydrate cached state from localStorage before Frame 1 render.
 */
export function loadPersistedCache(client: QueryClient): boolean {
  if (typeof window === "undefined" || !window.localStorage) return false;

  try {
    const raw = localStorage.getItem(QUERY_CACHE_STORAGE_KEY);
    if (!raw) return false;

    const parsed: PersistedPayload = JSON.parse(raw);
    if (!parsed || !parsed.timestamp || !parsed.clientState) return false;

    // Check expiration
    if (Date.now() - parsed.timestamp > MAX_CACHE_AGE_MS) {
      localStorage.removeItem(QUERY_CACHE_STORAGE_KEY);
      return false;
    }

    hydrate(client, parsed.clientState);
    return true;
  } catch (err) {
    console.warn("[QueryClient] Failed to rehydrate query cache from localStorage:", err);
    try {
      localStorage.removeItem(QUERY_CACHE_STORAGE_KEY);
    } catch {
      // ignore
    }
    return false;
  }
}

/**
 * Clear persisted cache from localStorage (e.g. on user sign-out to prevent data leakage).
 */
export function clearPersistedQueryCache(): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    localStorage.removeItem(QUERY_CACHE_STORAGE_KEY);
  } catch (err) {
    console.warn("[QueryClient] Failed to clear persisted query cache:", err);
  }
}

/**
 * Global QueryClient instance with stale-while-revalidate defaults.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 2, // 2 minutes fresh data window
      gcTime: 1000 * 60 * 60 * 24, // 24 hours garbage collection retention
      retry: 1,
      refetchOnWindowFocus: false,
      refetchOnReconnect: "always",
    },
  },
});

// 1. Immediately hydrate synchronously before React mounts to achieve 0ms initial render
loadPersistedCache(queryClient);

// 2. Subscribe to query cache events to automatically persist successful background updates
queryClient.getQueryCache().subscribe((event) => {
  if (
    event.type === "updated" &&
    event.action.type === "success" &&
    event.query.state.status === "success"
  ) {
    savePersistedCache(queryClient);
  }
});

export default queryClient;
