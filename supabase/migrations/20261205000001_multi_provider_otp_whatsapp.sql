-- ============================================================================
-- Migration: Multi-Provider OTP (MSG91, 2Factor.in, Firebase) & MSG91 WhatsApp Suite
-- Date: 2026-12-05
-- ============================================================================

-- ─── 1. ADMIN-ONLY SECRET VAULT (never readable via public store_settings) ───
CREATE TABLE IF NOT EXISTS public.integration_secrets (
  key TEXT PRIMARY KEY,
  secret_value TEXT NOT NULL,
  provider TEXT NOT NULL CHECK (provider IN ('msg91', '2factor', 'firebase', 'meta', 'other')),
  description TEXT,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.integration_secrets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service role full access on integration_secrets" ON public.integration_secrets;
CREATE POLICY "Service role full access on integration_secrets"
  ON public.integration_secrets
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Admins manage integration_secrets" ON public.integration_secrets;
CREATE POLICY "Admins manage integration_secrets"
  ON public.integration_secrets
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ─── 2. WHATSAPP TEMPLATE REGISTRY (MSG91) ───────────────────────────────────
CREATE TABLE IF NOT EXISTS public.wa_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  provider TEXT NOT NULL DEFAULT 'msg91' CHECK (provider IN ('msg91', 'meta')),
  category TEXT NOT NULL CHECK (category IN ('AUTHENTICATION', 'UTILITY', 'MARKETING')),
  language TEXT NOT NULL DEFAULT 'en',
  namespace TEXT,
  header_type TEXT NOT NULL DEFAULT 'none' CHECK (header_type IN ('none', 'text', 'image', 'document', 'video')),
  body_preview TEXT NOT NULL,
  variables_schema JSONB NOT NULL DEFAULT '[]'::jsonb,
  has_copy_otp_button BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'approved' CHECK (status IN ('approved', 'pending', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wa_templates_category_status
  ON public.wa_templates (category, status);

ALTER TABLE public.wa_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage wa_templates" ON public.wa_templates;
CREATE POLICY "Admins manage wa_templates"
  ON public.wa_templates
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Service role full access on wa_templates" ON public.wa_templates;
CREATE POLICY "Service role full access on wa_templates"
  ON public.wa_templates
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- ─── 3. WHATSAPP MARKETING CAMPAIGNS ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.wa_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  template_id UUID NOT NULL REFERENCES public.wa_templates(id) ON DELETE RESTRICT,
  audience_segment TEXT NOT NULL CHECK (
    audience_segment IN ('all_opted_in', 'repeat_buyers', 'cod_customers', 'high_ltv', 'custom_phones')
  ),
  audience_filter JSONB NOT NULL DEFAULT '{}'::jsonb,
  variable_mapping JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (
    status IN ('draft', 'scheduled', 'sending', 'completed', 'failed', 'cancelled')
  ),
  scheduled_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  total_recipients INT NOT NULL DEFAULT 0,
  sent_count INT NOT NULL DEFAULT 0,
  delivered_count INT NOT NULL DEFAULT 0,
  read_count INT NOT NULL DEFAULT 0,
  failed_count INT NOT NULL DEFAULT 0,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wa_campaigns_status_created
  ON public.wa_campaigns (status, created_at DESC);

ALTER TABLE public.wa_campaigns ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage wa_campaigns" ON public.wa_campaigns;
CREATE POLICY "Admins manage wa_campaigns"
  ON public.wa_campaigns
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Service role full access on wa_campaigns" ON public.wa_campaigns;
CREATE POLICY "Service role full access on wa_campaigns"
  ON public.wa_campaigns
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- ─── 4. WHATSAPP MESSAGE DELIVERY LOGS ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.wa_message_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID REFERENCES public.wa_campaigns(id) ON DELETE SET NULL,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  phone TEXT NOT NULL,
  provider TEXT NOT NULL DEFAULT 'msg91' CHECK (provider IN ('msg91', 'meta')),
  purpose TEXT NOT NULL CHECK (
    purpose IN ('auth_otp', 'rto_otp', 'order_confirm', 'ndr', 'marketing', 'test')
  ),
  template_name TEXT,
  provider_request_id TEXT,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (
    status IN ('queued', 'sent', 'delivered', 'read', 'failed')
  ),
  error_message TEXT,
  raw_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wa_message_logs_phone_created
  ON public.wa_message_logs (phone, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_wa_message_logs_campaign_status
  ON public.wa_message_logs (campaign_id, status);

CREATE INDEX IF NOT EXISTS idx_wa_message_logs_request_id
  ON public.wa_message_logs (provider_request_id)
  WHERE provider_request_id IS NOT NULL;

ALTER TABLE public.wa_message_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins read wa_message_logs" ON public.wa_message_logs;
CREATE POLICY "Admins read wa_message_logs"
  ON public.wa_message_logs
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Service role full access on wa_message_logs" ON public.wa_message_logs;
CREATE POLICY "Service role full access on wa_message_logs"
  ON public.wa_message_logs
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- ─── 5. PROFILES & OTP AUDIT EXTENSIONS ──────────────────────────────────────
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS whatsapp_opt_in BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS whatsapp_opted_out_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_profiles_whatsapp_opt_in
  ON public.profiles (whatsapp_opt_in)
  WHERE phone IS NOT NULL;

ALTER TABLE public.otp_challenges
  ADD COLUMN IF NOT EXISTS provider TEXT,
  ADD COLUMN IF NOT EXISTS channel TEXT;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'otp_audit_log'
  ) THEN
    ALTER TABLE public.otp_audit_log
      ADD COLUMN IF NOT EXISTS provider TEXT,
      ADD COLUMN IF NOT EXISTS channel TEXT;
  END IF;
END $$;

-- ─── 6. ATOMIC CAMPAIGN COUNTER HELPER RPC ───────────────────────────────────
CREATE OR REPLACE FUNCTION public.increment_wa_campaign_counter(
  p_campaign_id UUID,
  p_field TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_campaign_id IS NULL THEN
    RETURN;
  END IF;

  IF p_field = 'sent' THEN
    UPDATE public.wa_campaigns SET sent_count = sent_count + 1, updated_at = NOW() WHERE id = p_campaign_id;
  ELSIF p_field = 'delivered' THEN
    UPDATE public.wa_campaigns SET delivered_count = delivered_count + 1, updated_at = NOW() WHERE id = p_campaign_id;
  ELSIF p_field = 'read' THEN
    UPDATE public.wa_campaigns SET read_count = read_count + 1, updated_at = NOW() WHERE id = p_campaign_id;
  ELSIF p_field = 'failed' THEN
    UPDATE public.wa_campaigns SET failed_count = failed_count + 1, updated_at = NOW() WHERE id = p_campaign_id;
  END IF;
END;
$$;

-- ─── 7. SEED PUBLIC NON-SECRET OTP & WHATSAPP CONFIG ─────────────────────────
INSERT INTO public.store_settings (key, value)
VALUES (
  'otp_whatsapp_config',
  jsonb_build_object(
    'auth_otp', jsonb_build_object(
      'enabled', true,
      'primary_provider', 'msg91',
      'fallback_provider', 'none',
      'channel_priority', 'whatsapp_first',
      'otp_length', 6,
      'expiry_seconds', 300,
      'resend_cooldown_seconds', 60,
      'max_attempts', 3
    ),
    'checkout_otp', jsonb_build_object(
      'primary_provider', 'msg91',
      'fallback_provider', 'none',
      'channel_priority', 'whatsapp_first',
      'otp_length', 4,
      'expiry_minutes', 5,
      'resend_cooldown_seconds', 60,
      'max_attempts', 3
    ),
    'msg91', jsonb_build_object(
      'enabled', true,
      'whatsapp_number', '',
      'whatsapp_namespace', '',
      'whatsapp_language', 'en',
      'sms_auth_template_id', '',
      'sms_rto_template_id', '',
      'sms_ndr_template_id', '',
      'wa_auth_template_name', '',
      'wa_rto_template_name', '',
      'wa_order_confirm_template', '',
      'wa_ndr_template', ''
    ),
    'twofactor', jsonb_build_object(
      'enabled', false,
      'sms_auth_template_name', '',
      'sms_rto_template_name', '',
      'enable_voice_fallback', false
    ),
    'firebase', jsonb_build_object(
      'enabled', false,
      'api_key', '',
      'auth_domain', '',
      'project_id', '',
      'app_id', ''
    ),
    'whatsapp_marketing', jsonb_build_object(
      'enabled', true,
      'provider', 'msg91',
      'batch_size', 50,
      'respect_opt_out', true,
      'auto_confirm_cod', true,
      'auto_ndr_outreach', true
    )
  )
)
ON CONFLICT (key) DO NOTHING;

-- Seed starter MSG91 WhatsApp templates for admin convenience
INSERT INTO public.wa_templates (name, provider, category, language, body_preview, variables_schema, has_copy_otp_button, status)
VALUES
  (
    'netrava_auth_otp',
    'msg91',
    'AUTHENTICATION',
    'en',
    'Your Netrava verification code is {{1}}. It is valid for 5 minutes. Do not share it with anyone.',
    '[{"key":"body_1","label":"OTP Code","sample":"482910"}]'::jsonb,
    true,
    'approved'
  ),
  (
    'netrava_order_otp',
    'msg91',
    'AUTHENTICATION',
    'en',
    'Use code {{1}} to confirm your Cash on Delivery order with Netrava.',
    '[{"key":"body_1","label":"OTP Code","sample":"4829"}]'::jsonb,
    true,
    'approved'
  ),
  (
    'order_confirm_interactive',
    'msg91',
    'UTILITY',
    'en',
    'Hi {{1}}, your order #{{2}} for ₹{{3}} is ready to ship. Please confirm your delivery availability.',
    '[{"key":"body_1","label":"Customer Name","sample":"Aarav"},{"key":"body_2","label":"Order Number","sample":"NTR-1042"},{"key":"body_3","label":"Order Total","sample":"1299"}]'::jsonb,
    false,
    'approved'
  ),
  (
    'netrava_promo_broadcast',
    'msg91',
    'MARKETING',
    'en',
    'Hi {{1}}! Enjoy flat {{2}} off on your next stationery haul at Netrava. Use code {{3}} at checkout.',
    '[{"key":"body_1","label":"Customer Name","sample":"Priya"},{"key":"body_2","label":"Discount Offer","sample":"15%"},{"key":"body_3","label":"Coupon Code","sample":"DESK15"}]'::jsonb,
    false,
    'approved'
  )
ON CONFLICT (name) DO NOTHING;
