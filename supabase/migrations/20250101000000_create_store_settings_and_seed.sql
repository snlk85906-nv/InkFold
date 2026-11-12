-- ============================================================
-- MIGRATION: 20250101000000_create_store_settings_and_seed.sql
-- Purpose: Create store_settings key-value table, brand-assets bucket,
-- RLS policies, and seed all default configuration data.
-- Uses PostgreSQL dollar-quoting ($json$...$json$) for valid SQL syntax.
-- ============================================================

-- 1. Table: store_settings
CREATE TABLE IF NOT EXISTS public.store_settings (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    key TEXT NOT NULL UNIQUE,
    value JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Index for high-performance key lookups
CREATE INDEX IF NOT EXISTS idx_store_settings_key ON public.store_settings(key);

-- Timestamp trigger
CREATE OR REPLACE FUNCTION update_store_settings_modtime()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_store_settings_modtime ON public.store_settings;
CREATE TRIGGER trigger_update_store_settings_modtime
    BEFORE UPDATE ON public.store_settings
    FOR EACH ROW EXECUTE FUNCTION update_store_settings_modtime();

-- 2. Row Level Security (RLS)
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

-- Allow public (including anonymous shoppers) to read all store configuration
DROP POLICY IF EXISTS "Public read store settings" ON public.store_settings;
CREATE POLICY "Public read store settings"
    ON public.store_settings FOR SELECT
    USING (true);

-- Allow authenticated admin users to insert/update/delete settings
DROP POLICY IF EXISTS "Admin manage store settings" ON public.store_settings;
CREATE POLICY "Admin manage store settings"
    ON public.store_settings FOR ALL
    USING (
        auth.role() = 'authenticated'
        AND EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role IN ('admin', 'super_admin', 'manager')
        )
    );

-- 3. Storage Bucket: brand-assets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'brand-assets',
    'brand-assets',
    true,
    5242880,  -- 5MB
    ARRAY['image/svg+xml', 'image/png', 'image/webp', 'image/jpeg', 'image/x-icon', 'image/vnd.microsoft.icon']
)
ON CONFLICT (id) DO UPDATE SET
    public = true,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/svg+xml', 'image/png', 'image/webp', 'image/jpeg', 'image/x-icon', 'image/vnd.microsoft.icon'];

-- RLS for brand-assets storage bucket
DROP POLICY IF EXISTS "Public read brand assets" ON storage.objects;
CREATE POLICY "Public read brand assets"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'brand-assets');

DROP POLICY IF EXISTS "Admin manage brand assets" ON storage.objects;
CREATE POLICY "Admin manage brand assets"
    ON storage.objects FOR ALL
    USING (
        bucket_id = 'brand-assets'
        AND auth.role() = 'authenticated'
        AND EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role IN ('admin', 'super_admin', 'manager')
        )
    );

-- 4. Initial Seed Data (All 15 PRD Domains via PostgreSQL Dollar Quoting)

