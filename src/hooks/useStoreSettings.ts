import { useQuery, useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type {
  StoreSettingsKey,
  StoreSettingsMap,
  StoreSettingsRegistry,
  ThemeConfig,
  TypographyConfig,
  BrandAssets,
  StoreInfo,
  SEODefaults,
  NavigationConfig,
  CROConfig,
  HomepageConfig,
  ReelsConfig,
  ShippingConfig,
  TaxConfig,
  CheckoutConfig,
  LocalizationConfig,
  EmailTemplatesConfig,
} from "@/types/storeSettings";
import {
  DEFAULT_INTEGRATIONS_SETTINGS,
  type IntegrationsSettings,
} from "@/types/integration";
import { DEFAULT_CHECKOUT_CONFIG } from "@/config/defaultStoreSettings";

const KEY_ALIASES: Record<string, string> = {
  announcement_bar_config: "homepage_config",
  announcement_bar: "homepage_config",
  shipping: "shipping_config",
  cro: "cro_config",
  theme: "theme_config",
  typography: "typography_config",
  branding: "brand_assets",
  localization: "localization_config",
  seo: "seo_defaults",
  checkout: "checkout_config",
  checkout_settings: "checkout_config",
  payment_settings: "checkout_config",
};

/**
 * Universal hook to fetch a typed store configuration by key from Supabase `store_settings`.
 * Matches PRD Section 17.2 and 18.1.
 *
 * @param key Configuration key name (e.g. 'theme_config', 'store_info')
 * @returns React Query result with typed value (or null if row not found)
 */
export function useStoreSettings<K extends StoreSettingsKey>(
  key: K
): UseQueryResult<StoreSettingsMap[K] | null, Error>;
export function useStoreSettings<T = unknown>(
  key: string
): UseQueryResult<T | null, Error>;
export function useStoreSettings<K extends StoreSettingsKey, T = StoreSettingsMap[K]>(
  key: K | string
): UseQueryResult<T | null, Error> {
  const dbKey = KEY_ALIASES[key as string] || (key as string);
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: ["store-settings", dbKey],
    queryFn: async (): Promise<T | null> => {
      if (dbKey === "integrations") {
        const { data, error } = await (supabase.rpc as any)("get_public_integrations");
        if (error) throw error;
        return (data as T) ?? null;
      }

      const { data, error } = await supabase
        .from("store_settings")
        .select("value")
        .eq("key", dbKey)
        .maybeSingle();

      if (error) {
        if (error.code === "PGRST116") {
          return null;
        }
        throw error;
      }

      let rawValue = (data as any)?.value;
      if (typeof rawValue === "string") {
        try {
          rawValue = JSON.parse(rawValue);
        } catch {
          // If already plain text or invalid JSON string, retain raw value
        }
      }

      return (rawValue as T) ?? null;
    },
    staleTime: 2 * 60 * 1000, // 2 minutes fresh window
    gcTime: 24 * 60 * 60 * 1000, // 24 hours retention
    refetchOnWindowFocus: false, // Don't refetch on tab switch
    retry: 1,
    placeholderData: () => {
      // Fast path: Check if bulk settings map already exists in memory/cache
      const allSettings = queryClient.getQueryData<Record<string, any>>(["store-settings"]);
      if (allSettings && dbKey in allSettings) {
        return allSettings[dbKey] as any;
      }
      return undefined;
    },
  }) as UseQueryResult<T | null, Error>;
}

/**
 * Bulk hook for initial storefront load optimization (Layer 1 cache priming).
 * Fetches ALL settings in a single query and primes individual key queries simultaneously.
 * Matches PRD Section 17.2 and 18.1.
 */
export function useAllStoreSettings(): UseQueryResult<Record<StoreSettingsKey, any>, Error> {
  const queryClient = useQueryClient();

  return useQuery<Record<StoreSettingsKey, any>, Error>({
    queryKey: ["store-settings"],
    queryFn: async (): Promise<Record<StoreSettingsKey, any>> => {
      const [{ data, error }, { data: publicIntegrations }] = await Promise.all([
        supabase.from("store_settings").select("key, value"),
        (supabase.rpc as any)("get_public_integrations"),
      ]);

      if (error) throw error;

      // Convert array to key-value map and prime individual keys in TanStack Query cache
      const settingsMap: Record<string, any> = {};
      data?.forEach((row: { key: string; value: any }) => {
        let val = row.value;
        if (typeof val === "string") {
          try {
            val = JSON.parse(val);
          } catch {
            // retain raw string if not JSON
          }
        }
        settingsMap[row.key] = val;
        // Prime individual query cache for this specific key
        queryClient.setQueryData(["store-settings", row.key], val);
      });

      if (publicIntegrations && typeof publicIntegrations === "object") {
        settingsMap["integrations"] = publicIntegrations;
        queryClient.setQueryData(["store-settings", "integrations"], publicIntegrations);
      }

      return settingsMap as Record<StoreSettingsKey, any>;
    },
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 24 * 60 * 60 * 1000, // 24 hours
    refetchOnWindowFocus: false,
    retry: 1,
  });
}

// Re-export admin settings update hook for convenience
export { useUpdateStoreSetting } from "@/hooks/useAdminSettings";

/**
 * Convenience typed hooks for specific configuration domains (PRD Section 18.1)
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

export interface CheckoutStoreSettings extends CheckoutConfig {
  cod_surcharge?: number;
}

export const DEFAULT_CHECKOUT_SETTINGS: CheckoutStoreSettings = {
  ...DEFAULT_CHECKOUT_CONFIG,
  cod_surcharge: DEFAULT_CHECKOUT_CONFIG.cod_fee,
};

/**
 * Convenience hook to fetch checkout settings (e.g. guest checkout allowed, COD, online discount).
 */
export function useCheckoutSettings() {
  const { data, isLoading, error, refetch } = useStoreSettings<CheckoutConfig>("checkout_config");

  const checkoutSettings: CheckoutStoreSettings = {
    ...DEFAULT_CHECKOUT_SETTINGS,
    ...((data as Partial<CheckoutConfig>) || {}),
    cod_surcharge: (data as any)?.cod_surcharge ?? (data as any)?.cod_fee ?? DEFAULT_CHECKOUT_CONFIG.cod_fee,
  };

  return {
    checkoutSettings,
    isLoading,
    error,
    refetch,
  };
}
