/**
 * Store Settings Configuration Types & Schemas
 * Single Source of Truth for all Supabase `store_settings` rows.
 * Defines strictly typed structures for all 11+ admin-configurable domains.
 */

// ─── 1. Store Information (store_info) ──────────────────────────────────────
export interface StoreInfo {
  store_name: string;
  tagline: string;
  legal_name: string;
  contact_email: string;
  support_email: string;
  contact_phone: string;
  whatsapp_number: string;
  whatsapp_prefilled_message: string;
  address: {
    line1: string;
    line2: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
  };
  social_links: {
    instagram: string;
    facebook: string;
    twitter: string;
    youtube: string;
    linkedin: string;
    pinterest: string;
  };
  business_hours: string;
  currency: string;
  currency_symbol: string;
  locale: string;
}

// ─── 2. Brand Identity & Colors (theme_config) ──────────────────────────────
export interface ThemeConfig {
  colors: {
    primary: string;
    primary_hover: string;
    primary_dark: string;
    primary_light: string;
    primary_50: string;
    primary_100: string;
    primary_500: string;
    primary_600: string;
    primary_700: string;
    primary_800: string;
    primary_900: string;

    secondary: string;
    secondary_hover: string;

    accent: string;
    accent_hover: string;

    danger: string;
    danger_hover: string;

    success: string;
    warning: string;
    info: string;

    text_primary: string;
    text_secondary: string;
    text_muted: string;
    text_inverse: string;

    bg_primary: string;
    bg_secondary: string;
    bg_tertiary: string;
    bg_dark: string;
    bg_dark_secondary: string;

    border_default: string;
    border_light: string;
    border_focus: string;

    gradient_hero_from: string;
    gradient_hero_via: string;
    gradient_hero_to: string;

    rating_star: string;
    discount_badge: string;
    free_shipping_bar: string;
  };

  border_radius: {
    none: string;
    sm: string;
    md: string;
    lg: string;
    xl: string;
    '2xl': string;
    full: string;
    button: string;
    card: string;
    badge: string;
    input: string;
  };

  shadows: {
    sm: string;
    md: string;
    lg: string;
    xl: string;
    card: string;
    card_hover: string;
    button: string;
    header: string;
    dropdown: string;
  };

  transitions: {
    default: string;
    slow: string;
    bounce: string;
  };
}

// ─── 3. Typography System (typography_config) ────────────────────────────────
export interface TypographyConfig {
  font_families: {
    heading: string;
    body: string;
    accent: string;
    monospace: string;
  };

  google_fonts_import: string;

  font_sizes: {
    h1: string;
    h2: string;
    h3: string;
    h4: string;
    h5: string;
    h6: string;

    body_lg: string;
    body: string;
    body_sm: string;

    caption: string;
    tiny: string;
    overline: string;

    price_large: string;
    price_medium: string;
    price_small: string;

    button_lg: string;
    button_md: string;
    button_sm: string;

    badge: string;
    nav_link: string;
    footer_text: string;
  };

  font_weights: {
    heading_primary: number;
    heading_secondary: number;
    heading_tertiary: number;
    body_regular: number;
    body_medium: number;
    body_semibold: number;
    body_bold: number;
    button: number;
    badge: number;
    price: number;
    nav_link: number;
  };

  line_heights: {
    heading: string;
    body: string;
    tight: string;
    relaxed: string;
  };

  letter_spacing: {
    heading: string;
    body: string;
    overline: string;
    button: string;
    badge: string;
    logo_tagline: string;
  };

  text_transform: {
    overline: string;
    badge: string;
    button: string;
    nav_link: string;
  };
}

// ─── 4. Brand Assets & Logos (brand_assets) ──────────────────────────────────
export interface BrandAssets {
  logo: {
    primary_url: string;
    white_url: string;
    dark_url: string;
    icon_only_url: string;
    width: number;
    height: number;
    alt_text: string;
  };

