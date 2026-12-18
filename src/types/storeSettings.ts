import type { OtpWhatsappConfig, AuthConfig } from "./otpMessaging";

/**
 * Store Settings Configuration Types & Schemas
 * Single Source of Truth for all Supabase `store_settings` rows as defined in PRD Section 4.2.
 * Defines strictly typed structures for all 15 admin-configurable domains.
 */

// ─── 1. Store Information (store_info) ──────────────────────────────────────
export interface StoreInfo {
  store_name: string;                    // "Cervical Pro"
  tagline: string;                       // "Orthopedic Tech"
  legal_name: string;                    // "CervicalPro Healthcare Pvt. Ltd."
  contact_email: string;                 // "support@cervicalpro.in"
  support_email: string;                 // "help@cervicalpro.in"
  contact_phone: string;                 // "+91-9876543210"
  whatsapp_number: string;              // "919876543210"
  whatsapp_prefilled_message: string;   // "Hi! I need help with my order"
  address: {
    line1: string;
    line2?: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
  };
  social_links: {
    instagram?: string;
    facebook?: string;
    twitter?: string;
    youtube?: string;
    linkedin?: string;
    pinterest?: string;
  };
  business_hours: string;               // "Mon-Sat, 9 AM - 7 PM IST"
  currency: string;                     // "INR"
  currency_symbol: string;             // "₹"
  locale: string;                       // "en-IN"
}

// ─── 2. Brand Identity & Colors (theme_config) ──────────────────────────────
export interface ThemeConfig {
  colors: {
    primary: string;           // "#4F46E5" — Main brand color
    primary_hover: string;     // "#4338CA"
    primary_dark: string;      // "#3730A3"
    primary_light: string;     // "#EEF2FF"
    primary_50: string;        // "#EEF2FF"
    primary_100: string;       // "#E0E7FF"
    primary_500: string;       // "#4F46E5"
    primary_600: string;       // "#4338CA"
    primary_700: string;       // "#3730A3"
    primary_800: string;       // "#312E81"
    primary_900: string;       // "#1E1B4B"

    secondary: string;         // "#EEF2FF"
    secondary_hover: string;   // "#E0E7FF"

    accent: string;            // "#FDE047" — Urgency/highlight
    accent_hover: string;      // "#EAB308"

    danger: string;            // "#E11D48"
    danger_hover: string;      // "#BE123C"
    sale?: string;             // "#E11D48"

    success: string;           // "#12805C"
    warning: string;           // "#F59E0B"
    info: string;              // "#38BDF8"

    text?: string;             // "#1B1B33"
    text_primary: string;      // "#1B1B33"
    text_secondary: string;    // "#5C5C75"
    text_muted: string;        // "#5C5C75"
    text_inverse: string;      // "#ffffff"

    bg?: string;               // "#FFFFFF"
    bg_primary: string;        // "#ffffff"
    paper?: string;            // "#FAF9F5"
    bg_secondary: string;      // "#FAF9F5"
    surface_muted?: string;    // "#F3F2EC"
    bg_tertiary: string;       // "#F3F2EC"
    dark?: string;             // "#1B1B33"
    bg_dark: string;           // "#1B1B33"
    bg_dark_secondary: string; // "#1B1B33"

    border?: string;           // "#E8E6DD"
    border_default: string;    // "#E8E6DD"
    border_strong?: string;    // "#CFCBBE"
    border_light: string;      // "#E8E6DD"
    border_focus: string;      // "#4F46E5"
    focus?: string;            // "#4F46E5"

    gradient_hero_from: string;    // "#1B1B33"
    gradient_hero_via: string;     // "#2A2A48"
    gradient_hero_to: string;      // "#3730A3"

    rating?: string;           // "#F59E0B"
    rating_star: string;       // "#F59E0B"
    discount_badge: string;    // "#E11D48"
    free_shipping_bar: string; // "#4F46E5"
    [key: string]: string | undefined;
  };

