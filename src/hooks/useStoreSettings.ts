import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { queryKeys } from "@/config/queryKeys";
import {
  DEFAULT_INTEGRATIONS_SETTINGS,
  type IntegrationsSettings,
} from "@/types/integration";
import type { StoreSettings } from "@/types/database";

/**
 * Hook to fetch specific or all store settings from Supabase `store_settings` table.
 */
export function useStoreSettings<T = unknown>(key?: string) {
  return useQuery({
    queryKey: key ? queryKeys.storeSettings.key(key) : queryKeys.storeSettings.all,
    queryFn: async (): Promise<T | null> => {
      if (key) {
        const { data, error } = await supabase
          .from("store_settings")
          .select("value")
          .eq("key", key)
          .maybeSingle();

        if (error || !data) {
          return null;
        }

        const raw = data as unknown as { value: T };
        return (raw.value as T) || null;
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
    staleTime: 1000 * 60 * 10, // 10 minutes cache
  });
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
