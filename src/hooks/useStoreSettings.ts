import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { queryKeys } from "@/config/queryKeys";
import {
  DEFAULT_STORE_SETTINGS_REGISTRY,
} from "@/config/defaultStoreSettings";
import type { StoreSettingsRegistry } from "@/types/storeSettings";
import {
  DEFAULT_INTEGRATIONS_SETTINGS,
  type IntegrationsSettings,
} from "@/types/integration";
import type { StoreSettings } from "@/types/database";

/**
 * Universal hook to fetch a typed store configuration by key from Supabase `store_settings`.
 * Automatically merges with / falls back to PRD default configuration if null or not found.
 * Guarantees stable object references to prevent unnecessary component re-renders.
 */
export function useStoreSettings<K extends keyof StoreSettingsRegistry>(
  key: K
): { data: StoreSettingsRegistry[K]; isLoading: boolean; error: Error | null; refetch: () => void };
export function useStoreSettings<T = unknown>(
  key?: string
): { data: T | null; isLoading: boolean; error: Error | null; refetch: () => void };
export function useStoreSettings<T = unknown>(key?: string) {
  const defaultVal =
    key && key in DEFAULT_STORE_SETTINGS_REGISTRY
      ? DEFAULT_STORE_SETTINGS_REGISTRY[key as keyof StoreSettingsRegistry]
      : null;

  const query = useQuery({
    queryKey: key ? queryKeys.storeSettings.key(key) : queryKeys.storeSettings.all,
    queryFn: async (): Promise<T | null> => {
      if (key) {
        const { data, error } = await supabase
          .from("store_settings")
          .select("value")
          .eq("key", key)
          .maybeSingle();

        if (error || !data) {
          return (defaultVal as unknown as T) || null;
        }

        const raw = (data as unknown as { value: T }).value;
        if (!raw) {
          return (defaultVal as unknown as T) || null;
        }

        if (defaultVal && typeof defaultVal === "object" && !Array.isArray(defaultVal)) {
          return {
            ...defaultVal,
            ...raw,
          } as T;
        }

        return raw as T;
      }

      const { data, error } = await supabase
        .from("store_settings")
        .select("*");

      if (error || !data) {
        return null;
      }

      const rows = (data || []) as unknown as StoreSettings[];

      // Format as key -> value mapping
      const settingsMap = rows.reduce<Record<string, unknown>>((acc, item) => {
        acc[item.key] = item.value;
        return acc;
      }, {});

      return settingsMap as unknown as T;
    },
    staleTime: 1000 * 60 * 5, // 5 minutes cache
    gcTime: 1000 * 60 * 30, // 30 minutes retention
  });

  // Provide stable reference for initial render before query resolves
  const resolvedData = useMemo(() => {
    if (query.data !== undefined && query.data !== null) {
      return query.data;
    }
    return (defaultVal as unknown as T) ?? null;
  }, [query.data, defaultVal]);

  return {
    data: resolvedData as T,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}

/**
 * Bulk hook for initial storefront load optimization (Layer 1 cache priming).
 */
export function useAllStoreSettings() {
  return useQuery({
    queryKey: queryKeys.storeSettings.all,
    queryFn: async (): Promise<Record<string, any>> => {
      const { data, error } = await supabase
        .from("store_settings")
        .select("key, value");

      if (error) throw error;

      const settingsMap: Record<string, any> = { ...DEFAULT_STORE_SETTINGS_REGISTRY };
      data?.forEach((row: { key: string; value: any }) => {
        const defaultVal = (DEFAULT_STORE_SETTINGS_REGISTRY as Record<string, any>)[row.key];
        if (defaultVal && typeof defaultVal === "object" && !Array.isArray(defaultVal)) {
          settingsMap[row.key] = { ...defaultVal, ...row.value };
        } else {
          settingsMap[row.key] = row.value;
        }
      });
      return settingsMap;
    },
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
  });
}

/**
 * Convenience typed hooks for specific configuration domains
 */
export function useTheme() {
  return useStoreSettings("theme_config");
}

export function useTypography() {
  return useStoreSettings("typography_config");
}

export function useBrandAssets() {
  return useStoreSettings("brand_assets");
}

export function useStoreInfo() {
  return useStoreSettings("store_info");
}

export function useSEODefaults() {
  return useStoreSettings("seo_defaults");
}

export function useNavigationConfig() {
  return useStoreSettings("navigation_config");
}

export function useCROConfig() {
  return useStoreSettings("cro_config");
}

export function useHomepageConfig() {
  return useStoreSettings("homepage_config");
}

export function useReelsConfig() {
  return useStoreSettings("reels_config");
}

export function useShippingConfig() {
  return useStoreSettings("shipping_config");
}

export function useTaxConfig() {
  return useStoreSettings("tax_config");
}

export function useCheckoutConfig() {
  return useStoreSettings("checkout_config");
}

export function useLocalizationConfig() {
  return useStoreSettings("localization_config");
}

export function useEmailTemplates() {
  return useStoreSettings("email_templates");
}

/**
 * Convenience hook to fetch third-party integration credentials and toggle states.
 */
export function useIntegrationsSettings() {
  const { data, isLoading, error, refetch } = useStoreSettings<IntegrationsSettings>("integrations");

  const raw = (data || {}) as Partial<IntegrationsSettings> & Record<string, any>;
  const integrations: IntegrationsSettings = {
    ...DEFAULT_INTEGRATIONS_SETTINGS,
    ...raw,
    ga4: { ...DEFAULT_INTEGRATIONS_SETTINGS.ga4, ...(raw.ga4 || {}) },
    google_search_console: { ...DEFAULT_INTEGRATIONS_SETTINGS.google_search_console, ...(raw.google_search_console || {}) },
    meta_pixel: { ...DEFAULT_INTEGRATIONS_SETTINGS.meta_pixel, ...(raw.meta_pixel || {}) },
    shopify: { ...DEFAULT_INTEGRATIONS_SETTINGS.shopify, ...(raw.shopify || {}) },
    payment: {
      ...DEFAULT_INTEGRATIONS_SETTINGS.payment,
      ...(raw.payment || {}),
      razorpay: { ...DEFAULT_INTEGRATIONS_SETTINGS.payment.razorpay, ...(raw.payment?.razorpay || {}) },
      stripe: { ...DEFAULT_INTEGRATIONS_SETTINGS.payment.stripe, ...(raw.payment?.stripe || {}) },
    },
    logistics: {
      ...DEFAULT_INTEGRATIONS_SETTINGS.logistics,
      ...(raw.logistics || {}),
      shiprocket: { ...DEFAULT_INTEGRATIONS_SETTINGS.logistics.shiprocket, ...(raw.logistics?.shiprocket || {}) },
      delhivery: { ...DEFAULT_INTEGRATIONS_SETTINGS.logistics.delhivery, ...(raw.logistics?.delhivery || {}) },
    },
    email: {
      ...DEFAULT_INTEGRATIONS_SETTINGS.email,
      ...(raw.email || {}),
      resend: { ...DEFAULT_INTEGRATIONS_SETTINGS.email.resend, ...(raw.email?.resend || {}) },
    },
  };

  return {
    integrations,
    isLoading,
    error,
    refetch,
  };
}

export interface CheckoutStoreSettings {
  cod_enabled: boolean;
  cod_surcharge: number;
  guest_checkout_enabled: boolean;
}

export const DEFAULT_CHECKOUT_SETTINGS: CheckoutStoreSettings = {
  cod_enabled: true,
  cod_surcharge: 0,
  guest_checkout_enabled: true,
};

/**
 * Convenience hook to fetch checkout settings (e.g. guest checkout allowed, COD).
 */
export function useCheckoutSettings() {
  const { data, isLoading, error, refetch } = useStoreSettings<CheckoutStoreSettings>("checkout");

  const checkoutSettings: CheckoutStoreSettings = {
    ...DEFAULT_CHECKOUT_SETTINGS,
    ...((data as Partial<CheckoutStoreSettings>) || {}),
  };

  return {
    checkoutSettings,
    isLoading,
    error,
    refetch,
  };
}
