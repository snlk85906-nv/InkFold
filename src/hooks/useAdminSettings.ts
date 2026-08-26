import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { queryKeys } from "@/config/queryKeys";
import {
  DEFAULT_INTEGRATIONS_SETTINGS,
  type IntegrationsSettings,
} from "@/types/integration";

export interface StoreInfoSettings {
  name: string;
  logo_url: string;
  email: string;
  phone: string;
  whatsapp: string;
  address: string;
}

export interface AnnouncementItem {
  id: string;
  text: string;
  gradient: string;
}

export interface HomepageConfigSettings {
  spotlight_product_id: string | null;
  announcements: AnnouncementItem[];
  hero: {
    headline: string;
    subheadline: string;
    cta_text: string;
    cta_link: string;
    image_url: string;
  };
}

export interface ShippingSettings {
  free_shipping_threshold: number;
  zones: {
    metro: {
      flat_rate: number;
      estimated_days: string;
    };
    rest_of_india: {
      flat_rate: number;
      estimated_days: string;
    };
  };
}

export interface TaxSettings {
  default_tax_rate: number;
  taxable_by_default: boolean;
}

export interface CheckoutSettings {
  cod_enabled: boolean;
  cod_surcharge: number;
  guest_checkout_enabled: boolean;
}

export interface CROSettings {
  countdown_end_time: string;
  live_viewers_min: number;
  live_viewers_max: number;
  stock_urgency_threshold: number;
  exit_intent: {
    enabled: boolean;
    delay_seconds: number;
    discount_text: string;
  };
}

export interface SocialLinksSettings {
  instagram: string;
  facebook: string;
  youtube: string;
  twitter: string;
}

export interface SEODefaultsSettings {
  title_template: string;
  description: string;
  og_image_url: string;
}

export interface AllAdminSettings {
  store_info: StoreInfoSettings;
  homepage_config: HomepageConfigSettings;
  shipping: ShippingSettings;
  tax: TaxSettings;
  checkout: CheckoutSettings;
  cro: CROSettings;
  social_links: SocialLinksSettings;
  seo_defaults: SEODefaultsSettings;
  integrations: IntegrationsSettings;
}

export const DEFAULT_ALL_ADMIN_SETTINGS: AllAdminSettings = {
  store_info: {
    name: "Cervical Pro India",
    logo_url: "",
    email: "support@cervicalpro.in",
    phone: "+91 98765 43210",
    whatsapp: "+91 98765 43210",
    address: "7th Floor, BioMedical Plaza, HAL 2nd Stage, Indiranagar, Bengaluru, KA 560038",
  },
  homepage_config: {
    spotlight_product_id: null,
    announcements: [
      {
        id: "ann-1",
        text: "⚡ Holi Special: Flat 10% OFF with code WELCOME10 | Free Express Shipping Across India",
        gradient: "from-emerald-600 to-teal-700",
      },
      {
        id: "ann-2",
        text: "🛡️ 30-Day Risk-Free Trial & Doctor Recommended Cervical Traction",
        gradient: "from-blue-600 to-indigo-700",
      },
    ],
    hero: {
      headline: "Doctor-Engineered Cervical Traction & Decompression",
      subheadline: "Relieve pinched nerves, neck stiffness, and disc compression in just 15 minutes a day at home.",
      cta_text: "Explore Medical Devices",
      cta_link: "/products",
      image_url: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=1200&q=80",
    },
  },
  shipping: {
    free_shipping_threshold: 999,
    zones: {
      metro: {
        flat_rate: 0,
        estimated_days: "2-3 Days",
      },
      rest_of_india: {
        flat_rate: 70,
        estimated_days: "3-5 Days",
      },
    },
  },
  tax: {
    default_tax_rate: 18,
    taxable_by_default: true,
  },
  checkout: {
    cod_enabled: true,
    cod_surcharge: 0,
    guest_checkout_enabled: true,
  },
  cro: {
    countdown_end_time: "2026-12-31T23:59:59",
    live_viewers_min: 14,
    live_viewers_max: 38,
    stock_urgency_threshold: 5,
    exit_intent: {
      enabled: true,
      delay_seconds: 5,
      discount_text: "Wait! Get an extra ₹200 OFF on your first orthopedic order with code RELIEF200",
    },
  },
  social_links: {
    instagram: "https://instagram.com/cervicalpro.in",
    facebook: "https://facebook.com/cervicalpro.in",
    youtube: "https://youtube.com/@cervicalpro",
    twitter: "https://twitter.com/cervicalpro",
  },
  seo_defaults: {
    title_template: "{page_title} | Cervical Pro India",
    description: "Doctor-engineered cervical decompression and orthopedic traction devices for chronic neck pain and pinched nerve relief.",
    og_image_url: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=1200&q=80",
  },
  integrations: DEFAULT_INTEGRATIONS_SETTINGS,
};

/**
 * Deep merges raw store settings from DB with fallback defaults to ensure
 * all nested structures (e.g. integrations.payment.razorpay) exist.
 */
