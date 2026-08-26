/**
 * Cervical Pro - Analytics & Event Tracking Utility
 * Provides standardized event dispatching for GA4, Meta Pixel, and custom app telemetry.
 */

export interface SearchEventPayload {
  searchTerm: string;
  resultsCount: number;
  timestamp: string;
}

/**
 * Tracks a user search query event.
 */
export function trackSearch(query: string, resultsCount: number): void {
  const trimmed = query.trim();
  if (!trimmed) return;

  const payload: SearchEventPayload = {
    searchTerm: trimmed,
    resultsCount,
    timestamp: new Date().toISOString(),
  };

  // 1. Dispatch custom DOM event for localized components/plugins
  if (typeof window !== "undefined") {
    try {
      const event = new CustomEvent("cervicalpro:search", { detail: payload });
      window.dispatchEvent(event);

      // 2. Google Analytics 4 (dataLayer) integration placeholder
      const win = window as unknown as { dataLayer?: Array<Record<string, unknown>> };
      if (Array.isArray(win.dataLayer)) {
        win.dataLayer.push({
          event: "search",
          search_term: trimmed,
          results_count: resultsCount,
        });
      }

      // 3. Optional debug log in development
      if (import.meta.env.DEV) {
        console.debug(`[Analytics] Tracked Search: "${trimmed}" (${resultsCount} results)`);
      }
    } catch (err) {
      console.warn("[Analytics] Failed to dispatch search tracking event:", err);
    }
  }
}

/**
 * Tracks a product click from search or catalog.
 */
export function trackProductClick(productId: string, productName: string, position?: number): void {
  if (typeof window !== "undefined") {
    try {
      const win = window as unknown as { dataLayer?: Array<Record<string, unknown>> };
      if (Array.isArray(win.dataLayer)) {
        win.dataLayer.push({
          event: "select_item",
          item_id: productId,
          item_name: productName,
          index: position,
        });
      }
    } catch {
      // ignore
    }
  }
}
