-- 016_create_indexes.sql
-- Create performance-critical indexes (PRD Section 7.4)

-- Products Indexes
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_products_slug ON products(slug);
CREATE INDEX IF NOT EXISTS idx_products_featured ON products(is_featured) WHERE is_active = true;
CREATE OR REPLACE FUNCTION public.immutable_array_to_string(text[], text)
RETURNS text AS $$
  SELECT array_to_string($1, $2);
$$ LANGUAGE sql IMMUTABLE;

CREATE INDEX IF NOT EXISTS idx_products_tags ON products USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_products_search ON products USING GIN(
  to_tsvector('english', name || ' ' || COALESCE(short_description, '') || ' ' || COALESCE(public.immutable_array_to_string(tags, ' '), ''))
);

-- Variants & Items Indexes
CREATE INDEX IF NOT EXISTS idx_product_variants_product ON product_variants(product_id) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_product_images_product ON product_images(product_id);
CREATE INDEX IF NOT EXISTS idx_bundle_configs_product ON bundle_configs(product_id) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_product_faqs_product ON product_faqs(product_id);

-- Orders Indexes
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_number ON orders(order_number);
CREATE INDEX IF NOT EXISTS idx_orders_email ON orders(email);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

-- Reviews Indexes
CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id) WHERE is_approved = true;
CREATE INDEX IF NOT EXISTS idx_reviews_user ON reviews(user_id);

-- Categories Indexes
CREATE INDEX IF NOT EXISTS idx_categories_slug ON categories(slug);
CREATE INDEX IF NOT EXISTS idx_categories_parent ON categories(parent_id);

-- Wishlist & Coupons Indexes
CREATE INDEX IF NOT EXISTS idx_wishlists_user_product ON wishlists(user_id, product_id);
CREATE INDEX IF NOT EXISTS idx_coupons_code ON coupons(code) WHERE is_active = true;
