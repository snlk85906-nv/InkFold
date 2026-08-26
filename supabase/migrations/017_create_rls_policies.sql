-- 017_create_rls_policies.sql
-- Configure Row Level Security (RLS) policies for customer data isolation & role-based admin access (PRD Section 7.5)

-- Helper function to check if user has elevated administrative privileges
CREATE OR REPLACE FUNCTION public.is_admin_or_manager()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role IN ('admin', 'manager')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ─── 1. CATEGORIES ───────────────────────────────────────────
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Categories are viewable by everyone"
  ON categories FOR SELECT
  USING (is_active = true OR is_admin_or_manager());

CREATE POLICY "Admins manage categories"
  ON categories FOR ALL
  USING (is_admin_or_manager());

-- ─── 2. PRODUCTS ─────────────────────────────────────────────
ALTER TABLE products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Active products are viewable by everyone"
  ON products FOR SELECT
  USING (is_active = true OR is_admin_or_manager());

CREATE POLICY "Admins manage all products"
  ON products FOR ALL
  USING (is_admin_or_manager());

-- ─── 3. PRODUCT VARIANTS ─────────────────────────────────────
ALTER TABLE product_variants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Active product variants are viewable by everyone"
  ON product_variants FOR SELECT
  USING (is_active = true OR is_admin_or_manager());

CREATE POLICY "Admins manage product variants"
  ON product_variants FOR ALL
  USING (is_admin_or_manager());

-- ─── 4. PRODUCT IMAGES ───────────────────────────────────────
ALTER TABLE product_images ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Product images are viewable by everyone"
  ON product_images FOR SELECT
  USING (true);

CREATE POLICY "Admins manage product images"
  ON product_images FOR ALL
  USING (is_admin_or_manager());

-- ─── 5. BUNDLE CONFIGS ───────────────────────────────────────
ALTER TABLE bundle_configs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Active bundle configs are viewable by everyone"
  ON bundle_configs FOR SELECT
  USING (is_active = true OR is_admin_or_manager());

CREATE POLICY "Admins manage bundle configs"
  ON bundle_configs FOR ALL
  USING (is_admin_or_manager());

-- ─── 6. PROFILES ─────────────────────────────────────────────
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own profile"
  ON profiles FOR SELECT
  USING (id = auth.uid() OR is_admin_or_manager());

CREATE POLICY "Users update own profile"
  ON profiles FOR UPDATE
  USING (id = auth.uid() OR is_admin_or_manager());

CREATE POLICY "Admins insert/delete profiles"
  ON profiles FOR ALL
  USING (is_admin_or_manager());

-- ─── 7. ADDRESSES ────────────────────────────────────────────
ALTER TABLE addresses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own addresses"
  ON addresses FOR ALL
  USING (user_id = auth.uid() OR is_admin_or_manager());

-- ─── 8. ORDERS ───────────────────────────────────────────────
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own orders or guest orders by id"
  ON orders FOR SELECT
  USING (user_id = auth.uid() OR is_admin_or_manager());

CREATE POLICY "Anyone can create order"
  ON orders FOR INSERT
  WITH CHECK (user_id = auth.uid() OR user_id IS NULL OR is_admin_or_manager());

CREATE POLICY "Admins update/delete orders"
  ON orders FOR UPDATE
  USING (is_admin_or_manager());

CREATE POLICY "Admins delete orders"
  ON orders FOR DELETE
  USING (is_admin_or_manager());

-- ─── 9. ORDER ITEMS ──────────────────────────────────────────
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own order items"
  ON order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = order_items.order_id
        AND (orders.user_id = auth.uid() OR is_admin_or_manager())
    )
  );

CREATE POLICY "Anyone can insert order items"
  ON order_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = order_items.order_id
    )
  );

CREATE POLICY "Admins manage all order items"
  ON order_items FOR ALL
  USING (is_admin_or_manager());

-- ─── 10. REVIEWS ─────────────────────────────────────────────
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Approved reviews are public"
  ON reviews FOR SELECT
  USING (is_approved = true OR user_id = auth.uid() OR is_admin_or_manager());

CREATE POLICY "Users insert own reviews"
  ON reviews FOR INSERT
  WITH CHECK (user_id = auth.uid() OR user_id IS NULL);

CREATE POLICY "Users update own reviews"
  ON reviews FOR UPDATE
  USING (user_id = auth.uid() OR is_admin_or_manager());

CREATE POLICY "Admins manage all reviews"
  ON reviews FOR ALL
  USING (is_admin_or_manager());

-- ─── 11. WISHLISTS ───────────────────────────────────────────
ALTER TABLE wishlists ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own wishlist"
  ON wishlists FOR ALL
  USING (user_id = auth.uid() OR is_admin_or_manager());

-- ─── 12. COUPONS ─────────────────────────────────────────────
ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Active coupons viewable by public"
  ON coupons FOR SELECT
  USING (is_active = true OR is_admin_or_manager());

CREATE POLICY "Admins manage coupons"
  ON coupons FOR ALL
  USING (is_admin_or_manager());

-- ─── 13. STORE SETTINGS ──────────────────────────────────────
ALTER TABLE store_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Store settings are viewable by everyone"
  ON store_settings FOR SELECT
  USING (true);

CREATE POLICY "Admins manage store settings"
  ON store_settings FOR ALL
  USING (is_admin_or_manager());

-- ─── 14. PAGE CONTENT ────────────────────────────────────────
ALTER TABLE page_content ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Page content viewable by everyone"
  ON page_content FOR SELECT
  USING (true);

CREATE POLICY "Admins manage page content"
  ON page_content FOR ALL
  USING (is_admin_or_manager());

-- ─── 15. PRODUCT FAQS ────────────────────────────────────────
ALTER TABLE product_faqs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Product FAQs viewable by everyone"
  ON product_faqs FOR SELECT
  USING (true);

CREATE POLICY "Admins manage product FAQs"
  ON product_faqs FOR ALL
  USING (is_admin_or_manager());
