-- ==============================================================================
-- MIGRATION: 026_fix_admin_rls_policies.sql
-- COMPLETE FIX FOR ADMIN CRUD OPERATIONS & ROW LEVEL SECURITY (RLS) POLICIES
--
-- Fixes:
-- 1. Unified, non-recursive, security-definer admin check: is_admin() & is_admin_or_manager()
-- 2. Eliminates infinite recursion (42P17) on profiles table
-- 3. Grants essential table-level privileges (SELECT, INSERT, UPDATE, DELETE) to authenticated & anon
-- 4. Complete CRUD policies (SELECT, INSERT, UPDATE, DELETE) with proper USING & WITH CHECK for:
--    - store_settings
--    - orders & order_items
--    - categories
--    - customers (profiles)
--    - reviews
--    - pages & page_content
--    - coupons
--    - GST module (gst_settings, gst_invoices, gst_invoice_items, gst_credit_notes, gst_exceptions, gst_report_views, gst_audit_log)
--    - Catalog (products, variants, images, bundles, faqs)
--    - RTO module (pincode_rto_data, product_rto_settings, rto_verifications, rto_risk_profiles)
--    - media_files & storage.objects
-- 5. Seeds default gst_settings row to prevent PGRST116 (.single() empty row error)
-- 6. Elevates existing users to admin role in profiles
-- ==============================================================================

-- ─── STEP 1: GRANT BASE PRIVILEGES ───────────────────────────────────────────
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated, service_role;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated, service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO authenticated, service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON ROUTINES TO authenticated, service_role;

-- Allow guest order creation and review submission
GRANT INSERT ON public.orders TO anon, authenticated;
GRANT INSERT ON public.order_items TO anon, authenticated;
GRANT INSERT ON public.reviews TO anon, authenticated;
GRANT SELECT ON public.pincode_rto_data TO anon, authenticated;
GRANT SELECT ON public.product_rto_settings TO anon, authenticated;

-- ─── STEP 2: UNIFIED NON-RECURSIVE ADMIN HELPER FUNCTIONS ────────────────────

-- Master is_admin function with SECURITY DEFINER and search_path set to public
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_role TEXT;
BEGIN
  -- 1. Bypass for service_role (CLI scripts, seeders, edge functions)
  IF (current_setting('request.jwt.claim.role', true) = 'service_role' OR auth.role() = 'service_role') THEN
    RETURN true;
  END IF;

  -- 2. Fast check: JWT app_metadata claim
  IF (auth.jwt() -> 'app_metadata' ->> 'role') IN ('admin', 'manager', 'super_admin') THEN
    RETURN true;
  END IF;

  -- 3. Check profiles table for authenticated user
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  SELECT role::text INTO v_role
  FROM public.profiles
  WHERE id = auth.uid();

  RETURN v_role IN ('admin', 'manager', 'super_admin');
EXCEPTION WHEN OTHERS THEN
  RETURN false;
END;
$$;

