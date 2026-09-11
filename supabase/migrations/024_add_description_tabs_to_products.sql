-- 024_add_description_tabs_to_products.sql
-- Add description_tabs JSONB column to products table for fully customizable PDP tabs

ALTER TABLE products
ADD COLUMN IF NOT EXISTS description_tabs JSONB DEFAULT '[]'::jsonb;

-- Comment for schema documentation
COMMENT ON COLUMN products.description_tabs IS 'Array of customized PDP description tabs with layout type, content, bullet badges, specs table, feature cards, etc.';
