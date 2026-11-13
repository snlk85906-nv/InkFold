-- ============================================================================
-- CERVICAL PRO — SUPABASE SEED SQL (PRD v2.0 Phase 1)
-- Store Settings, Triggers, RLS Policies, 15 Master Config Keys & CMS Pages
-- ============================================================================

-- Ensure pgcrypto extension is enabled for gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. TABLE: store_settings
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.store_settings (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    key TEXT NOT NULL UNIQUE,
    value JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_store_settings_key ON public.store_settings(key);

-- ============================================================================
-- 2. TABLE: pages (CMS Pages System)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.pages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    content TEXT,
    excerpt TEXT,
    featured_image_url TEXT,
    status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
    seo_title TEXT,
    seo_description TEXT,
    seo_keywords TEXT[],
    og_image_url TEXT,
    canonical_url TEXT,
    no_index BOOLEAN DEFAULT false,
    template TEXT DEFAULT 'default',
    show_in_navigation BOOLEAN DEFAULT false,
    navigation_label TEXT,
    navigation_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    published_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pages_slug ON public.pages(slug);

-- ============================================================================
-- 3. AUTO-UPDATE TRIGGER FUNCTION FOR updated_at
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_store_settings_updated_at ON public.store_settings;
CREATE TRIGGER set_store_settings_updated_at
    BEFORE UPDATE ON public.store_settings
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS set_pages_updated_at ON public.pages;
CREATE TRIGGER set_pages_updated_at
    BEFORE UPDATE ON public.pages
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 4. ENABLE ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pages ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 5. RLS POLICIES
-- ============================================================================

-- 5A. store_settings: Public read for store_settings (USING true)
DROP POLICY IF EXISTS "Public read for store_settings" ON public.store_settings;
CREATE POLICY "Public read for store_settings"
    ON public.store_settings
    FOR SELECT
    USING (true);

-- 5B. store_settings: Admin-only write (check auth.uid() against profiles table with role 'admin' or 'super_admin')
DROP POLICY IF EXISTS "Admin-only write for store_settings" ON public.store_settings;
CREATE POLICY "Admin-only write for store_settings"
    ON public.store_settings
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
              AND profiles.role IN ('admin', 'super_admin')
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
              AND profiles.role IN ('admin', 'super_admin')
        )
    );

-- 5C. pages: Public read published pages
DROP POLICY IF EXISTS "Public read published pages" ON public.pages;
CREATE POLICY "Public read published pages"
    ON public.pages
    FOR SELECT
    USING (status = 'published');

-- 5D. pages: Admin manage pages
DROP POLICY IF EXISTS "Admin manage pages" ON public.pages;
CREATE POLICY "Admin manage pages"
    ON public.pages
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
              AND profiles.role IN ('admin', 'super_admin')
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
              AND profiles.role IN ('admin', 'super_admin')
        )
    );

-- ============================================================================
-- 6. INSERT SEED DATA FOR ALL 15 CONFIGURATION KEYS (PRD Section 19.1 & Section 9.1)
-- ============================================================================