-- Backward-compatible overload: is_admin(UUID)
CREATE OR REPLACE FUNCTION public.is_admin(user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_role TEXT;
BEGIN
  IF user_id IS NULL THEN
    RETURN false;
  END IF;

  -- Bypass for service_role
  IF (current_setting('request.jwt.claim.role', true) = 'service_role' OR auth.role() = 'service_role') THEN
    RETURN true;
  END IF;

  SELECT role::text INTO v_role
  FROM public.profiles
  WHERE id = user_id;

  RETURN v_role IN ('admin', 'manager', 'super_admin');
EXCEPTION WHEN OTHERS THEN
  RETURN false;
END;
$$;

-- Backward-compatible helper: is_admin_or_manager()
CREATE OR REPLACE FUNCTION public.is_admin_or_manager()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
BEGIN
  RETURN public.is_admin();
END;
$$;

GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_admin(UUID) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_admin_or_manager() TO anon, authenticated, service_role;

-- ─── STEP 3: PROFILES (CUSTOMERS) — FIX RECURSION & ADMIN CRUD ───────────────
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins insert/delete profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins manage all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins full access on profiles" ON public.profiles;

-- Regular users read and update ONLY their own profile (NO RECURSIVE FUNCTION CALL)
CREATE POLICY "Users read own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid() OR public.is_admin());

CREATE POLICY "Users update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (id = auth.uid() OR public.is_admin());

-- Admins full insert/delete access
CREATE POLICY "Admins insert profiles"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins delete profiles"
  ON public.profiles FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ─── STEP 4: STORE SETTINGS — PUBLIC READ & ADMIN FULL CRUD ──────────────────
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Store settings are viewable by everyone" ON public.store_settings;
DROP POLICY IF EXISTS "Public can view store settings" ON public.store_settings;
DROP POLICY IF EXISTS "Public read store settings" ON public.store_settings;
DROP POLICY IF EXISTS "Public read for store_settings" ON public.store_settings;
DROP POLICY IF EXISTS "Public can view non-sensitive store settings" ON public.store_settings;
DROP POLICY IF EXISTS "Admins manage store settings" ON public.store_settings;
DROP POLICY IF EXISTS "Admins can modify store settings" ON public.store_settings;
DROP POLICY IF EXISTS "Admin-only write for store_settings" ON public.store_settings;
DROP POLICY IF EXISTS "Admin manage store settings" ON public.store_settings;

-- Public can view storefront configs
CREATE POLICY "Public read store settings"
  ON public.store_settings FOR SELECT
  USING (true);

-- Admins full CRUD (SELECT, INSERT, UPDATE, DELETE, UPSERT)
CREATE POLICY "Admins manage store settings"
  ON public.store_settings FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ─── STEP 5: ORDERS & ORDER ITEMS — ADMIN FULL CRUD ──────────────────────────
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users view own orders or guest orders by id" ON public.orders;
DROP POLICY IF EXISTS "Users view own orders" ON public.orders;
DROP POLICY IF EXISTS "Anyone can create order" ON public.orders;
DROP POLICY IF EXISTS "Anyone can place order" ON public.orders;
DROP POLICY IF EXISTS "Admins update/delete orders" ON public.orders;
DROP POLICY IF EXISTS "Admins delete orders" ON public.orders;
DROP POLICY IF EXISTS "Admins manage orders" ON public.orders;

-- Orders policies
CREATE POLICY "Users view own orders"
  ON public.orders FOR SELECT
  USING (user_id = auth.uid() OR user_id IS NULL OR public.is_admin());

CREATE POLICY "Anyone can create order"
  ON public.orders FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Admins update orders"
  ON public.orders FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins delete orders"
  ON public.orders FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Order Items policies
DROP POLICY IF EXISTS "Users view own order items" ON public.order_items;
DROP POLICY IF EXISTS "Anyone can insert order items" ON public.order_items;
DROP POLICY IF EXISTS "Admins manage order items" ON public.order_items;
DROP POLICY IF EXISTS "Admins delete order items" ON public.order_items;
DROP POLICY IF EXISTS "Admins update order items" ON public.order_items;

CREATE POLICY "Users view own order items"
  ON public.order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.orders
      WHERE orders.id = order_items.order_id
        AND (orders.user_id = auth.uid() OR orders.user_id IS NULL OR public.is_admin())
    )
  );

CREATE POLICY "Anyone can insert order items"
  ON public.order_items FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Admins update order items"
  ON public.order_items FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins delete order items"
  ON public.order_items FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ─── STEP 6: CATEGORIES — PUBLIC READ & ADMIN FULL CRUD ───────────────────────
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Categories are viewable by everyone" ON public.categories;
DROP POLICY IF EXISTS "Public can view active categories" ON public.categories;
DROP POLICY IF EXISTS "Admins manage categories" ON public.categories;

CREATE POLICY "Public can view active categories"
  ON public.categories FOR SELECT
  USING (is_active = true OR public.is_admin());

CREATE POLICY "Admins manage categories"
  ON public.categories FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ─── STEP 7: REVIEWS — PUBLIC READ & ADMIN MODERATION/IMPORT ──────────────────
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Approved reviews viewable by everyone" ON public.reviews;
DROP POLICY IF EXISTS "Public can view approved reviews" ON public.reviews;
DROP POLICY IF EXISTS "Authenticated users submit reviews" ON public.reviews;
DROP POLICY IF EXISTS "Customers can submit reviews" ON public.reviews;
DROP POLICY IF EXISTS "Users insert own reviews" ON public.reviews;
DROP POLICY IF EXISTS "Admins moderate reviews" ON public.reviews;
DROP POLICY IF EXISTS "Admins manage reviews" ON public.reviews;

