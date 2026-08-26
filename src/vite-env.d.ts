/// <reference types="vite/client" />

interface ImportMetaEnv {
  // Core Backend: Supabase
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;

  // Application Meta
  readonly VITE_APP_URL: string;
  readonly VITE_APP_NAME: string;
  readonly VITE_APP_ENV: "development" | "staging" | "production" | "test";

  // Shopify Storefront Integration
  readonly VITE_SHOPIFY_SHOP_DOMAIN?: string;
  readonly VITE_SHOPIFY_STOREFRONT_ACCESS_TOKEN?: string;
  readonly VITE_SHOPIFY_PRODUCT_HANDLE?: string;

  // Customer Support & Contact
  readonly VITE_CONTACT_EMAIL?: string;
  readonly VITE_CONTACT_PHONE?: string;
  readonly VITE_CONTACT_WHATSAPP?: string;

  // Payment Gateways
  readonly VITE_RAZORPAY_KEY_ID?: string;
  readonly VITE_STRIPE_PUBLISHABLE_KEY?: string;
  readonly VITE_CASHFREE_APP_ID?: string;

  // Analytics & Tracking
  readonly VITE_GOOGLE_ANALYTICS_ID?: string;
  readonly VITE_FACEBOOK_PIXEL_ID?: string;
  readonly VITE_GOOGLE_SEARCH_CONSOLE_VERIFICATION?: string;

  // Feature Flags
  readonly VITE_ENABLE_MOCK_FALLBACK?: string;
  readonly VITE_DEBUG_LOGGING?: string;
  readonly VITE_ENABLE_ANALYTICS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
