import { useQuery, useMutation, useQueryClient, type UseMutationResult } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { queryKeys } from "@/config/queryKeys";
import { validateSetting } from "@/utils/validation";
import { toast } from "sonner";
import type { StoreSettingsKey, StoreSettingsMap } from "@/types/storeSettings";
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
  countdown_enabled?: boolean;
  countdown_timer_minutes?: number;
  live_viewers_min: number;
  live_viewers_max: number;
  live_viewers_enabled?: boolean;
  stock_urgency_threshold: number;
  sticky_bar_enabled?: boolean;
  cart_upsell_enabled?: boolean;
  exit_intent: {
    enabled: boolean;
    delay_seconds: number;
    discount_text: string;
    coupon_code?: string;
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

export interface ReelItem {
  id: string;
  title: string;
  views: string;
  likes: string;
  thumbnail: string;
  creator: string;
  creatorRole: string;
  caption: string;
  productName: string;
  productPrice: string;
  productUrl?: string;
  videoUrl: string;
  enabled?: boolean;
}

export interface ReelsConfigSettings {
  enabled: boolean;
  section_label: string;
  section_title: string;
  section_subtitle: string;
  instagram_handle: string;
  instagram_url: string;
  reels: ReelItem[];
}

export const DEFAULT_REELS: ReelItem[] = [
  {
    id: "reel-1",
    title: "160 GSM Dotted Journal Pen Test & Swatches",
    views: "184K",
    likes: "12.4K",
    thumbnail: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&h=1067&q=80",
    creator: "@journalwithaarav",
    creatorRole: "Bullet Journal Artist",
    caption: "Putting our 160 GSM dotted journal to the ultimate fountain pen & watercolor test! Zero bleeding, zero ghosting. ✍️✨",
    productName: "A5 Dotted Journal — 160 GSM",
    productPrice: "₹349",
    productUrl: "/category/notebooks-journals",
    videoUrl: "https://instagram.com",
    enabled: true,
  },
  {
    id: "reel-2",
    title: "Aesthetic Desk Setup Reset for Semester 2",
    views: "295K",
    likes: "21.8K",
    thumbnail: "https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=600&h=1067&q=80",
    creator: "@studywithme_in",
    creatorRole: "Architecture Student",
    caption: "Finally unboxing the Study Kit! 📦 Includes the pastel gel pens, desk tray, and dotted notebook. 10/10 desk setup! 🙌",
    productName: "Study Kit — Bundle",
    productPrice: "₹499",
    productUrl: "/category/gift-sets",
    videoUrl: "https://instagram.com",
    enabled: true,
  },
  {
    id: "reel-3",
    title: "Best Gel Pens for Fast Exam Writing",
    views: "410K",
    likes: "34.1K",
    thumbnail: "https://images.unsplash.com/photo-1586075010923-2dd4570fb338?auto=format&fit=crop&w=600&h=1067&q=80",
    creator: "@calligraphy_corner",
    creatorRole: "Stationery Reviewer",
    caption: "Comparing 0.5mm quick-dry gel pens for smooth writing without smudging. The smudge test on left-handers is amazing! 📐",
    productName: "Gel Pens — Pack of 12",
    productPrice: "₹199",
    productUrl: "/category/pens-writing",
    videoUrl: "https://instagram.com",
    enabled: true,
  },
  {
    id: "reel-4",
    title: "Minimalist Wooden Desk Organizer Setup",
    views: "152K",
    likes: "9.7K",
    thumbnail: "https://images.unsplash.com/photo-1507842229451-7f01be44c067?auto=format&fit=crop&w=600&h=1067&q=80",
    creator: "@desk_culture",
    creatorRole: "Creative Desk Curator",
    caption: "Decluttering a messy desk in 5 minutes with our 5-compartment pen stand and document tray. Clean desk = clear mind! 🎯",
    productName: "Desk Organizer — 5 Compartments",
    productPrice: "₹299",
    productUrl: "/category/desk-organization",
    videoUrl: "https://instagram.com",
    enabled: true,
  },
];

export const DEFAULT_REELS_CONFIG: ReelsConfigSettings = {
  enabled: true,
  section_label: "#MyDeskSetup On Instagram",
  section_title: "#MyDeskSetup",
  section_subtitle: "See how students, artists, and creators style their desks with our stationery.",
  instagram_handle: "@netrava",
  instagram_url: "https://instagram.com",
  reels: DEFAULT_REELS,
};

export interface AllAdminSettings {
  store_info: StoreInfoSettings;
  homepage_config: HomepageConfigSettings;
  reels_config: ReelsConfigSettings;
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
  reels_config: DEFAULT_REELS_CONFIG,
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
    countdown_enabled: true,
    countdown_timer_minutes: 15,
    live_viewers_min: 14,
    live_viewers_max: 38,
    live_viewers_enabled: true,
    stock_urgency_threshold: 5,
    sticky_bar_enabled: true,
    cart_upsell_enabled: true,
    exit_intent: {
      enabled: true,
      delay_seconds: 30,
      discount_text: "Wait! Get 10% Off Your First Order",
      coupon_code: "WELCOME10",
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
    reels_config: {
      ...d.reels_config,
      ...(rawMap.reels_config || {}),
      reels: Array.isArray(rawMap.reels_config?.reels)
        ? rawMap.reels_config.reels
        : d.reels_config.reels,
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

function stripIntegrationSecrets(raw: Record<string, any>): Record<string, any> {
  if (!raw || typeof raw !== "object") return raw;
  const cleaned: Record<string, any> = { ...raw };
  if (cleaned.razorpay && typeof cleaned.razorpay === "object") {
    const { key_secret: _ks, key_secret_ref: _ksr, webhook_secret: _ws, webhook_secret_ref: _wsr, ...rest } = cleaned.razorpay;
    cleaned.razorpay = rest;
  }
  if (cleaned.shiprocket && typeof cleaned.shiprocket === "object") {
    const { password: _pw, password_ref: _pwr, webhook_token: _wt, ...rest } = cleaned.shiprocket;
    cleaned.shiprocket = rest;
  }
  if (cleaned.shopify && typeof cleaned.shopify === "object") {
    const { admin_access_token: _at, webhook_secret: _ws, ...rest } = cleaned.shopify;
    cleaned.shopify = rest;
  }
  if (cleaned.payment && typeof cleaned.payment === "object") {
    const payment = { ...cleaned.payment };
    if (payment.razorpay) {
      const { key_secret: _ks, key_secret_ref: _ksr, webhook_secret: _ws, webhook_secret_ref: _wsr, ...rest } = payment.razorpay;
      payment.razorpay = rest;
    }
    if (payment.stripe) {
      const { secret_key: _sk, webhook_secret: _ws, ...rest } = payment.stripe;
      payment.stripe = rest;
    }
    if (payment.cashfree) {
      const { secret_key: _sk, ...rest } = payment.cashfree;
      payment.cashfree = rest;
    }
    cleaned.payment = payment;
  }
  if (cleaned.logistics && typeof cleaned.logistics === "object") {
    const logistics = { ...cleaned.logistics };
    if (logistics.shiprocket) {
      const { password: _pw, password_ref: _pwr, webhook_token: _wt, ...rest } = logistics.shiprocket;
      logistics.shiprocket = rest;
    }
    if (logistics.delhivery) {
      const { api_key: _ak, ...rest } = logistics.delhivery;
      logistics.delhivery = rest;
    }
    cleaned.logistics = logistics;
  }
  if (cleaned.email && typeof cleaned.email === "object" && cleaned.email.resend) {
    const { api_key: _ak, ...rest } = cleaned.email.resend;
    cleaned.email = { ...cleaned.email, resend: rest };
  }
  return cleaned;
}

/**
 * Hook to upsert a specific key in store_settings.
 * Matches PRD Section 15.3 and Section 18.1.
 * Supports both:
 * 1) useUpdateStoreSetting<K>(key) returning mutation that takes StoreSettingsMap[K]
 * 2) useUpdateStoreSetting() returning mutation that takes { key, value }
 */
export function useUpdateStoreSetting<K extends StoreSettingsKey>(
  key: K
): UseMutationResult<any, Error, StoreSettingsMap[K], { previousValue: unknown }>;
export function useUpdateStoreSetting(): UseMutationResult<
  any,
  Error,
  { key: string; value: any },
  { previousValue: unknown }
>;
export function useUpdateStoreSetting<K extends StoreSettingsKey>(key?: K) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: StoreSettingsMap[K] | { key: string; value: any }) => {
      const targetKey = key || (input as { key: string; value: any }).key;
      const rawValue = key ? input : (input as { key: string; value: any }).value;

      const validation = validateSetting(targetKey, rawValue);
      if (!validation.valid) {
        throw new Error(validation.errors.join("; ") || `Invalid configuration for ${targetKey}`);
      }

      if (targetKey === "integrations" && (rawValue as any)?.custom_scripts) {
        const csValidation = validateSetting("custom_scripts", (rawValue as any).custom_scripts);
        if (!csValidation.valid) {
          throw new Error(csValidation.errors.join("; ") || "Invalid custom_scripts configuration");
        }
      }

      const targetValue =
        targetKey === "integrations"
          ? stripIntegrationSecrets(rawValue as Record<string, any>)
          : rawValue;

      const { data, error } = await (supabase.from("store_settings") as any)
        .upsert(
          { key: targetKey, value: targetValue, updated_at: new Date().toISOString() },
          { onConflict: "key" }
        )
        .select("*")
        .single();

      if (error) throw new Error(error.message);
      return data;
    },

    // Optimistic update for instant UI feedback
    onMutate: async (newValue) => {
      const targetKey = key || (newValue as { key: string; value: any })?.key;
      const targetValue = key ? newValue : (newValue as { key: string; value: any })?.value;

      if (!targetKey) return { previousValue: undefined };

      await queryClient.cancelQueries({ queryKey: ["store-settings", targetKey] });

      const previousValue = queryClient.getQueryData(["store-settings", targetKey]);
      queryClient.setQueryData(["store-settings", targetKey], targetValue);

      return { previousValue };
    },

    onError: (err: any, variables, context) => {
      const targetKey = key || (variables as { key: string; value: any })?.key;
      // Rollback on error
      if (context?.previousValue !== undefined && targetKey) {
        queryClient.setQueryData(["store-settings", targetKey], context.previousValue);
      }
      toast.error(`Failed to save ${targetKey || "settings"}: ${err.message || "Unknown error"}`);
    },

    onSuccess: (_, variables) => {
      const targetKey = key || (variables as { key: string; value: any })?.key;
      toast.success("Settings saved successfully!");

      if (targetKey) {
        queryClient.invalidateQueries({ queryKey: ["store-settings", targetKey] });
        queryClient.invalidateQueries({ queryKey: queryKeys.storeSettings.key(targetKey) });
      }
      queryClient.invalidateQueries({ queryKey: ["store-settings"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.storeSettings.all });
      queryClient.invalidateQueries({ queryKey: ["admin", "settings"] });
    },
  });
}