export function mergeAdminSettings(rawMap?: Record<string, any> | null): AllAdminSettings {
  if (!rawMap) return DEFAULT_ALL_ADMIN_SETTINGS;
  const d = DEFAULT_ALL_ADMIN_SETTINGS;
  const rawIntegrations = rawMap.integrations || {};

  return {
    store_info: {
      ...d.store_info,
      ...(rawMap.store_info || {}),
    },
    homepage_config: {
      ...d.homepage_config,
      ...(rawMap.homepage_config || {}),
      hero: {
        ...d.homepage_config.hero,
        ...(rawMap.homepage_config?.hero || {}),
      },
      announcements: Array.isArray(rawMap.homepage_config?.announcements)
        ? rawMap.homepage_config.announcements
        : d.homepage_config.announcements,
    },
    shipping: {
      ...d.shipping,
      ...(rawMap.shipping || {}),
      zones: {
        metro: {
          ...d.shipping.zones.metro,
          ...(rawMap.shipping?.zones?.metro || {}),
        },
        rest_of_india: {
          ...d.shipping.zones.rest_of_india,
          ...(rawMap.shipping?.zones?.rest_of_india || {}),
        },
      },
    },
    tax: {
      ...d.tax,
      ...(rawMap.tax || {}),
    },
    checkout: {
      ...d.checkout,
      ...(rawMap.checkout || {}),
    },
    cro: {
      ...d.cro,
      ...(rawMap.cro || {}),
      exit_intent: {
        ...d.cro.exit_intent,
        ...(rawMap.cro?.exit_intent || {}),
      },
    },
    social_links: {
      ...d.social_links,
      ...(rawMap.social_links || {}),
    },
    seo_defaults: {
      ...d.seo_defaults,
      ...(rawMap.seo_defaults || {}),
    },
    integrations: {
      ...DEFAULT_INTEGRATIONS_SETTINGS,
      ...rawIntegrations,
      ga4: {
        ...DEFAULT_INTEGRATIONS_SETTINGS.ga4,
        ...(rawIntegrations.ga4 || {}),
      },
      google_search_console: {
        ...DEFAULT_INTEGRATIONS_SETTINGS.google_search_console,
        ...(rawIntegrations.google_search_console || {}),
      },
      meta_pixel: {
        ...DEFAULT_INTEGRATIONS_SETTINGS.meta_pixel,
        ...(rawIntegrations.meta_pixel || {}),
      },
      shopify: {
        ...DEFAULT_INTEGRATIONS_SETTINGS.shopify,
        ...(rawIntegrations.shopify || {}),
      },
      payment: {
        ...DEFAULT_INTEGRATIONS_SETTINGS.payment,
        ...(rawIntegrations.payment || {}),
        razorpay: {
          ...DEFAULT_INTEGRATIONS_SETTINGS.payment.razorpay,
          ...(rawIntegrations.payment?.razorpay || {}),
        },
        stripe: {
          ...DEFAULT_INTEGRATIONS_SETTINGS.payment.stripe,
          ...(rawIntegrations.payment?.stripe || {}),
        },
      },
      logistics: {
        ...DEFAULT_INTEGRATIONS_SETTINGS.logistics,
        ...(rawIntegrations.logistics || {}),
        shiprocket: {
          ...DEFAULT_INTEGRATIONS_SETTINGS.logistics.shiprocket,
          ...(rawIntegrations.logistics?.shiprocket || {}),
        },
        delhivery: {
          ...DEFAULT_INTEGRATIONS_SETTINGS.logistics.delhivery,
          ...(rawIntegrations.logistics?.delhivery || {}),
        },
      },
      email: {
        ...DEFAULT_INTEGRATIONS_SETTINGS.email,
        ...(rawIntegrations.email || {}),
        resend: {
          ...DEFAULT_INTEGRATIONS_SETTINGS.email.resend,
          ...(rawIntegrations.email?.resend || {}),
        },
      },
    },
  };
}

/**
 * Hook to fetch all store settings.
 */
export function useAllAdminSettings() {
  return useQuery({
    queryKey: ["admin", "settings", "all"],
    queryFn: async (): Promise<AllAdminSettings> => {
      try {
        const { data, error } = await supabase.from("store_settings").select("*");
        if (error || !data || data.length === 0) {
          return DEFAULT_ALL_ADMIN_SETTINGS;
        }

        const map: Record<string, any> = {};
        data.forEach((row: any) => {
          map[row.key] = row.value;
        });

        return mergeAdminSettings(map);
      } catch (err: any) {
        console.warn("[useAllAdminSettings] Fallback to default settings:", err.message);
        return DEFAULT_ALL_ADMIN_SETTINGS;
      }
    },
    staleTime: 1000 * 60 * 5,
  });
}

/**
 * Hook to upsert a specific key in store_settings.
 */
export function useUpdateStoreSetting() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ key, value }: { key: string; value: any }) => {
      const { data, error } = await (supabase.from("store_settings") as any)
        .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: "key" })
        .select("*")
        .single();

      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "settings"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.storeSettings.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.storeSettings.key(variables.key) });
    },
  });
}