  border_radius: {
    none: string;      // "0px"
    sm: string;        // "6px"
    md: string;        // "10px"
    lg: string;        // "16px"
    xl: string;        // "24px"
    '2xl': string;     // "24px"
    full: string;      // "999px"
    pill?: string;     // "999px"
    button: string;    // "10px"
    card: string;      // "16px"
    badge: string;     // "999px"
    input: string;     // "10px"
    [key: string]: string | undefined;
  };

  shadows: {
    sm: string;
    md: string;
    lg: string;
    xl: string;
    card: string;           // "0 1px 2px rgba(27,27,51,.06), 0 8px 24px rgba(27,27,51,.08)"
    card_hover: string;     // "0 2px 4px rgba(27,27,51,.08), 0 16px 40px rgba(27,27,51,.12)"
    lift?: string;          // "0 2px 4px rgba(27,27,51,.08), 0 16px 40px rgba(27,27,51,.12)"
    sticker?: string;       // "2px 3px 0 rgba(27,27,51,1)"
    button: string;         // "0 1px 2px rgba(27,27,51,.06), 0 4px 12px rgba(79,70,229,.25)"
    header: string;         // "0 1px 3px rgba(27,27,51,0.05)"
    dropdown: string;       // "0 10px 40px rgba(27,27,51,0.12)"
    [key: string]: string | undefined;
  };

  transitions: {
    default: string;     // "all 0.2s ease"
    slow: string;        // "all 0.4s ease"
    bounce: string;      // "all 0.3s cubic-bezier(0.68,-0.55,0.265,1.55)"
    [key: string]: string | undefined;
  };
}

// ─── 3. Typography System (typography_config) ────────────────────────────────
export interface TypographyConfig {
  font_families: {
    heading: string;         // "Fraunces"
    body: string;            // "Inter"
    accent: string;          // "Caveat"
    hand?: string;           // "Caveat"
    monospace: string;       // "JetBrains Mono"
    [key: string]: string | undefined;
  };

  google_fonts_import: string;  // Full Google Fonts URL string

  font_sizes: {
    // Pixel values that get converted to rem
    h1: string;    // "48px"
    h2: string;    // "36px"
    h3: string;    // "30px"
    h4: string;    // "24px"
    h5: string;    // "20px"
    h6: string;    // "18px"

    body_lg: string;   // "18px"
    body: string;      // "16px"
    body_sm: string;   // "14px"

    caption: string;   // "12px"
    tiny: string;      // "10px"
    overline: string;  // "11px"

    price_large: string;   // "32px"
    price_medium: string;  // "24px"
    price_small: string;   // "18px"

    button_lg: string;     // "16px"
    button_md: string;     // "14px"
    button_sm: string;     // "12px"

    badge: string;         // "11px"
    nav_link: string;      // "14px"
    footer_text: string;   // "14px"
  };

  font_weights: {
    heading_primary: number;     // 800 (black)
    heading_secondary: number;   // 700 (bold)
    heading_tertiary: number;    // 600 (semibold)
    body_regular: number;        // 400
    body_medium: number;         // 500
    body_semibold: number;       // 600
    body_bold: number;           // 700
    button: number;              // 600
    badge: number;               // 700
    price: number;               // 700
    nav_link: number;            // 500
  };

  line_heights: {
    heading: string;    // "1.2"
    body: string;       // "1.6"
    tight: string;      // "1.3"
    relaxed: string;    // "1.75"
  };

  letter_spacing: {
    heading: string;        // "-0.02em"
    body: string;           // "0"
    overline: string;       // "0.15em"
    button: string;         // "0.02em"
    badge: string;          // "0.05em"
    logo_tagline: string;   // "0.2em"
  };

  text_transform: {
    overline: string;    // "uppercase"
    badge: string;       // "uppercase"
    button: string;      // "none"
    nav_link: string;    // "none"
  };
}

