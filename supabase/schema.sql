-- ==============================================================================
-- NETRAVA / CERVICAL PRO — COMPLETE SUPABASE DATABASE SETUP SCRIPT
-- Version: 2.0
-- 
-- Contents:
--   1. Extensions
--   2. Storage Buckets & Storage Policies
--   3. Custom Enums & Types
--   4. Tables & Indexes
--   5. Helper Functions & Triggers (Auto-profile, Timestamps)
--   6. Row Level Security (RLS) Policies
--   7. Core Demo Data & Initial Store Settings Seeding
-- ==============================================================================

-- ==============================================================================
-- 1. EXTENSIONS
-- ==============================================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==============================================================================
-- 2. STORAGE BUCKETS SETUP
-- ==============================================================================
-- Create public storage buckets for brand assets, product catalog, and media library
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
  ('brand-assets', 'brand-assets', true, 10485760, ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml', 'image/x-icon', 'image/gif']),
  ('product-images', 'product-images', true, 20971520, ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/gif']),
  ('cms-media', 'cms-media', true, 52428800, ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml', 'image/gif', 'video/mp4', 'video/webm', 'application/pdf'])
ON CONFLICT (id) DO UPDATE SET 
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Storage RLS: Public Read for all 3 buckets
DROP POLICY IF EXISTS "Public can view brand-assets" ON storage.objects;
CREATE POLICY "Public can view brand-assets" ON storage.objects
  FOR SELECT USING (bucket_id = 'brand-assets');

DROP POLICY IF EXISTS "Public can view product-images" ON storage.objects;
CREATE POLICY "Public can view product-images" ON storage.objects
  FOR SELECT USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Public can view cms-media" ON storage.objects;
CREATE POLICY "Public can view cms-media" ON storage.objects
  FOR SELECT USING (bucket_id = 'cms-media');

-- Storage RLS: Authenticated Admin / Service upload/update/delete
DROP POLICY IF EXISTS "Admins can upload to brand-assets" ON storage.objects;
CREATE POLICY "Admins can upload to brand-assets" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'brand-assets');

DROP POLICY IF EXISTS "Admins can update brand-assets" ON storage.objects;
CREATE POLICY "Admins can update brand-assets" ON storage.objects
  FOR UPDATE TO authenticated USING (bucket_id = 'brand-assets');

DROP POLICY IF EXISTS "Admins can delete brand-assets" ON storage.objects;
CREATE POLICY "Admins can delete brand-assets" ON storage.objects
  FOR DELETE TO authenticated USING (bucket_id = 'brand-assets');

DROP POLICY IF EXISTS "Admins can upload to product-images" ON storage.objects;
CREATE POLICY "Admins can upload to product-images" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Admins can update product-images" ON storage.objects;
CREATE POLICY "Admins can update product-images" ON storage.objects
  FOR UPDATE TO authenticated USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Admins can delete product-images" ON storage.objects;
CREATE POLICY "Admins can delete product-images" ON storage.objects
  FOR DELETE TO authenticated USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Admins can upload to cms-media" ON storage.objects;
CREATE POLICY "Admins can upload to cms-media" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'cms-media');

DROP POLICY IF EXISTS "Admins can update cms-media" ON storage.objects;
CREATE POLICY "Admins can update cms-media" ON storage.objects
  FOR UPDATE TO authenticated USING (bucket_id = 'cms-media');

DROP POLICY IF EXISTS "Admins can delete cms-media" ON storage.objects;
CREATE POLICY "Admins can delete cms-media" ON storage.objects
  FOR DELETE TO authenticated USING (bucket_id = 'cms-media');

-- ==============================================================================
-- 3. ENUMS & DOMAIN TYPES
-- ==============================================================================
DO $$ BEGIN
  CREATE TYPE public.user_role AS ENUM ('customer', 'admin', 'manager', 'support');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.order_status AS ENUM (
    'pending', 'pending_verification', 'confirmed', 'processing',
    'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'refunded', 'rto'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.payment_status AS ENUM (
    'pending', 'paid', 'partial', 'failed', 'refunded', 'partially_refunded'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.payment_method AS ENUM ('razorpay', 'stripe', 'cashfree', 'cod');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.coupon_type AS ENUM ('percentage', 'fixed_amount');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.coupon_applies_to AS ENUM ('all', 'category', 'product');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.tax_model AS ENUM ('inclusive', 'exclusive');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.supply_type AS ENUM ('intra', 'inter');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.invoice_status AS ENUM ('issued', 'cancelled', 'credited');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.credit_note_status AS ENUM ('issued', 'cancelled');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.credit_note_reason AS ENUM ('order_cancelled', 'rto_return', 'customer_return', 'price_correction');
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- Common timestamp updater function
CREATE OR REPLACE FUNCTION public.update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Admin check helper function
CREATE OR REPLACE FUNCTION public.is_admin(user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = user_id AND role IN ('admin', 'manager')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==============================================================================
-- 4. DATABASE TABLES
-- ==============================================================================

-- 4.1 store_settings (Key-Value Dynamic Configuration Engine)
CREATE TABLE IF NOT EXISTS public.store_settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_store_settings_key ON public.store_settings(key);

CREATE OR REPLACE TRIGGER trg_store_settings_updated
  BEFORE UPDATE ON public.store_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_modified_column();

-- 4.2 categories
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  image_url TEXT,
  parent_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  sort_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  meta_title TEXT,
  meta_description TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_categories_slug ON public.categories(slug);

CREATE OR REPLACE TRIGGER trg_categories_updated
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.update_modified_column();

-- 4.3 products
CREATE TABLE IF NOT EXISTS public.products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  short_description TEXT,
  description TEXT NOT NULL DEFAULT '',
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  base_price NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  compare_at_price NUMERIC(10,2),
  cost_price NUMERIC(10,2),
  sku TEXT,
  barcode TEXT,
  stock_quantity INT NOT NULL DEFAULT 0,
  low_stock_threshold INT NOT NULL DEFAULT 5,
  weight_grams INT DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  is_featured BOOLEAN DEFAULT false,
  is_taxable BOOLEAN DEFAULT true,
  tax_rate NUMERIC(5,2) DEFAULT 18.00,
  hsn_code TEXT,
  gst_rate NUMERIC(5,2) DEFAULT 18.00,
  cess_rate NUMERIC(5,2) DEFAULT 0.00,
  tags TEXT[] DEFAULT '{}',
  meta_title TEXT,
  meta_description TEXT,
  shopify_product_id TEXT,
  sales_count INT DEFAULT 0,
  avg_rating NUMERIC(3,2) DEFAULT 5.00,
  review_count INT DEFAULT 0,
  description_tabs JSONB DEFAULT '[]'::jsonb,
  highlights JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_products_slug ON public.products(slug);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_featured ON public.products(is_featured);

CREATE OR REPLACE TRIGGER trg_products_updated
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.update_modified_column();

-- 4.4 product_variants
CREATE TABLE IF NOT EXISTS public.product_variants (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  sku TEXT,
  price NUMERIC(10,2) NOT NULL,
  compare_at_price NUMERIC(10,2),
  stock_quantity INT NOT NULL DEFAULT 0,
  options JSONB NOT NULL DEFAULT '{}'::jsonb,
  shopify_variant_id TEXT,
  sort_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_product_variants_product_id ON public.product_variants(product_id);

-- 4.5 product_images
CREATE TABLE IF NOT EXISTS public.product_images (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  alt_text TEXT,
  sort_order INT DEFAULT 0,
  is_primary BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_product_images_product_id ON public.product_images(product_id);

-- 4.6 bundle_configs
CREATE TABLE IF NOT EXISTS public.bundle_configs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  price NUMERIC(10,2) NOT NULL,
  compare_at_price NUMERIC(10,2),
  badge TEXT,
  discount_code TEXT,
  is_default BOOLEAN DEFAULT false,
  sort_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_bundle_configs_product_id ON public.bundle_configs(product_id);

-- 4.7 product_faqs
CREATE TABLE IF NOT EXISTS public.product_faqs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_product_faqs_product_id ON public.product_faqs(product_id);

-- 4.8 profiles (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  phone TEXT,
  phone_verified BOOLEAN DEFAULT false,
  auth_provider TEXT DEFAULT 'email',
  phone_linked_at TIMESTAMPTZ,
  google_email TEXT,
  google_avatar_url TEXT,
  last_login_at TIMESTAMPTZ,
  login_count INT DEFAULT 1,
  avatar_url TEXT,
  admin_notes TEXT,
  role public.user_role DEFAULT 'customer'::public.user_role,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE OR REPLACE TRIGGER trg_profiles_updated
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_modified_column();

-- Auto-create profile trigger on auth signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''),
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture', ''),
    'customer'::public.user_role
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = CASE WHEN profiles.full_name IS NULL OR profiles.full_name = '' THEN EXCLUDED.full_name ELSE profiles.full_name END;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4.9 otp_audit_log
CREATE TABLE IF NOT EXISTS public.otp_audit_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  phone TEXT NOT NULL,
  otp_type TEXT NOT NULL,
  status TEXT NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  attempt_count INT DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 4.10 addresses
CREATE TABLE IF NOT EXISTS public.addresses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  label TEXT DEFAULT 'Home',
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  address_line_1 TEXT NOT NULL,
  address_line_2 TEXT,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  pin_code TEXT NOT NULL,
  country TEXT DEFAULT 'India',
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_addresses_user_id ON public.addresses(user_id);

-- 4.11 orders
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  order_number TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  status public.order_status DEFAULT 'pending'::public.order_status,
  payment_status public.payment_status DEFAULT 'pending'::public.payment_status,
  payment_method public.payment_method DEFAULT 'cod'::public.payment_method,
  payment_id TEXT,
  subtotal NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  discount_amount NUMERIC(10,2) DEFAULT 0.00,
  shipping_amount NUMERIC(10,2) DEFAULT 0.00,
  tax_amount NUMERIC(10,2) DEFAULT 0.00,
  total NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  currency TEXT DEFAULT 'INR',
  coupon_code TEXT,
  shipping_address JSONB NOT NULL,
  billing_address JSONB,
  tracking_number TEXT,
  tracking_url TEXT,
  carrier TEXT,
  notes TEXT,
  shopify_order_id TEXT,
  gst_invoice_id TEXT,
  place_of_supply_code TEXT,
  buyer_gstin TEXT,
  risk_score INT,
  risk_tier TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_number ON public.orders(order_number);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);

CREATE OR REPLACE TRIGGER trg_orders_updated
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.update_modified_column();

-- 4.12 order_items
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  variant_name TEXT,
  sku TEXT,
  quantity INT NOT NULL DEFAULT 1,
  unit_price NUMERIC(10,2) NOT NULL,
  total_price NUMERIC(10,2) NOT NULL,
  image_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items(order_id);

-- 4.13 reviews
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title TEXT,
  body TEXT NOT NULL,
  images TEXT[] DEFAULT '{}',
  is_verified BOOLEAN DEFAULT false,
  is_approved BOOLEAN DEFAULT true,
  helpful_count INT DEFAULT 0,
  reviewer_name TEXT NOT NULL,
  reviewer_location TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_reviews_product_id ON public.reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_reviews_approved ON public.reviews(is_approved);

-- 4.14 wishlists
CREATE TABLE IF NOT EXISTS public.wishlists (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (user_id, product_id)
);
CREATE INDEX IF NOT EXISTS idx_wishlists_user_id ON public.wishlists(user_id);

-- 4.15 coupons
CREATE TABLE IF NOT EXISTS public.coupons (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  type public.coupon_type NOT NULL DEFAULT 'percentage'::public.coupon_type,
  value NUMERIC(10,2) NOT NULL,
  min_order_amount NUMERIC(10,2) DEFAULT 0.00,
  max_uses INT,
  used_count INT DEFAULT 0,
  starts_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  applies_to public.coupon_applies_to DEFAULT 'all'::public.coupon_applies_to,
  target_ids TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_coupons_code ON public.coupons(code);

-- 4.16 pages & page_content (CMS Pages System)
CREATE TABLE IF NOT EXISTS public.pages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  body TEXT, -- backwards compatibility
  excerpt TEXT,
  featured_image_url TEXT,
  status TEXT DEFAULT 'published',
  is_published BOOLEAN DEFAULT true,
  seo_title TEXT,
  seo_description TEXT,
  seo_keywords TEXT[] DEFAULT '{}',
  og_image_url TEXT,
  canonical_url TEXT,
  no_index BOOLEAN DEFAULT false,
  template TEXT DEFAULT 'default',
  show_in_navigation BOOLEAN DEFAULT false,
  navigation_label TEXT,
  navigation_order INT DEFAULT 0,
  category TEXT,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  published_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_pages_slug ON public.pages(slug);

CREATE OR REPLACE TRIGGER trg_pages_updated
  BEFORE UPDATE ON public.pages
  FOR EACH ROW EXECUTE FUNCTION public.update_modified_column();

-- Compatibility view / table for page_content
CREATE TABLE IF NOT EXISTS public.page_content (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  meta_title TEXT,
  meta_description TEXT,
  is_published BOOLEAN DEFAULT true,
  category TEXT,
  template TEXT DEFAULT 'policy',
  excerpt TEXT,
  updated_by TEXT,
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_page_content_slug ON public.page_content(slug);

-- 4.17 media_files (Admin Media Library)
CREATE TABLE IF NOT EXISTS public.media_files (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  file_name TEXT NOT NULL,
  url TEXT NOT NULL,
  storage_path TEXT,
  storage_bucket TEXT DEFAULT 'cms-media',
  file_type TEXT NOT NULL DEFAULT 'image',
  mime_type TEXT NOT NULL,
  file_size INT NOT NULL DEFAULT 0,
  width INT,
  height INT,
  duration INT,
  folder TEXT DEFAULT 'general',
  alt_text TEXT,
  caption TEXT,
  tags TEXT[] DEFAULT '{}',
  source TEXT DEFAULT 'upload',
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_media_files_folder ON public.media_files(folder);

CREATE OR REPLACE TRIGGER trg_media_files_updated
  BEFORE UPDATE ON public.media_files
  FOR EACH ROW EXECUTE FUNCTION public.update_modified_column();

-- 4.17.1 RTO Module Tables
CREATE TABLE IF NOT EXISTS public.pincode_rto_data (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  pincode TEXT NOT NULL UNIQUE,
  state TEXT,
  city TEXT,
  zone TEXT DEFAULT 'tier2',
  is_cod_enabled BOOLEAN DEFAULT true,
  is_serviceable BOOLEAN DEFAULT true,
  total_deliveries INT DEFAULT 0,
  rto_count INT DEFAULT 0,
  rto_percentage NUMERIC(5,2) DEFAULT 0.00,
  avg_delivery_days NUMERIC(4,1) DEFAULT 3.5,
  carrier_performance JSONB DEFAULT '{}'::jsonb,
  risk_level TEXT DEFAULT 'low',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.product_rto_settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE UNIQUE,
  cod_enabled BOOLEAN DEFAULT true,
  require_partial_deposit BOOLEAN DEFAULT false,
  partial_deposit_amount NUMERIC(10,2) DEFAULT 99.00,
  max_cod_quantity INT DEFAULT 10,
  risk_tier TEXT DEFAULT 'low',
  require_otp BOOLEAN DEFAULT false,
  require_manual_approval BOOLEAN DEFAULT false,
  prepaid_only_message TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.rto_verifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  phone TEXT NOT NULL,
  verification_type TEXT DEFAULT 'otp_sms',
  status TEXT DEFAULT 'pending',
  otp_code TEXT,
  otp_expires_at TIMESTAMPTZ,
  response_data JSONB DEFAULT '{}'::jsonb,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.rto_risk_profiles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  phone TEXT NOT NULL UNIQUE,
  email TEXT,
  risk_score INT DEFAULT 0,
  total_orders INT DEFAULT 0,
  successful_deliveries INT DEFAULT 0,
  rto_count INT DEFAULT 0,
  rto_percentage NUMERIC(5,2) DEFAULT 0.00,
  last_rto_date TIMESTAMPTZ,
  phone_age_days INT DEFAULT 0,
  is_burner_phone BOOLEAN DEFAULT false,
  risk_tier TEXT DEFAULT 'low',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 4.18 GST Module Tables
CREATE TABLE IF NOT EXISTS public.gst_settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  enabled BOOLEAN DEFAULT true,
  gstin TEXT,
  legal_name TEXT,
  trade_name TEXT,
  reg_address JSONB,
  state_code TEXT,
  state_name TEXT,
  tax_model public.tax_model DEFAULT 'inclusive'::public.tax_model,
  default_gst_rate NUMERIC(5,2) DEFAULT 18.00,
  hsn_digits INT DEFAULT 6,
  shipping_taxable BOOLEAN DEFAULT true,
  shipping_gst_rate NUMERIC(5,2) DEFAULT 18.00,
  rounding_mode TEXT DEFAULT 'round',
  invoice_prefix TEXT DEFAULT 'INV',
  cn_prefix TEXT DEFAULT 'CN',
  fy_auto_reset BOOLEAN DEFAULT true,
  current_fy TEXT DEFAULT '2025-26',
  invoice_counter INT DEFAULT 1,
  cn_counter INT DEFAULT 1,
  invoice_trigger TEXT DEFAULT 'on_order_confirm',
  place_of_supply_source TEXT DEFAULT 'shipping',
  collect_buyer_gstin BOOLEAN DEFAULT true,
  footer_notes TEXT,
  terms TEXT,
  signature_url TEXT,
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.gst_invoices (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  invoice_number TEXT NOT NULL UNIQUE,
  fy TEXT NOT NULL,
  invoice_date DATE DEFAULT CURRENT_DATE,
  status public.invoice_status DEFAULT 'issued'::public.invoice_status,
  supply_type public.supply_type DEFAULT 'intra'::public.supply_type,
  place_of_supply_state TEXT,
  place_of_supply_code TEXT,
  seller_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  buyer_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_b2b BOOLEAN DEFAULT false,
  taxable_value NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  cgst_amount NUMERIC(10,2) DEFAULT 0.00,
  sgst_amount NUMERIC(10,2) DEFAULT 0.00,
  igst_amount NUMERIC(10,2) DEFAULT 0.00,
  cess_amount NUMERIC(10,2) DEFAULT 0.00,
  total_tax NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  round_off NUMERIC(10,2) DEFAULT 0.00,
  invoice_total NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  payment_method TEXT,
  notes TEXT,
  irn TEXT,
  irn_qr TEXT,
  meta JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.gst_invoice_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  invoice_id UUID NOT NULL REFERENCES public.gst_invoices(id) ON DELETE CASCADE,
  line_no INT NOT NULL,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  sku TEXT,
  hsn_code TEXT,
  qty INT NOT NULL DEFAULT 1,
  unit_price NUMERIC(10,2) NOT NULL,
  discount NUMERIC(10,2) DEFAULT 0.00,
  taxable_value NUMERIC(10,2) NOT NULL,
  gst_rate NUMERIC(5,2) NOT NULL DEFAULT 18.00,
  cgst_rate NUMERIC(5,2) DEFAULT 0.00,
  cgst_amount NUMERIC(10,2) DEFAULT 0.00,
  sgst_rate NUMERIC(5,2) DEFAULT 0.00,
  sgst_amount NUMERIC(10,2) DEFAULT 0.00,
  igst_rate NUMERIC(5,2) DEFAULT 0.00,
  igst_amount NUMERIC(10,2) DEFAULT 0.00,
  line_total NUMERIC(10,2) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.gst_credit_notes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  cn_number TEXT NOT NULL UNIQUE,
  fy TEXT NOT NULL,
  invoice_id UUID NOT NULL REFERENCES public.gst_invoices(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  reason public.credit_note_reason DEFAULT 'order_cancelled'::public.credit_note_reason,
  taxable_value NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  cgst_amount NUMERIC(10,2) DEFAULT 0.00,
  sgst_amount NUMERIC(10,2) DEFAULT 0.00,
  igst_amount NUMERIC(10,2) DEFAULT 0.00,
  total NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  status public.credit_note_status DEFAULT 'issued'::public.credit_note_status,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.gst_exceptions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  reason_code TEXT NOT NULL,
  detail TEXT,
  resolved BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.gst_report_views (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  is_store_default BOOLEAN DEFAULT false,
  columns JSONB NOT NULL DEFAULT '[]'::jsonb,
  filters JSONB,
  sorts JSONB,
  custom_columns JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.gst_audit_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  entity TEXT NOT NULL,
  entity_id TEXT,
  action TEXT NOT NULL,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  before JSONB,
  after JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ==============================================================================
-- 5. SEARCH & HELPER FUNCTIONS
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.search_products(
  search_query TEXT,
  result_limit INT DEFAULT 20,
  result_offset INT DEFAULT 0
)
RETURNS SETOF public.products AS $$
BEGIN
  RETURN QUERY
  SELECT *
  FROM public.products
  WHERE is_active = true
    AND (
      name ILIKE '%' || search_query || '%'
      OR short_description ILIKE '%' || search_query || '%'
      OR search_query = ANY(tags)
    )
  ORDER BY sales_count DESC, created_at DESC
  LIMIT result_limit
  OFFSET result_offset;
END;
$$ LANGUAGE plpgsql STABLE;

-- ==============================================================================
-- 6. ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

-- Enable RLS on all tables
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bundle_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.otp_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.page_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gst_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gst_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gst_invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gst_credit_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gst_exceptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gst_report_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gst_audit_log ENABLE ROW LEVEL SECURITY;

-- 6.1 store_settings: Public Read, Admin Write
DROP POLICY IF EXISTS "Public can view store settings" ON public.store_settings;
CREATE POLICY "Public can view store settings" ON public.store_settings
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins can modify store settings" ON public.store_settings;
CREATE POLICY "Admins can modify store settings" ON public.store_settings
  FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- 6.2 Catalog (Categories, Products, Images, Bundles, FAQs): Public Read, Admin Write
DROP POLICY IF EXISTS "Public can view active categories" ON public.categories;
CREATE POLICY "Public can view active categories" ON public.categories
  FOR SELECT USING (is_active = true OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins manage categories" ON public.categories;
CREATE POLICY "Admins manage categories" ON public.categories
  FOR ALL TO authenticated USING (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Public can view active products" ON public.products;
CREATE POLICY "Public can view active products" ON public.products
  FOR SELECT USING (is_active = true OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins manage products" ON public.products;
CREATE POLICY "Admins manage products" ON public.products
  FOR ALL TO authenticated USING (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Public can view product variants" ON public.product_variants;
CREATE POLICY "Public can view product variants" ON public.product_variants
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins manage product variants" ON public.product_variants;
CREATE POLICY "Admins manage product variants" ON public.product_variants
  FOR ALL TO authenticated USING (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Public can view product images" ON public.product_images;
CREATE POLICY "Public can view product images" ON public.product_images
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins manage product images" ON public.product_images;
CREATE POLICY "Admins manage product images" ON public.product_images
  FOR ALL TO authenticated USING (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Public can view bundles" ON public.bundle_configs;
CREATE POLICY "Public can view bundles" ON public.bundle_configs
  FOR SELECT USING (is_active = true OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins manage bundles" ON public.bundle_configs;
CREATE POLICY "Admins manage bundles" ON public.bundle_configs
  FOR ALL TO authenticated USING (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Public can view faqs" ON public.product_faqs;
CREATE POLICY "Public can view faqs" ON public.product_faqs
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins manage faqs" ON public.product_faqs;
CREATE POLICY "Admins manage faqs" ON public.product_faqs
  FOR ALL TO authenticated USING (public.is_admin(auth.uid()));

-- 6.3 Profiles: Users can read/edit own profile, Admins full access
DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
CREATE POLICY "Users can read own profile" ON public.profiles
  FOR SELECT TO authenticated USING (auth.uid() = id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id OR public.is_admin(auth.uid()));

-- 6.4 Addresses: Users own their addresses
DROP POLICY IF EXISTS "Users manage own addresses" ON public.addresses;
CREATE POLICY "Users manage own addresses" ON public.addresses
  FOR ALL TO authenticated
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()))
  WITH CHECK (auth.uid() = user_id OR public.is_admin(auth.uid()));

-- 6.5 Orders & Order Items: Users view own orders, Anyone can insert (Guest checkout), Admins full
DROP POLICY IF EXISTS "Users view own orders" ON public.orders;
CREATE POLICY "Users view own orders" ON public.orders
  FOR SELECT USING (
    auth.uid() = user_id 
    OR user_id IS NULL -- allow guest checkout lookup by order id/token
    OR public.is_admin(auth.uid())
  );

DROP POLICY IF EXISTS "Anyone can place order" ON public.orders;
CREATE POLICY "Anyone can place order" ON public.orders
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Admins manage orders" ON public.orders;
CREATE POLICY "Admins manage orders" ON public.orders
  FOR UPDATE TO authenticated USING (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Users view own order items" ON public.order_items;
CREATE POLICY "Users view own order items" ON public.order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders 
      WHERE orders.id = order_items.order_id 
        AND (orders.user_id = auth.uid() OR orders.user_id IS NULL OR public.is_admin(auth.uid()))
    )
  );

DROP POLICY IF EXISTS "Anyone can insert order items" ON public.order_items;
CREATE POLICY "Anyone can insert order items" ON public.order_items
  FOR INSERT WITH CHECK (true);

-- 6.6 Reviews: Public reads approved reviews, Users submit, Admins moderate
DROP POLICY IF EXISTS "Public can view approved reviews" ON public.reviews;
CREATE POLICY "Public can view approved reviews" ON public.reviews
  FOR SELECT USING (is_approved = true OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Customers can submit reviews" ON public.reviews;
CREATE POLICY "Customers can submit reviews" ON public.reviews
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Admins manage reviews" ON public.reviews;
CREATE POLICY "Admins manage reviews" ON public.reviews
  FOR ALL TO authenticated USING (public.is_admin(auth.uid()));

-- 6.7 Wishlists: Users manage own wishlist
DROP POLICY IF EXISTS "Users manage wishlists" ON public.wishlists;
CREATE POLICY "Users manage wishlists" ON public.wishlists
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 6.8 Coupons: Public read active coupons, Admins manage
DROP POLICY IF EXISTS "Public can check active coupons" ON public.coupons;
CREATE POLICY "Public can check active coupons" ON public.coupons
  FOR SELECT USING (is_active = true OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins manage coupons" ON public.coupons;
CREATE POLICY "Admins manage coupons" ON public.coupons
  FOR ALL TO authenticated USING (public.is_admin(auth.uid()));

-- 6.9 Pages & Page Content: Public reads published pages, Admins manage
DROP POLICY IF EXISTS "Public can view published pages" ON public.pages;
CREATE POLICY "Public can view published pages" ON public.pages
  FOR SELECT USING (is_published = true OR status = 'published' OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins manage pages" ON public.pages;
CREATE POLICY "Admins manage pages" ON public.pages
  FOR ALL TO authenticated USING (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Public can view page_content" ON public.page_content;
CREATE POLICY "Public can view page_content" ON public.page_content
  FOR SELECT USING (is_published = true OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins manage page_content" ON public.page_content;
CREATE POLICY "Admins manage page_content" ON public.page_content
  FOR ALL TO authenticated USING (public.is_admin(auth.uid()));

-- 6.10 Media Files: Public read, Admins manage
DROP POLICY IF EXISTS "Public can view media" ON public.media_files;
CREATE POLICY "Public can view media" ON public.media_files
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins manage media" ON public.media_files;
CREATE POLICY "Admins manage media" ON public.media_files
  FOR ALL TO authenticated USING (public.is_admin(auth.uid()));

-- 6.11 GST & Invoice records: Admins manage
DROP POLICY IF EXISTS "Admins manage gst_settings" ON public.gst_settings;
CREATE POLICY "Admins manage gst_settings" ON public.gst_settings
  FOR ALL TO authenticated USING (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins manage gst_invoices" ON public.gst_invoices;
CREATE POLICY "Admins manage gst_invoices" ON public.gst_invoices
  FOR ALL TO authenticated USING (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins manage gst_invoice_items" ON public.gst_invoice_items;
CREATE POLICY "Admins manage gst_invoice_items" ON public.gst_invoice_items
  FOR ALL TO authenticated USING (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins manage gst_credit_notes" ON public.gst_credit_notes;
CREATE POLICY "Admins manage gst_credit_notes" ON public.gst_credit_notes
  FOR ALL TO authenticated USING (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins manage gst_exceptions" ON public.gst_exceptions;
CREATE POLICY "Admins manage gst_exceptions" ON public.gst_exceptions
  FOR ALL TO authenticated USING (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins manage gst_report_views" ON public.gst_report_views;
CREATE POLICY "Admins manage gst_report_views" ON public.gst_report_views
  FOR ALL TO authenticated USING (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins manage gst_audit_log" ON public.gst_audit_log;
CREATE POLICY "Admins manage gst_audit_log" ON public.gst_audit_log
  FOR ALL TO authenticated USING (public.is_admin(auth.uid()));

-- ==============================================================================
-- 7. DEMO DATA SEEDING (Core Settings & Essential Catalog)
-- ==============================================================================

-- 7.1 Seed Core store_settings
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
}'::jsonb),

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
}'::jsonb),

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
}'::jsonb),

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
}'::jsonb),

('seo_defaults', '{
  "title_template": "{page_title} | {store_name}",
  "default_title": "Cervical Pro — Premium Orthopedic Devices for Neck Pain Relief",
  "default_description": "Shop clinically-tested cervical traction devices, posture correctors & therapeutic massage tools. Doctor-recommended. Free express shipping.",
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
  "canonical_base_url": "https://cervicalpro.in"
}'::jsonb),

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
    "min_count": 14,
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
    "title": "Wait! Here is 10% off your first order",
    "subtitle": "Use coupon code at checkout",
    "coupon_code": "WELCOME10",
    "discount_text": "10% OFF",
    "cta_text": "Claim My Discount",
    "cta_link": "/products",
    "image_url": "",
    "show_once_per_session": true,
    "cookie_duration_days": 7
  },
  "free_shipping_bar": {
    "enabled": true,
    "threshold": 999,
    "below_text": "Add ₹{remaining} more for FREE shipping!",
    "above_text": "🎉 You have unlocked FREE shipping!",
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
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- 7.2 Seed Default Categories
INSERT INTO public.categories (name, slug, description, image_url, sort_order, is_active, meta_title, meta_description)
VALUES
  ('Cervical Devices', 'cervical-devices', 'Orthopedic neck stretchers, traction collars, and decompression devices engineered for instant pain relief.', 'https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow1.jpg?v=1770526158', 1, true, 'Cervical Devices & Neck Traction — Cervical Pro', 'Doctor-recommended cervical decompression devices for natural, drug-free neck pain relief.'),
  ('Lumbar Support', 'lumbar-support', 'Ergonomic memory foam cushions, air traction belts, and back supports for daily office and home sitting.', 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=600&q=80', 2, true, 'Lumbar Support & Back Cushions — Cervical Pro', 'Anatomical lumbar support cushions designed to relieve lower back stiffness and sciatica.'),
  ('Massage & Recovery', 'massage-tools', 'High-torque percussion massage guns, heated neck rollers, and acupressure therapy tools.', 'https://images.unsplash.com/photo-1519823551278-64ac92734fb1?w=600&q=80', 3, true, 'Massage & Muscle Recovery Tools — Cervical Pro', 'Deep tissue percussion and thermal rollers for rapid post-workout and daily neck recovery.'),
  ('Ergonomic Pillows', 'ergonomic-pillows', 'Cooling gel orthopedic memory foam cervical contour pillows for pain-free restorative sleep.', 'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=600&q=80', 4, true, 'Orthopedic Cervical Contour Pillows — Cervical Pro', 'Contour pillows engineered to maintain natural cervical spine curvature all night.')
ON CONFLICT (slug) DO NOTHING;

-- 7.3 Seed Featured Demo Product
DO $$
DECLARE
  cat_id UUID;
  prod_id UUID;
BEGIN
  SELECT id INTO cat_id FROM public.categories WHERE slug = 'cervical-devices' LIMIT 1;

  INSERT INTO public.products (
    name, slug, short_description, description, category_id,
    base_price, compare_at_price, cost_price, sku, barcode,
    stock_quantity, low_stock_threshold, weight_grams, is_active, is_featured,
    is_taxable, tax_rate, tags, meta_title, meta_description, sales_count, avg_rating, review_count
  ) VALUES (
    'CervicalPro™ Smart Neck Traction Device',
    'cervicalpro-traction-device',
    'Doctor-recommended three-way cervical spine decompression for instant, long-lasting neck and shoulder pain relief.',
    '<p>The <strong>CervicalPro™ Smart Neck Traction Device</strong> is engineered in collaboration with leading orthopedic specialists to safely decompress cervical vertebrae (C1–C7), expand intervertebral disc spaces, and relieve pinched nerve roots.</p>',
    cat_id,
    1499.00, 3999.00, 520.00, 'CP-TRAC-01', '8901234567890',
    48, 8, 350, true, true,
    true, 18.00, ARRAY['bestseller', 'traction', 'doctor-choice', 'neck', 'pain-relief'],
    'CervicalPro™ Smart Neck Traction Device — Cervical Pro',
    'Doctor-recommended three-way cervical spine decompression for pain-free living.',
    5240, 4.9, 1420
  )
  ON CONFLICT (slug) DO UPDATE SET base_price = EXCLUDED.base_price
  RETURNING id INTO prod_id;

  -- Product Images
  INSERT INTO public.product_images (product_id, url, alt_text, sort_order, is_primary)
  VALUES
    (prod_id, 'https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow1.jpg?v=1770526158', 'CervicalPro Front View', 1, true),
    (prod_id, 'https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow2.jpg?v=1770526158', 'CervicalPro Air Chambers Inflated', 2, false)
  ON CONFLICT DO NOTHING;

  -- Bundle Configs
  INSERT INTO public.bundle_configs (product_id, name, quantity, price, compare_at_price, badge, discount_code, is_default, sort_order)
  VALUES
    (prod_id, '1x Standard Unit', 1, 1499.00, 3999.00, NULL, NULL, false, 1),
    (prod_id, '2x Couple Pack (Save ₹500)', 2, 2499.00, 7998.00, 'MOST POPULAR', 'SAVE500', true, 2),
    (prod_id, '3x Family Pack (Save ₹1200)', 3, 3299.00, 11997.00, 'BEST VALUE', 'FAMILYPACK', false, 3)
  ON CONFLICT DO NOTHING;

  -- Product FAQs
  INSERT INTO public.product_faqs (product_id, question, answer, sort_order)
  VALUES
    (prod_id, 'How long should I use the CervicalPro device daily?', 'We recommend starting with 10–15 minutes twice daily. Once neck muscles adapt, 20–30 minutes per session provides optimal spinal decompression.', 1),
    (prod_id, 'Is it safe for cervical spondylosis or herniated discs?', 'Yes, gentle pneumatic traction safely relieves intervertebral disc pressure and widens the neural foramina. If you had cervical surgery within 6 months, consult your doctor first.', 2)
  ON CONFLICT DO NOTHING;

  -- Reviews
  INSERT INTO public.reviews (product_id, rating, title, body, is_verified, is_approved, reviewer_name, reviewer_location)
  VALUES
    (prod_id, 5, 'Completely cured my morning neck stiffness!', 'I work 10 hours daily at a software job and suffered chronic tech-neck headaches. After 10 days with CervicalPro, the nerve compression ache is virtually gone.', true, true, 'Dr. Rajesh K.', 'Bengaluru, KA'),
    (prod_id, 5, 'Hospital physiotherapy grade at home', 'Sturdy build quality, comfortable velour lining, and pump holds air without leaking. Exceptional value compared to clinic traction visits.', true, true, 'Pooja Sharma', 'New Delhi, DL')
  ON CONFLICT DO NOTHING;

END $$;

-- 7.4 Seed Welcome Coupons
INSERT INTO public.coupons (code, type, value, min_order_amount, is_active, applies_to)
VALUES
  ('WELCOME10', 'percentage', 10.00, 999.00, true, 'all'),
  ('FREESHIP', 'fixed_amount', 99.00, 499.00, true, 'all')
ON CONFLICT (code) DO NOTHING;

-- 7.5 Seed Legal & CMS Pages
INSERT INTO public.page_content (slug, title, body, meta_title, meta_description, is_published, template)
VALUES
  ('privacy-policy', 'Privacy Policy', '<h2>1. Information We Collect</h2><p>We respect your privacy and only collect essential order and shipping details required for fulfillment.</p>', 'Privacy Policy | Cervical Pro', 'Official Privacy Policy of Cervical Pro.', true, 'policy'),
  ('refund-policy', 'Refund & Return Policy', '<h2>30-Day Risk-Free Trial</h2><p>If you are not 100% satisfied with your cervical traction device within 30 days, contact support for a return authorization.</p>', 'Refund & Return Policy | Cervical Pro', '30-day money-back guarantee and return terms.', true, 'policy'),
  ('terms-of-service', 'Terms of Service', '<h2>Terms & Conditions</h2><p>By accessing or ordering from our store, you agree to our standard terms of service.</p>', 'Terms of Service | Cervical Pro', 'Terms and conditions of service.', true, 'policy'),
  ('shipping-policy', 'Shipping Policy', '<h2>Express Delivery Across India</h2><p>Orders are dispatched within 24 hours via premium air courier partners (BlueDart / Delhivery / Shiprocket).</p>', 'Shipping Policy | Cervical Pro', 'Shipping turnaround times and delivery methods.', true, 'policy')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.pages (slug, title, content, seo_title, seo_description, is_published, template)
VALUES
  ('privacy-policy', 'Privacy Policy', '<h2>1. Information We Collect</h2><p>We respect your privacy and only collect essential order and shipping details required for fulfillment.</p>', 'Privacy Policy | Cervical Pro', 'Official Privacy Policy of Cervical Pro.', true, 'policy'),
  ('refund-policy', 'Refund & Return Policy', '<h2>30-Day Risk-Free Trial</h2><p>If you are not 100% satisfied with your cervical traction device within 30 days, contact support for a return authorization.</p>', 'Refund & Return Policy | Cervical Pro', '30-day money-back guarantee and return terms.', true, 'policy'),
  ('terms-of-service', 'Terms of Service', '<h2>Terms & Conditions</h2><p>By accessing or ordering from our store, you agree to our standard terms of service.</p>', 'Terms of Service | Cervical Pro', 'Terms and conditions of service.', true, 'policy'),
  ('shipping-policy', 'Shipping Policy', '<h2>Express Delivery Across India</h2><p>Orders are dispatched within 24 hours via premium air courier partners (BlueDart / Delhivery / Shiprocket).</p>', 'Shipping Policy | Cervical Pro', 'Shipping turnaround times and delivery methods.', true, 'policy')
ON CONFLICT (slug) DO NOTHING;
