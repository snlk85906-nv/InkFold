import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import { useLocation, useInRouterContext } from "react-router-dom";
import {
  integrationManager,
  googleAnalytics,
  metaPixel,
  searchConsole,
  googleTagManager,
  type IntegrationManager,
  type TrackingProductData,
  type TrackingCartData,
  type TrackingOrderData,
} from "@/integrations";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import type { IntegrationsConfig } from "@/types/storeSettings";
import { DEFAULT_INTEGRATIONS_CONFIG } from "@/config/defaultStoreSettings";

export interface IntegrationContextValue {
  manager: IntegrationManager;
  integrations: IntegrationsConfig;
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

/**
 * IntegrationProvider loads all third-party tracking & API configurations
 * from Supabase `store_settings` (key = 'integrations') and orchestrates:
 * - GA4 (dynamic gtag.js injection & event dispatching)
 * - Meta Pixel (dynamic fbevents.js injection & conversion tracking)
 * - Google Search Console (verification meta tag injection)
 * - Google Tag Manager (container injection)
 * - Passing configuration down to consumers
 */
/**
 * Sub-component to safely listen to route changes only when within a router context
 */
function InnerRouteTrackingEffect() {
  const location = useLocation();
  const lastTrackedPath = useRef<string>("");

  useEffect(() => {
    const fullPath = location.pathname + location.search;

    if (lastTrackedPath.current === fullPath) {
      return;
    }
    lastTrackedPath.current = fullPath;

    const timer = window.setTimeout(() => {
      integrationManager.trackPageView(fullPath, document.title);
    }, 120);

    return () => window.clearTimeout(timer);
  }, [location.pathname, location.search]);

  return null;
}

function RouteTrackingEffect() {
  const inRouter = useInRouterContext();
  if (!inRouter) return null;
  return <InnerRouteTrackingEffect />;
}

export const IntegrationProvider: React.FC<IntegrationProviderProps> = ({ children }) => {
  // 1. Fetch integration settings from Supabase store_settings table
  const { data: dbIntegrations, isLoading } =
    useStoreSettings<IntegrationsConfig>("integrations");

  // Merge with defaults to guarantee robust object shapes
  const integrations: IntegrationsConfig = useMemo(() => {
    return {
      ...DEFAULT_INTEGRATIONS_CONFIG,
      ...(dbIntegrations || {}),
      google_analytics: {
        ...DEFAULT_INTEGRATIONS_CONFIG.google_analytics,
        ...(dbIntegrations?.google_analytics || {}),
      },
      google_search_console: {
        ...DEFAULT_INTEGRATIONS_CONFIG.google_search_console,
        ...(dbIntegrations?.google_search_console || {}),
      },
      google_tag_manager: {
        ...DEFAULT_INTEGRATIONS_CONFIG.google_tag_manager,
        ...(dbIntegrations?.google_tag_manager || {}),
      },
      meta_pixel: {
        ...DEFAULT_INTEGRATIONS_CONFIG.meta_pixel,
        ...(dbIntegrations?.meta_pixel || {}),
      },
      razorpay: {
        ...DEFAULT_INTEGRATIONS_CONFIG.razorpay,
        ...(dbIntegrations?.razorpay || {}),
      },
      shiprocket: {
        ...DEFAULT_INTEGRATIONS_CONFIG.shiprocket,
        ...(dbIntegrations?.shiprocket || {}),
      },
      custom_scripts: {
        ...DEFAULT_INTEGRATIONS_CONFIG.custom_scripts,
        ...(dbIntegrations?.custom_scripts || {}),
      },
      webhooks: Array.isArray(dbIntegrations?.webhooks)
        ? dbIntegrations.webhooks
        : DEFAULT_INTEGRATIONS_CONFIG.webhooks,
    };
  }, [dbIntegrations]);

  // 2. Conditionally initialize or teardown each integration based on Supabase config
  useEffect(() => {
    if (isLoading || !integrations) return;

    // GA4: if integrations?.google_analytics?.enabled && measurement_id exists
    const gaConfig = integrations?.google_analytics;
    const gaMeasurementId = (
      gaConfig?.measurement_id ||
      (typeof import.meta !== "undefined" && import.meta.env
        ? import.meta.env.VITE_GOOGLE_ANALYTICS_ID
        : "") ||
      ""
    ).trim();

    if (gaConfig?.enabled && gaMeasurementId) {
      googleAnalytics.updateConfig({
        ...gaConfig,
        measurement_id: gaMeasurementId,
      });
      googleAnalytics.initialize(integrations);
    } else {
      googleAnalytics.cleanup();
    }

    // Meta Pixel: if integrations?.meta_pixel?.enabled && pixel_id exists
    const pixelConfig = integrations?.meta_pixel;
    const pixelId = (
      pixelConfig?.pixel_id ||
      (typeof import.meta !== "undefined" && import.meta.env
        ? import.meta.env.VITE_FACEBOOK_PIXEL_ID
        : "") ||
      ""
    ).trim();

    if (pixelConfig?.enabled && pixelId) {
      metaPixel.updateConfig({
        ...pixelConfig,
        pixel_id: pixelId,
      });
      metaPixel.initialize(integrations);
    } else {
      metaPixel.cleanup();
    }

    // GSC: if integrations?.google_search_console?.enabled && token exists
    const gscConfig = integrations?.google_search_console;
    const gscToken = (
      gscConfig?.verification_token ||
      (gscConfig as any)?.verification_code ||
      (typeof import.meta !== "undefined" && import.meta.env
        ? import.meta.env.VITE_GOOGLE_SEARCH_CONSOLE_VERIFICATION
        : "") ||
      ""
    ).trim();

    if (gscConfig?.enabled && gscToken) {
      searchConsole.updateConfig({
        ...gscConfig,
        verification_token: gscToken,
      });
      searchConsole.initialize(integrations);
    } else {
      searchConsole.cleanup();
    }

    // GTM: if integrations?.google_tag_manager?.enabled && container_id exists
    const gtmConfig = integrations?.google_tag_manager;
    const gtmContainerId = (
      gtmConfig?.container_id ||
      (typeof import.meta !== "undefined" && import.meta.env
        ? import.meta.env.VITE_GTM_CONTAINER_ID
        : "") ||
      ""
    ).trim();

    if (gtmConfig?.enabled && gtmContainerId) {
      googleTagManager.updateConfig({
        ...gtmConfig,
        container_id: gtmContainerId,
      });
      googleTagManager.initialize(integrations);
    } else {
      googleTagManager.cleanup();
    }

    // Initialize any other registered providers (e.g. payment, shipping)
    const otherProviders = integrationManager
      .getIntegrations()
      .filter(
        (i) =>
          ![
            "google_analytics",
            "meta_pixel",
            "google_search_console",
            "google_tag_manager",
          ].includes(i.name)
      );

    for (const provider of otherProviders) {
      try {
        if (provider.isEnabled()) {
          provider.initialize(integrations as any);
        } else {
          provider.cleanup();
        }
      } catch (err) {
        console.warn(`[IntegrationContext] Failed initializing ${provider.name}:`, err);
      }
    }
  }, [integrations, isLoading]);

  // 3. Teardown all integrations on unmount
  useEffect(() => {
    return () => {
      integrationManager.cleanupAll();
      googleAnalytics.cleanup();
      metaPixel.cleanup();
      searchConsole.cleanup();
      googleTagManager.cleanup();
    };
  }, []);

  // Tracking callbacks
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
      <RouteTrackingEffect />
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
      integrations: DEFAULT_INTEGRATIONS_CONFIG,
      isLoading: false,
      trackPageView: (path, title) =>
        integrationManager.trackPageView(path || window.location.pathname, title),
      trackEvent: (name, params) => integrationManager.trackEvent(name, params),
      trackAddToCart: (product, qty) =>
        integrationManager.trackAddToCart(product, qty || 1),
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