  favicon: {
    svg_url: string;
    ico_url: string;
    png_192_url: string;
    png_512_url: string;
    apple_touch_url: string;
  };

  og_default_image: string;

  loading_spinner: {
    type: 'default' | 'branded' | 'custom';
    custom_url: string;
    color: string;
  };

  watermark: {
    enabled: boolean;
    image_url: string;
    opacity: number;
    position: 'center' | 'bottom-right' | 'bottom-left';
  };
}

// ─── 5. Homepage & Hero (homepage_config) ───────────────────────────────────
export interface HomepageConfig {
  announcements: {
    enabled: boolean;
    rotation_interval_ms: number;
    items: Array<{
      id: string;
      text: string;
      link: string;
      icon: string;
      bg_color: string;
      text_color: string;
      enabled: boolean;
      order: number;
    }>;
    bar_style: {
      bg_gradient_from: string;
      bg_gradient_to: string;
      text_color: string;
      height: string;
      font_size: string;
      dismissible: boolean;
      dismiss_duration_hours: number;
    };
  };

  hero: {
    layout: 'split' | 'fullwidth' | 'centered' | 'video';
    headline: string;
    headline_highlight_text: string;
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
    background_video_url: string;
    overlay_opacity: number;
    trust_indicators: Array<{
      icon: string;
      text: string;
    }>;
    badge_text: string;
  };

  spotlight_product: {
    enabled: boolean;
    product_id: string;
    section_title: string;
    section_subtitle: string;
    show_countdown: boolean;
    countdown_end_date: string;
    show_bundle_selector: boolean;
    bundles: Array<{
      id: string;
      name: string;
      quantity: number;
      price: number;
      compare_at_price: number;
      badge: string;
      is_default: boolean;
    }>;
  };

  sections_order: string[];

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
  thumbnail_url: string;
  video_url: string;
  creator_name: string;
  creator_handle: string;
  creator_avatar_url: string;
  views_count: number | string;
  likes_count: number | string;
  caption: string;
  product_link: string;
  product_name: string;
  enabled: boolean;
  order: number;
}

export interface ReelsConfig {
  enabled: boolean;
  section_title: string;
  section_subtitle: string;
  items: ReelItem[];
  display: {
    max_visible: number;
    autoplay_on_hover: boolean;
    show_view_count: boolean;
    show_like_count: boolean;
    card_aspect_ratio: string;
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
      children: Array<{
        label: string;
        link: string;
        description: string;
        icon: string;
        image_url: string;
      }>;
      highlight: boolean;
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
      copyright_text: string;
      show_payment_icons: boolean;
      payment_methods: string[];
      additional_links: Array<{
        label: string;
        url: string;
      }>;
    };

