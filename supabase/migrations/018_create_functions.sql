-- 018_create_functions.sql
-- Create full-text search and automated stock decrement functions (PRD Section 7.6)

-- 1. Full-text and keyword search function for storefront and admin
CREATE OR REPLACE FUNCTION search_products(
  search_query text,
  result_limit int DEFAULT 24,
  result_offset int DEFAULT 0
)
RETURNS SETOF products AS $$
BEGIN
  RETURN QUERY
  SELECT *
  FROM products
  WHERE is_active = true
    AND (
      to_tsvector('english', name || ' ' || COALESCE(short_description, '') || ' ' || COALESCE(array_to_string(tags, ' '), ''))
          @@ plainto_tsquery('english', search_query)
      OR name ILIKE '%' || search_query || '%'
      OR COALESCE(short_description, '') ILIKE '%' || search_query || '%'
    )
  ORDER BY
    CASE
      WHEN name ILIKE search_query || '%' THEN 1
      WHEN name ILIKE '%' || search_query || '%' THEN 2
      ELSE 3
    END,
    ts_rank(
      to_tsvector('english', name || ' ' || COALESCE(short_description, '') || ' ' || COALESCE(array_to_string(tags, ' '), '')),
      plainto_tsquery('english', search_query)
    ) DESC,
    sales_count DESC
  LIMIT result_limit OFFSET result_offset;
END;
$$ LANGUAGE plpgsql STABLE;

-- 2. Trigger function to automatically decrement stock quantity and increment sales_count on order confirmation
CREATE OR REPLACE FUNCTION decrement_stock_on_order()
RETURNS TRIGGER AS $$
BEGIN
  IF (NEW.status = 'confirmed' AND (OLD.status = 'pending' OR OLD.status IS NULL))
     OR (NEW.payment_status = 'paid' AND (OLD.payment_status = 'pending' OR OLD.payment_status IS NULL)) THEN
    UPDATE products SET
      stock_quantity = GREATEST(0, products.stock_quantity - oi.quantity),
      sales_count = products.sales_count + oi.quantity,
      updated_at = NOW()
    FROM order_items oi
    WHERE oi.order_id = NEW.id AND products.id = oi.product_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS stock_decrement_trigger ON orders;
CREATE TRIGGER stock_decrement_trigger
  AFTER UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION decrement_stock_on_order();