// ─── 4. Brand Assets & Logos (brand_assets) ──────────────────────────────────
export interface BrandAssets {
  logo: {
    primary_url: string;           // Full color logo (Supabase Storage URL)
    white_url: string;             // White version for dark backgrounds
    dark_url: string;              // Dark version for light backgrounds
    icon_only_url: string;         // Square icon without text
    width: number;                 // Display width in px (e.g., 160)
    height: number;                // Display height in px (e.g., 40)
    alt_text: string;              // "Cervical Pro - Orthopedic Tech"
  };

  favicon: {
    svg_url: string;               // SVG favicon (preferred)
    ico_url: string;               // .ico fallback for older browsers
    png_192_url: string;           // 192x192 PNG for Android
    png_512_url: string;           // 512x512 PNG for PWA splash
    apple_touch_url: string;       // 180x180 Apple Touch Icon
  };

  og_default_image: string;        // Default Open Graph share image URL

  loading_spinner: {
    type: 'default' | 'branded' | 'custom';
    custom_url: string;             // Custom loading animation GIF/SVG
    color: string;                  // Spinner color (uses primary if empty)
  };

  watermark: {
    enabled: boolean;
    image_url: string;
    opacity: number;               // 0.0 - 1.0
    position: 'center' | 'bottom-right' | 'bottom-left';
  };
}

// ─── 5. Homepage & Hero (homepage_config) ───────────────────────────────────
export interface HomepageConfig {
  announcements: {
    enabled: boolean;
    rotation_interval_ms: number;  // 5000
    items: Array<{
      id: string;
      text: string;               // "🚚 Free Shipping on orders above ₹999"
      link: string;               // "/products"
      icon: string;               // Emoji or Lucide icon name
      bg_color?: string;          // Override announcement bar color per message
      text_color?: string;
      enabled: boolean;
      order: number;
    }>;
    bar_style: {
      bg_gradient_from: string;
      bg_gradient_to: string;
      text_color: string;
      height: string;              // "40px"
      font_size: string;           // "13px"
      dismissible: boolean;
      dismiss_duration_hours: number; // 24
    };
  };

  hero: {
    layout: 'split' | 'fullwidth' | 'centered' | 'video';
    headline: string;
    headline_highlight_text: string;     // Word(s) to color with primary
    subheadline: string;
    primary_cta: {
      text: string;
      link: string;
      style: 'solid' | 'outline' | 'gradient';
    };
    secondary_cta: {
      text: string;
      link: string;
      style: 'solid' | 'outline' | 'text';
    };
    background_image_url: string;
    background_video_url?: string;
    overlay_opacity: number;        // 0.0 - 1.0
    trust_indicators: Array<{
      icon: string;
      text: string;
    }>;
    badge_text: string;             // "⚡ Limited Time Offer"
  };

  spotlight_product: {
    enabled: boolean;
    product_id: string;            // UUID of featured product
    section_title: string;
    section_subtitle: string;
    show_countdown: boolean;
    countdown_end_date: string;    // ISO 8601
    show_bundle_selector: boolean;
    bundles: Array<{
      id: string;
      name: string;
      quantity: number;
      price: number;
      compare_at_price: number;
      badge?: string;              // "MOST POPULAR"
      is_default: boolean;
    }>;
  };

  sections_order: string[];        // ["hero", "trust_bar", "spotlight", "categories", "reels", "testimonials", "faq"]

  trust_bar: {
    enabled: boolean;
    items: Array<{
      icon: string;
      title: string;
      subtitle: string;
    }>;
  };

  testimonials: {
    enabled: boolean;
    section_title: string;
    section_subtitle: string;
    items: Array<{
      id: string;
      name: string;
      location: string;
      avatar_url: string;
      rating: number;
      title?: string;
      text: string;
      date: string;
      verified: boolean;
      product_name: string;
    }>;
  };

  faq: {
    enabled: boolean;
    section_title: string;
    section_subtitle: string;
    items: Array<{
      question: string;
      answer: string;
      order: number;
    }>;
  };
}