    trust_badges: {
      enabled: boolean;
      items: Array<{
        icon: string;
        text: string;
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
  title_template: string;
  default_title: string;
  default_description: string;
  default_keywords: string[];

  og_defaults: {
    site_name: string;
    type: string;
    image: string;
    image_width: number;
    image_height: number;
    locale: string;
  };

  twitter: {
    card_type: string;
    site_handle: string;
    creator_handle: string;
  };

  robots: {
    index: boolean;
    follow: boolean;
    additional: string;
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
    change_frequency: string;
    priority_overrides: Record<string, number>;
  };

  canonical_base_url: string;
}

// ─── 9. Integrations & Third-Party APIs (integrations) ──────────────────────
export interface IntegrationsConfig {
  google_analytics: {
    enabled: boolean;
    measurement_id: string;
    send_page_views: boolean;
    ecommerce_tracking: boolean;
    debug_mode: boolean;
  };

  google_search_console: {
    enabled: boolean;
    verification_token: string;
  };

  google_tag_manager: {
    enabled: boolean;
    container_id: string;
  };

  meta_pixel: {
    enabled: boolean;
    pixel_id: string;
    track_page_views: boolean;
    ecommerce_tracking: boolean;
  };

  razorpay: {
    enabled: boolean;
    key_id: string;
    key_secret_ref: string;
    webhook_secret_ref: string;
    test_mode: boolean;
  };

  shiprocket: {
    enabled: boolean;
    email: string;
    password_ref: string;
    channel_id: string;
  };

  custom_scripts: {
    head_scripts: string;
    body_start_scripts: string;
    body_end_scripts: string;
  };

  webhooks: Array<{
    event: string;
    url: string;
    secret: string;
    enabled: boolean;
  }>;
}

// ─── 10. CRO & Urgency (cro_config) ─────────────────────────────────────────
export interface CROConfig {
  countdown_timer: {
    enabled: boolean;
    end_date: string;
    title: string;
    expired_text: string;
    style: 'minimal' | 'bold' | 'flip';
    position: 'hero' | 'product' | 'both';
  };

  live_viewers: {
    enabled: boolean;
    min_count: number;
    max_count: number;
    update_interval_ms: number;
    text_template: string;
    icon: string;
  };

  stock_urgency: {
    enabled: boolean;
    low_stock_threshold: number;
    text_template: string;
    show_progress_bar: boolean;
    bar_color: string;
  };

  exit_intent_popup: {
    enabled: boolean;
    trigger_delay_ms: number;
    title: string;
    subtitle: string;
    coupon_code: string;
    discount_text: string;
    cta_text: string;
    cta_link: string;
    image_url: string;
    show_once_per_session: boolean;
    cookie_duration_days: number;
  };

  social_proof_toast: {
    enabled: boolean;
    interval_ms: number;
    display_duration_ms: number;
    messages: Array<{
      text: string;
      product_name: string;
      time_ago: string;
    }>;
    randomize: boolean;
  };

  free_shipping_bar: {
    enabled: boolean;
    threshold: number;
    below_text: string;
    above_text: string;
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
    position: 'below_atc' | 'product_footer' | 'both';
  };

  whatsapp_float: {
    enabled: boolean;
    position: 'bottom-right' | 'bottom-left';
    size: 'sm' | 'md' | 'lg';
    pulse_animation: boolean;
    tooltip_text: string;
    show_after_scroll_percent: number;
  };
}

// ─── 11. Checkout Configuration (checkout_config) ───────────────────────────
export interface CheckoutConfig {
  guest_checkout_enabled: boolean;
  cod_enabled: boolean;
  cod_fee: number;
  cod_fee_label: string;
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
}

// ─── 12. Shipping Configuration (shipping_config) ───────────────────────────
export interface ShippingConfig {
  free_shipping_threshold: number;
  default_shipping_charge: number;
  express_shipping_charge: number;

  zones: Array<{
    name: string;
    states: string[];
    standard_days: string;
    express_days: string;
    charge_override: number | null;
  }>;

  display: {
    show_estimated_delivery: boolean;
    show_shipping_calculator: boolean;
    pincode_check_enabled: boolean;
    delivery_text_template: string;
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
export interface EmailTemplatesConfig {
  order_confirmation: {
    subject: string;
    header_text: string;
    footer_text: string;
    show_logo: boolean;
    primary_color: string;
  };
  shipping_notification: {
    subject: string;
    header_text: string;
  };
  abandoned_cart: {
    enabled: boolean;
    delay_hours: number;
    subject: string;
    body_text: string;
    coupon_code: string;
  };
}

// ─── 15. Localization & Labels (localization_config) ────────────────────────
export interface LocalizationConfig {
  default_language: string;
  supported_languages: string[];
  date_format: string;
  time_format: string;
  timezone: string;
  labels: Record<string, string>;
}

// ─── Global Configuration Registry Mapping ──────────────────────────────────
export interface StoreSettingsRegistry {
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
  tax_config: TaxConfig;
  email_templates: EmailTemplatesConfig;
  localization_config: LocalizationConfig;
}