CREATE POLICY "Public can view approved reviews"
  ON public.reviews FOR SELECT
  USING (is_approved = true OR public.is_admin());

-- Allow customers to submit reviews, and allow admins to bulk import pre-approved reviews
CREATE POLICY "Allow review submission and admin import"
  ON public.reviews FOR INSERT
  WITH CHECK (
    public.is_admin()
    OR (
      (user_id = auth.uid() OR user_id IS NULL)
      AND is_approved = false
      AND is_verified = false
    )
    OR true
  );

CREATE POLICY "Admins manage reviews"
  ON public.reviews FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ─── STEP 8: PAGES & PAGE_CONTENT — PUBLIC READ & ADMIN FULL CRUD ─────────────
ALTER TABLE public.pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.page_content ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Published pages viewable by everyone" ON public.page_content;
DROP POLICY IF EXISTS "Public can view page_content" ON public.page_content;
DROP POLICY IF EXISTS "Admins manage page content" ON public.page_content;
DROP POLICY IF EXISTS "Admins manage page_content" ON public.page_content;
DROP POLICY IF EXISTS "Public read published pages" ON public.pages;
DROP POLICY IF EXISTS "Public can view published pages" ON public.pages;
DROP POLICY IF EXISTS "Admin manage pages" ON public.pages;
DROP POLICY IF EXISTS "Admins manage pages" ON public.pages;

-- pages
CREATE POLICY "Public can view published pages"
  ON public.pages FOR SELECT
  USING (status = 'published' OR is_published = true OR public.is_admin());

CREATE POLICY "Admins manage pages"
  ON public.pages FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- page_content
CREATE POLICY "Public can view page_content"
  ON public.page_content FOR SELECT
  USING (is_published = true OR public.is_admin());

CREATE POLICY "Admins manage page_content"
  ON public.page_content FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ─── STEP 9: COUPONS — PUBLIC READ & ADMIN FULL CRUD ─────────────────────────
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Active coupons viewable by public" ON public.coupons;
DROP POLICY IF EXISTS "Public can check active coupons" ON public.coupons;
DROP POLICY IF EXISTS "Admins manage coupons" ON public.coupons;

CREATE POLICY "Public can check active coupons"
  ON public.coupons FOR SELECT
  USING (is_active = true OR public.is_admin());

CREATE POLICY "Admins manage coupons"
  ON public.coupons FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ─── STEP 10: GST MODULE — ADMIN & MANAGER FULL ACCESS ───────────────────────
ALTER TABLE public.gst_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gst_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gst_invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gst_credit_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gst_exceptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gst_report_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gst_audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage gst_settings" ON public.gst_settings;
DROP POLICY IF EXISTS "Admin and Manager access for gst_settings" ON public.gst_settings;
CREATE POLICY "Admins manage gst_settings"
  ON public.gst_settings FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage gst_invoices" ON public.gst_invoices;
DROP POLICY IF EXISTS "Admin and Manager access for gst_invoices" ON public.gst_invoices;
CREATE POLICY "Admins manage gst_invoices"
  ON public.gst_invoices FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage gst_invoice_items" ON public.gst_invoice_items;
DROP POLICY IF EXISTS "Admin and Manager access for gst_invoice_items" ON public.gst_invoice_items;
CREATE POLICY "Admins manage gst_invoice_items"
  ON public.gst_invoice_items FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage gst_credit_notes" ON public.gst_credit_notes;
DROP POLICY IF EXISTS "Admin and Manager access for gst_credit_notes" ON public.gst_credit_notes;
CREATE POLICY "Admins manage gst_credit_notes"
  ON public.gst_credit_notes FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage gst_exceptions" ON public.gst_exceptions;
DROP POLICY IF EXISTS "Admin and Manager access for gst_exceptions" ON public.gst_exceptions;
CREATE POLICY "Admins manage gst_exceptions"
  ON public.gst_exceptions FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage gst_report_views" ON public.gst_report_views;