-- 4.1 store_info
INSERT INTO public.store_settings (key, value) VALUES
('store_info', $json${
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
    "twitter": "https://twitter.com/cervicalpro",
    "youtube": "https://youtube.com/@cervicalpro",
    "linkedin": "",
    "pinterest": ""
  },
  "business_hours": "Mon-Sat, 9 AM - 7 PM IST",
  "currency": "INR",
  "currency_symbol": "₹",
  "locale": "en-IN"
}$json$::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 4.2 theme_config
INSERT INTO public.store_settings (key, value) VALUES
('theme_config', $json${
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
}$json$::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 4.3 typography_config
INSERT INTO public.store_settings (key, value) VALUES
('typography_config', $json${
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
}$json$::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 4.4 brand_assets
INSERT INTO public.store_settings (key, value) VALUES
('brand_assets', $json${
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
}$json$::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 4.5 homepage_config
INSERT INTO public.store_settings (key, value) VALUES
('homepage_config', $json${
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
  "sections_order": ["hero", "trust_bar", "spotlight", "categories", "reels", "testimonials", "faq"],
  "trust_bar": {
    "enabled": true,
    "items": [
      { "icon": "truck", "title": "Free Express Shipping", "subtitle": "On all orders over ₹999" },
      { "icon": "shield-check", "title": "Clinical Guarantee", "subtitle": "Doctor tested & certified" },
      { "icon": "rotate-ccw", "title": "30-Day Easy Returns", "subtitle": "100% money-back policy" },
      { "icon": "check-circle-2", "title": "Secure Payments", "subtitle": "UPI, Cards, NetBanking, COD" }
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
}$json$::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 4.6 reels_config
INSERT INTO public.store_settings (key, value) VALUES
('reels_config', $json${
  "enabled": true,
  "section_title": "Real Relief. Real People.",
  "section_subtitle": "Watch how physical therapists, fitness trainers, and desk workers relieve pain with Cervical Pro.",
  "items": [],
  "display": {
    "max_visible": 6,
    "autoplay_on_hover": true,
    "show_view_count": true,
    "show_like_count": true,
    "card_aspect_ratio": "9/16"
  }
}$json$::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 4.7 navigation_config
INSERT INTO public.store_settings (key, value) VALUES
('navigation_config', $json${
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
}$json$::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 4.8 seo_defaults
INSERT INTO public.store_settings (key, value) VALUES
('seo_defaults', $json${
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
  "canonical_base_url": "https://cervicalpro.in"
}$json$::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 4.9 integrations
INSERT INTO public.store_settings (key, value) VALUES
('integrations', $json${
  "google_analytics": { "enabled": false, "measurement_id": "", "send_page_views": true, "ecommerce_tracking": true, "debug_mode": false },
  "google_search_console": { "enabled": false, "verification_token": "" },
  "google_tag_manager": { "enabled": false, "container_id": "" },
  "meta_pixel": { "enabled": false, "pixel_id": "", "track_page_views": true, "ecommerce_tracking": true },
  "razorpay": { "enabled": true, "key_id": "rzp_test_mock", "key_secret_ref": "", "webhook_secret_ref": "", "test_mode": true },
  "shiprocket": { "enabled": true, "email": "", "password_ref": "", "channel_id": "" },
  "custom_scripts": { "head_scripts": "", "body_start_scripts": "", "body_end_scripts": "" },
  "webhooks": []
}$json$::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 4.10 cro_config
INSERT INTO public.store_settings (key, value) VALUES
('cro_config', $json${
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
    "title": "Wait! Here's 10% off your first order",
    "subtitle": "Don't miss this exclusive offer",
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
    "above_text": "🎉 You've unlocked FREE shipping!",
    "bar_color": "",
    "position": "cart"
  },
  "trust_badges": {
    "enabled": true,
    "items": [
      { "icon": "shield-check", "title": "100% Authentic", "subtitle": "Clinically tested products" },
      { "icon": "truck", "title": "Free Shipping", "subtitle": "On orders above ₹999" },
      { "icon": "rotate-ccw", "title": "Easy Returns", "subtitle": "30-day return policy" },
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
}$json$::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 4.11 shipping_config
INSERT INTO public.store_settings (key, value) VALUES
('shipping_config', $json${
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
}$json$::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 4.12 checkout_config
INSERT INTO public.store_settings (key, value) VALUES
('checkout_config', $json${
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
}$json$::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 4.13 tax_config
INSERT INTO public.store_settings (key, value) VALUES
('tax_config', $json${
  "gst_enabled": true,
  "gst_rate": 18,
  "prices_include_tax": true,
  "show_tax_on_product": true,
  "tax_label": "GST (18%)",
  "hsn_code_default": "9019"
}$json$::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 4.14 email_templates
INSERT INTO public.store_settings (key, value) VALUES
('email_templates', $json${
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
}$json$::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 4.15 localization_config
INSERT INTO public.store_settings (key, value) VALUES
('localization_config', $json${
  "default_language": "en",
  "supported_languages": ["en"],
  "date_format": "DD MMM YYYY",
  "time_format": "12h",
  "timezone": "Asia/Kolkata",
  "labels": {
    "add_to_cart": "Add to Cart",
    "buy_now": "Buy Now",
    "out_of_stock": "Out of Stock",
    "sale_badge": "Sale",
    "new_badge": "New",
    "bestseller_badge": "Bestseller",
    "free_shipping_badge": "Free Shipping",
    "search_placeholder": "Search for products...",
    "empty_cart": "Your cart is empty",
    "continue_shopping": "Continue Shopping",
    "proceed_checkout": "Proceed to Checkout",
    "order_summary": "Order Summary",
    "cart_title": "Shopping Cart",
    "cart_subtotal": "Subtotal",
    "cart_shipping": "Shipping",
    "cart_tax": "GST (18%)",
    "cart_total": "Total"
  }
}$json$::jsonb)
ON CONFLICT (key) DO NOTHING;