// ─── 6. Reels Configuration (reels_config) ──────────────────────────────────
export interface ReelItem {
  id: string;
  title?: string;
  thumbnail_url: string;
  video_url: string;
  creator_name: string;
  creator_handle: string;
  creator_role?: string;
  creator_avatar_url: string;
  views_count: number | string;
  likes_count: number | string;
  caption: string;
  product_link: string;
  product_name: string;
  product_price?: string;
  enabled: boolean;
  order: number;
}

export interface ReelsConfig {
  enabled: boolean;
  section_title: string;
  section_subtitle: string;
  items: ReelItem[];
  display: {
    max_visible: number;         // 6
    autoplay_on_hover: boolean;
    show_view_count: boolean;
    show_like_count: boolean;
    card_aspect_ratio: string;   // "9/16"
  };
}

// ─── 7. Navigation & Layout (navigation_config) ─────────────────────────────
export interface NavigationConfig {
  header: {
    layout: 'standard' | 'centered' | 'minimal';
    sticky: boolean;
    transparent_on_hero: boolean;
    show_search: boolean;
    show_wishlist: boolean;
    show_cart_count: boolean;

    main_nav: Array<{
      id: string;
      label: string;
      link: string;
      type: 'link' | 'dropdown' | 'megamenu';
      children?: Array<{
        label: string;
        link: string;
        description?: string;
        icon?: string;
        image_url?: string;
      }>;
      highlight: boolean;        // Makes the link a button-style CTA
      order: number;
    }>;

    top_bar: {
      enabled: boolean;
      left_text: string;
      right_links: Array<{
        label: string;
        link: string;
      }>;
    };
  };

  footer: {
    layout: '4-column' | '3-column' | 'simple';
    show_newsletter: boolean;
    newsletter_title: string;
    newsletter_subtitle: string;
    newsletter_placeholder: string;
    newsletter_button_text: string;

    columns: Array<{
      title: string;
      links: Array<{
        label: string;
        url: string;
        is_external: boolean;
      }>;
    }>;

    bottom_bar: {
      copyright_text: string;     // "© 2025 {store_name}. All rights reserved."
      show_payment_icons: boolean;
      payment_methods: string[];  // ["visa", "mastercard", "upi", "cod"]
      additional_links: Array<{
        label: string;
        url: string;
      }>;
    };

    trust_badges: {
      enabled: boolean;
      items: Array<{
        icon: string;
        text?: string;
        title?: string;
        subtitle?: string;
      }>;
    };
  };

  mobile_drawer: {
    show_search: boolean;
    show_account: boolean;
    show_categories_expanded: boolean;
    custom_links: Array<{
      label: string;
      link: string;
      icon: string;
    }>;
  };
}

// ─── 8. SEO Defaults (seo_defaults) ─────────────────────────────────────────
export interface SEODefaults {
  title_template: string;          // "{page_title} | {store_name}"
  default_title: string;           // "Cervical Pro — Premium Orthopedic Devices"
  default_description: string;     // "Shop clinically-tested cervical traction..."
  default_keywords: string[];      // ["cervical traction", "neck pain relief", ...]

  og_defaults: {
    site_name: string;
    type: string;                  // "website"
    image: string;                 // Supabase Storage URL
    image_width: number;           // 1200
    image_height: number;          // 630
    locale: string;                // "en_IN"
  };

  twitter: {
    card_type: string;             // "summary_large_image"
    site_handle: string;           // "@cervicalpro"
    creator_handle?: string;
  };

  robots: {
    index: boolean;
    follow: boolean;
    additional?: string;           // "max-image-preview:large"
  };

  structured_data: {
    organization: {
      name: string;
      url: string;
      logo: string;
      contact_type: string;
      telephone: string;
      area_served: string;
    };
    breadcrumb_enabled: boolean;
    product_schema_enabled: boolean;
    faq_schema_enabled: boolean;
    local_business: {
      enabled: boolean;
      type: string;
      price_range: string;
    };
  };

