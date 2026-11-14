import type {
  TrackingIntegration,
  TrackingProductData,
  TrackingCartData,
  TrackingOrderData,
} from "../IntegrationManager";
import type { IntegrationsConfig } from "@/types/storeSettings";
import type { GA4Config } from "@/types/integration";

declare global {
  interface Window {
    dataLayer?: any[];
    gtag?: (...args: any[]) => void;
  }
}

export interface GoogleAnalyticsConfig {
  enabled: boolean;
  measurement_id: string; // e.g. "G-XXXXXXXXXX"
  send_page_views?: boolean;
  ecommerce_tracking?: boolean;
  debug_mode?: boolean;
}

/**
 * Google Analytics 4 (GA4) Tracking Integration.
 * PRD Section 11.1, 11.2 & 12.3.
 */
export class GoogleAnalyticsIntegration implements TrackingIntegration {
  name = "google_analytics";
  private config: GoogleAnalyticsConfig = {
    enabled: false,
    measurement_id: "",
    send_page_views: true,
    ecommerce_tracking: true,
    debug_mode: false,
  };
  private scriptElement: HTMLScriptElement | null = null;
  private isScriptLoaded = false;

  constructor(initialConfig?: GoogleAnalyticsConfig | GA4Config) {
    if (initialConfig) {
      this.config = {
        ...this.config,
        ...initialConfig,
      };
    }
  }

