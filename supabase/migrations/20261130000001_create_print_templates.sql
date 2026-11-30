-- ==============================================================================
-- MIGRATION: 20261130000001_create_print_templates.sql
-- Purpose: Create print_templates table for custom HTML/CSS shipping label
-- and tax invoice templates with RLS policies and single-default-per-type trigger.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.print_templates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  type TEXT NOT NULL CHECK (type IN ('invoice', 'shipping_label')),
  html_content TEXT NOT NULL,
  css_content TEXT NOT NULL DEFAULT '',
  default_page_size TEXT NOT NULL DEFAULT 'A4',
  is_default BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_print_templates_type_active
  ON public.print_templates (type, is_active);

-- Ensure updated_at stays current
CREATE OR REPLACE FUNCTION public.update_print_templates_modtime()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_print_templates_updated ON public.print_templates;
CREATE TRIGGER trg_print_templates_updated
  BEFORE UPDATE ON public.print_templates
  FOR EACH ROW EXECUTE FUNCTION public.update_print_templates_modtime();

-- Ensure at most one default template per document type
CREATE OR REPLACE FUNCTION public.ensure_single_default_print_template()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.is_default = true THEN
    UPDATE public.print_templates
    SET is_default = false
    WHERE type = NEW.type
      AND id IS DISTINCT FROM NEW.id
      AND is_default = true;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_print_templates_single_default ON public.print_templates;
CREATE TRIGGER trg_print_templates_single_default
  BEFORE INSERT OR UPDATE OF is_default, type ON public.print_templates
  FOR EACH ROW
  WHEN (NEW.is_default = true)
  EXECUTE FUNCTION public.ensure_single_default_print_template();

-- Row Level Security
ALTER TABLE public.print_templates ENABLE ROW LEVEL SECURITY;

-- Admins have full control over all templates
DROP POLICY IF EXISTS "Admins can manage print templates" ON public.print_templates;
CREATE POLICY "Admins can manage print templates"
  ON public.print_templates
  FOR ALL
  TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Authenticated customers can read active invoice templates (for OrderDetail invoice printing)
DROP POLICY IF EXISTS "Authenticated users can read active invoice templates" ON public.print_templates;
CREATE POLICY "Authenticated users can read active invoice templates"
  ON public.print_templates
  FOR SELECT
  TO authenticated
  USING (is_active = true AND type = 'invoice');
