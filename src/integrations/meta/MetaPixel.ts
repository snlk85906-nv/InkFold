import type {
  TrackingIntegration,
  TrackingProductData,
  TrackingCartData,
  TrackingOrderData,
} from "../IntegrationManager";
import type { IntegrationsConfig } from "@/types/storeSettings";
import type { IntegrationsSettings } from "@/types/integration";

export interface MetaPixelConfig {
  enabled: boolean;
  pixel_id: string; // e.g. "123456789012345"
  track_page_views?: boolean;
  ecommerce_tracking?: boolean;
}

declare global {
  interface Window {
    fbq?: (...args: any[]) => void;
    _fbq?: (...args: any[]) => void;
  }
}

/**
 * Meta (Facebook) Pixel Conversion Tracking Integration.
 * PRD Section 11.1, 11.2 & 12.5.
 */
export class MetaPixelIntegration implements TrackingIntegration {
  name = "meta_pixel";
  private config: MetaPixelConfig = {
    enabled: false,
    pixel_id: "",
    track_page_views: true,
    ecommerce_tracking: true,
  };
  private scriptElement: HTMLScriptElement | null = null;
  private isScriptLoaded = false;

  constructor(initialConfig?: MetaPixelConfig) {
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
  updateConfig(config: Partial<MetaPixelConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Determine if Meta Pixel is active and has a valid Pixel ID.
   */
  isEnabled(): boolean {
    const effectiveId = this.getPixelId();
    return Boolean(this.config.enabled && effectiveId);
  }

  /**
   * Get active Pixel ID (from settings or env).
   */
  getPixelId(): string {
    const envId =
      typeof import.meta !== "undefined" && import.meta.env
        ? import.meta.env.VITE_FACEBOOK_PIXEL_ID || ""
        : "";
    return (this.config.pixel_id || envId).trim();
  }

  /**
   * Dynamically inject Meta Pixel base code into document head.
   */
  async initialize(settings?: IntegrationsConfig | IntegrationsSettings | any): Promise<void> {
    if (settings?.meta_pixel) {
      this.config = { ...this.config, ...settings.meta_pixel };
    }

    const pixelId = this.getPixelId();

    if (!this.config.enabled || !pixelId) {
      this.cleanup();
      return;
    }

    // Check if script already injected with the same Pixel ID
    const existingScript = document.getElementById("meta-pixel-script") as HTMLScriptElement;
    if (existingScript && this.isScriptLoaded) {
      return;
    }

    // Clean up any previous script if Pixel ID changed
    this.cleanup();

    try {
      // 1. Setup fbq queue stub
      if (!window.fbq) {
        const n: any = function () {
          n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
        };
        if (!window._fbq) window._fbq = n;
        n.push = n;
        n.loaded = true;
        n.version = "2.0";
        n.queue = [];
        window.fbq = n;
      }

      // 2. Inject fbevents.js script
      const script = document.createElement("script");
      script.id = "meta-pixel-script";
      script.src = "https://connect.facebook.net/en_US/fbevents.js";
      script.async = true;
      document.head.appendChild(script);
      this.scriptElement = script;

      // 3. Initialize Pixel with ID
      window.fbq?.("init", pixelId);

      this.isScriptLoaded = true;
    } catch (err) {
      console.warn("[MetaPixel] Failed to initialize Meta Pixel SDK:", err);
    }
  }

  /**
   * Send PageView event on route navigation.
   */
  trackPageView(): void {
    if (!this.isEnabled() || this.config.track_page_views === false || !window.fbq) return;
    try {
      window.fbq("track", "PageView");
    } catch (err) {
      console.warn("[MetaPixel] trackPageView error:", err);
    }
  }

  /**
   * Send custom generic event.
   */
  trackEvent(eventName: string, params: Record<string, any> = {}): void {
    if (!this.isEnabled() || !window.fbq) return;
    try {
      window.fbq("trackCustom", eventName, params);
    } catch (err) {
      console.warn(`[MetaPixel] trackEvent (${eventName}) error:`, err);
    }
  }

  /**
   * Send AddToCart event if ecommerce_tracking is not disabled.
   */
  trackAddToCart(product: TrackingProductData, quantity: number = 1): void {
    if (!this.isEnabled() || this.config.ecommerce_tracking === false || !window.fbq) return;
    try {
      const price = Number(product.price ?? product.unitPrice ?? product.base_price ?? 0);
      const sku = product.sku || product.id || "SKU-DEFAULT";
      const name = product.name || product.productName || "Product";

      window.fbq("track", "AddToCart", {
        content_ids: [sku],
        content_name: name,
        content_type: "product",
        value: price * quantity,
        currency: "INR",
      });
    } catch (err) {
      console.warn("[MetaPixel] trackAddToCart error:", err);
    }
  }

  /**
   * Send InitiateCheckout event if ecommerce_tracking is not disabled.
   */
  trackBeginCheckout(cart: TrackingCartData): void {
    if (!this.isEnabled() || this.config.ecommerce_tracking === false || !window.fbq) return;
    try {
      const total = Number(cart.total ?? cart.subtotal ?? 0);
      const contentIds = (cart.items || []).map(
        (item) => item.sku || item.productId || item.id || "SKU-DEFAULT"
      );

      window.fbq("track", "InitiateCheckout", {
        content_ids: contentIds,
        num_items: cart.itemCount || cart.items?.length || 1,
        value: total,
        currency: "INR",
      });
    } catch (err) {
      console.warn("[MetaPixel] trackBeginCheckout error:", err);
    }
  }

  /**
   * Send Purchase event with transaction details if ecommerce_tracking is not disabled.
   */
  trackPurchase(order: TrackingOrderData): void {
    if (!this.isEnabled() || this.config.ecommerce_tracking === false || !window.fbq) return;
    try {
      const total = Number(order.total || 0);
      const contentIds = (order.items || []).map(
        (item) => item.sku || item.product_id || item.id || "SKU-DEFAULT"
      );

      window.fbq("track", "Purchase", {
        content_ids: contentIds,
        content_type: "product",
        value: total,
        currency: order.currency || "INR",
        num_items: order.items?.length || 1,
      });
    } catch (err) {
      console.warn("[MetaPixel] trackPurchase error:", err);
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
    const existing = document.getElementById("meta-pixel-script");
    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
    }
    this.isScriptLoaded = false;
  }
}

export const metaPixel = new MetaPixelIntegration();
