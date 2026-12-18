-- 20261212000001_add_product_highlights.sql
-- Add highlights JSONB column to products table for dynamic PDP Buy Box benefit bullets

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS highlights JSONB NOT NULL DEFAULT '[]'::jsonb;

COMMENT ON COLUMN public.products.highlights IS 'Ordered array of short product highlight/benefit bullet strings displayed in the PDP Buy Box.';

-- Backfill any highlights saved via store_settings fallback before this migration ran
DO $$
DECLARE
  v_map JSONB;
BEGIN
  SELECT value INTO v_map
  FROM public.store_settings
  WHERE key = 'product_highlights_map'
  LIMIT 1;

  IF v_map IS NOT NULL AND jsonb_typeof(v_map) = 'object' THEN
    UPDATE public.products p
    SET highlights = COALESCE(v_map -> p.id::text, '[]'::jsonb)
    WHERE v_map ? p.id::text
      AND jsonb_typeof(v_map -> p.id::text) = 'array'
      AND (p.highlights IS NULL OR jsonb_array_length(p.highlights) = 0);

    DELETE FROM public.store_settings
    WHERE key = 'product_highlights_map';
  END IF;
END $$;