  /**
   * Update internal configuration from store settings.
   */
  updateConfig(config: Partial<GoogleAnalyticsConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Determine if GA4 is active and has a valid Measurement ID.
   */
  isEnabled(): boolean {
    const effectiveId = this.getMeasurementId();
    return Boolean(this.config.enabled && effectiveId);
  }

  /**
   * Get active Measurement ID (from config or environment variable).
   */
  getMeasurementId(): string {
    const envId =
      typeof import.meta !== "undefined" && import.meta.env
        ? import.meta.env.VITE_GOOGLE_ANALYTICS_ID || ""
        : "";
    return (this.config.measurement_id || envId).trim();
  }

  /**
   * Dynamically inject Google Tag (gtag.js) script into document head.
   */
  async initialize(settings?: IntegrationsConfig | any): Promise<void> {
    if (settings?.google_analytics) {
      this.config = { ...this.config, ...settings.google_analytics };
    } else if (settings?.ga4) {
      this.config = { ...this.config, ...settings.ga4 };
    }

    const measurementId = this.getMeasurementId();

    if (!this.config.enabled || !measurementId) {
      this.cleanup();
      return;
    }

    // Check if script already injected with the same ID
    const existingScript = document.getElementById("ga4-gtag-script") as HTMLScriptElement;
    if (existingScript && this.isScriptLoaded && existingScript.src.includes(measurementId)) {
      return;
    }

    // Remove any previous tag if measurement ID changed
    this.cleanup();

    try {
      // 1. Inject gtag.js script dynamically
      const script = document.createElement("script");
      script.id = "ga4-gtag-script";
      script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
      script.async = true;
      document.head.appendChild(script);
      this.scriptElement = script;

      // 2. Initialize dataLayer and window.gtag
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () {
        window.dataLayer?.push(arguments);
      };

      // 3. Configure GA4 with debug_mode support
      window.gtag("js", new Date());
      window.gtag("config", measurementId, {
        send_page_view: false, // Explicit manual pageview tracking on route changes
        debug_mode: Boolean(this.config.debug_mode),
      });

      if (this.config.debug_mode) {
        console.log(`[GoogleAnalytics] Initialized with measurement_id: ${measurementId} (debug_mode: true)`);
      }

      this.isScriptLoaded = true;
    } catch (err) {
      console.warn("[GoogleAnalytics] Failed to initialize gtag.js:", err);
    }
  }

  /**
   * Send page_view event on route navigation if send_page_views is true.
   */
  trackPageView(path: string, title?: string): void {
    if (!this.isEnabled() || !this.config.send_page_views || !window.gtag) return;
    try {
      const payload: Record<string, any> = {
        page_path: path,
        page_title: title || document.title,
        page_location: typeof window !== "undefined" ? window.location.href : "",
        ...(this.config.debug_mode ? { debug_mode: true } : {}),
      };

      if (this.config.debug_mode) {
        console.log("[GoogleAnalytics Debug] page_view:", payload);
      }

      window.gtag("event", "page_view", payload);
    } catch (err) {
      console.warn("[GoogleAnalytics] trackPageView error:", err);
    }
  }

  /**
   * Send arbitrary custom event.
   */
  trackEvent(eventName: string, params: Record<string, any> = {}): void {
    if (!this.isEnabled() || !window.gtag) return;
    try {
      const payload = {
        ...params,
        ...(this.config.debug_mode ? { debug_mode: true } : {}),
      };

      if (this.config.debug_mode) {
        console.log(`[GoogleAnalytics Debug] event (${eventName}):`, payload);
      }

      window.gtag("event", eventName, payload);
    } catch (err) {
      console.warn(`[GoogleAnalytics] trackEvent (${eventName}) error:`, err);
    }
  }

  /**
   * Send add_to_cart event adhering to GA4 e-commerce schema if ecommerce_tracking is true.
   */
  trackAddToCart(product: TrackingProductData, quantity: number = 1): void {
    if (!this.isEnabled() || !this.config.ecommerce_tracking || !window.gtag) return;
    try {
      const price = Number(product.price ?? product.unitPrice ?? product.base_price ?? 0);
      const sku = product.sku || product.id || "SKU-DEFAULT";
      const name = product.name || product.productName || "Product";

      const payload: Record<string, any> = {
        currency: "INR",
        value: price * quantity,
        items: [
          {
            item_id: sku,
            item_name: name,
            price: price,
            quantity: quantity,
            item_category: product.category || product.category_name || undefined,
            item_variant:
              product.variant || product.variantName || product.bundleName || undefined,
          },
        ],
        ...(this.config.debug_mode ? { debug_mode: true } : {}),
      };

      if (this.config.debug_mode) {
        console.log("[GoogleAnalytics Debug] add_to_cart:", payload);
      }

      window.gtag("event", "add_to_cart", payload);
    } catch (err) {
      console.warn("[GoogleAnalytics] trackAddToCart error:", err);
    }
  }

  /**
   * Send begin_checkout event if ecommerce_tracking is true.
   */
  trackBeginCheckout(cart: TrackingCartData): void {
    if (!this.isEnabled() || !this.config.ecommerce_tracking || !window.gtag) return;
    try {
      const total = Number(cart.total ?? cart.subtotal ?? 0);
      const items = (cart.items || []).map((item) => ({
        item_id: item.sku || item.productId || item.id || "SKU-DEFAULT",
        item_name: item.name || item.productName || "Product",
        price: Number(item.price ?? item.unitPrice ?? 0),
        quantity: item.quantity || 1,
        item_category: item.category || undefined,
        item_variant: item.variant || item.variantName || item.bundleName || undefined,
      }));

      const payload: Record<string, any> = {
        currency: "INR",
        value: total,
        items,
        ...(this.config.debug_mode ? { debug_mode: true } : {}),
      };

      if (this.config.debug_mode) {
        console.log("[GoogleAnalytics Debug] begin_checkout:", payload);
      }

      window.gtag("event", "begin_checkout", payload);
    } catch (err) {
      console.warn("[GoogleAnalytics] trackBeginCheckout error:", err);
    }
  }

  /**
   * Send purchase event with complete transaction and item details if ecommerce_tracking is true.
   */
  trackPurchase(order: TrackingOrderData): void {
    if (!this.isEnabled() || !this.config.ecommerce_tracking || !window.gtag) return;
    try {
      const orderNumber = order.order_number || order.id || `ORD-${Date.now()}`;
      const total = Number(order.total || 0);
      const shipping = Number(order.shipping_amount ?? order.shipping ?? 0);
      const tax = Number(order.tax_amount ?? order.tax ?? 0);
      const currency = order.currency || "INR";

      const items = (order.items || []).map((item) => ({
        item_id: item.sku || item.product_id || item.id || "SKU-DEFAULT",
        item_name: item.product_name || item.name || "Product",
        price: Number(item.unit_price ?? item.price ?? 0),
        quantity: item.quantity || 1,
        item_variant: item.variant_name || item.bundle_name || undefined,
      }));

      const payload: Record<string, any> = {
        transaction_id: orderNumber,
        value: total,
        currency,
        shipping,
        tax,
        coupon: order.coupon_code || undefined,
        items,
        ...(this.config.debug_mode ? { debug_mode: true } : {}),
      };

      if (this.config.debug_mode) {
        console.log("[GoogleAnalytics Debug] purchase:", payload);
      }

      window.gtag("event", "purchase", payload);
    } catch (err) {
      console.warn("[GoogleAnalytics] trackPurchase error:", err);
    }
  }

  /**
   * Remove script tag from DOM on teardown or disabling.
   */
  cleanup(): void {
    if (this.scriptElement && this.scriptElement.parentNode) {
      this.scriptElement.parentNode.removeChild(this.scriptElement);
      this.scriptElement = null;
    }
    const existing = document.getElementById("ga4-gtag-script");
    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
    }
    this.isScriptLoaded = false;
    if (this.config.debug_mode) {
      console.log("[GoogleAnalytics] Cleaned up gtag.js script from DOM");
    }
  }
}

export const googleAnalytics = new GoogleAnalyticsIntegration();