  sitemap: {
    auto_generate: boolean;
    exclude_paths: string[];
    change_frequency: string;      // "weekly"
    priority_overrides: Record<string, number>;
  };

  canonical_base_url: string;      // "https://cervicalpro.in"
}

// ─── 9. Integrations & Third-Party APIs (integrations) ──────────────────────
export interface IntegrationsConfig {
  google_analytics: {
    enabled: boolean;
    measurement_id: string;        // "G-XXXXXXXXXX"
    send_page_views: boolean;
    ecommerce_tracking: boolean;
    debug_mode: boolean;
  };

  google_search_console: {
    enabled: boolean;
    verification_token: string;    // Meta tag content value
  };

  google_tag_manager: {
    enabled: boolean;
    container_id: string;          // "GTM-XXXXXXX"
  };

  meta_pixel: {
    enabled: boolean;
    pixel_id: string;              // "1234567890"
    track_page_views: boolean;
    ecommerce_tracking: boolean;
  };

  razorpay: {
    enabled: boolean;
    key_id: string;
    key_secret_ref?: string;       // Reference to Supabase Vault secret
    webhook_secret_ref?: string;
    test_mode: boolean;
  };

  shiprocket: {
    enabled: boolean;
    email: string;
    password_ref?: string;         // Reference to Supabase Vault secret
    channel_id: string;
  };

  custom_scripts: {
    head_scripts: string;          // Raw HTML/JS to inject in <head>
    body_start_scripts: string;    // After opening <body>
    body_end_scripts: string;      // Before closing </body>
  };

  webhooks: Array<{
    event: string;                 // "order.created", "order.fulfilled"
    url: string;
    secret: string;
    enabled: boolean;
  }>;
}

// ─── 10. CRO & Urgency (cro_config) ─────────────────────────────────────────
export interface CROConfig {
  countdown_timer: {
    enabled: boolean;
    end_date: string;              // ISO 8601
    title: string;
    expired_text: string;
    style: 'minimal' | 'bold' | 'flip';
    position: 'hero' | 'product' | 'both';
  };

  live_viewers: {
    enabled: boolean;
    min_count: number;             // 12
    max_count: number;             // 48
    update_interval_ms: number;    // 5000
    text_template: string;         // "{count} people viewing this right now"
    icon: string;                  // "eye"
  };

  stock_urgency: {
    enabled: boolean;
    low_stock_threshold: number;   // 10
    text_template: string;         // "Only {count} left in stock!"
    show_progress_bar: boolean;
    bar_color: string;
  };

  exit_intent_popup: {
    enabled: boolean;
    trigger_delay_ms: number;      // 3000
    title: string;
    subtitle: string;
    coupon_code: string;
    discount_text: string;
    cta_text: string;
    cta_link: string;
    image_url: string;
    show_once_per_session: boolean;
    cookie_duration_days: number;   // 7
  };

  social_proof_toast: {
    enabled: boolean;
    interval_ms: number;           // 8000
    display_duration_ms: number;   // 5000
    messages: Array<{
      text: string;                // "Rahul from Mumbai just bought..."
      product_name: string;
      time_ago: string;
      image_url?: string;
      product_link?: string;
    }>;
    randomize: boolean;
  };

  free_shipping_bar: {
    enabled: boolean;
    threshold: number;             // 999
    below_text: string;            // "Add ₹{remaining} more for FREE shipping!"
    above_text: string;            // "🎉 You've unlocked FREE shipping!"
    bar_color: string;
    position: 'top' | 'cart';
  };

  trust_badges: {
    enabled: boolean;
    items: Array<{
      icon: string;
      title: string;
      subtitle: string;
    }>;
    position?: 'below_atc' | 'product_footer' | 'both';
  };

  whatsapp_float: {
    enabled: boolean;
    position: 'bottom-right' | 'bottom-left';
    size: 'sm' | 'md' | 'lg';
    pulse_animation: boolean;
    tooltip_text: string;
    show_after_scroll_percent: number;  // 20
  };

