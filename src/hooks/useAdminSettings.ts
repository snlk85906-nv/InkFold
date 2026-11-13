import { useQuery, useMutation, useQueryClient, type UseMutationResult } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { queryKeys } from "@/config/queryKeys";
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
    title: "10-Minute Tech Neck Reset Routine",
    views: "184K",
    likes: "12.4K",
    thumbnail: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=600&h=1067&q=80",
    creator: "@dr.sneha_ortho",
    creatorRole: "Senior Orthopedic Physiotherapist",
    caption: "Stuck at a desk all day? Try this 3-step cervical traction reset routine to release trap tension and realign your neck curve in under 10 minutes! 🧘‍♀️✨",
    productName: "CervicalPro™ Traction Device (Pro Max)",
    productPrice: "₹1,499",
    productUrl: "/category/neck-care",
    videoUrl: "https://instagram.com",
    enabled: true,
  },
  {
    id: "reel-2",
    title: "Unboxing Cervical Pro Traction Pillow",
    views: "295K",
    likes: "21.8K",
    thumbnail: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=600&h=1067&q=80",
    creator: "@wellnesswitharjun",
    creatorRole: "Fitness & Mobility Coach",
    caption: "Finally unboxing the viral Cervical Pro traction pillow! 📦 The ergonomic C-curve shape and acupressure nodes give instant relief right out of the box. 10/10 recommended! 🙌",
    productName: "CervicalPro™ Traction Pillow",
    productPrice: "₹999",
    productUrl: "/category/neck-care",
    videoUrl: "https://instagram.com",
    enabled: true,
  },
  {
    id: "reel-3",
    title: "How to fix forward head posture in 14 days",
    views: "410K",
    likes: "34.1K",
    thumbnail: "https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=600&h=1067&q=80",
    creator: "@fitspine_india",
    creatorRole: "Posture & Spine Specialist",
    caption: "If your head sits 2 inches in front of your shoulders, that puts 30+ lbs of extra load on your cervical spine! Here is how 10 minutes of daily alignment reversed 3 years of slouching. 📐",
    productName: "SpineAlign™ Lumbar Support",
    productPrice: "₹1,299",
    productUrl: "/category/neck-care",
    videoUrl: "https://instagram.com",
    enabled: true,
  },
  {
    id: "reel-4",
    title: "Deep tissue massage gun vs stiff shoulders",
    views: "152K",
    likes: "9.7K",
    thumbnail: "https://images.unsplash.com/photo-1519823551278-64ac92734fb1?auto=format&fit=crop&w=600&h=1067&q=80",
    creator: "@ortho_tips_daily",
    creatorRole: "Sports Rehabilitation Doctor",
    caption: "Demonstrating targeted percussion therapy on chronic shoulder & upper trap knots. Notice how myofascial trigger points immediately release stiffness and boost blood flow! 🎯",
    productName: "Deep Tissue Mini Massage Gun",
    productPrice: "₹2,199",
    productUrl: "/category/neck-care",
    videoUrl: "https://instagram.com",
    enabled: true,
  },
];

export const DEFAULT_REELS_CONFIG: ReelsConfigSettings = {
  enabled: true,
  section_label: "@CervicalPro On Instagram",
  section_title: "Real Relief. Real People.",
  section_subtitle: "Watch how physical therapists, fitness trainers, and desk workers relieve pain with Cervical Pro.",
  instagram_handle: "@CervicalPro",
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
      const targetValue = key ? input : (input as { key: string; value: any }).value;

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