-- 1. store_info (Cervical Pro defaults)
INSERT INTO public.store_settings (key, value) VALUES
('store_info', '{
  "store_name": "Cervical Pro",
  "tagline": "Orthopedic Tech",
  "legal_name": "CervicalPro Healthcare Pvt. Ltd.",
  "contact_email": "support@cervicalpro.in",
  "support_email": "help@cervicalpro.in",
  "contact_phone": "+91-9876543210",
  "whatsapp_number": "919876543210",
  "whatsapp_prefilled_message": "Hi! I need help with my order",
  "address": {
    "line1": "123 Health Street",
    "line2": "Medical District",
    "city": "Mumbai",
    "state": "Maharashtra",
    "pincode": "400001",
    "country": "India"
  },
  "social_links": {
    "instagram": "https://instagram.com/cervicalpro",
    "facebook": "https://facebook.com/cervicalpro",
    "twitter": "",
    "youtube": "",
    "linkedin": "",
    "pinterest": ""
  },
  "business_hours": "Mon-Sat, 9 AM - 7 PM IST",
  "currency": "INR",
  "currency_symbol": "₹",
  "locale": "en-IN"
}'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 2. theme_config (all emerald colors, border radii, shadows)
INSERT INTO public.store_settings (key, value) VALUES
('theme_config', '{
  "colors": {
    "primary": "#00b67a",
    "primary_hover": "#009a67",
    "primary_dark": "#008a5c",
    "primary_light": "#e6f7f0",
    "primary_50": "#e6f7f0",
    "primary_100": "#ccefe1",
    "primary_500": "#00b67a",
    "primary_600": "#009a67",
    "primary_700": "#008a5c",
    "primary_800": "#006b47",
    "primary_900": "#004d33",
    "secondary": "#22c55e",
    "secondary_hover": "#16a34a",
    "accent": "#f59e0b",
    "accent_hover": "#d97706",
    "danger": "#ef4444",
    "danger_hover": "#dc2626",
    "success": "#22c55e",
    "warning": "#f59e0b",
    "info": "#3b82f6",
    "text_primary": "#0f172a",
    "text_secondary": "#64748b",
    "text_muted": "#94a3b8",
    "text_inverse": "#ffffff",
    "bg_primary": "#ffffff",
    "bg_secondary": "#f8fafc",
    "bg_tertiary": "#f1f5f9",
    "bg_dark": "#020617",
    "bg_dark_secondary": "#0f172a",
    "border_default": "#e2e8f0",
    "border_light": "#f1f5f9",
    "border_focus": "#00b67a",
    "gradient_hero_from": "#020617",
    "gradient_hero_via": "#0f172a",
    "gradient_hero_to": "#064e3b",
    "rating_star": "#fbbf24",
    "discount_badge": "#ef4444",
    "free_shipping_bar": "#00b67a"
  },
  "border_radius": {
    "none": "0px",
    "sm": "4px",
    "md": "8px",
    "lg": "12px",
    "xl": "16px",
    "2xl": "24px",
    "full": "9999px",
    "button": "12px",
    "card": "16px",
    "badge": "9999px",
    "input": "8px"
  },
  "shadows": {
    "sm": "0 1px 2px rgba(0,0,0,0.05)",
    "md": "0 4px 6px rgba(0,0,0,0.07)",
    "lg": "0 10px 15px rgba(0,0,0,0.1)",
    "xl": "0 20px 25px rgba(0,0,0,0.12)",
    "card": "0 1px 3px rgba(0,0,0,0.06)",
    "card_hover": "0 20px 60px rgba(0,0,0,0.12)",
    "button": "0 4px 14px rgba(0,182,122,0.4)",
    "header": "0 1px 3px rgba(0,0,0,0.05)",
    "dropdown": "0 10px 40px rgba(0,0,0,0.12)"
  },
  "transitions": {
    "default": "all 0.2s ease",
    "slow": "all 0.4s ease",
    "bounce": "all 0.3s cubic-bezier(0.68,-0.55,0.265,1.55)"
  }
}'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 3. typography_config (Montserrat headings, Inter body, all sizes/weights)
INSERT INTO public.store_settings (key, value) VALUES
('typography_config', '{
  "font_families": {
    "heading": "Montserrat",
    "body": "Inter",
    "accent": "Inter",
    "monospace": "JetBrains Mono"
  },
  "google_fonts_import": "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Montserrat:wght@600;700;800&display=swap",
  "font_sizes": {
    "h1": "48px", "h2": "36px", "h3": "30px", "h4": "24px", "h5": "20px", "h6": "18px",
    "body_lg": "18px", "body": "16px", "body_sm": "14px",
    "caption": "12px", "tiny": "10px", "overline": "11px",
    "price_large": "32px", "price_medium": "24px", "price_small": "18px",
    "button_lg": "16px", "button_md": "14px", "button_sm": "12px",
    "badge": "11px", "nav_link": "14px", "footer_text": "14px"
  },
  "font_weights": {
    "heading_primary": 800, "heading_secondary": 700, "heading_tertiary": 600,
    "body_regular": 400, "body_medium": 500, "body_semibold": 600, "body_bold": 700,
    "button": 600, "badge": 700, "price": 700, "nav_link": 500
  },
  "line_heights": {
    "heading": "1.2", "body": "1.6", "tight": "1.3", "relaxed": "1.75"
  },
  "letter_spacing": {
    "heading": "-0.02em", "body": "0", "overline": "0.15em",
    "button": "0.02em", "badge": "0.05em", "logo_tagline": "0.2em"
  },
  "text_transform": {
    "overline": "uppercase", "badge": "uppercase", "button": "none", "nav_link": "none"
  }
}'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 4. brand_assets (empty URLs, defaults for dimensions)
INSERT INTO public.store_settings (key, value) VALUES
('brand_assets', '{
  "logo": {
    "primary_url": "",
    "white_url": "",
    "dark_url": "",
    "icon_only_url": "",
    "width": 160,
    "height": 40,
    "alt_text": "Cervical Pro - Orthopedic Tech"
  },
  "favicon": {
    "svg_url": "",
    "ico_url": "",
    "png_192_url": "",
    "png_512_url": "",
    "apple_touch_url": ""
  },
  "og_default_image": "",
  "loading_spinner": {
    "type": "default",
    "custom_url": "",
    "color": ""
  },
  "watermark": {
    "enabled": false,
    "image_url": "",
    "opacity": 0.1,
    "position": "bottom-right"
  }
}'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 5. homepage_config (hero, announcements, trust bar, testimonials, FAQ)
INSERT INTO public.store_settings (key, value) VALUES
('homepage_config', '{
  "announcements": {
    "enabled": true,
    "rotation_interval_ms": 5000,
    "items": [
      {
        "id": "ann-1",
        "text": "⚡ Flash Sale: Flat 10% OFF with code WELCOME10 | Free Express Shipping Across India",
        "link": "/products",
        "icon": "zap",
        "bg_color": "",
        "text_color": "",
        "enabled": true,
        "order": 1
      },
      {
        "id": "ann-2",
        "text": "🛡️ 30-Day Risk-Free Trial & Doctor Recommended Cervical Traction",
        "link": "/about",
        "icon": "shield-check",
        "bg_color": "",
        "text_color": "",
        "enabled": true,
        "order": 2
      }
    ],
    "bar_style": {
      "bg_gradient_from": "#059669",
      "bg_gradient_to": "#0f766e",
      "text_color": "#ffffff",
      "height": "40px",
      "font_size": "13px",
      "dismissible": true,
      "dismiss_duration_hours": 24
    }
  },
  "hero": {
    "layout": "split",
    "headline": "Doctor-Engineered Cervical Traction & Decompression",
    "headline_highlight_text": "Cervical Traction",
    "subheadline": "Relieve pinched nerves, neck stiffness, and disc compression in just 15 minutes a day at home.",
    "primary_cta": {
      "text": "Explore Medical Devices",
      "link": "/products",
      "style": "solid"
    },
    "secondary_cta": {
      "text": "How It Works",
      "link": "/about",
      "style": "outline"
    },
    "background_image_url": "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=1200&q=80",
    "background_video_url": "",
    "overlay_opacity": 0.3,
    "trust_indicators": [
      { "icon": "check-circle", "text": "Physician Approved" },
      { "icon": "shield-check", "text": "1-Year Warranty" },
      { "icon": "truck", "text": "Free Pan-India Delivery" }
    ],
    "badge_text": "⚡ Limited Time Offer"
  },
  "spotlight_product": {
    "enabled": true,
    "product_id": "",
    "section_title": "Clinically Proven Cervical Relief",
    "section_subtitle": "Experience therapeutic grade neck decompression at home",
    "show_countdown": true,
    "countdown_end_date": "2026-12-31T23:59:59.000Z",
    "show_bundle_selector": true,
    "bundles": []
  },
  "sections_order": [
    "hero",
    "trust_bar",
    "spotlight",
    "categories",
    "reels",
    "testimonials",
    "faq"
  ],
  "trust_bar": {
    "enabled": true,
    "items": [
      {
        "icon": "truck",
        "title": "Free Express Shipping",
        "subtitle": "On all orders over ₹999"
      },
      {
        "icon": "shield-check",
        "title": "Clinical Guarantee",
        "subtitle": "Doctor tested & certified"
      },
      {
        "icon": "rotate-ccw",
        "title": "30-Day Easy Returns",
        "subtitle": "100% money-back policy"
      },
      {
        "icon": "check-circle-2",
        "title": "Secure Payments",
        "subtitle": "UPI, Cards, NetBanking, COD"
      }
    ]
  },
  "testimonials": {
    "enabled": true,
    "section_title": "Loved by 50,000+ Relieved Customers",
    "section_subtitle": "See how Cervical Pro changed their daily spinal health",
    "items": []
  },
  "faq": {
    "enabled": true,
    "section_title": "Frequently Asked Questions",
    "section_subtitle": "Everything you need to know about cervical traction",
    "items": []
  }
}'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 6. reels_config (empty items array, display settings)
INSERT INTO public.store_settings (key, value) VALUES
('reels_config', '{
  "enabled": true,
  "section_title": "Real Relief. Real People.",
  "section_subtitle": "Watch physical therapists and fitness experts review Cervical Pro products.",
  "items": [],
  "display": {
    "max_visible": 6,
    "autoplay_on_hover": true,
    "show_view_count": true,
    "show_like_count": true,
    "card_aspect_ratio": "9/16"
  }
}'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 7. navigation_config (header nav links, footer columns, mobile drawer)
INSERT INTO public.store_settings (key, value) VALUES
('navigation_config', '{
  "header": {
    "layout": "standard",
    "sticky": true,
    "transparent_on_hero": false,
    "show_search": true,
    "show_wishlist": false,
    "show_cart_count": true,
    "main_nav": [
      { "id": "home", "label": "Home", "link": "/", "type": "link", "children": [], "highlight": false, "order": 1 },
      { "id": "shop", "label": "Shop All", "link": "/products", "type": "link", "children": [], "highlight": false, "order": 2 },
      { "id": "about", "label": "About Us", "link": "/about", "type": "link", "children": [], "highlight": false, "order": 3 },
      { "id": "contact", "label": "Contact", "link": "/contact", "type": "link", "children": [], "highlight": false, "order": 4 },
      { "id": "track", "label": "Track Order", "link": "/track", "type": "link", "children": [], "highlight": true, "order": 5 }
    ],
    "top_bar": { "enabled": false, "left_text": "", "right_links": [] }
  },
  "footer": {
    "layout": "4-column",
    "show_newsletter": true,
    "newsletter_title": "Stay Updated",
    "newsletter_subtitle": "Get exclusive deals, health tips & new product launches",
    "newsletter_placeholder": "Enter your email",
    "newsletter_button_text": "Subscribe",
    "columns": [
      {
        "title": "Quick Links",
        "links": [
          { "label": "Home", "url": "/", "is_external": false },
          { "label": "Shop All", "url": "/products", "is_external": false },
          { "label": "About Us", "url": "/about", "is_external": false }
        ]
      },
      {
        "title": "Customer Care",
        "links": [
          { "label": "Contact Us", "url": "/contact", "is_external": false },
          { "label": "Shipping Policy", "url": "/shipping-policy", "is_external": false },
          { "label": "Refund Policy", "url": "/refund-policy", "is_external": false }
        ]
      },
      {
        "title": "Legal",
        "links": [
          { "label": "Privacy Policy", "url": "/privacy-policy", "is_external": false },
          { "label": "Terms of Service", "url": "/terms", "is_external": false }
        ]
      }
    ],
    "bottom_bar": {
      "copyright_text": "© {year} {store_name}. All rights reserved.",
      "show_payment_icons": true,
      "payment_methods": ["visa", "mastercard", "upi", "cod", "rupay"],
      "additional_links": []
    },
    "trust_badges": {
      "enabled": true,
      "items": [
        { "icon": "shield-check", "text": "Secure Payments" },
        { "icon": "truck", "text": "Pan-India Delivery" },
        { "icon": "headphones", "text": "24/7 Support" }
      ]
    }
  },
  "mobile_drawer": {
    "show_search": true,
    "show_account": true,
    "show_categories_expanded": true,
    "custom_links": []
  }
}'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 8. seo_defaults (title template, OG defaults, structured data)
INSERT INTO public.store_settings (key, value) VALUES
('seo_defaults', '{
  "title_template": "{page_title} | {store_name}",
  "default_title": "Cervical Pro — Premium Orthopedic Devices for Neck Pain Relief",
  "default_description": "Shop clinically-tested cervical traction devices, posture correctors & therapeutic massage tools. Doctor-recommended. Free shipping on orders above ₹999.",
  "default_keywords": ["cervical traction", "neck pain relief", "posture corrector", "cervical pillow", "orthopedic devices"],
  "og_defaults": {
    "site_name": "Cervical Pro",
    "type": "website",
    "image": "",
    "image_width": 1200,
    "image_height": 630,
    "locale": "en_IN"
  },
  "twitter": {
    "card_type": "summary_large_image",
    "site_handle": "@cervicalpro",
    "creator_handle": ""
  },
  "robots": {
    "index": true,
    "follow": true,
    "additional": "max-image-preview:large"
  },
  "structured_data": {
    "organization": {
      "name": "CervicalPro Healthcare Pvt. Ltd.",
      "url": "https://cervicalpro.in",
      "logo": "",
      "contact_type": "customer service",
      "telephone": "+91-9876543210",
      "area_served": "IN"
    },
    "breadcrumb_enabled": true,
    "product_schema_enabled": true,
    "faq_schema_enabled": true,
    "local_business": {
      "enabled": false,
      "type": "MedicalBusiness",
      "price_range": "₹₹"
    }
  },
  "sitemap": {
    "auto_generate": true,
    "exclude_paths": ["/admin", "/account"],
    "change_frequency": "weekly",
    "priority_overrides": {}
  },
  "canonical_base_url": "https://cervicalpro.in"
}'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 9. integrations (all disabled by default)
INSERT INTO public.store_settings (key, value) VALUES
('integrations', '{
  "google_analytics": { "enabled": false, "measurement_id": "", "send_page_views": true, "ecommerce_tracking": true, "debug_mode": false },
  "google_search_console": { "enabled": false, "verification_token": "" },
  "google_tag_manager": { "enabled": false, "container_id": "" },
  "meta_pixel": { "enabled": false, "pixel_id": "", "track_page_views": true, "ecommerce_tracking": true },
  "razorpay": { "enabled": false, "key_id": "", "key_secret_ref": "", "webhook_secret_ref": "", "test_mode": true },
  "shiprocket": { "enabled": false, "email": "", "password_ref": "", "channel_id": "" },
  "custom_scripts": { "head_scripts": "", "body_start_scripts": "", "body_end_scripts": "" },
  "webhooks": []
}'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 10. cro_config (countdown, live viewers, exit popup, trust badges, WhatsApp)
INSERT INTO public.store_settings (key, value) VALUES
('cro_config', '{
  "countdown_timer": {
    "enabled": true,
    "end_date": "2026-12-31T23:59:59.000Z",
    "title": "⚡ Flash Sale Ends In:",
    "expired_text": "Sale has ended! Check back soon.",
    "style": "minimal",
    "position": "both"
  },
  "live_viewers": {
    "enabled": true,
    "min_count": 12,
    "max_count": 48,
    "update_interval_ms": 5000,
    "text_template": "{count} people viewing this right now",
    "icon": "eye"
  },
  "stock_urgency": {
    "enabled": true,
    "low_stock_threshold": 10,
    "text_template": "Only {count} left in stock — order soon!",
    "show_progress_bar": true,
    "bar_color": ""
  },
  "exit_intent_popup": {
    "enabled": true,
    "trigger_delay_ms": 3000,
    "title": "Wait! Here''s 10% off your first order",
    "subtitle": "Don''t miss this exclusive offer",
    "coupon_code": "WELCOME10",
    "discount_text": "10% OFF",
    "cta_text": "Claim My Discount",
    "cta_link": "/products",
    "image_url": "",
    "show_once_per_session": true,
    "cookie_duration_days": 7
  },
  "social_proof_toast": {
    "enabled": false,
    "interval_ms": 8000,
    "display_duration_ms": 5000,
    "messages": [],
    "randomize": true
  },
  "free_shipping_bar": {
    "enabled": true,
    "threshold": 999,
    "below_text": "Add ₹{remaining} more for FREE shipping!",
    "above_text": "🎉 You''ve unlocked FREE shipping!",
    "bar_color": "",
    "position": "cart"
  },
  "trust_badges": {
    "enabled": true,
    "items": [
      { "icon": "shield-check", "title": "100% Authentic", "subtitle": "Clinically tested products" },
      { "icon": "truck", "title": "Free Shipping", "subtitle": "On orders above ₹999" },
      { "icon": "rotate-ccw", "title": "Easy Returns", "subtitle": "7-day return policy" },
      { "icon": "lock", "title": "Secure Payments", "subtitle": "256-bit SSL encryption" }
    ],
    "position": "both"
  },
  "whatsapp_float": {
    "enabled": true,
    "position": "bottom-right",
    "size": "md",
    "pulse_animation": true,
    "tooltip_text": "Chat with us on WhatsApp",
    "show_after_scroll_percent": 20
  }
}'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 11. checkout_config (COD, guest checkout, success page)
INSERT INTO public.store_settings (key, value) VALUES
('checkout_config', '{
  "guest_checkout_enabled": true,
  "cod_enabled": true,
  "cod_fee": 49,
  "cod_fee_label": "COD Convenience Fee",
  "online_discount_enabled": true,
  "online_discount_amount": 49,
  "online_discount_label": "Online Payment Discount",
  "order_notes_enabled": true,
  "gift_wrap_enabled": false,
  "gift_wrap_fee": 49,
  "min_order_amount": 0,
  "max_order_amount": 100000,
  "terms_checkbox_text": "I agree to the Terms of Service and Privacy Policy",
  "terms_link": "/terms",
  "success_page": {
    "title": "Order Confirmed! 🎉",
    "message": "Thank you for your order. You will receive a confirmation email shortly.",
    "show_confetti": true,
    "show_order_tracking": true,
    "cross_sell_enabled": true
  }
}'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 12. shipping_config (zones, free shipping threshold)
INSERT INTO public.store_settings (key, value) VALUES
('shipping_config', '{
  "free_shipping_threshold": 999,
  "default_shipping_charge": 79,
  "express_shipping_charge": 149,
  "zones": [
    { "name": "Metro", "states": ["Maharashtra", "Delhi", "Karnataka", "Tamil Nadu", "Telangana"], "standard_days": "2-4", "express_days": "1-2", "charge_override": null },
    { "name": "Tier 2", "states": ["Gujarat", "Rajasthan", "Madhya Pradesh", "Punjab", "Haryana"], "standard_days": "3-5", "express_days": "2-3", "charge_override": null },
    { "name": "Remote", "states": ["Jammu & Kashmir", "Ladakh", "Northeast"], "standard_days": "5-8", "express_days": "3-5", "charge_override": 149 }
  ],
  "display": {
    "show_estimated_delivery": true,
    "show_shipping_calculator": false,
    "pincode_check_enabled": true,
    "delivery_text_template": "Estimated delivery by {date}"
  }
}'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 13. tax_config (18% GST)
INSERT INTO public.store_settings (key, value) VALUES
('tax_config', '{
  "gst_enabled": true,
  "gst_rate": 18,
  "prices_include_tax": true,
  "show_tax_on_product": true,
  "tax_label": "GST (18%)",
  "hsn_code_default": "9019"
}'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 14. email_templates (order confirmation, shipping, abandoned cart)
INSERT INTO public.store_settings (key, value) VALUES
('email_templates', '{
  "order_confirmation": {
    "subject": "Order Confirmed — #{order_id}",
    "header_text": "Thank you for your order!",
    "footer_text": "If you have any questions, reply to this email.",
    "show_logo": true,
    "primary_color": "#00b67a"
  },
  "shipping_notification": {
    "subject": "Your order #{order_id} has shipped!",
    "header_text": "Great news — your order is on its way!"
  },
  "abandoned_cart": {
    "enabled": false,
    "delay_hours": 24,
    "subject": "You left something behind...",
    "body_text": "Your cart is waiting for you. Complete your purchase now!",
    "coupon_code": ""
  }
}'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 15. localization_config (all UI label defaults from PRD Section 9.1)
INSERT INTO public.store_settings (key, value) VALUES
('localization_config', '{
  "default_language": "en",
  "supported_languages": ["en"],
  "date_format": "DD MMM YYYY",
  "time_format": "12h",
  "timezone": "Asia/Kolkata",
  "labels": {
    "nav_home": "Home",
    "nav_shop": "Shop",
    "nav_categories": "Categories",
    "nav_about": "About",
    "nav_contact": "Contact",
    "nav_track_order": "Track Order",
    "mobile_menu_title": "Menu",
    "footer_copyright": "© {year} {store_name}. All rights reserved.",
    "footer_newsletter_title": "Stay Updated",
    "footer_newsletter_subtitle": "Get exclusive deals & health tips",
    "footer_newsletter_cta": "Subscribe",

    "add_to_cart": "Add to Cart",
    "buy_now": "Buy Now",
    "out_of_stock": "Out of Stock",
    "sale_badge": "Sale",
    "new_badge": "New",
    "bestseller_badge": "Bestseller",
    "free_shipping_badge": "Free Shipping",
    "reviews_tab": "Reviews",
    "description_tab": "Description",
    "specifications_tab": "Specifications",
    "related_products": "You May Also Like",
    "price_from": "From",
    "price_was": "MRP",
    "discount_off": "{percent}% OFF",
    "inclusive_tax": "Inclusive of all taxes",
    "sku_label": "SKU:",
    "quantity_label": "Quantity",
    "size_label": "Size",
    "color_label": "Color",

    "cart_title": "Shopping Cart",
    "empty_cart": "Your cart is empty",
    "empty_cart_cta": "Continue Shopping",
    "cart_subtotal": "Subtotal",
    "cart_shipping": "Shipping",
    "cart_tax": "GST (18%)",
    "cart_total": "Total",
    "proceed_checkout": "Proceed to Checkout",
    "order_summary": "Order Summary",
    "shipping_address": "Shipping Address",
    "payment_method": "Payment Method",
    "place_order": "Place Order",
    "cod_label": "Cash on Delivery",
    "online_payment_label": "Pay Online",
    "applying_coupon": "Applying...",
    "coupon_applied": "Coupon applied! You saved {amount}",
    "coupon_invalid": "Invalid coupon code",
    "coupon_placeholder": "Enter coupon code",

    "search_placeholder": "Search for products...",
    "search_no_results": "No products found for \"{query}\"",
    "filter_title": "Filters",
    "filter_price_range": "Price Range",
    "filter_category": "Category",
    "filter_clear_all": "Clear All",
    "sort_by": "Sort by",
    "sort_newest": "Newest First",
    "sort_price_low": "Price: Low to High",
    "sort_price_high": "Price: High to Low",
    "sort_popular": "Most Popular",
    "showing_results": "Showing {count} of {total} products",

    "viewers_text": "{count} people viewing this right now",
    "sold_recently": "{count} sold in last 24 hours",
    "low_stock": "Only {count} left in stock!",
    "free_ship_progress": "Add ₹{remaining} more for FREE shipping!",
    "free_ship_achieved": "🎉 You''ve unlocked FREE shipping!",
    "exit_popup_title": "Wait! Don''t leave yet",
    "exit_popup_subtitle": "Here''s a special offer just for you",
    "exit_popup_cta": "Claim My Discount",

    "error_404_title": "Page Not Found",
    "error_404_text": "The page you''re looking for doesn''t exist.",
    "error_generic": "Something went wrong. Please try again.",
    "loading_text": "Loading...",
    "added_to_cart": "Added to cart!",
    "removed_from_cart": "Removed from cart",
    "wishlist_added": "Added to wishlist"
  }
}'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- ============================================================================
-- 7. SEED DEFAULT CMS PAGES (privacy-policy, refund-policy, shipping-policy, terms, about, faq)
-- ============================================================================
INSERT INTO public.pages (
    title,
    slug,
    content,
    excerpt,
    status,
    template,
    show_in_navigation,
    navigation_label,
    navigation_order,
    seo_title,
    seo_description,
    published_at
) VALUES
(
    'Privacy Policy',
    'privacy-policy',
    '<h1>Privacy Policy</h1><p>Last updated: January 2025</p><p>At <strong>Cervical Pro</strong> (operated by CervicalPro Healthcare Pvt. Ltd.), we take your personal data privacy seriously. This Privacy Policy outlines how we collect, process, and safeguard your personal details when you browse or make purchases on our platform.</p><h2>1. Information We Collect</h2><ul><li><strong>Contact Details:</strong> Full name, email address, mobile phone number, and delivery address provided during checkout or account registration.</li><li><strong>Order Information:</strong> Products purchased, quantities, pricing, invoice records, and shipping tracking updates.</li><li><strong>Payment Security:</strong> Payment information is processed through RBI-compliant, PCI-DSS Level 1 certified gateways (Razorpay). We never store raw debit/credit card numbers or UPI PINs on our servers.</li><li><strong>Device & Browsing Data:</strong> IP addresses, browser types, and anonymized user behavior for site optimization and security monitoring.</li></ul><h2>2. How We Use Your Information</h2><ul><li>To fulfill, pack, and deliver your orthopedic orders via courier partners.</li><li>To send real-time SMS, WhatsApp, and email order tracking notifications.</li><li>To process refunds, warranty replacements, and customer support inquiries.</li><li>To prevent fraud and maintain the technical security of our storefront.</li></ul><h2>3. Data Sharing & Third-Party Partners</h2><p>We do not sell, rent, or trade your personal data with third-party advertisers. We only share required delivery details with trusted logistics partners (e.g. BlueDart, Delhivery) strictly to facilitate doorstep package delivery.</p><h2>4. Data Rights & Grievance Redressal</h2><p>In accordance with the Digital Personal Data Protection (DPDP) Act of India, you hold the right to request access, correction, or deletion of your personal data stored on our servers. To exercise your rights, contact our Data Grievance Officer at <a href="mailto:support@cervicalpro.in">support@cervicalpro.in</a>.</p>',
    'Read how Cervical Pro protects your personal information, encrypts checkout transactions, and respects customer privacy.',
    'published',
    'policy',
    true,
    'Privacy Policy',
    1,
    'Privacy Policy | Cervical Pro',
    'Read how Cervical Pro protects your personal data and ensures secure transactions.',
    now()
),
(
    'Refund & Returns Policy',
    'refund-policy',
    '<h1>Refund & Returns Policy</h1><div class="guarantee-box"><h3>The 30-Day Risk-Free Comfort Guarantee</h3><p>We stand firmly behind the efficacy of our cervical traction and posture devices. Try your product daily for up to 30 days. If you do not experience noticeable spine decompression and pain relief, return it for a 100% refund.</p></div><h2>1. Return Eligibility Criteria</h2><p>To be eligible for our 30-day money-back guarantee, the return request must meet the following guidelines:</p><ul><li>The return request must be initiated within <strong>30 calendar days</strong> from the date of confirmed delivery.</li><li>The product must be in functional condition with all original accessories, carrying bags, hand pumps, and documentation included.</li><li>Proof of purchase (Order Number or registered mobile number) must be provided.</li></ul><h2>2. Step-by-Step Return Process</h2><ol><li><strong>Initiate Request:</strong> Email us at <a href="mailto:support@cervicalpro.in">support@cervicalpro.in</a> or WhatsApp us at +91 98765 43210 with your Order ID and reason for return.</li><li><strong>Doorstep Pickup:</strong> Our team will arrange a reverse courier pickup from your delivery address via Delhivery or BlueDart at zero additional cost to you.</li><li><strong>Inspection & Approval:</strong> Once received at our central warehouse, our technical team inspects the returned item within 24–48 hours.</li><li><strong>Refund Issuance:</strong> Your full refund will be processed back to your original payment method within <strong>5 to 7 business days</strong>.</li></ol><h2>3. Cash on Delivery (COD) Refunds</h2><p>For orders paid via Cash on Delivery, our support team will provide a secure bank transfer or UPI link where your refund will be deposited directly via NEFT/IMPS upon receipt of the returned product.</p><h2>4. Replacements for Manufacturing Defects</h2><p>All Cervical Pro products come with a <strong>1-Year Manufacturing Defect Warranty</strong>. If your inflation pump, air valve, or seams experience any defect within 1 year, we will immediately send a brand-new replacement unit at no cost.</p>',
    'Understand Cervical Pro''s 30-day risk-free home trial, hassle-free returns, and full refund policy for all orthopedic wellness devices.',
    'published',
    'policy',
    true,
    'Refund Policy',
    2,
    'Refund & Returns Policy | Cervical Pro',
    '30-day risk-free trial, doorstep reverse pickup, and full refund guarantee on Cervical Pro devices.',
    now()
),
(
    'Shipping Policy',
    'shipping-policy',
    '<h1>Shipping Policy</h1><div class="shipping-highlights"><p><strong>FREE Express Shipping</strong> on all orders above ₹999 across India.<br>Orders dispatched within <strong>24 to 48 business hours</strong> with live courier tracking via SMS & WhatsApp.</p></div><h2>1. Order Processing & Dispatch Timelines</h2><p>All confirmed orders placed on <strong>Cervical Pro</strong> are carefully inspected, hygienically sealed, and dispatched from our primary fulfillment center in Mumbai within <strong>24 to 48 business hours</strong> (excluding Sundays and national holidays).</p><p>Orders received before 12:00 PM IST on weekdays are typically processed and handed over to our courier partners on the same day for expedited transit.</p><h2>2. Shipping Rates & Thresholds</h2><ul><li><strong>Free Express Shipping:</strong> Available on all orders with a net subtotal of <strong>₹999 or higher</strong> across all serviceable PIN codes in India.</li><li><strong>Standard Flat Rate:</strong> A nominal shipping fee of <strong>₹79</strong> is applicable on orders under ₹999 to cover courier handling.</li><li><strong>Express Shipping:</strong> Express air shipping is available for <strong>₹149</strong> for 1-2 day delivery in metro cities.</li></ul><h2>3. Estimated Delivery Times by Region</h2><ul><li><strong>Metro Cities (Mumbai, Delhi-NCR, Bengaluru, Chennai, Hyderabad, Kolkata):</strong> 2 to 4 Business Days</li><li><strong>Tier 2 & Tier 3 Cities (Pune, Jaipur, Lucknow, Ahmedabad, Chandigarh, etc.):</strong> 3 to 5 Business Days</li><li><strong>Remote & Special Zones (J&K, Ladakh, North-East):</strong> 5 to 8 Business Days</li></ul><h2>4. Live Tracking & Courier Updates</h2><p>As soon as your shipment is scanned by our courier partners (BlueDart, Delhivery, Shiprocket), an automated confirmation message containing your tracking link and AWB number will be sent via SMS and Email. You can also view live status updates at any time on our Track Order portal.</p><h2>5. Damaged or Tampered Shipments</h2><p>If you receive a package that appears visibly damaged or opened, please take photos immediately and refuse delivery or notify our support team within 24 hours at <a href="mailto:support@cervicalpro.in">support@cervicalpro.in</a>. We will dispatch a priority replacement without delay.</p>',
    'Free express shipping across India on orders over ₹999. Fast 2-4 day delivery with live tracking.',
    'published',
    'policy',
    true,
    'Shipping Policy',
    3,
    'Shipping & Delivery Policy | Cervical Pro',
    'Express delivery timelines, free shipping thresholds, and courier tracking details for Cervical Pro.',
    now()
),
(
    'Terms of Service',
    'terms',
    '<h1>Terms of Service</h1><p>Welcome to <strong>Cervical Pro</strong>. By accessing our website, creating an account, or placing an order, you agree to be bound by the following Terms & Conditions.</p><div class="medical-disclaimer"><p><strong>Important Orthopedic & Wellness Disclaimer:</strong> Cervical Pro products are supportive physical wellness devices designed for at-home cervical traction, muscle relaxation, and posture alignment. They are not intended to diagnose, cure, or substitute professional medical treatment or surgery. If you have active cervical spine fractures, recent spinal surgery, or severe acute trauma, please consult your orthopedic physician before use.</p></div><h2>1. Product Pricing & Taxes</h2><p>All product prices listed on the storefront are denominated in <strong>Indian Rupees (INR)</strong> and are inclusive of statutory Central and State Goods & Services Tax (GST 18%). We reserve the right to modify promotional pricing or discount codes at any time without prior notice.</p><h2>2. Order Acceptance & Right of Cancellation</h2><p>Receipt of an order confirmation number does not constitute a legal contract of sale until the product is dispatched from our fulfillment facility. In the rare event of inventory inaccuracy or courier non-serviceability, we reserve the right to cancel the order and issue an immediate 100% refund.</p><h2>3. Intellectual Property Rights</h2><p>All logos, product photography, trademarks, descriptive copy, and graphic assets displayed on this website are the proprietary property of <strong>CervicalPro Healthcare Pvt. Ltd.</strong> Unauthorized reproduction or distribution is strictly prohibited.</p><h2>4. Limitation of Liability</h2><p>To the maximum extent permitted by applicable law, Cervical Pro shall not be liable for any indirect, incidental, or consequential damages resulting from the improper or non-prescribed use of its orthopedic traction devices.</p>',
    'Terms of service, medical wellness disclaimer, pricing policies, and customer conditions for Cervical Pro.',
    'published',
    'policy',
    true,
    'Terms of Service',
    4,
    'Terms of Service | Cervical Pro',
    'Terms and conditions of use, medical disclaimer, and customer rights for Cervical Pro platform.',
    now()
),
(
    'About Us',
    'about',
    '<h1>About Cervical Pro</h1><h2>Re-engineering Spinal Decompression for Modern Living</h2><p>Founded by orthopedic biomechanics researchers and physiotherapists, Cervical Pro is dedicated to delivering clinical-grade cervical traction and spinal decompression therapy directly into Indian households.</p><h3>Origin Story: The Modern Postural Epidemic</h3><p>In an era dominated by hours of forward-head desk posture and smartphone scrolling, cervical spine compression has reached epidemic levels across India. Traditional physiotherapy clinics offer effective traction machines, but regular clinic visits are time-consuming and expensive.</p><p>Cervical Pro was born out of biomedical collaboration with practicing physical therapists. Our mission was to miniaturize clinical cervical decompression mechanics into safe, ergonomic, and durable home-use devices that anyone can operate in 15 minutes a day.</p><h3>Clinical Decompression Principles</h3><p>Every Cervical Pro product undergoes rigorous structural stress testing and pressure distribution mapping to ensure it cradles the occiput and restores the natural 20–40 degree lordotic curve safely.</p><h3>Our Core Clinical Commitments</h3><ul><li><strong>Physician-Vetted:</strong> We develop ergonomic angles alongside orthopedic physical therapists to guarantee anatomic safety.</li><li><strong>Risk-Free Trial:</strong> Test your device for 30 full days at home. If your neck does not feel substantially better, get a 100% refund.</li><li><strong>Direct Specialist Support:</strong> Reach real ergonomic product specialists anytime via WhatsApp or email for sizing and setup guidance.</li><li><strong>Medical-Grade Materials:</strong> Breathable bamboo velvet covers, puncture-resistant TPU bladders, and heavy-duty brass inflation valves.</li></ul>',
    'Learn about Cervical Pro''s clinical mission, orthopedic engineering, and doctor-recommended neck pain relief solutions.',
    'published',
    'default',
    true,
    'About Us',
    5,
    'About Us | Cervical Pro Orthopedic Care',
    'Discover Cervical Pro''s clinical mission, physician-approved traction engineering, and team.',
    now()
),
(
    'FAQ',
    'faq',
    '<h1>Frequently Asked Questions</h1><p>Find answers to common questions about cervical traction, device usage, shipping, and returns.</p><h2>General & Clinical Questions</h2><h3>How does Cervical Pro neck traction work?</h3><p>Cervical Pro uses gentle pneumatic and ergonomic decompression to lift the gravitational pressure of the head off the cervical vertebrae (C1–C7). This expands intervertebral disc spaces, relieves pinched nerve roots, and improves restorative blood flow to tight neck muscles.</p><h3>How long should I use the device each day?</h3><p>We recommend starting with 10 to 15 minutes once or twice daily. As your cervical spine adapts and neck muscles relax, you may gradually extend sessions up to 20 minutes as comfortable.</p><h3>Is it doctor recommended?</h3><p>Yes. Our traction curves and anatomical angles are designed in collaboration with orthopedic physiotherapists and spine rehabilitation specialists.</p><h2>Orders, Shipping & Returns</h2><h3>What is the 30-Day Comfort Guarantee?</h3><p>Try your Cervical Pro device at home for 30 full days. If you do not experience noticeable neck decompression and pain relief, return it for a 100% refund with free doorstep reverse pickup.</p><h3>How long does delivery take?</h3><p>Delivery takes 2 to 4 business days for metro cities and 3 to 5 business days for other urban areas. Live courier tracking is sent via SMS and WhatsApp.</p><h3>Is Cash on Delivery (COD) available?</h3><p>Yes, Cash on Delivery is available across most serviceable PIN codes in India. We also offer an extra discount when you pay online via UPI or Cards.</p>',
    'Frequently asked questions about Cervical Pro traction devices, safe daily usage, shipping, and 30-day money back guarantee.',
    'published',
    'faq',
    true,
    'FAQ',
    6,
    'Frequently Asked Questions | Cervical Pro',
    'Everything you need to know about Cervical Pro devices, clinical traction, and orders.',
    now()
)
ON CONFLICT (slug) DO NOTHING;
