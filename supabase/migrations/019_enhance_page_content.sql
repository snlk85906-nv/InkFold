-- 019_enhance_page_content.sql
-- Add publishing status, category, template, and excerpt to page_content

ALTER TABLE page_content
  ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'policy',
  ADD COLUMN IF NOT EXISTS template TEXT DEFAULT 'standard',
  ADD COLUMN IF NOT EXISTS excerpt TEXT;

-- Create index on slug and is_published for fast storefront queries
CREATE INDEX IF NOT EXISTS idx_page_content_slug_published ON page_content(slug, is_published);