  product_highlights?: {
    enabled: boolean;
    items: string[];
  };
}

// ─── 11. Checkout Configuration (checkout_config) ───────────────────────────
export interface CheckoutConfig {
  guest_checkout_enabled: boolean;
  cod_enabled: boolean;
  cod_fee: number;                  // 49
  cod_fee_label: string;           // "COD Convenience Fee"
  online_discount_enabled: boolean;
  online_discount_amount: number;
  online_discount_label: string;

  order_notes_enabled: boolean;
  gift_wrap_enabled: boolean;
  gift_wrap_fee: number;

  min_order_amount: number;
  max_order_amount: number;

  terms_checkbox_text: string;
  terms_link: string;

  success_page: {
    title: string;
    message: string;
    show_confetti: boolean;
    show_order_tracking: boolean;
    cross_sell_enabled: boolean;
  };

  security?: {
    enforce_signature_verification?: boolean;
    idempotency_protection?: boolean;
    session_timeout_minutes?: number;
    max_cod_order_limit?: number;
    require_otp_for_cod?: boolean;
  };

  flows?: {
    upi_fast_intent?: boolean;
    partial_deposit_enabled?: boolean;
    partial_deposit_amount?: number;
    abandoned_payment_recovery?: boolean;
    allow_payment_retry?: boolean;
    discount_type?: 'flat' | 'percentage';
  };

  gateways?: {
    active_provider?: 'razorpay' | 'cod' | 'stripe';
    auto_capture?: boolean;
  };
}

// ─── 12. Shipping Configuration (shipping_config) ───────────────────────────
export interface ShippingConfig {
  free_shipping_threshold: number;    // 999
  default_shipping_charge: number;    // 79
  express_shipping_charge: number;    // 149

  zones: Array<{
    name: string;                     // "Metro"
    states: string[];
    standard_days: string;            // "2-4"
    express_days: string;             // "1-2"
    charge_override: number | null;
  }>;

  display: {
    show_estimated_delivery: boolean;
    show_shipping_calculator: boolean;
    pincode_check_enabled: boolean;
    delivery_text_template: string;   // "Estimated delivery by {date}"
  };
}

// ─── 13. Tax Configuration (tax_config) ─────────────────────────────────────
export interface TaxConfig {
  gst_enabled: boolean;
  gst_rate: number;
  prices_include_tax: boolean;
  show_tax_on_product: boolean;
  tax_label: string;
  hsn_code_default: string;
}

// ─── 14. Email Templates (email_templates) ──────────────────────────────────
export type EmailHeaderStyle = 'dark_ink' | 'indigo' | 'paper';

export type EmailEventType =
  | 'order_confirmation'
  | 'shipping_update'
  | 'delivery_confirmation'
  | 'review_request'
  | 'abandoned_cart'
  | 'welcome'
  | 'custom';

export interface CustomEmailTemplate {
  id: string;
  name: string;
  description?: string;
  trigger_event: EmailEventType;
  status?: 'active' | 'draft';
  subject: string;
  preheader?: string;
  badge_text?: string;
  header_text: string;
  body_text: string;
  callout_title?: string;
  callout_text?: string;
  coupon_code?: string;
  cta_text?: string;
  cta_url?: string;
  footer_note?: string;
  show_order_summary?: boolean;
  show_shipping_box?: boolean;
  show_tracking_box?: boolean;
  updated_at?: string;
}

export interface EmailBrandingConfig {
  show_logo: boolean;
  logo_url?: string;
  logo_width?: number;
  show_tagline?: boolean;
  header_style?: EmailHeaderStyle;
  primary_color: string;
  accent_color?: string;
  footer_text: string;
  support_email?: string;
}

