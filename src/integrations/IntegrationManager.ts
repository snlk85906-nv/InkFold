import type { IntegrationsSettings } from "@/types/integration";

/**
 * Base interface that every third-party integration plugin must implement.
 * PRD Section 12.2.
 */
export interface Integration {
  /** Unique identifier for the integration plugin (e.g. 'google_analytics', 'meta_pixel', 'razorpay') */
  name: string;
  /** Returns whether this integration is enabled in current store settings */
  isEnabled(): boolean;
  /** Initializes scripts, SDKs, or network listeners */
  initialize(settings?: IntegrationsSettings): Promise<void> | void;
  /** Cleans up DOM scripts, event listeners, or memory handles */
  cleanup(): void;
}

/**
 * Standardized tracking product item model.
 */
export interface TrackingProductData {
  id?: string;
  sku?: string | null;
  name?: string;
  productName?: string;
  price?: number;
  unitPrice?: number;
  base_price?: number;
  compare_at_price?: number | null;
  quantity?: number;
  category?: string | null;
  category_name?: string | null;
  variant?: string | null;
  variantName?: string | null;
  bundleName?: string | null;
  [key: string]: any;
}

/**
 * Standardized tracking cart data model.
 */
export interface TrackingCartData {
  items: TrackingProductData[];
  total: number;
  subtotal?: number;
  discount?: number;
  shipping?: number;
  tax?: number;
  itemCount?: number;
  coupon_code?: string | null;
  [key: string]: any;
}

/**
 * Standardized tracking order confirmation data model.
 */
export interface TrackingOrderData {
  order_number?: string;
  id?: string;
  total: number;
  subtotal?: number;
  discount_amount?: number;
  discount?: number;
  shipping_amount?: number;
  shipping?: number;
  tax_amount?: number;
  tax?: number;
  currency?: string;
  coupon_code?: string | null;
  payment_method?: string;
  items: Array<{
    sku?: string | null;
    product_id?: string | null;
    id?: string;
    product_name?: string;
    name?: string;
    unit_price?: number;
    price?: number;
    quantity: number;
    category?: string | null;
    variant_name?: string | null;
    bundle_name?: string | null;
    [key: string]: any;
  }>;
  [key: string]: any;
}

/**
 * Specialized interface for Analytics & Ad Conversion Tracking plugins (GA4, Meta Pixel).
 * PRD Section 12.2.
 */
export interface TrackingIntegration extends Integration {
  /** Track SPA page view navigation */
  trackPageView(path: string, title?: string): void;
  /** Track custom generic event */
  trackEvent(eventName: string, params?: Record<string, any>): void;
  /** Track product added to cart */
  trackAddToCart(product: TrackingProductData, quantity: number): void;
  /** Track checkout initiation */
  trackBeginCheckout(cart: TrackingCartData): void;
  /** Track successful completed purchase */
  trackPurchase(order: TrackingOrderData): void;
}

/**
 * Central Integration Manager Singleton orchestrating all third-party integrations.
 * PRD Section 12.2.
 */
export class IntegrationManager {
  private integrations: Map<string, Integration> = new Map();
  private isInitialized = false;

  /**
   * Register a new integration provider.
   */
  register(integration: Integration): void {
    this.integrations.set(integration.name, integration);
  }

  /**
   * Retrieve a registered integration by name.
   */
  getIntegration<T extends Integration = Integration>(name: string): T | undefined {
    return this.integrations.get(name) as T | undefined;
  }

  /**
   * Return array of all registered integrations.
   */
  getIntegrations(): Integration[] {
    return Array.from(this.integrations.values());
  }

  /**
   * Filter and return all active tracking-compatible integrations that are currently enabled.
   */
  getTrackingIntegrations(): TrackingIntegration[] {
    return this.getIntegrations().filter(
      (integration): integration is TrackingIntegration =>
        integration.isEnabled() &&
        typeof (integration as any).trackPageView === "function"
    );
  }

  /**
   * Initialize all registered integrations against store settings.
   */
  async initializeAll(settings?: IntegrationsSettings): Promise<void> {
    const promises: Promise<void>[] = [];

    for (const [, integration] of this.integrations) {
      try {
        if (integration.isEnabled()) {
          const res = integration.initialize(settings);
          if (res instanceof Promise) {
            promises.push(res);
          }
        } else {
          integration.cleanup();
        }
      } catch (err) {
        console.warn(`[IntegrationManager] Error initializing ${integration.name}:`, err);
      }
    }

    if (promises.length > 0) {
      await Promise.allSettled(promises);
    }
    this.isInitialized = true;
  }

  /**
   * Cleanup all registered integrations.
   */
  cleanupAll(): void {
    for (const [, integration] of this.integrations) {
      try {
        integration.cleanup();
      } catch (err) {
        console.warn(`[IntegrationManager] Error cleaning up ${integration.name}:`, err);
      }
    }
    this.isInitialized = false;
  }

  /**
   * Aggregate Page View tracking across all active tracking integrations.
   */
  trackPageView(path: string, title?: string): void {
    this.getTrackingIntegrations().forEach((integration) => {
      try {
        integration.trackPageView(path, title);
      } catch (err) {
        console.warn(`[IntegrationManager] trackPageView failed on ${integration.name}:`, err);
      }
    });
  }

  /**
   * Aggregate custom event tracking across all active tracking integrations.
   */
  trackEvent(eventName: string, params: Record<string, any> = {}): void {
    this.getTrackingIntegrations().forEach((integration) => {
      try {
        integration.trackEvent(eventName, params);
      } catch (err) {
        console.warn(`[IntegrationManager] trackEvent (${eventName}) failed on ${integration.name}:`, err);
      }
    });
  }

  /**
   * Aggregate Add-to-Cart event tracking.
   */
  trackAddToCart(product: TrackingProductData, quantity: number = 1): void {
    this.getTrackingIntegrations().forEach((integration) => {
      try {
        integration.trackAddToCart(product, quantity);
      } catch (err) {
        console.warn(`[IntegrationManager] trackAddToCart failed on ${integration.name}:`, err);
      }
    });
  }

  /**
   * Aggregate Begin-Checkout event tracking.
   */
  trackBeginCheckout(cart: TrackingCartData): void {
    this.getTrackingIntegrations().forEach((integration) => {
      try {
        integration.trackBeginCheckout(cart);
      } catch (err) {
        console.warn(`[IntegrationManager] trackBeginCheckout failed on ${integration.name}:`, err);
      }
    });
  }

  /**
   * Aggregate Purchase event tracking.
   */
  trackPurchase(order: TrackingOrderData): void {
    this.getTrackingIntegrations().forEach((integration) => {
      try {
        integration.trackPurchase(order);
      } catch (err) {
        console.warn(`[IntegrationManager] trackPurchase failed on ${integration.name}:`, err);
      }
    });
  }
}

/**
 * Global singleton instance for easy import and usage across the app.
 */
export const integrationManager = new IntegrationManager();
