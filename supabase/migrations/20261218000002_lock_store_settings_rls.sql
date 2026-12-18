-- ============================================================================
-- Migration: 20261218000002_lock_store_settings_rls.sql
-- Purpose: Dynamically drop ALL legacy RLS policies on public.store_settings
--          (e.g. "Public can view store settings", "Public read for store_settings",
--           etc.) and enforce strict allowlisted public read + admin/service write.
-- ============================================================================

ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  v_pol RECORD;
BEGIN
  FOR v_pol IN
    SELECT policyname
      FROM pg_policies
     WHERE schemaname = 'public'
       AND tablename = 'store_settings'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.store_settings', v_pol.policyname);
  END LOOP;
END $$;

CREATE POLICY "Public can view non-sensitive store settings"
  ON public.store_settings FOR SELECT
  USING (
    key IN (
      'store_info',
      'theme_config',
      'typography_config',
      'brand_assets',
      'homepage_config',
      'reels_config',
      'navigation_config',
      'seo_defaults',
      'cro_config',
      'checkout_config',
      'shipping_config',
      'tax_config',
      'localization_config',
      'otp_whatsapp_config',
      'auth_config',
      'rto_config',
      'product_highlights_map',
      'announcement_bar_config',
      'announcement_bar',
      'shipping_rates',
      'tax_settings',
      'checkout_settings',
      'social_links'
    )
    OR public.is_admin()
  );

CREATE POLICY "Admins manage store settings"
  ON public.store_settings FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Service role full access on store_settings"
  ON public.store_settings FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