export interface EmailTemplatesConfig {
  branding?: EmailBrandingConfig;
  active_variants?: Partial<Record<Exclude<EmailEventType, 'custom'>, string>>;
  custom_templates?: CustomEmailTemplate[];
  order_confirmation: {
    subject: string;
    preheader?: string;
    badge_text?: string;
    header_text: string;
    body_text?: string;
    cta_text?: string;
    footer_text: string;
    show_logo: boolean;
    primary_color: string;
  };
  shipping_notification: {
    subject: string;
    preheader?: string;
    badge_text?: string;
    header_text: string;
    body_text?: string;
    cta_text?: string;
    footer_note?: string;
  };
  delivery_confirmation?: {
    subject: string;
    preheader?: string;
    badge_text?: string;
    header_text: string;
    body_text?: string;
    review_prompt_text?: string;
    cta_text?: string;
    cta_url?: string;
  };
  review_request?: {
    subject: string;
    preheader?: string;
    badge_text?: string;
    header_text: string;
    body_text?: string;
    prompt_text?: string;
    cta_text?: string;
    cta_url?: string;
  };
  abandoned_cart: {
    enabled: boolean;
    delay_hours: number;
    subject: string;
    preheader?: string;
    badge_text?: string;
    header_text?: string;
    body_text: string;
    coupon_code?: string;
    cta_text?: string;
  };
  welcome?: {
    subject: string;
    preheader?: string;
    badge_text?: string;
    header_text: string;
    body_text?: string;
    offer_text?: string;
    coupon_code?: string;
    cta_text?: string;
    cta_url?: string;
  };
}

// ─── 15. Localization & Labels (localization_config) ────────────────────────
export interface LocalizationConfig {
  default_language: string;        // "en"
  supported_languages: string[];
  date_format: string;             // "DD MMM YYYY"
  time_format: string;             // "12h"
  timezone: string;                // "Asia/Kolkata"

  labels: {
    add_to_cart?: string;           // "Add to Cart"
    buy_now?: string;               // "Buy Now"
    out_of_stock?: string;          // "Out of Stock"
    free_shipping?: string;         // "Free Shipping"
    sale?: string;                  // "Sale"
    new?: string;                   // "New"
    bestseller?: string;            // "Bestseller"
    reviews?: string;               // "Reviews"
    description?: string;           // "Description"
    specifications?: string;        // "Specifications"
    related_products?: string;      // "You May Also Like"
    search_placeholder?: string;    // "Search for products..."
    empty_cart?: string;            // "Your cart is empty"
    continue_shopping?: string;     // "Continue Shopping"
    proceed_to_checkout?: string;   // "Proceed to Checkout"
    order_summary?: string;         // "Order Summary"
    [key: string]: string | undefined;
  };
}

// ─── Master Key Type & Store Settings Map ───────────────────────────────────

export type StoreSettingsKey =
  | 'store_info'
  | 'theme_config'
  | 'typography_config'
  | 'brand_assets'
  | 'homepage_config'
  | 'reels_config'
  | 'navigation_config'
  | 'seo_defaults'
  | 'integrations'
  | 'cro_config'
  | 'checkout_config'
  | 'shipping_config'
  | 'email_templates'
  | 'localization_config'
  | 'tax_config'
  | 'otp_whatsapp_config'
  | 'auth_config';

export interface StoreSettingsMap {
  store_info: StoreInfo;
  theme_config: ThemeConfig;
  typography_config: TypographyConfig;
  brand_assets: BrandAssets;
  homepage_config: HomepageConfig;
  reels_config: ReelsConfig;
  navigation_config: NavigationConfig;
  seo_defaults: SEODefaults;
  integrations: IntegrationsConfig;
  cro_config: CROConfig;
  checkout_config: CheckoutConfig;
  shipping_config: ShippingConfig;
  email_templates: EmailTemplatesConfig;
  localization_config: LocalizationConfig;
  tax_config: TaxConfig;
  otp_whatsapp_config: OtpWhatsappConfig;
  auth_config: AuthConfig;
}

/**
 * Backward compatibility alias for StoreSettingsMap
 */
export type StoreSettingsRegistry = StoreSettingsMap;