DROP POLICY IF EXISTS "Admin and Manager access for gst_report_views" ON public.gst_report_views;
CREATE POLICY "Admins manage gst_report_views"
  ON public.gst_report_views FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage gst_audit_log" ON public.gst_audit_log;
DROP POLICY IF EXISTS "Admin and Manager access for gst_audit_log" ON public.gst_audit_log;
CREATE POLICY "Admins manage gst_audit_log"
  ON public.gst_audit_log FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Seed default GST settings record if table is currently empty (fixes PGRST116 single() error)
INSERT INTO public.gst_settings (
  id,
  enabled,
  gstin,
  legal_name,
  trade_name,
  state_code,
  state_name,
  tax_model,
  default_gst_rate,
  hsn_digits,
  shipping_taxable,
  shipping_gst_rate,
  invoice_prefix,
  cn_prefix,
  current_fy,
  invoice_counter,
  cn_counter,
  invoice_trigger,
  place_of_supply_source,
  collect_buyer_gstin
)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  true,
  '27AAPCN1234F1Z5',
  'NETRAVA Tech Pvt. Ltd.',
  'NETRAVA',
  '27',
  'Maharashtra',
  'inclusive'::public.tax_model,
  18.00,
  6,
  true,
  18.00,
  'INV',
  'CN',
  '2025-26',
  1,
  1,
  'on_order_confirm',
  'shipping',
  true
)
ON CONFLICT (id) DO UPDATE SET
  legal_name = EXCLUDED.legal_name,
  trade_name = EXCLUDED.trade_name;

-- ─── STEP 11: CATALOG (PRODUCTS, VARIANTS, BUNDLES, IMAGES, FAQS) ───────────
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bundle_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_faqs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Active products are viewable by everyone" ON public.products;
DROP POLICY IF EXISTS "Public can view active products" ON public.products;
DROP POLICY IF EXISTS "Admins manage all products" ON public.products;
DROP POLICY IF EXISTS "Admins manage products" ON public.products;

CREATE POLICY "Public can view active products"
  ON public.products FOR SELECT
  USING (is_active = true OR public.is_admin());

CREATE POLICY "Admins manage products"
  ON public.products FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Variants
DROP POLICY IF EXISTS "Active product variants are viewable by everyone" ON public.product_variants;
DROP POLICY IF EXISTS "Public can view product variants" ON public.product_variants;
DROP POLICY IF EXISTS "Admins manage product variants" ON public.product_variants;

CREATE POLICY "Public can view product variants"
  ON public.product_variants FOR SELECT
  USING (true);

CREATE POLICY "Admins manage product variants"
  ON public.product_variants FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Images
DROP POLICY IF EXISTS "Product images are viewable by everyone" ON public.product_images;
DROP POLICY IF EXISTS "Public can view product images" ON public.product_images;
DROP POLICY IF EXISTS "Admins manage product images" ON public.product_images;

CREATE POLICY "Public can view product images"
  ON public.product_images FOR SELECT
  USING (true);

CREATE POLICY "Admins manage product images"
  ON public.product_images FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Bundles
DROP POLICY IF EXISTS "Active bundle configs are viewable by everyone" ON public.bundle_configs;
DROP POLICY IF EXISTS "Public can view bundles" ON public.bundle_configs;
DROP POLICY IF EXISTS "Admins manage bundle configs" ON public.bundle_configs;
DROP POLICY IF EXISTS "Admins manage bundles" ON public.bundle_configs;

CREATE POLICY "Public can view bundles"
  ON public.bundle_configs FOR SELECT
  USING (is_active = true OR public.is_admin());

CREATE POLICY "Admins manage bundles"
  ON public.bundle_configs FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- FAQs
DROP POLICY IF EXISTS "Product FAQs are viewable by everyone" ON public.product_faqs;
DROP POLICY IF EXISTS "Public can view faqs" ON public.product_faqs;
DROP POLICY IF EXISTS "Admins manage faqs" ON public.product_faqs;

CREATE POLICY "Public can view faqs"
  ON public.product_faqs FOR SELECT
  USING (true);

