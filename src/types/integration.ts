/**
 * Integration Configuration Type Definitions
 * Models the `integrations` JSON schema stored in `store_settings` (PRD Section 12.10).
 */

export interface GA4Config {
  enabled: boolean;
  measurement_id: string; // e.g. "G-XXXXXXXXXX"
}

export interface GoogleSearchConsoleConfig {
  enabled: boolean;
  verification_code: string; // e.g. "google-site-verification=XXXXX"
}

export interface MetaPixelConfig {
  enabled: boolean;
  pixel_id: string; // e.g. "123456789012345"
}

export type ShopifyCheckoutMode = "native" | "shopify";

export interface ShopifyConfig {
  enabled: boolean;
  shop_domain: string; // e.g. "store.myshopify.com"
  storefront_access_token: string;
  admin_access_token: string;
  webhook_secret: string;
  checkout_mode: ShopifyCheckoutMode;
  last_sync_at?: string;
}

export interface RazorpayConfig {
  enabled: boolean;
  key_id: string;
  key_secret: string;
  webhook_secret: string;
  test_mode: boolean;
}

export interface StripeConfig {
  enabled: boolean;
  publishable_key: string;
  secret_key: string;
  webhook_secret: string;
}

export interface CashfreeConfig {
  enabled: boolean;
  app_id: string;
  secret_key: string;
  test_mode: boolean;
}

export type PaymentActiveProvider = "razorpay" | "stripe" | "cashfree" | "cod";

export interface PaymentIntegrationConfig {
  active_provider: PaymentActiveProvider;
  razorpay: RazorpayConfig;
  stripe: StripeConfig;
  cashfree?: CashfreeConfig;
  cod_enabled: boolean;
  cod_surcharge: number;
}

export interface ShiprocketConfig {
  enabled: boolean;
  email: string;
  password?: string;
  webhook_token: string;
}

export interface DelhiveryConfig {
  enabled: boolean;
  api_key: string;
  warehouse_name: string;
}

export interface NimbuspostConfig {
  enabled: boolean;
  api_key: string;
}

export type LogisticsActiveProvider = "shiprocket" | "delhivery" | "nimbuspost";

export interface LogisticsIntegrationConfig {
  active_provider: LogisticsActiveProvider;
  shiprocket: ShiprocketConfig;
  delhivery: DelhiveryConfig;
  nimbuspost?: NimbuspostConfig;
}

export interface ResendConfig {
  enabled: boolean;
  api_key: string;
  from_name: string;
  from_email: string;
  reply_to?: string;
}

export interface SendgridConfig {
  enabled: boolean;
  api_key: string;
  from_name: string;
  from_email: string;
}

export type EmailActiveProvider = "resend" | "sendgrid" | "supabase";

export interface EmailIntegrationConfig {
  active_provider: EmailActiveProvider;
  resend: ResendConfig;
  sendgrid?: SendgridConfig;
}

/**
 * Root JSON configuration object stored in `store_settings` where key = 'integrations'.
 */
export interface IntegrationsSettings {
  ga4: GA4Config;
  google_search_console: GoogleSearchConsoleConfig;
  meta_pixel: MetaPixelConfig;
  shopify: ShopifyConfig;
  payment: PaymentIntegrationConfig;
  logistics: LogisticsIntegrationConfig;
  email: EmailIntegrationConfig;
}

/**
 * Default fallback integrations state for fresh initialization.
 */
export const DEFAULT_INTEGRATIONS_SETTINGS: IntegrationsSettings = {
  ga4: {
    enabled: false,
    measurement_id: "",
  },
  google_search_console: {
    enabled: false,
    verification_code: "",
  },
  meta_pixel: {
    enabled: false,
    pixel_id: "",
  },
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
    razorpay: {
      enabled: true,
      key_id: "",
      key_secret: "",
      webhook_secret: "",
      test_mode: true,
    },
    stripe: {
      enabled: false,
      publishable_key: "",
      secret_key: "",
      webhook_secret: "",
    },
    cod_enabled: true,
    cod_surcharge: 0,
  },
  logistics: {
    active_provider: "shiprocket",
    shiprocket: {
      enabled: false,
      email: "",
      webhook_token: "",
    },
    delhivery: {
      enabled: false,
      api_key: "",
      warehouse_name: "",
    },
  },
  email: {
    active_provider: "resend",
    resend: {
      enabled: false,
      api_key: "",
      from_name: "Cervical Pro",
      from_email: "orders@cervicalpro.com",
    },
  },
};
