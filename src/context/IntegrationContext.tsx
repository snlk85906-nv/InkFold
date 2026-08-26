import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import { useLocation } from "react-router-dom";
import {
  integrationManager,
  type IntegrationManager,
  type TrackingProductData,
  type TrackingCartData,
  type TrackingOrderData,
} from "@/integrations";
import { useIntegrationsSettings } from "@/hooks/useStoreSettings";
import type { IntegrationsSettings } from "@/types/integration";

export interface IntegrationContextValue {
  manager: IntegrationManager;
  integrations: IntegrationsSettings;
  isLoading: boolean;
  trackPageView: (path?: string, title?: string) => void;
  trackEvent: (eventName: string, params?: Record<string, any>) => void;
  trackAddToCart: (product: TrackingProductData, quantity?: number) => void;
  trackBeginCheckout: (cart: TrackingCartData) => void;
  trackPurchase: (order: TrackingOrderData) => void;
}

const IntegrationContext = createContext<IntegrationContextValue | null>(null);

export interface IntegrationProviderProps {
  children: React.ReactNode;
}

export const IntegrationProvider: React.FC<IntegrationProviderProps> = ({ children }) => {
  const { integrations, isLoading } = useIntegrationsSettings();
  const location = useLocation();
  const lastTrackedPath = useRef<string>("");

  // 1. Initialize all registered integrations when settings load or update
  useEffect(() => {
    if (!isLoading && integrations) {
      integrationManager.initializeAll(integrations);
    }
  }, [integrations, isLoading]);

  // 2. Teardown integrations on unmount
  useEffect(() => {
    return () => {
      integrationManager.cleanupAll();
    };
  }, []);

  // 3. Listen to route changes and track page views
  useEffect(() => {
    const fullPath = location.pathname + location.search;

    // Prevent duplicate pageview hits for exact same path & query string in succession
    if (lastTrackedPath.current === fullPath) {
      return;
    }
    lastTrackedPath.current = fullPath;

    // Small timeout to allow document.title / react-helmet-async to render updated title
    const timer = window.setTimeout(() => {
      integrationManager.trackPageView(fullPath, document.title);
    }, 120);

    return () => window.clearTimeout(timer);
  }, [location.pathname, location.search]);

  // Context callback helpers
  const trackPageView = useCallback((path?: string, title?: string) => {
    const targetPath = path || window.location.pathname + window.location.search;
    integrationManager.trackPageView(targetPath, title || document.title);
  }, []);

  const trackEvent = useCallback((eventName: string, params?: Record<string, any>) => {
    integrationManager.trackEvent(eventName, params);
  }, []);

  const trackAddToCart = useCallback((product: TrackingProductData, quantity: number = 1) => {
    integrationManager.trackAddToCart(product, quantity);
  }, []);

  const trackBeginCheckout = useCallback((cart: TrackingCartData) => {
    integrationManager.trackBeginCheckout(cart);
  }, []);

  const trackPurchase = useCallback((order: TrackingOrderData) => {
    integrationManager.trackPurchase(order);
  }, []);

  const value = useMemo<IntegrationContextValue>(
    () => ({
      manager: integrationManager,
      integrations,
      isLoading,
      trackPageView,
      trackEvent,
      trackAddToCart,
      trackBeginCheckout,
      trackPurchase,
    }),
    [
      integrations,
      isLoading,
      trackPageView,
      trackEvent,
      trackAddToCart,
      trackBeginCheckout,
      trackPurchase,
    ]
  );

  return (
    <IntegrationContext.Provider value={value}>
      {children}
    </IntegrationContext.Provider>
  );
};

/**
 * Hook to access integrations state and aggregate tracking methods.
 */
export function useIntegrations(): IntegrationContextValue {
  const context = useContext(IntegrationContext);
  if (!context) {
    // Return safe fallback directly delegating to singleton manager
    return {
      manager: integrationManager,
      integrations: {
        ga4: { enabled: false, measurement_id: "" },
        google_search_console: { enabled: false, verification_code: "" },
        meta_pixel: { enabled: false, pixel_id: "" },
        shopify: {
          enabled: false,
          shop_domain: "",
          storefront_access_token: "",
          admin_access_token: "",
          webhook_secret: "",
          checkout_mode: "native",
        },
        payment: {
          active_provider: "razorpay",
          razorpay: { enabled: true, key_id: "", key_secret: "", webhook_secret: "", test_mode: true },
          stripe: { enabled: false, publishable_key: "", secret_key: "", webhook_secret: "" },
          cod_enabled: true,
          cod_surcharge: 0,
        },
        logistics: {
          active_provider: "shiprocket",
          shiprocket: { enabled: false, email: "", webhook_token: "" },
          delhivery: { enabled: false, api_key: "", warehouse_name: "" },
        },
        email: {
          active_provider: "resend",
          resend: { enabled: false, api_key: "", from_name: "Cervical Pro", from_email: "orders@cervicalpro.com" },
        },
      },
      isLoading: false,
      trackPageView: (path, title) => integrationManager.trackPageView(path || window.location.pathname, title),
      trackEvent: (name, params) => integrationManager.trackEvent(name, params),
      trackAddToCart: (product, qty) => integrationManager.trackAddToCart(product, qty || 1),
      trackBeginCheckout: (cart) => integrationManager.trackBeginCheckout(cart),
      trackPurchase: (order) => integrationManager.trackPurchase(order),
    };
  }
  return context;
}

/**
 * Convenient alias for tracking actions.
 */
export const useTracking = useIntegrations;