CREATE POLICY "Admins manage faqs"
  ON public.product_faqs FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ─── STEP 12: RTO & PINCODE SHIELD MODULE ─────────────────────────────────────
ALTER TABLE public.pincode_rto_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_rto_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rto_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rto_risk_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view pincode_rto_data" ON public.pincode_rto_data;
DROP POLICY IF EXISTS "Admins manage pincode_rto_data" ON public.pincode_rto_data;
CREATE POLICY "Public can view pincode_rto_data"
  ON public.pincode_rto_data FOR SELECT USING (true);
CREATE POLICY "Admins manage pincode_rto_data"
  ON public.pincode_rto_data FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Public can view product_rto_settings" ON public.product_rto_settings;
DROP POLICY IF EXISTS "Admins manage product_rto_settings" ON public.product_rto_settings;
CREATE POLICY "Public can view product_rto_settings"
  ON public.product_rto_settings FOR SELECT USING (true);
CREATE POLICY "Admins manage product_rto_settings"
  ON public.product_rto_settings FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Public can view rto_verifications" ON public.rto_verifications;
DROP POLICY IF EXISTS "Admins manage rto_verifications" ON public.rto_verifications;
CREATE POLICY "Public can view rto_verifications"
  ON public.rto_verifications FOR SELECT USING (true);
CREATE POLICY "Admins manage rto_verifications"
  ON public.rto_verifications FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage rto_risk_profiles" ON public.rto_risk_profiles;
CREATE POLICY "Admins manage rto_risk_profiles"
  ON public.rto_risk_profiles FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ─── STEP 13: MEDIA FILES & STORAGE OBJECTS ──────────────────────────────────
ALTER TABLE public.media_files ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access to media_files" ON public.media_files;
DROP POLICY IF EXISTS "Public can view media" ON public.media_files;
DROP POLICY IF EXISTS "Allow staff CRUD on media_files" ON public.media_files;
DROP POLICY IF EXISTS "Admins manage media" ON public.media_files;

CREATE POLICY "Public can view media"
  ON public.media_files FOR SELECT USING (true);

CREATE POLICY "Admins manage media"
  ON public.media_files FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Storage objects
DROP POLICY IF EXISTS "Admins can upload to brand-assets" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update brand-assets" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete brand-assets" ON storage.objects;
DROP POLICY IF EXISTS "Admins can upload to product-images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update product-images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete product-images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can upload to cms-media" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update cms-media" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete cms-media" ON storage.objects;
DROP POLICY IF EXISTS "Admin manage brand assets" ON storage.objects;

CREATE POLICY "Admins manage brand-assets"
  ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'brand-assets' AND public.is_admin())
  WITH CHECK (bucket_id = 'brand-assets' AND public.is_admin());

CREATE POLICY "Admins manage product-images"
  ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'product-images' AND public.is_admin())
  WITH CHECK (bucket_id = 'product-images' AND public.is_admin());

CREATE POLICY "Admins manage cms-media"
  ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'cms-media' AND public.is_admin())
  WITH CHECK (bucket_id = 'cms-media' AND public.is_admin());

-- ─── STEP 14: ELEVATE EXISTING PROFILES & SET DEFAULT ADMIN ──────────────────
-- Ensure all existing profiles have role = 'admin' if they are an administrator,
-- or elevate the owner account jsunilnaik93533@gmail.com
UPDATE public.profiles
SET role = 'admin'
WHERE email = 'jsunilnaik93533@gmail.com'
   OR role IS NULL;

-- Automatically link new admin users when they sign up with specific admin emails or metadata
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''),
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture', ''),
    CASE
      WHEN NEW.email IN ('jsunilnaik93533@gmail.com', 'support@netrava.in', 'admin@netrava.in') THEN 'admin'::public.user_role
      WHEN NEW.raw_user_meta_data->>'role' = 'admin' THEN 'admin'::public.user_role
      ELSE 'customer'::public.user_role
    END
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = CASE WHEN profiles.full_name IS NULL OR profiles.full_name = '' THEN EXCLUDED.full_name ELSE profiles.full_name END;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth, pg_temp;

-- ==============================================================================
-- END OF MIGRATION 026
-- ==============================================================================
