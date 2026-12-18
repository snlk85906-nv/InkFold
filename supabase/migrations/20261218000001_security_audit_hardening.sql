-- ============================================================================
-- Migration: 20261218000001_security_audit_hardening.sql
-- Purpose: Comprehensive database, RLS, RPC, and storage security hardening
--   1. Privilege escalation fixes (handle_new_user, profiles update trigger)
--   2. OTP bypass & token replay prevention (link_phone_to_account, consumed_auth_tokens, PHONE_CHECK)
--   3. API key / integration secret vault migration & store_settings RLS restriction
--   4. Price manipulation, negative order, fake payment & coupon replay prevention
--   5. RLSP / IDOR & RLS fixes (orders, order_items, reviews, abandoned_carts, GST RPCs, get_order_tracking)
--   6. Rate-limiting infrastructure (rate_limit_events + consume_rate_limit RPC)
--   7. Storage bucket MIME & storage.objects RLS hardening (block SVG/HTML/XML uploads)
-- ============================================================================

-- ─── 1. PRIVILEGE ESCALATION FIXES ON PROFILES & SIGNUP TRIGGER ──────────────

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_provider TEXT;
  v_avatar TEXT;
  v_google_email TEXT;
  v_phone TEXT;
  v_phone_verified BOOLEAN := FALSE;
BEGIN
  IF NEW.raw_app_meta_data->>'provider' = 'google' OR NEW.raw_user_meta_data->>'provider' = 'google' THEN
    v_provider := 'google';
    v_google_email := NEW.email;
    v_avatar := COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture', NULL);
    v_phone := NULL;
    v_phone_verified := FALSE;
  ELSE
    v_provider := 'phone';
    v_phone := NULLIF(TRIM(COALESCE(NEW.phone, '')), '');
    v_phone_verified := (v_phone IS NOT NULL AND NEW.phone_confirmed_at IS NOT NULL);
  END IF;

  INSERT INTO public.profiles (
    id,
    email,
    full_name,
    phone,
    phone_verified,
    avatar_url,
    google_avatar_url,
    google_email,
    auth_provider,
    role,
    last_login_at,
    login_count
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''),
    v_phone,
    v_phone_verified,
    v_avatar,
    v_avatar,
    v_google_email,
    v_provider,
    -- NEVER trust user-supplied raw_user_meta_data->>'role' or auto-promote unverified emails
    'customer'::public.user_role,
    NOW(),
    1
  )
  ON CONFLICT (id) DO UPDATE SET
    email = COALESCE(public.profiles.email, EXCLUDED.email),
    full_name = CASE
      WHEN public.profiles.full_name IS NULL OR public.profiles.full_name = ''
      THEN EXCLUDED.full_name
      ELSE public.profiles.full_name
    END,
    avatar_url = COALESCE(public.profiles.avatar_url, EXCLUDED.avatar_url),
    google_avatar_url = COALESCE(public.profiles.google_avatar_url, EXCLUDED.google_avatar_url),
    google_email = COALESCE(public.profiles.google_email, EXCLUDED.google_email),
    last_login_at = NOW(),
    login_count = COALESCE(public.profiles.login_count, 0) + 1;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth, pg_temp;

-- Block self-service escalation and direct phone_verified/email/role tampering via PostgREST
CREATE OR REPLACE FUNCTION public.prevent_profile_privilege_and_verification_tampering()
RETURNS TRIGGER AS $$
DECLARE
  v_jwt_role TEXT := COALESCE(current_setting('request.jwt.claim.role', true), '');
BEGIN
  IF v_jwt_role IN ('anon', 'authenticated') AND NOT public.is_admin() THEN
    IF TG_OP = 'INSERT' THEN
      NEW.role := 'customer'::public.user_role;
      NEW.phone_verified := FALSE;
      NEW.login_count := 1;
      RETURN NEW;
    END IF;

    IF NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Access Denied: Only administrators can modify user roles.';
    END IF;

    IF NEW.phone IS DISTINCT FROM OLD.phone OR NEW.phone_verified IS DISTINCT FROM OLD.phone_verified THEN
      RAISE EXCEPTION 'Access Denied: Mobile number and verification status can only be updated via OTP verification.';
    END IF;

    IF NEW.email IS DISTINCT FROM OLD.email OR NEW.google_email IS DISTINCT FROM OLD.google_email OR NEW.auth_provider IS DISTINCT FROM OLD.auth_provider THEN
      RAISE EXCEPTION 'Access Denied: Identity fields cannot be modified directly.';
    END IF;

    IF NEW.admin_notes IS DISTINCT FROM OLD.admin_notes OR NEW.login_count IS DISTINCT FROM OLD.login_count THEN
      RAISE EXCEPTION 'Access Denied: Protected profile metadata cannot be modified directly.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS trg_prevent_self_role_escalation ON public.profiles;
DROP TRIGGER IF EXISTS trg_prevent_profile_tampering ON public.profiles;
CREATE TRIGGER trg_prevent_profile_tampering
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_profile_privilege_and_verification_tampering();

-- Ensure profiles RLS strictly keeps INSERT/DELETE admin-only and UPDATE own/admin
DROP POLICY IF EXISTS "Users read own profile" ON public.profiles;
CREATE POLICY "Users read own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
CREATE POLICY "Users update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (id = auth.uid() OR public.is_admin());

-- ─── 2. LOCK DOWN link_phone_to_account & OTP AUDIT / TOKEN REPLAY TABLES ───

CREATE OR REPLACE FUNCTION public.link_phone_to_account(
  p_user_id UUID,
  p_phone TEXT
)
RETURNS BOOLEAN AS $$
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'User ID is required';
  END IF;

  IF p_phone IS NULL OR p_phone !~ '^\+91[6-9][0-9]{9}$' THEN
    RAISE EXCEPTION 'Invalid Indian E.164 phone number';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.profiles
    WHERE phone IN (p_phone, right(p_phone, 10))
      AND id != p_user_id
      AND phone_verified = TRUE
  ) THEN
    RAISE EXCEPTION 'Phone number already linked to another account';
  END IF;

  UPDATE public.profiles SET
    phone = p_phone,
    phone_verified = TRUE,
    phone_linked_at = NOW(),
    auth_provider = CASE
      WHEN auth_provider = 'google' THEN 'both'
      ELSE auth_provider
    END,
    updated_at = NOW()
  WHERE id = p_user_id;

  BEGIN
    UPDATE auth.users SET
      phone = p_phone,
      phone_confirmed_at = NOW()
    WHERE id = p_user_id;
  EXCEPTION
    WHEN OTHERS THEN
      NULL;
  END;

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth, pg_temp;

REVOKE ALL ON FUNCTION public.link_phone_to_account(UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.link_phone_to_account(UUID, TEXT) TO service_role;

-- Allow PHONE_CHECK in otp_audit_log so check-phone-exists rate limiting actually persists
DO $$
DECLARE
  v_con RECORD;
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'otp_audit_log'
  ) THEN
    FOR v_con IN
      SELECT conname
        FROM pg_constraint
       WHERE conrelid = 'public.otp_audit_log'::regclass
         AND contype = 'c'
         AND pg_get_constraintdef(oid) ILIKE '%otp_type%'
    LOOP
      EXECUTE format('ALTER TABLE public.otp_audit_log DROP CONSTRAINT IF EXISTS %I', v_con.conname);
    END LOOP;

    ALTER TABLE public.otp_audit_log
      ADD CONSTRAINT otp_audit_log_otp_type_check
      CHECK (otp_type IN ('LOGIN', 'SIGNUP', 'PHONE_LINK', 'CHECKOUT', 'COD_RTO_VERIFICATION', 'PASSWORD_RESET', 'PHONE_CHECK'));
  END IF;
END $$;

-- Replay-protection table for Firebase ID tokens (and single-use auth assertions)
CREATE TABLE IF NOT EXISTS public.consumed_auth_tokens (
  token_hash TEXT PRIMARY KEY,
  provider TEXT NOT NULL DEFAULT 'firebase',
  phone TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_consumed_auth_tokens_expires
  ON public.consumed_auth_tokens(expires_at);

ALTER TABLE public.consumed_auth_tokens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service role full access on consumed_auth_tokens" ON public.consumed_auth_tokens;
CREATE POLICY "Service role full access on consumed_auth_tokens"
  ON public.consumed_auth_tokens
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- ─── 3. GENERIC ATOMIC RATE LIMITING TABLE & RPC ──────────────────────────────

CREATE TABLE IF NOT EXISTS public.rate_limit_events (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  scope TEXT NOT NULL,
  subject TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rate_limit_events_lookup
  ON public.rate_limit_events (scope, subject, created_at DESC);

ALTER TABLE public.rate_limit_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service role full access on rate_limit_events" ON public.rate_limit_events;
CREATE POLICY "Service role full access on rate_limit_events"
  ON public.rate_limit_events
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.consume_rate_limit(
  p_scope TEXT,
  p_subject TEXT,
  p_limit INTEGER,
  p_window_seconds INTEGER
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_scope TEXT := LOWER(TRIM(COALESCE(p_scope, 'default')));
  v_subject TEXT := LEFT(TRIM(COALESCE(p_subject, 'unknown')), 200);
  v_count INTEGER := 0;
  v_oldest TIMESTAMPTZ;
  v_retry_after INTEGER := 0;
BEGIN
  IF p_limit IS NULL OR p_limit < 1 OR p_window_seconds IS NULL OR p_window_seconds < 1 THEN
    RETURN jsonb_build_object('allowed', true, 'remaining', 999);
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('rl:' || v_scope || ':' || v_subject));

  -- Prune expired events for this subject opportunistically
  DELETE FROM public.rate_limit_events
  WHERE scope = v_scope
    AND subject = v_subject
    AND created_at < (NOW() - make_interval(secs => p_window_seconds));

  SELECT COUNT(*)::INTEGER, MIN(created_at)
    INTO v_count, v_oldest
    FROM public.rate_limit_events
   WHERE scope = v_scope
     AND subject = v_subject
     AND created_at >= (NOW() - make_interval(secs => p_window_seconds));

  IF v_count >= p_limit THEN
    v_retry_after := GREATEST(
      1,
      CEIL(EXTRACT(EPOCH FROM ((v_oldest + make_interval(secs => p_window_seconds)) - NOW())))::INTEGER
    );
    RETURN jsonb_build_object(
      'allowed', false,
      'limit', p_limit,
      'used', v_count,
      'remaining', 0,
      'retry_after_seconds', v_retry_after
    );
  END IF;

  INSERT INTO public.rate_limit_events (scope, subject)
  VALUES (v_scope, v_subject);

  RETURN jsonb_build_object(
    'allowed', true,
    'limit', p_limit,
    'used', v_count + 1,
    'remaining', GREATEST(0, p_limit - (v_count + 1)),
    'retry_after_seconds', 0
  );
END;
$$;

REVOKE ALL ON FUNCTION public.consume_rate_limit(TEXT, TEXT, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_rate_limit(TEXT, TEXT, INTEGER, INTEGER) TO service_role;

-- ─── 4. API KEY EXPOSURE FIX: MIGRATE SECRETS & LOCK DOWN store_settings ────

-- Expand integration_secrets provider constraint to cover all payment/shipping/email/shopify providers
DO $$
DECLARE
  v_con RECORD;
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'integration_secrets'
  ) THEN
    FOR v_con IN
      SELECT conname
        FROM pg_constraint
       WHERE conrelid = 'public.integration_secrets'::regclass
         AND contype = 'c'
         AND pg_get_constraintdef(oid) ILIKE '%provider%'
    LOOP
      EXECUTE format('ALTER TABLE public.integration_secrets DROP CONSTRAINT IF EXISTS %I', v_con.conname);
    END LOOP;

    ALTER TABLE public.integration_secrets
      ADD CONSTRAINT integration_secrets_provider_check
      CHECK (provider IN (
        'msg91', '2factor', 'firebase', 'meta',
        'razorpay', 'stripe', 'cashfree',
        'shiprocket', 'delhivery', 'resend', 'shopify', 'turnstile', 'other'
      ));
  END IF;
END $$;

-- Migrate any plaintext secrets stored inside store_settings('integrations') into integration_secrets,
-- then scrub secret fields from store_settings('integrations')
DO $$
DECLARE
  v_val JSONB;
  v_cleaned JSONB;
  v_secret TEXT;
BEGIN
  SELECT value INTO v_val
  FROM public.store_settings
  WHERE key = 'integrations'
  LIMIT 1;

  IF v_val IS NOT NULL AND jsonb_typeof(v_val) = 'object' THEN
    -- Helper inline migrations for known secret paths
    v_secret := NULLIF(TRIM(COALESCE(v_val->'razorpay'->>'key_secret_ref', v_val->'razorpay'->>'key_secret', v_val->'payment'->'razorpay'->>'key_secret', '')), '');
    IF v_secret IS NOT NULL AND v_secret NOT LIKE '%••••%' THEN
      INSERT INTO public.integration_secrets (key, secret_value, provider, description)
      VALUES ('razorpay_key_secret', v_secret, 'razorpay', 'Razorpay Key Secret')
      ON CONFLICT (key) DO UPDATE SET secret_value = COALESCE(NULLIF(public.integration_secrets.secret_value, ''), EXCLUDED.secret_value);
    END IF;

    v_secret := NULLIF(TRIM(COALESCE(v_val->'razorpay'->>'webhook_secret_ref', v_val->'razorpay'->>'webhook_secret', v_val->'payment'->'razorpay'->>'webhook_secret', '')), '');
    IF v_secret IS NOT NULL AND v_secret NOT LIKE '%••••%' THEN
      INSERT INTO public.integration_secrets (key, secret_value, provider, description)
      VALUES ('razorpay_webhook_secret', v_secret, 'razorpay', 'Razorpay Webhook Secret')
      ON CONFLICT (key) DO UPDATE SET secret_value = COALESCE(NULLIF(public.integration_secrets.secret_value, ''), EXCLUDED.secret_value);
    END IF;

    v_secret := NULLIF(TRIM(COALESCE(v_val->'payment'->'stripe'->>'secret_key', '')), '');
    IF v_secret IS NOT NULL AND v_secret NOT LIKE '%••••%' THEN
      INSERT INTO public.integration_secrets (key, secret_value, provider, description)
      VALUES ('stripe_secret_key', v_secret, 'stripe', 'Stripe Secret Key')
      ON CONFLICT (key) DO UPDATE SET secret_value = COALESCE(NULLIF(public.integration_secrets.secret_value, ''), EXCLUDED.secret_value);
    END IF;

    v_secret := NULLIF(TRIM(COALESCE(v_val->'payment'->'stripe'->>'webhook_secret', '')), '');
    IF v_secret IS NOT NULL AND v_secret NOT LIKE '%••••%' THEN
      INSERT INTO public.integration_secrets (key, secret_value, provider, description)
      VALUES ('stripe_webhook_secret', v_secret, 'stripe', 'Stripe Webhook Secret')
      ON CONFLICT (key) DO UPDATE SET secret_value = COALESCE(NULLIF(public.integration_secrets.secret_value, ''), EXCLUDED.secret_value);
    END IF;

    v_secret := NULLIF(TRIM(COALESCE(v_val->'payment'->'cashfree'->>'secret_key', '')), '');
    IF v_secret IS NOT NULL AND v_secret NOT LIKE '%••••%' THEN
      INSERT INTO public.integration_secrets (key, secret_value, provider, description)
      VALUES ('cashfree_secret_key', v_secret, 'cashfree', 'Cashfree Secret Key')
      ON CONFLICT (key) DO UPDATE SET secret_value = COALESCE(NULLIF(public.integration_secrets.secret_value, ''), EXCLUDED.secret_value);
    END IF;

    v_secret := NULLIF(TRIM(COALESCE(v_val->'shiprocket'->>'password_ref', v_val->'shiprocket'->>'password', v_val->'logistics'->'shiprocket'->>'password', '')), '');
    IF v_secret IS NOT NULL AND v_secret NOT LIKE '%••••%' THEN
      INSERT INTO public.integration_secrets (key, secret_value, provider, description)
      VALUES ('shiprocket_password', v_secret, 'shiprocket', 'Shiprocket API Password')
      ON CONFLICT (key) DO UPDATE SET secret_value = COALESCE(NULLIF(public.integration_secrets.secret_value, ''), EXCLUDED.secret_value);
    END IF;

    v_secret := NULLIF(TRIM(COALESCE(v_val->'shiprocket'->>'webhook_token', v_val->'logistics'->'shiprocket'->>'webhook_token', '')), '');
    IF v_secret IS NOT NULL AND v_secret NOT LIKE '%••••%' THEN
      INSERT INTO public.integration_secrets (key, secret_value, provider, description)
      VALUES ('shiprocket_webhook_token', v_secret, 'shiprocket', 'Shiprocket Webhook Token')
      ON CONFLICT (key) DO UPDATE SET secret_value = COALESCE(NULLIF(public.integration_secrets.secret_value, ''), EXCLUDED.secret_value);
    END IF;

    v_secret := NULLIF(TRIM(COALESCE(v_val->'logistics'->'delhivery'->>'api_key', '')), '');
    IF v_secret IS NOT NULL AND v_secret NOT LIKE '%••••%' THEN
      INSERT INTO public.integration_secrets (key, secret_value, provider, description)
      VALUES ('delhivery_api_key', v_secret, 'delhivery', 'Delhivery API Key')
      ON CONFLICT (key) DO UPDATE SET secret_value = COALESCE(NULLIF(public.integration_secrets.secret_value, ''), EXCLUDED.secret_value);
    END IF;

    v_secret := NULLIF(TRIM(COALESCE(v_val->'email'->'resend'->>'api_key', '')), '');
    IF v_secret IS NOT NULL AND v_secret NOT LIKE '%••••%' THEN
      INSERT INTO public.integration_secrets (key, secret_value, provider, description)
      VALUES ('resend_api_key', v_secret, 'resend', 'Resend Email API Key')
      ON CONFLICT (key) DO UPDATE SET secret_value = COALESCE(NULLIF(public.integration_secrets.secret_value, ''), EXCLUDED.secret_value);
    END IF;

    v_secret := NULLIF(TRIM(COALESCE(v_val->'shopify'->>'admin_access_token', '')), '');
    IF v_secret IS NOT NULL AND v_secret NOT LIKE '%••••%' THEN
      INSERT INTO public.integration_secrets (key, secret_value, provider, description)
      VALUES ('shopify_admin_access_token', v_secret, 'shopify', 'Shopify Admin API Access Token')
      ON CONFLICT (key) DO UPDATE SET secret_value = COALESCE(NULLIF(public.integration_secrets.secret_value, ''), EXCLUDED.secret_value);
    END IF;

    v_secret := NULLIF(TRIM(COALESCE(v_val->'shopify'->>'webhook_secret', '')), '');
    IF v_secret IS NOT NULL AND v_secret NOT LIKE '%••••%' THEN
      INSERT INTO public.integration_secrets (key, secret_value, provider, description)
      VALUES ('shopify_webhook_secret', v_secret, 'shopify', 'Shopify Webhook HMAC Secret')
      ON CONFLICT (key) DO UPDATE SET secret_value = COALESCE(NULLIF(public.integration_secrets.secret_value, ''), EXCLUDED.secret_value);
    END IF;

    -- Scrub plaintext secrets from store_settings.integrations
    v_cleaned := v_val;
    IF v_cleaned ? 'razorpay' AND jsonb_typeof(v_cleaned->'razorpay') = 'object' THEN
      v_cleaned := jsonb_set(v_cleaned, '{razorpay}', (v_cleaned->'razorpay') - 'key_secret' - 'key_secret_ref' - 'webhook_secret' - 'webhook_secret_ref');
    END IF;
    IF v_cleaned ? 'shiprocket' AND jsonb_typeof(v_cleaned->'shiprocket') = 'object' THEN
      v_cleaned := jsonb_set(v_cleaned, '{shiprocket}', (v_cleaned->'shiprocket') - 'password' - 'password_ref' - 'webhook_token');
    END IF;
    IF v_cleaned ? 'shopify' AND jsonb_typeof(v_cleaned->'shopify') = 'object' THEN
      v_cleaned := jsonb_set(v_cleaned, '{shopify}', (v_cleaned->'shopify') - 'admin_access_token' - 'webhook_secret');
    END IF;
    IF jsonb_typeof(v_cleaned #> '{payment,razorpay}') = 'object' THEN
      v_cleaned := jsonb_set(v_cleaned, '{payment,razorpay}', (v_cleaned#>'{payment,razorpay}') - 'key_secret' - 'key_secret_ref' - 'webhook_secret' - 'webhook_secret_ref');
    END IF;
    IF jsonb_typeof(v_cleaned #> '{payment,stripe}') = 'object' THEN
      v_cleaned := jsonb_set(v_cleaned, '{payment,stripe}', (v_cleaned#>'{payment,stripe}') - 'secret_key' - 'webhook_secret');
    END IF;
    IF jsonb_typeof(v_cleaned #> '{payment,cashfree}') = 'object' THEN
      v_cleaned := jsonb_set(v_cleaned, '{payment,cashfree}', (v_cleaned#>'{payment,cashfree}') - 'secret_key');
    END IF;
    IF jsonb_typeof(v_cleaned #> '{logistics,shiprocket}') = 'object' THEN
      v_cleaned := jsonb_set(v_cleaned, '{logistics,shiprocket}', (v_cleaned#>'{logistics,shiprocket}') - 'password' - 'password_ref' - 'webhook_token');
    END IF;
    IF jsonb_typeof(v_cleaned #> '{logistics,delhivery}') = 'object' THEN
      v_cleaned := jsonb_set(v_cleaned, '{logistics,delhivery}', (v_cleaned#>'{logistics,delhivery}') - 'api_key');
    END IF;
    IF jsonb_typeof(v_cleaned #> '{email,resend}') = 'object' THEN
      v_cleaned := jsonb_set(v_cleaned, '{email,resend}', (v_cleaned#>'{email,resend}') - 'api_key');
    END IF;

    UPDATE public.store_settings
       SET value = v_cleaned,
           updated_at = NOW()
     WHERE key = 'integrations';
  END IF;
END $$;

-- Lock down store_settings SELECT policy so 'integrations' and 'email_templates' are admin/service_role only
DROP POLICY IF EXISTS "Public read store settings" ON public.store_settings;
DROP POLICY IF EXISTS "Public can view non-sensitive store settings" ON public.store_settings;
DROP POLICY IF EXISTS "Store settings are viewable by everyone" ON public.store_settings;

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

-- Safe public RPC returning strictly sanitized, non-secret integrations for storefront SDKs
CREATE OR REPLACE FUNCTION public.get_public_integrations()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_raw JSONB;
BEGIN
  SELECT value INTO v_raw
  FROM public.store_settings
  WHERE key = 'integrations'
  LIMIT 1;

  IF v_raw IS NULL OR jsonb_typeof(v_raw) <> 'object' THEN
    RETURN '{}'::jsonb;
  END IF;

  RETURN jsonb_build_object(
    'google_analytics', COALESCE(v_raw->'google_analytics', '{}'::jsonb),
    'ga4', COALESCE(v_raw->'ga4', '{}'::jsonb),
    'google_search_console', COALESCE(v_raw->'google_search_console', '{}'::jsonb),
    'google_tag_manager', COALESCE(v_raw->'google_tag_manager', '{}'::jsonb),
    'meta_pixel', COALESCE(v_raw->'meta_pixel', '{}'::jsonb),
    'custom_scripts', COALESCE(v_raw->'custom_scripts', '{}'::jsonb),
    'razorpay', jsonb_build_object(
      'enabled', COALESCE((v_raw->'razorpay'->>'enabled')::boolean, false),
      'key_id', COALESCE(v_raw->'razorpay'->>'key_id', v_raw#>'{payment,razorpay}'->>'key_id', ''),
      'test_mode', COALESCE((v_raw->'razorpay'->>'test_mode')::boolean, true),
      'auto_capture', COALESCE((v_raw->'razorpay'->>'auto_capture')::boolean, true)
    ),
    'payment', jsonb_build_object(
      'active_provider', COALESCE(v_raw->'payment'->>'active_provider', 'razorpay'),
      'razorpay', jsonb_build_object(
        'enabled', COALESCE((v_raw#>'{payment,razorpay}'->>'enabled')::boolean, (v_raw->'razorpay'->>'enabled')::boolean, false),
        'key_id', COALESCE(v_raw#>'{payment,razorpay}'->>'key_id', v_raw->'razorpay'->>'key_id', ''),
        'test_mode', COALESCE((v_raw#>'{payment,razorpay}'->>'test_mode')::boolean, (v_raw->'razorpay'->>'test_mode')::boolean, true)
      ),
      'stripe', jsonb_build_object(
        'enabled', COALESCE((v_raw#>'{payment,stripe}'->>'enabled')::boolean, false),
        'publishable_key', COALESCE(v_raw#>'{payment,stripe}'->>'publishable_key', '')
      ),
      'cashfree', jsonb_build_object(
        'enabled', COALESCE((v_raw#>'{payment,cashfree}'->>'enabled')::boolean, false),
        'app_id', COALESCE(v_raw#>'{payment,cashfree}'->>'app_id', ''),
        'env', COALESCE(v_raw#>'{payment,cashfree}'->>'env', 'sandbox')
      )
    ),
    'shopify', jsonb_build_object(
      'enabled', COALESCE((v_raw->'shopify'->>'enabled')::boolean, false),
      'shop_domain', COALESCE(v_raw->'shopify'->>'shop_domain', ''),
      'storefront_access_token', COALESCE(v_raw->'shopify'->>'storefront_access_token', ''),
      'checkout_mode', COALESCE(v_raw->'shopify'->>'checkout_mode', 'native')
    )
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_public_integrations() TO anon, authenticated, service_role;

-- ─── 5. ORDERS, ORDER_ITEMS, COUPONS, REVIEWS & ABANDONED_CARTS HARDENING ────

-- Enforce non-negative amounts on orders and order_items
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'orders_non_negative_amounts_check') THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT orders_non_negative_amounts_check
      CHECK (
        subtotal >= 0
        AND discount_amount >= 0
        AND shipping_amount >= 0
        AND tax_amount >= 0
        AND total >= 0
      ) NOT VALID;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'order_items_non_negative_prices_check') THEN
    ALTER TABLE public.order_items
      ADD CONSTRAINT order_items_non_negative_prices_check
      CHECK (
        quantity > 0
        AND unit_price >= 0
        AND total_price >= 0
      ) NOT VALID;
  END IF;
END $$;

-- Prevent reusing the same payment_id across multiple paid orders (replay protection)
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_unique_payment_id
  ON public.orders (payment_id)
  WHERE payment_id IS NOT NULL AND TRIM(payment_id) <> '' AND payment_status IN ('paid', 'partial');

-- Lock down orders & order_items RLS:
-- 1) Remove guest order (user_id IS NULL) SELECT exposure
-- 2) Block direct client INSERT/UPDATE/DELETE (only admin UI or service_role Edge Functions)
REVOKE INSERT, UPDATE, DELETE ON public.orders FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.order_items FROM anon;

DROP POLICY IF EXISTS "Users view own orders" ON public.orders;
DROP POLICY IF EXISTS "Anyone can create order" ON public.orders;
DROP POLICY IF EXISTS "Admins update orders" ON public.orders;
DROP POLICY IF EXISTS "Admins delete orders" ON public.orders;

CREATE POLICY "Users view own orders"
  ON public.orders FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "Admins insert orders"
  ON public.orders FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins update orders"
  ON public.orders FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins delete orders"
  ON public.orders FOR DELETE
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Users view own order items" ON public.order_items;
DROP POLICY IF EXISTS "Anyone can insert order items" ON public.order_items;
DROP POLICY IF EXISTS "Admins update order items" ON public.order_items;
DROP POLICY IF EXISTS "Admins delete order items" ON public.order_items;

CREATE POLICY "Users view own order items"
  ON public.order_items FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.orders
      WHERE orders.id = order_items.order_id
        AND (orders.user_id = auth.uid() OR public.is_admin())
    )
  );

CREATE POLICY "Admins insert order items"
  ON public.order_items FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins update order items"
  ON public.order_items FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins delete order items"
  ON public.order_items FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Lock down reviews RLS (remove `OR true` bypass, protect approval/verification flags, block dangerous image URLs)
DROP POLICY IF EXISTS "Allow review submission and admin import" ON public.reviews;
DROP POLICY IF EXISTS "Users insert own reviews" ON public.reviews;
DROP POLICY IF EXISTS "Users update own reviews" ON public.reviews;

CREATE POLICY "Users insert own reviews"
  ON public.reviews FOR INSERT
  WITH CHECK (
    public.is_admin()
    OR (
      (
        (auth.uid() IS NOT NULL AND user_id = auth.uid())
        OR (auth.uid() IS NULL AND user_id IS NULL)
      )
      AND is_approved = false
      AND is_verified = false
    )
  );

CREATE POLICY "Users update own reviews"
  ON public.reviews FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

CREATE OR REPLACE FUNCTION public.prevent_review_tampering()
RETURNS TRIGGER AS $$
DECLARE
  v_jwt_role TEXT := COALESCE(current_setting('request.jwt.claim.role', true), '');
  v_img TEXT;
BEGIN
  -- Validate review image URLs against safe protocols / raster data URLs
  IF NEW.images IS NOT NULL THEN
    FOREACH v_img IN ARRAY NEW.images
    LOOP
      IF v_img IS NOT NULL AND TRIM(v_img) <> '' THEN
        IF NOT (
          TRIM(v_img) ~* '^https?://'
          OR TRIM(v_img) ~ '^/'
          OR TRIM(v_img) ~* '^data:image/(png|jpeg|jpg|webp|gif);base64,'
        ) THEN
          RAISE EXCEPTION 'Invalid review image URL format';
        END IF;
      END IF;
    END LOOP;
  END IF;

  IF v_jwt_role IN ('anon', 'authenticated') AND NOT public.is_admin() THEN
    IF TG_OP = 'INSERT' THEN
      NEW.is_approved := FALSE;
      NEW.is_verified := FALSE;
    ELSIF TG_OP = 'UPDATE' THEN
      IF NEW.is_approved IS DISTINCT FROM OLD.is_approved
         OR NEW.is_verified IS DISTINCT FROM OLD.is_verified
         OR NEW.order_id IS DISTINCT FROM OLD.order_id
         OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
        RAISE EXCEPTION 'Access Denied: Review verification flags cannot be modified.';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS trg_prevent_review_tampering ON public.reviews;
CREATE TRIGGER trg_prevent_review_tampering
  BEFORE INSERT OR UPDATE ON public.reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_review_tampering();

-- Coupon redemptions audit & replay prevention
CREATE TABLE IF NOT EXISTS public.coupon_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id UUID NOT NULL REFERENCES public.coupons(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  phone TEXT,
  email TEXT,
  discount_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (discount_amount >= 0),
  redeemed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_coupon_redemption_order UNIQUE (coupon_id, order_id)
);

CREATE INDEX IF NOT EXISTS idx_coupon_redemptions_coupon ON public.coupon_redemptions(coupon_id);
CREATE INDEX IF NOT EXISTS idx_coupon_redemptions_phone ON public.coupon_redemptions(phone) WHERE phone IS NOT NULL;

ALTER TABLE public.coupon_redemptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage coupon_redemptions" ON public.coupon_redemptions;
CREATE POLICY "Admins manage coupon_redemptions"
  ON public.coupon_redemptions FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Service role full access on coupon_redemptions" ON public.coupon_redemptions;
CREATE POLICY "Service role full access on coupon_redemptions"
  ON public.coupon_redemptions FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Prevent anonymous dumping of all active coupons
DROP POLICY IF EXISTS "Public can check active coupons" ON public.coupons;
DROP POLICY IF EXISTS "Active coupons viewable by public" ON public.coupons;

-- Safe single-code coupon validation RPC (recomputes cart subtotal from DB catalog!)
CREATE OR REPLACE FUNCTION public.validate_coupon_code(
  p_code TEXT,
  p_items JSONB DEFAULT '[]'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean_code TEXT := UPPER(TRIM(COALESCE(p_code, '')));
  v_coupon public.coupons%ROWTYPE;
  v_item JSONB;
  v_prod RECORD;
  v_var RECORD;
  v_bundle RECORD;
  v_qty INT;
  v_unit_price NUMERIC(10,2);
  v_line_total NUMERIC(10,2);
  v_subtotal NUMERIC(10,2) := 0;
  v_eligible_subtotal NUMERIC(10,2) := 0;
  v_discount NUMERIC(10,2) := 0;
  v_prod_id UUID;
  v_var_id UUID;
  v_bundle_id UUID;
BEGIN
  IF v_clean_code = '' THEN
    RETURN jsonb_build_object('valid', false, 'message', 'Please enter a coupon code.');
  END IF;

  SELECT * INTO v_coupon
  FROM public.coupons
  WHERE UPPER(code) = v_clean_code
  LIMIT 1;

  IF NOT FOUND OR NOT v_coupon.is_active THEN
    RETURN jsonb_build_object('valid', false, 'message', 'Invalid or expired coupon code.');
  END IF;

  IF v_coupon.starts_at IS NOT NULL AND NOW() < v_coupon.starts_at THEN
    RETURN jsonb_build_object('valid', false, 'message', 'This promo code is not active yet.');
  END IF;

  IF v_coupon.expires_at IS NOT NULL AND NOW() > v_coupon.expires_at THEN
    RETURN jsonb_build_object('valid', false, 'message', 'This promo code has expired.');
  END IF;

  IF v_coupon.max_uses IS NOT NULL AND v_coupon.used_count >= v_coupon.max_uses THEN
    RETURN jsonb_build_object('valid', false, 'message', 'This promo code has reached its maximum usage limit.');
  END IF;

  -- Compute authoritative catalog subtotal
  FOR v_item IN SELECT * FROM jsonb_array_elements(COALESCE(p_items, '[]'::jsonb))
  LOOP
    v_qty := GREATEST(1, COALESCE((v_item->>'quantity')::INT, 1));
    v_prod_id := NULL;
    v_var_id := NULL;
    v_bundle_id := NULL;

    IF COALESCE(v_item->>'productId', v_item->>'product_id', '') ~ '^[0-9a-fA-F-]{36}$' THEN
      v_prod_id := COALESCE(v_item->>'productId', v_item->>'product_id')::UUID;
    END IF;
    IF COALESCE(v_item->>'variantId', v_item->>'variant_id', '') ~ '^[0-9a-fA-F-]{36}$' THEN
      v_var_id := COALESCE(v_item->>'variantId', v_item->>'variant_id')::UUID;
    END IF;
    IF COALESCE(v_item->>'bundleId', v_item->>'bundle_id', '') ~ '^[0-9a-fA-F-]{36}$' THEN
      v_bundle_id := COALESCE(v_item->>'bundleId', v_item->>'bundle_id')::UUID;
    END IF;

    IF v_prod_id IS NULL THEN
      CONTINUE;
    END IF;

    SELECT id, base_price, category_id, is_active INTO v_prod
    FROM public.products
    WHERE id = v_prod_id AND is_active = true;

    IF NOT FOUND THEN
      CONTINUE;
    END IF;

    v_unit_price := v_prod.base_price;

    IF v_var_id IS NOT NULL THEN
      SELECT id, price INTO v_var
      FROM public.product_variants
      WHERE id = v_var_id AND product_id = v_prod_id AND is_active = true;
      IF FOUND THEN
        v_unit_price := v_var.price;
      END IF;
    END IF;

    IF v_bundle_id IS NOT NULL THEN
      SELECT id, price, quantity INTO v_bundle
      FROM public.bundle_configs
      WHERE id = v_bundle_id AND product_id = v_prod_id AND is_active = true;
      IF FOUND AND COALESCE(v_bundle.quantity, 1) > 0 THEN
        v_unit_price := ROUND(v_bundle.price / v_bundle.quantity, 2);
      END IF;
    END IF;

    v_line_total := ROUND(v_unit_price * v_qty, 2);
    v_subtotal := v_subtotal + v_line_total;

    IF v_coupon.applies_to = 'all'
       OR (v_coupon.applies_to = 'product' AND v_prod_id = ANY(COALESCE(v_coupon.target_ids, '{}')))
       OR (v_coupon.applies_to = 'category' AND v_prod.category_id = ANY(COALESCE(v_coupon.target_ids, '{}'))) THEN
      v_eligible_subtotal := v_eligible_subtotal + v_line_total;
    END IF;
  END LOOP;

  IF v_subtotal < COALESCE(v_coupon.min_order_amount, 0) THEN
    RETURN jsonb_build_object(
      'valid', false,
      'message', format('Minimum order value of ₹%s required for this coupon.', v_coupon.min_order_amount)
    );
  END IF;

  IF v_coupon.applies_to <> 'all' AND v_eligible_subtotal <= 0 THEN
    RETURN jsonb_build_object('valid', false, 'message', 'This coupon does not apply to the items in your cart.');
  END IF;

  IF v_coupon.type = 'percentage' THEN
    v_discount := ROUND((v_eligible_subtotal * LEAST(v_coupon.value, 100)) / 100.0, 0);
  ELSE
    v_discount := LEAST(v_eligible_subtotal, v_coupon.value);
  END IF;

  v_discount := GREATEST(0, v_discount);

  RETURN jsonb_build_object(
    'valid', true,
    'coupon_id', v_coupon.id,
    'code', v_coupon.code,
    'type', v_coupon.type,
    'value', v_coupon.value,
    'discount_amount', v_discount,
    'message', format('Coupon "%s" applied! You saved ₹%s.', v_coupon.code, v_discount)
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.validate_coupon_code(TEXT, JSONB) TO anon, authenticated, service_role;

-- Atomic server-side coupon redemption helper (service_role only)
DROP FUNCTION IF EXISTS public.redeem_coupon_for_order(TEXT, UUID, UUID, TEXT, TEXT, NUMERIC);
CREATE OR REPLACE FUNCTION public.redeem_coupon_for_order(
  p_coupon_code TEXT,
  p_order_id UUID,
  p_user_id UUID DEFAULT NULL,
  p_phone TEXT DEFAULT NULL,
  p_email TEXT DEFAULT NULL,
  p_discount_amount NUMERIC DEFAULT 0
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean_code TEXT := UPPER(TRIM(COALESCE(p_coupon_code, '')));
  v_coupon public.coupons%ROWTYPE;
BEGIN
  IF v_clean_code = '' OR p_order_id IS NULL THEN
    RETURN jsonb_build_object('success', true, 'redeemed', false);
  END IF;

  SELECT * INTO v_coupon
  FROM public.coupons
  WHERE UPPER(code) = v_clean_code
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Coupon not found');
  END IF;

  -- Idempotency if already recorded for this order
  IF EXISTS (
    SELECT 1 FROM public.coupon_redemptions
    WHERE coupon_id = v_coupon.id AND order_id = p_order_id
  ) THEN
    RETURN jsonb_build_object('success', true, 'redeemed', true, 'already_redeemed', true);
  END IF;

  IF NOT v_coupon.is_active
     OR (v_coupon.starts_at IS NOT NULL AND NOW() < v_coupon.starts_at)
     OR (v_coupon.expires_at IS NOT NULL AND NOW() > v_coupon.expires_at) THEN
    RETURN jsonb_build_object('success', false, 'error', 'Coupon is inactive or expired');
  END IF;

  IF v_coupon.max_uses IS NOT NULL AND v_coupon.used_count >= v_coupon.max_uses THEN
    RETURN jsonb_build_object('success', false, 'error', 'Coupon usage limit exceeded');
  END IF;

  UPDATE public.coupons
     SET used_count = used_count + 1
   WHERE id = v_coupon.id;

  INSERT INTO public.coupon_redemptions (
    coupon_id, order_id, user_id, phone, email, discount_amount
  ) VALUES (
    v_coupon.id, p_order_id, p_user_id, p_phone, p_email, GREATEST(0, COALESCE(p_discount_amount, 0))
  );

  RETURN jsonb_build_object('success', true, 'redeemed', true);
END;
$$;

REVOKE ALL ON FUNCTION public.redeem_coupon_for_order(TEXT, UUID, UUID, TEXT, TEXT, NUMERIC) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_coupon_for_order(TEXT, UUID, UUID, TEXT, TEXT, NUMERIC) TO service_role;

-- Restrict abandoned cart & RTO promotion RPCs to service_role only (no unauthenticated promotion!)
DO $$
DECLARE
  v_sig TEXT;
BEGIN
  FOR v_sig IN
    SELECT p.oid::regprocedure::text
      FROM pg_proc p
      JOIN pg_namespace n ON n.oid = p.pronamespace
     WHERE n.nspname = 'public'
       AND p.proname IN (
         'promote_abandoned_cart_to_order',
         'mark_abandoned_cart_recovered',
         'reserve_abandoned_cart_order_number',
         'attach_rto_verification_order'
       )
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', v_sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', v_sig);
  END LOOP;
END $$;

-- Harden upsert_abandoned_cart so clients cannot spoof other users' session tokens or set negative totals
CREATE OR REPLACE FUNCTION public.upsert_abandoned_cart(
  p_session_token TEXT,
  p_user_id UUID DEFAULT NULL,
  p_email TEXT DEFAULT '',
  p_phone TEXT DEFAULT '',
  p_customer_name TEXT DEFAULT NULL,
  p_phone_verified BOOLEAN DEFAULT false,
  p_payment_method TEXT DEFAULT 'razorpay',
  p_status TEXT DEFAULT 'payment_initiated',
  p_items JSONB DEFAULT '[]'::jsonb,
  p_subtotal NUMERIC DEFAULT 0,
  p_discount_amount NUMERIC DEFAULT 0,
  p_shipping_amount NUMERIC DEFAULT 0,
  p_tax_amount NUMERIC DEFAULT 0,
  p_total NUMERIC DEFAULT 0,
  p_currency TEXT DEFAULT 'INR',
  p_coupon_code TEXT DEFAULT NULL,
  p_shipping_address JSONB DEFAULT '{}'::jsonb,
  p_billing_address JSONB DEFAULT NULL,
  p_notes TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id UUID;
  v_existing_user_id UUID;
  v_safe_status TEXT;
  v_safe_method TEXT;
BEGIN
  IF p_session_token IS NULL OR length(trim(p_session_token)) < 8 THEN
    RAISE EXCEPTION 'Valid session_token is required';
  END IF;

  -- Prevent hijacking an existing authenticated user's abandoned cart session
  SELECT user_id INTO v_existing_user_id
  FROM public.abandoned_carts
  WHERE session_token = trim(p_session_token)
  LIMIT 1;

  IF v_existing_user_id IS NOT NULL AND auth.uid() IS DISTINCT FROM v_existing_user_id
     AND COALESCE(current_setting('request.jwt.claim.role', true), '') <> 'service_role' THEN
    RAISE EXCEPTION 'Access Denied: Cannot modify another user session';
  END IF;

  v_safe_status := CASE
    WHEN p_status IN ('checkout_started', 'payment_initiated', 'payment_cancelled', 'payment_failed')
      THEN p_status
    ELSE 'payment_initiated'
  END;

  v_safe_method := CASE
    WHEN p_payment_method IN ('razorpay', 'stripe', 'cashfree', 'cod')
      THEN p_payment_method
    ELSE 'razorpay'
  END;

  INSERT INTO public.abandoned_carts (
    session_token, user_id, email, phone, customer_name, phone_verified,
    payment_method, status, failure_reason, items,
    subtotal, discount_amount, shipping_amount, tax_amount, total,
    currency, coupon_code, shipping_address, billing_address, notes, abandoned_at
  )
  VALUES (
    trim(p_session_token),
    CASE
      WHEN COALESCE(current_setting('request.jwt.claim.role', true), '') = 'service_role' THEN p_user_id
      ELSE auth.uid()
    END,
    COALESCE(NULLIF(trim(p_email), ''), 'guest@checkout.in'),
    COALESCE(trim(p_phone), ''),
    p_customer_name,
    COALESCE(p_phone_verified, false),
    v_safe_method,
    v_safe_status,
    NULL,
    COALESCE(p_items, '[]'::jsonb),
    GREATEST(0, COALESCE(p_subtotal, 0)),
    GREATEST(0, COALESCE(p_discount_amount, 0)),
    GREATEST(0, COALESCE(p_shipping_amount, 0)),
    GREATEST(0, COALESCE(p_tax_amount, 0)),
    GREATEST(0, COALESCE(p_total, 0)),
    COALESCE(NULLIF(trim(p_currency), ''), 'INR'),
    p_coupon_code,
    COALESCE(p_shipping_address, '{}'::jsonb),
    COALESCE(p_billing_address, p_shipping_address, '{}'::jsonb),
    p_notes,
    NOW()
  )
  ON CONFLICT (session_token) DO UPDATE SET
    user_id = COALESCE(abandoned_carts.user_id, EXCLUDED.user_id),
    email = EXCLUDED.email,
    phone = EXCLUDED.phone,
    customer_name = COALESCE(EXCLUDED.customer_name, abandoned_carts.customer_name),
    phone_verified = abandoned_carts.phone_verified OR EXCLUDED.phone_verified,
    payment_method = EXCLUDED.payment_method,
    status = CASE
      WHEN abandoned_carts.status = 'recovered' THEN 'recovered'
      ELSE EXCLUDED.status
    END,
    failure_reason = CASE
      WHEN EXCLUDED.status = 'payment_initiated' THEN NULL
      ELSE abandoned_carts.failure_reason
    END,
    items = EXCLUDED.items,
    subtotal = EXCLUDED.subtotal,
    discount_amount = EXCLUDED.discount_amount,
    shipping_amount = EXCLUDED.shipping_amount,
    tax_amount = EXCLUDED.tax_amount,
    total = EXCLUDED.total,
    currency = EXCLUDED.currency,
    coupon_code = EXCLUDED.coupon_code,
    shipping_address = EXCLUDED.shipping_address,
    billing_address = EXCLUDED.billing_address,
    notes = COALESCE(EXCLUDED.notes, abandoned_carts.notes),
    abandoned_at = NOW(),
    updated_at = NOW()
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

-- ─── 6. RLSP / IDOR FIXES: ORDER TRACKING & GST / WA ADMIN RPCS ────────────

-- Require strict authorization on get_order_tracking (admin, order owner, or verified matching contact)
CREATE OR REPLACE FUNCTION public.get_order_tracking(
  p_order_number TEXT,
  p_phone_or_email TEXT DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
  v_order RECORD;
  v_items JSONB;
  v_clean_order_number TEXT;
  v_clean_contact TEXT;
  v_is_authorized BOOLEAN := FALSE;
  v_rate JSONB;
BEGIN
  v_clean_order_number := LTRIM(UPPER(TRIM(COALESCE(p_order_number, ''))), '#');
  v_clean_contact := LOWER(TRIM(COALESCE(p_phone_or_email, '')));

  IF v_clean_order_number IS NULL OR v_clean_order_number = '' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Order number is required.');
  END IF;

  -- Rate-limit tracking lookups per order number / client IP to prevent enumeration
  v_rate := public.consume_rate_limit(
    'order_tracking',
    COALESCE(host(inet_client_addr()), 'unknown') || ':' || v_clean_order_number,
    20,
    300
  );
  IF NOT COALESCE((v_rate->>'allowed')::boolean, true) THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Too many tracking attempts. Please wait a few minutes and try again.'
    );
  END IF;

  SELECT * INTO v_order
  FROM public.orders
  WHERE LTRIM(UPPER(order_number), '#') = v_clean_order_number;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Order not found or contact details do not match.');
  END IF;

  IF public.is_admin_or_manager() THEN
    v_is_authorized := TRUE;
  ELSIF auth.uid() IS NOT NULL AND v_order.user_id = auth.uid() THEN
    v_is_authorized := TRUE;
  ELSIF v_clean_contact <> '' THEN
    IF v_clean_contact LIKE '%@%' THEN
      IF LOWER(COALESCE(v_order.email, '')) = v_clean_contact THEN
        v_is_authorized := TRUE;
      END IF;
    ELSE
      IF LENGTH(REGEXP_REPLACE(v_clean_contact, '\D', '', 'g')) >= 10
         AND RIGHT(REGEXP_REPLACE(COALESCE(v_order.phone, ''), '\D', '', 'g'), 10)
           = RIGHT(REGEXP_REPLACE(v_clean_contact, '\D', '', 'g'), 10) THEN
        v_is_authorized := TRUE;
      END IF;
    END IF;
  END IF;

  IF NOT v_is_authorized THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Please provide the phone number or email address associated with this order to view tracking details.'
    );
  END IF;

  SELECT jsonb_agg(
    jsonb_build_object(
      'id', id,
      'product_name', product_name,
      'variant_name', variant_name,
      'quantity', quantity,
      'unit_price', unit_price,
      'total_price', total_price,
      'image_url', image_url
    )
  ) INTO v_items
  FROM public.order_items
  WHERE order_id = v_order.id;

  RETURN jsonb_build_object(
    'success', true,
    'order', jsonb_build_object(
      'id', v_order.id,
      'order_number', v_order.order_number,
      'status', v_order.status,
      'payment_status', v_order.payment_status,
      'payment_method', v_order.payment_method,
      'carrier', v_order.carrier,
      'tracking_number', v_order.tracking_number,
      'tracking_url', v_order.tracking_url,
      'total', v_order.total,
      'subtotal', v_order.subtotal,
      'discount_amount', v_order.discount_amount,
      'shipping_amount', v_order.shipping_amount,
      'currency', v_order.currency,
      'created_at', v_order.created_at,
      'customer_name', v_order.shipping_address->>'full_name',
      'masked_phone', CASE
        WHEN length(regexp_replace(COALESCE(v_order.phone, ''), '\D', '', 'g')) >= 4
        THEN '+91 ••••••' || right(regexp_replace(COALESCE(v_order.phone, ''), '\D', '', 'g'), 4)
        ELSE NULL
      END,
      'city', v_order.shipping_address->>'city',
      'state', v_order.shipping_address->>'state',
      'pin_code', v_order.shipping_address->>'pin_code',
      'order_items', COALESCE(v_items, '[]'::jsonb)
    )
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.get_order_tracking(TEXT, TEXT) TO anon, authenticated, service_role;

-- Restrict check_order_number_available to admins/managers
CREATE OR REPLACE FUNCTION public.check_order_number_available(
  p_order_number TEXT,
  p_exclude_order_id UUID DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean TEXT;
BEGIN
  IF NOT public.is_admin_or_manager() THEN
    RAISE EXCEPTION 'Access Denied: Administrator privileges required.';
  END IF;

  v_clean := LTRIM(UPPER(TRIM(COALESCE(p_order_number, ''))), '#');
  IF v_clean = '' THEN
    RETURN FALSE;
  END IF;

  RETURN NOT EXISTS (
    SELECT 1
    FROM public.orders
    WHERE UPPER(order_number) = v_clean
      AND (p_exclude_order_id IS NULL OR id <> p_exclude_order_id)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.check_order_number_available(TEXT, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_order_number_available(TEXT, UUID) TO authenticated, service_role;

-- Lock down internal-only GST & WhatsApp campaign RPCs from direct client calls (if deployed)
DO $$
DECLARE
  v_sig TEXT;
BEGIN
  FOR v_sig IN
    SELECT p.oid::regprocedure::text
      FROM pg_proc p
      JOIN pg_namespace n ON n.oid = p.pronamespace
     WHERE n.nspname = 'public'
       AND p.proname IN ('fn_generate_gst_invoice', 'increment_wa_campaign_counter')
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', v_sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', v_sig);
  END LOOP;
END $$;

-- Enforce admin/manager authorization inside all admin-callable GST RPCs (if GST tables/RPCs exist)
DO $gst_harden$
BEGIN
  IF to_regprocedure('public.fn_create_credit_note(uuid,text)') IS NOT NULL THEN
    EXECUTE $sql$
      CREATE OR REPLACE FUNCTION public.fn_create_credit_note(
          p_invoice_id UUID,
          p_reason TEXT
      )
      RETURNS UUID AS $$
      DECLARE
          v_settings RECORD;
          v_invoice RECORD;
          v_existing_cn_id UUID;
          v_cn_id UUID;
          v_cn_number TEXT;
          v_now TIMESTAMPTZ := now();
          v_cur_year INT;
          v_cur_month INT;
          v_fy_start INT;
          v_fy_end INT;
          v_current_fy TEXT;
          v_counter INT;
          v_new_invoice_status TEXT;
      BEGIN
          IF pg_trigger_depth() = 0 AND NOT public.is_admin_or_manager() THEN
              RAISE EXCEPTION 'Access Denied: Administrator privileges required.';
          END IF;

          IF p_reason NOT IN ('order_cancelled', 'rto_return', 'customer_return', 'price_correction') THEN
              RAISE EXCEPTION 'Invalid credit note reason: %.', p_reason;
          END IF;

          SELECT * INTO v_invoice FROM public.gst_invoices WHERE id = p_invoice_id;
          IF v_invoice.id IS NULL THEN
              RAISE EXCEPTION 'Source invoice % not found.', p_invoice_id;
          END IF;

          SELECT id INTO v_existing_cn_id
          FROM public.gst_credit_notes
          WHERE invoice_id = p_invoice_id AND reason = p_reason AND status = 'issued'
          LIMIT 1;
          IF v_existing_cn_id IS NOT NULL THEN
              RETURN v_existing_cn_id;
          END IF;

          SELECT * INTO v_settings FROM public.gst_settings LIMIT 1 FOR UPDATE;
          IF v_settings.id IS NULL THEN
              RAISE EXCEPTION 'GST settings row not found.';
          END IF;

          v_cur_year := EXTRACT(YEAR FROM v_now)::INT;
          v_cur_month := EXTRACT(MONTH FROM v_now)::INT;
          IF v_cur_month >= 4 THEN
              v_fy_start := v_cur_year % 100;
              v_fy_end := (v_cur_year + 1) % 100;
          ELSE
              v_fy_start := (v_cur_year - 1) % 100;
              v_fy_end := v_cur_year % 100;
          END IF;
          v_current_fy := LPAD(v_fy_start::text, 2, '0') || LPAD(v_fy_end::text, 2, '0');

          IF v_settings.fy_auto_reset = true AND (v_settings.current_fy IS DISTINCT FROM v_current_fy) THEN
              v_counter := 1;
              UPDATE public.gst_settings SET cn_counter = 1, current_fy = v_current_fy, updated_at = v_now WHERE id = v_settings.id;
          ELSE
              v_counter := COALESCE(v_settings.cn_counter, 0) + 1;
              UPDATE public.gst_settings SET cn_counter = v_counter, current_fy = v_current_fy, updated_at = v_now WHERE id = v_settings.id;
          END IF;

          v_cn_number := COALESCE(v_settings.cn_prefix, 'CN') || '/' || v_current_fy || '/' || LPAD(v_counter::text, 6, '0');

          INSERT INTO public.gst_credit_notes (
              cn_number, fy, invoice_id, order_id, reason,
              taxable_value, cgst_amount, sgst_amount, igst_amount, total, status, created_at
          ) VALUES (
              v_cn_number, v_current_fy, p_invoice_id, v_invoice.order_id, p_reason,
              v_invoice.taxable_value, v_invoice.cgst_amount, v_invoice.sgst_amount, v_invoice.igst_amount,
              v_invoice.invoice_total, 'issued', v_now
          )
          RETURNING id INTO v_cn_id;

          v_new_invoice_status := CASE WHEN p_reason = 'order_cancelled' THEN 'cancelled' ELSE 'credited' END;
          UPDATE public.gst_invoices SET status = v_new_invoice_status WHERE id = p_invoice_id;

          INSERT INTO public.gst_audit_log (entity, entity_id, action, actor_id, before, after, created_at)
          VALUES (
              'gst_credit_notes', v_cn_id, 'credit', auth.uid(),
              jsonb_build_object('invoice_id', p_invoice_id, 'previous_invoice_status', v_invoice.status),
              jsonb_build_object('cn_number', v_cn_number, 'reason', p_reason, 'total', v_invoice.invoice_total, 'new_invoice_status', v_new_invoice_status),
              v_now
          );

          RETURN v_cn_id;
      END;
      $$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
    $sql$;
  END IF;

  IF to_regprocedure('public.fn_retry_gst_exception(uuid)') IS NOT NULL AND to_regprocedure('public.fn_generate_gst_invoice(uuid)') IS NOT NULL THEN
    EXECUTE $sql$
      CREATE OR REPLACE FUNCTION public.fn_retry_gst_exception(p_exception_id UUID)
      RETURNS JSONB AS $$
      DECLARE
          v_exc RECORD;
          v_invoice_id UUID;
          v_inv RECORD;
      BEGIN
          IF NOT public.is_admin_or_manager() THEN
              RETURN jsonb_build_object('success', false, 'error', 'Access Denied: Administrator privileges required.');
          END IF;

          SELECT * INTO v_exc FROM public.gst_exceptions WHERE id = p_exception_id;
          IF v_exc.id IS NULL THEN
              RETURN jsonb_build_object('success', false, 'error', 'Exception record not found');
          END IF;

          v_invoice_id := public.fn_generate_gst_invoice(v_exc.order_id);
          IF v_invoice_id IS NOT NULL THEN
              UPDATE public.gst_exceptions SET resolved = true WHERE id = p_exception_id;
              SELECT invoice_number, invoice_total INTO v_inv FROM public.gst_invoices WHERE id = v_invoice_id;
              INSERT INTO public.gst_audit_log (entity, entity_id, action, actor_id, before, after)
              VALUES (
                  'gst_exceptions', p_exception_id, 'retry_resolved', auth.uid(),
                  jsonb_build_object('order_id', v_exc.order_id, 'reason_code', v_exc.reason_code, 'resolved', false),
                  jsonb_build_object('order_id', v_exc.order_id, 'invoice_id', v_invoice_id, 'invoice_number', v_inv.invoice_number, 'resolved', true)
              );
              RETURN jsonb_build_object('success', true, 'invoice_id', v_invoice_id, 'invoice_number', v_inv.invoice_number);
          ELSE
              SELECT detail INTO v_exc FROM public.gst_exceptions WHERE id = p_exception_id;
              RETURN jsonb_build_object('success', false, 'error', COALESCE(v_exc.detail, 'Invoicing conditions still not satisfied.'));
          END IF;
      END;
      $$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
    $sql$;
  END IF;

  IF to_regprocedure('public.fn_retry_all_gst_exceptions()') IS NOT NULL AND to_regprocedure('public.fn_retry_gst_exception(uuid)') IS NOT NULL THEN
    EXECUTE $sql$
      CREATE OR REPLACE FUNCTION public.fn_retry_all_gst_exceptions()
      RETURNS JSONB AS $$
      DECLARE
          v_rec RECORD;
          v_res JSONB;
          v_total INT := 0;
          v_resolved INT := 0;
          v_failed INT := 0;
      BEGIN
          IF NOT public.is_admin_or_manager() THEN
              RETURN jsonb_build_object('success', false, 'error', 'Access Denied: Administrator privileges required.');
          END IF;

          FOR v_rec IN SELECT id FROM public.gst_exceptions WHERE resolved = false ORDER BY created_at ASC
          LOOP
              v_total := v_total + 1;
              v_res := public.fn_retry_gst_exception(v_rec.id);
              IF (v_res->>'success')::boolean = true THEN
                  v_resolved := v_resolved + 1;
              ELSE
                  v_failed := v_failed + 1;
              END IF;
          END LOOP;

          RETURN jsonb_build_object('total', v_total, 'resolved', v_resolved, 'failed', v_failed);
      END;
      $$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
    $sql$;
  END IF;

  IF to_regprocedure('public.fn_gstr1_summary(date,date)') IS NOT NULL THEN
    EXECUTE $sql$
      CREATE OR REPLACE FUNCTION public.fn_gstr1_summary(p_from_date DATE, p_to_date DATE)
      RETURNS JSONB AS $$
      DECLARE v_result JSONB;
      BEGIN
          IF NOT public.is_admin_or_manager() THEN
              RAISE EXCEPTION 'Access Denied: Administrator privileges required.';
          END IF;

          WITH inv_totals AS (
              SELECT
                  COUNT(*)::bigint AS total_invoices,
                  COALESCE(SUM(taxable_value), 0)::numeric(14,2) AS total_taxable,
                  COALESCE(SUM(cgst_amount), 0)::numeric(14,2) AS total_cgst,
                  COALESCE(SUM(sgst_amount), 0)::numeric(14,2) AS total_sgst,
                  COALESCE(SUM(igst_amount), 0)::numeric(14,2) AS total_igst,
                  COALESCE(SUM(cess_amount), 0)::numeric(14,2) AS total_cess,
                  COALESCE(SUM(total_tax), 0)::numeric(14,2) AS total_tax,
                  COALESCE(SUM(invoice_total), 0)::numeric(14,2) AS total_invoice_amount
              FROM public.gst_invoices
              WHERE invoice_date BETWEEN p_from_date AND p_to_date AND status != 'cancelled'
          ),
          b2b_totals AS (
              SELECT
                  COUNT(*)::bigint AS b2b_count,
                  COALESCE(SUM(taxable_value), 0)::numeric(14,2) AS b2b_taxable,
                  COALESCE(SUM(total_tax), 0)::numeric(14,2) AS b2b_tax,
                  COALESCE(SUM(invoice_total), 0)::numeric(14,2) AS b2b_total
              FROM public.gst_invoices
              WHERE invoice_date BETWEEN p_from_date AND p_to_date AND status != 'cancelled'
                AND (is_b2b = true OR (buyer_snapshot->>'gstin' IS NOT NULL AND length(trim(buyer_snapshot->>'gstin')) >= 15))
          ),
          b2cl_totals AS (
              SELECT
                  COUNT(*)::bigint AS b2cl_count,
                  COALESCE(SUM(taxable_value), 0)::numeric(14,2) AS b2cl_taxable,
                  COALESCE(SUM(total_tax), 0)::numeric(14,2) AS b2cl_tax,
                  COALESCE(SUM(invoice_total), 0)::numeric(14,2) AS b2cl_total
              FROM public.gst_invoices
              WHERE invoice_date BETWEEN p_from_date AND p_to_date AND status != 'cancelled'
                AND (is_b2b = false AND (buyer_snapshot->>'gstin' IS NULL OR length(trim(buyer_snapshot->>'gstin')) < 15))
                AND supply_type = 'inter' AND invoice_total > 250000
          ),
          b2cs_totals AS (
              SELECT
                  COUNT(*)::bigint AS b2cs_count,
                  COALESCE(SUM(taxable_value), 0)::numeric(14,2) AS b2cs_taxable,
                  COALESCE(SUM(cgst_amount), 0)::numeric(14,2) AS b2cs_cgst,
                  COALESCE(SUM(sgst_amount), 0)::numeric(14,2) AS b2cs_sgst,
                  COALESCE(SUM(igst_amount), 0)::numeric(14,2) AS b2cs_igst,
                  COALESCE(SUM(total_tax), 0)::numeric(14,2) AS b2cs_tax,
                  COALESCE(SUM(invoice_total), 0)::numeric(14,2) AS b2cs_total
              FROM public.gst_invoices
              WHERE invoice_date BETWEEN p_from_date AND p_to_date AND status != 'cancelled'
                AND (is_b2b = false AND (buyer_snapshot->>'gstin' IS NULL OR length(trim(buyer_snapshot->>'gstin')) < 15))
                AND NOT (supply_type = 'inter' AND invoice_total > 250000)
          ),
          cn_totals AS (
              SELECT
                  COUNT(*)::bigint AS cn_count,
                  COALESCE(SUM(taxable_value), 0)::numeric(14,2) AS cn_taxable,
                  COALESCE(SUM(cgst_amount), 0)::numeric(14,2) AS cn_cgst,
                  COALESCE(SUM(sgst_amount), 0)::numeric(14,2) AS cn_sgst,
                  COALESCE(SUM(igst_amount), 0)::numeric(14,2) AS cn_igst,
                  COALESCE(SUM(cgst_amount + sgst_amount + igst_amount), 0)::numeric(14,2) AS cn_tax,
                  COALESCE(SUM(total), 0)::numeric(14,2) AS cn_total
              FROM public.gst_credit_notes
              WHERE created_at::date BETWEEN p_from_date AND p_to_date
          )
          SELECT jsonb_build_object(
              'total_invoices', inv.total_invoices, 'total_taxable', inv.total_taxable,
              'total_cgst', inv.total_cgst, 'total_sgst', inv.total_sgst, 'total_igst', inv.total_igst,
              'total_cess', inv.total_cess, 'total_tax', inv.total_tax, 'total_invoice_amount', inv.total_invoice_amount,
              'b2b_count', b2b.b2b_count, 'b2b_taxable', b2b.b2b_taxable, 'b2b_tax', b2b.b2b_tax, 'b2b_total', b2b.b2b_total,
              'b2cl_count', b2cl.b2cl_count, 'b2cl_taxable', b2cl.b2cl_taxable, 'b2cl_tax', b2cl.b2cl_tax, 'b2cl_total', b2cl.b2cl_total,
              'b2cs_count', b2cs.b2cs_count, 'b2cs_taxable', b2cs.b2cs_taxable,
              'b2cs_cgst', b2cs.b2cs_cgst, 'b2cs_sgst', b2cs.b2cs_sgst, 'b2cs_igst', b2cs.b2cs_igst,
              'b2cs_tax', b2cs.b2cs_tax, 'b2cs_total', b2cs.b2cs_total,
              'cn_count', cn.cn_count, 'cn_taxable', cn.cn_taxable,
              'cn_cgst', cn.cn_cgst, 'cn_sgst', cn.cn_sgst, 'cn_igst', cn.cn_igst,
              'cn_tax', cn.cn_tax, 'cn_total', cn.cn_total,
              'expected_b2cs_taxable', (inv.total_taxable - b2b.b2b_taxable - b2cl.b2cl_taxable),
              'expected_b2cs_tax', (inv.total_tax - b2b.b2b_tax - b2cl.b2cl_tax),
              'b2cs_taxable_variance', (b2cs.b2cs_taxable - (inv.total_taxable - b2b.b2b_taxable - b2cl.b2cl_taxable)),
              'b2cs_tax_variance', (b2cs.b2cs_tax - (inv.total_tax - b2b.b2b_tax - b2cl.b2cl_tax))
          ) INTO v_result
          FROM inv_totals inv, b2b_totals b2b, b2cl_totals b2cl, b2cs_totals b2cs, cn_totals cn;

          RETURN v_result;
      END;
      $$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;
    $sql$;
  END IF;

  IF to_regprocedure('public.fn_gstr1_b2b(date,date)') IS NOT NULL THEN
    EXECUTE $sql$
      CREATE OR REPLACE FUNCTION public.fn_gstr1_b2b(p_from_date DATE, p_to_date DATE)
      RETURNS TABLE (
          invoice_id UUID, buyer_gstin TEXT, receiver_name TEXT, invoice_number TEXT, invoice_date DATE,
          invoice_total NUMERIC(12,2), place_of_supply_code TEXT, place_of_supply_state TEXT, pos_display TEXT,
          reverse_charge TEXT, invoice_type TEXT, gst_rate NUMERIC(5,2), taxable_value NUMERIC(12,2),
          igst_amount NUMERIC(12,2), cgst_amount NUMERIC(12,2), sgst_amount NUMERIC(12,2), cess_amount NUMERIC(12,2)
      ) AS $$
      BEGIN
          IF NOT public.is_admin_or_manager() THEN
              RAISE EXCEPTION 'Access Denied: Administrator privileges required.';
          END IF;

          RETURN QUERY
          SELECT
              i.id AS invoice_id,
              COALESCE(NULLIF(trim(i.buyer_snapshot->>'gstin'), ''), 'URP') AS buyer_gstin,
              COALESCE(NULLIF(trim(i.buyer_snapshot->>'legal_name'), ''), NULLIF(trim(i.buyer_snapshot->>'name'), ''), 'Registered Buyer') AS receiver_name,
              i.invoice_number, i.invoice_date, i.invoice_total, i.place_of_supply_code, i.place_of_supply_state,
              (i.place_of_supply_code || '-' || i.place_of_supply_state) AS pos_display,
              'N'::TEXT AS reverse_charge, 'Regular'::TEXT AS invoice_type, item.gst_rate,
              ROUND(SUM(item.taxable_value), 2) AS taxable_value,
              ROUND(SUM(item.igst_amount), 2) AS igst_amount,
              ROUND(SUM(item.cgst_amount), 2) AS cgst_amount,
              ROUND(SUM(item.sgst_amount), 2) AS sgst_amount,
              0.00::NUMERIC(12,2) AS cess_amount
          FROM public.gst_invoices i
          JOIN public.gst_invoice_items item ON item.invoice_id = i.id
          WHERE i.invoice_date BETWEEN p_from_date AND p_to_date AND i.status != 'cancelled'
            AND (i.is_b2b = true OR (i.buyer_snapshot->>'gstin' IS NOT NULL AND length(trim(i.buyer_snapshot->>'gstin')) >= 15))
          GROUP BY i.id, i.buyer_snapshot, i.invoice_number, i.invoice_date, i.invoice_total, i.place_of_supply_code, i.place_of_supply_state, item.gst_rate
          ORDER BY i.invoice_date DESC, i.invoice_number DESC;
      END;
      $$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;
    $sql$;
  END IF;

  IF to_regprocedure('public.fn_gstr1_b2cl(date,date)') IS NOT NULL THEN
    EXECUTE $sql$
      CREATE OR REPLACE FUNCTION public.fn_gstr1_b2cl(p_from_date DATE, p_to_date DATE)
      RETURNS TABLE (
          invoice_id UUID, invoice_number TEXT, invoice_date DATE, invoice_total NUMERIC(12,2),
          place_of_supply_code TEXT, place_of_supply_state TEXT, pos_display TEXT,
          applicable_percent NUMERIC(5,2), gst_rate NUMERIC(5,2), taxable_value NUMERIC(12,2),
          igst_amount NUMERIC(12,2), cess_amount NUMERIC(12,2)
      ) AS $$
      BEGIN
          IF NOT public.is_admin_or_manager() THEN
              RAISE EXCEPTION 'Access Denied: Administrator privileges required.';
          END IF;

          RETURN QUERY
          SELECT
              i.id AS invoice_id, i.invoice_number, i.invoice_date, i.invoice_total,
              i.place_of_supply_code, i.place_of_supply_state,
              (i.place_of_supply_code || '-' || i.place_of_supply_state) AS pos_display,
              100.00::NUMERIC(5,2) AS applicable_percent, item.gst_rate,
              ROUND(SUM(item.taxable_value), 2) AS taxable_value,
              ROUND(SUM(item.igst_amount), 2) AS igst_amount,
              0.00::NUMERIC(12,2) AS cess_amount
          FROM public.gst_invoices i
          JOIN public.gst_invoice_items item ON item.invoice_id = i.id
          WHERE i.invoice_date BETWEEN p_from_date AND p_to_date AND i.status != 'cancelled'
            AND (i.is_b2b = false AND (i.buyer_snapshot->>'gstin' IS NULL OR length(trim(i.buyer_snapshot->>'gstin')) < 15))
            AND i.supply_type = 'inter' AND i.invoice_total > 250000
          GROUP BY i.id, i.invoice_number, i.invoice_date, i.invoice_total, i.place_of_supply_code, i.place_of_supply_state, item.gst_rate
          ORDER BY i.invoice_date DESC, i.invoice_number DESC;
      END;
      $$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;
    $sql$;
  END IF;

  IF to_regprocedure('public.fn_gstr1_b2cs(date,date)') IS NOT NULL THEN
    EXECUTE $sql$
      CREATE OR REPLACE FUNCTION public.fn_gstr1_b2cs(p_from_date DATE, p_to_date DATE)
      RETURNS TABLE (
          supply_type TEXT, place_of_supply_code TEXT, place_of_supply_state TEXT, pos_display TEXT,
          applicable_percent NUMERIC(5,2), gst_rate NUMERIC(5,2), taxable_value NUMERIC(12,2),
          cgst_amount NUMERIC(12,2), sgst_amount NUMERIC(12,2), igst_amount NUMERIC(12,2),
          cess_amount NUMERIC(12,2), total_tax NUMERIC(12,2), total_value NUMERIC(12,2), invoice_count BIGINT
      ) AS $$
      BEGIN
          IF NOT public.is_admin_or_manager() THEN
              RAISE EXCEPTION 'Access Denied: Administrator privileges required.';
          END IF;

          RETURN QUERY
          SELECT
              i.supply_type, i.place_of_supply_code, i.place_of_supply_state,
              (i.place_of_supply_code || '-' || i.place_of_supply_state) AS pos_display,
              100.00::NUMERIC(5,2) AS applicable_percent, item.gst_rate,
              ROUND(SUM(item.taxable_value), 2) AS taxable_value,
              ROUND(SUM(item.cgst_amount), 2) AS cgst_amount,
              ROUND(SUM(item.sgst_amount), 2) AS sgst_amount,
              ROUND(SUM(item.igst_amount), 2) AS igst_amount,
              0.00::NUMERIC(12,2) AS cess_amount,
              ROUND(SUM(item.cgst_amount + item.sgst_amount + item.igst_amount), 2) AS total_tax,
              ROUND(SUM(item.taxable_value + item.cgst_amount + item.sgst_amount + item.igst_amount), 2) AS total_value,
              COUNT(DISTINCT i.id)::BIGINT AS invoice_count
          FROM public.gst_invoices i
          JOIN public.gst_invoice_items item ON item.invoice_id = i.id
          WHERE i.invoice_date BETWEEN p_from_date AND p_to_date AND i.status != 'cancelled'
            AND (i.is_b2b = false AND (i.buyer_snapshot->>'gstin' IS NULL OR length(trim(i.buyer_snapshot->>'gstin')) < 15))
            AND NOT (i.supply_type = 'inter' AND i.invoice_total > 250000)
          GROUP BY i.supply_type, i.place_of_supply_code, i.place_of_supply_state, item.gst_rate
          ORDER BY i.place_of_supply_code ASC, item.gst_rate ASC;
      END;
      $$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;
    $sql$;
  END IF;

  IF to_regprocedure('public.fn_gstr1_cdn(date,date)') IS NOT NULL THEN
    EXECUTE $sql$
      CREATE OR REPLACE FUNCTION public.fn_gstr1_cdn(p_from_date DATE, p_to_date DATE)
      RETURNS TABLE (
          cn_id UUID, cn_number TEXT, cn_date DATE, note_type TEXT, buyer_type TEXT, buyer_gstin TEXT,
          receiver_name TEXT, place_of_supply_code TEXT, place_of_supply_state TEXT, pos_display TEXT,
          reverse_charge TEXT, original_invoice_number TEXT, original_invoice_date DATE, reason TEXT,
          gst_rate NUMERIC(5,2), taxable_value NUMERIC(12,2), cgst_amount NUMERIC(12,2),
          sgst_amount NUMERIC(12,2), igst_amount NUMERIC(12,2), cess_amount NUMERIC(12,2), total_amount NUMERIC(12,2)
      ) AS $$
      BEGIN
          IF NOT public.is_admin_or_manager() THEN
              RAISE EXCEPTION 'Access Denied: Administrator privileges required.';
          END IF;

          RETURN QUERY
          SELECT
              cn.id AS cn_id, cn.cn_number, cn.created_at::DATE AS cn_date, 'C'::TEXT AS note_type,
              CASE WHEN (i.is_b2b OR (i.buyer_snapshot->>'gstin' IS NOT NULL AND length(trim(i.buyer_snapshot->>'gstin')) >= 15)) THEN 'CDNR'::TEXT ELSE 'CDNUR'::TEXT END AS buyer_type,
              COALESCE(NULLIF(trim(i.buyer_snapshot->>'gstin'), ''), 'URP') AS buyer_gstin,
              COALESCE(NULLIF(trim(i.buyer_snapshot->>'legal_name'), ''), NULLIF(trim(i.buyer_snapshot->>'name'), ''), 'Customer') AS receiver_name,
              i.place_of_supply_code, i.place_of_supply_state,
              (i.place_of_supply_code || '-' || i.place_of_supply_state) AS pos_display,
              'N'::TEXT AS reverse_charge, i.invoice_number AS original_invoice_number, i.invoice_date AS original_invoice_date,
              cn.reason,
              COALESCE((SELECT item.gst_rate FROM public.gst_invoice_items item WHERE item.invoice_id = i.id LIMIT 1), 18.00)::NUMERIC(5,2) AS gst_rate,
              cn.taxable_value, cn.cgst_amount, cn.sgst_amount, cn.igst_amount,
              0.00::NUMERIC(12,2) AS cess_amount, cn.total AS total_amount
          FROM public.gst_credit_notes cn
          JOIN public.gst_invoices i ON i.id = cn.invoice_id
          WHERE cn.created_at::DATE BETWEEN p_from_date AND p_to_date
          ORDER BY cn.created_at DESC, cn.cn_number DESC;
      END;
      $$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;
    $sql$;
  END IF;

  IF to_regprocedure('public.fn_gstr1_hsn(date,date)') IS NOT NULL THEN
    EXECUTE $sql$
      CREATE OR REPLACE FUNCTION public.fn_gstr1_hsn(p_from_date DATE, p_to_date DATE)
      RETURNS TABLE (
          hsn_code TEXT, description TEXT, uqc TEXT, total_quantity NUMERIC(10,2),
          total_value NUMERIC(12,2), gst_rate NUMERIC(5,2), taxable_value NUMERIC(12,2),
          igst_amount NUMERIC(12,2), cgst_amount NUMERIC(12,2), sgst_amount NUMERIC(12,2), cess_amount NUMERIC(12,2)
      ) AS $$
      DECLARE v_digits INT := 4;
      BEGIN
          IF NOT public.is_admin_or_manager() THEN
              RAISE EXCEPTION 'Access Denied: Administrator privileges required.';
          END IF;

          SELECT COALESCE(hsn_digits, 4) INTO v_digits FROM public.gst_settings LIMIT 1;
          IF v_digits IS NULL OR v_digits NOT IN (2, 4, 6, 8) THEN
              v_digits := 4;
          END IF;

          RETURN QUERY
          SELECT
              SUBSTRING(COALESCE(NULLIF(trim(item.hsn_code), ''), '998319') FROM 1 FOR v_digits) AS hsn_code,
              MAX(item.title) AS description, 'NOS'::TEXT AS uqc,
              ROUND(SUM(item.qty), 2) AS total_quantity, ROUND(SUM(item.line_total), 2) AS total_value,
              item.gst_rate, ROUND(SUM(item.taxable_value), 2) AS taxable_value,
              ROUND(SUM(item.igst_amount), 2) AS igst_amount, ROUND(SUM(item.cgst_amount), 2) AS cgst_amount,
              ROUND(SUM(item.sgst_amount), 2) AS sgst_amount, 0.00::NUMERIC(12,2) AS cess_amount
          FROM public.gst_invoices i
          JOIN public.gst_invoice_items item ON item.invoice_id = i.id
          WHERE i.invoice_date BETWEEN p_from_date AND p_to_date AND i.status != 'cancelled'
          GROUP BY SUBSTRING(COALESCE(NULLIF(trim(item.hsn_code), ''), '998319') FROM 1 FOR v_digits), item.gst_rate
          ORDER BY hsn_code ASC, item.gst_rate ASC;
      END;
      $$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;
    $sql$;
  END IF;

  IF to_regprocedure('public.fn_gstr3b_summary(date,date)') IS NOT NULL THEN
    EXECUTE $sql$
      CREATE OR REPLACE FUNCTION public.fn_gstr3b_summary(p_from_date DATE, p_to_date DATE)
      RETURNS JSONB AS $$
      DECLARE v_result JSONB;
      BEGIN
          IF NOT public.is_admin_or_manager() THEN
              RAISE EXCEPTION 'Access Denied: Administrator privileges required.';
          END IF;

          WITH gross_supplies AS (
              SELECT
                  COALESCE(SUM(taxable_value), 0)::NUMERIC(14,2) AS gross_taxable,
                  COALESCE(SUM(cgst_amount), 0)::NUMERIC(14,2) AS gross_cgst,
                  COALESCE(SUM(sgst_amount), 0)::numeric(14,2) AS gross_sgst,
                  COALESCE(SUM(igst_amount), 0)::NUMERIC(14,2) AS gross_igst,
                  COALESCE(SUM(cess_amount), 0)::NUMERIC(14,2) AS gross_cess
              FROM public.gst_invoices
              WHERE invoice_date BETWEEN p_from_date AND p_to_date AND status != 'cancelled'
          ),
          credit_notes AS (
              SELECT
                  COALESCE(SUM(taxable_value), 0)::NUMERIC(14,2) AS cn_taxable,
                  COALESCE(SUM(cgst_amount), 0)::NUMERIC(14,2) AS cn_cgst,
                  COALESCE(SUM(sgst_amount), 0)::NUMERIC(14,2) AS cn_sgst,
                  COALESCE(SUM(igst_amount), 0)::NUMERIC(14,2) AS cn_igst,
                  0.00::NUMERIC(14,2) AS cn_cess
              FROM public.gst_credit_notes
              WHERE created_at::DATE BETWEEN p_from_date AND p_to_date
          )
          SELECT jsonb_build_object(
              'table_3_1_a', jsonb_build_object(
                  'nature_of_supplies', '3.1(a) Outward taxable supplies (other than zero rated, nil rated and exempted)',
                  'gross_taxable', g.gross_taxable, 'cn_taxable', cn.cn_taxable,
                  'net_taxable', (g.gross_taxable - cn.cn_taxable), 'net_igst', (g.gross_igst - cn.cn_igst),
                  'net_cgst', (g.gross_cgst - cn.cn_cgst), 'net_sgst', (g.gross_sgst - cn.cn_sgst),
                  'net_cess', (g.gross_cess - cn.cn_cess),
                  'net_tax', ((g.gross_igst + g.gross_cgst + g.gross_sgst + g.gross_cess) - (cn.cn_igst + cn.cn_cgst + cn.cn_sgst + cn.cn_cess))
              ),
              'table_3_1_b', jsonb_build_object('nature_of_supplies', '3.1(b) Outward taxable supplies (zero rated)', 'taxable_value', 0.00, 'igst', 0.00, 'cess', 0.00),
              'table_3_1_c', jsonb_build_object('nature_of_supplies', '3.1(c) Other outward supplies (Nil rated, exempted)', 'taxable_value', 0.00),
              'table_3_1_d', jsonb_build_object('nature_of_supplies', '3.1(d) Inward supplies (liable to reverse charge)', 'taxable_value', 0.00, 'igst', 0.00, 'cgst', 0.00, 'sgst', 0.00, 'cess', 0.00),
              'table_3_1_e', jsonb_build_object('nature_of_supplies', '3.1(e) Non-GST outward supplies', 'taxable_value', 0.00)
          ) INTO v_result
          FROM gross_supplies g, credit_notes cn;

          RETURN v_result;
      END;
      $$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;
    $sql$;
  END IF;
END $gst_harden$;

-- ─── 7. STORAGE BUCKETS & storage.objects RLS HARDENING ──────────────────────

-- Remove scriptable/executable MIME types (SVG, XML, HTML) from public asset buckets
UPDATE storage.buckets
   SET allowed_mime_types = ARRAY['image/webp', 'image/jpeg', 'image/png', 'image/avif', 'image/gif']
 WHERE id IN ('product-images', 'category-images', 'review-images', 'cms-media');

UPDATE storage.buckets
   SET allowed_mime_types = ARRAY['image/webp', 'image/jpeg', 'image/png', 'image/avif', 'image/x-icon', 'image/vnd.microsoft.icon']
 WHERE id = 'brand-assets';

-- Ensure missing buckets exist safely with restricted MIME allowlists
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('media', 'media', true, 52428800, ARRAY['image/webp', 'image/jpeg', 'image/png', 'image/avif', 'image/gif', 'video/mp4', 'video/webm', 'application/pdf']),
  ('products', 'products', true, 10485760, ARRAY['image/webp', 'image/jpeg', 'image/png', 'image/avif', 'image/gif']),
  ('category-images', 'category-images', true, 10485760, ARRAY['image/webp', 'image/jpeg', 'image/png', 'image/avif']),
  ('review-images', 'review-images', true, 5242880, ARRAY['image/webp', 'image/jpeg', 'image/png', 'image/gif'])
ON CONFLICT (id) DO UPDATE SET
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Admin-only management on media, products, category-images, documents buckets
DO $storage_rls$
BEGIN
  EXECUTE 'DROP POLICY IF EXISTS "Admins manage media bucket" ON storage.objects';
  EXECUTE 'CREATE POLICY "Admins manage media bucket" ON storage.objects FOR ALL TO authenticated USING (bucket_id = ''media'' AND public.is_admin()) WITH CHECK (bucket_id = ''media'' AND public.is_admin())';

  EXECUTE 'DROP POLICY IF EXISTS "Admins manage products bucket" ON storage.objects';
  EXECUTE 'CREATE POLICY "Admins manage products bucket" ON storage.objects FOR ALL TO authenticated USING (bucket_id = ''products'' AND public.is_admin()) WITH CHECK (bucket_id = ''products'' AND public.is_admin())';

  EXECUTE 'DROP POLICY IF EXISTS "Admins manage category-images" ON storage.objects';
  EXECUTE 'CREATE POLICY "Admins manage category-images" ON storage.objects FOR ALL TO authenticated USING (bucket_id = ''category-images'' AND public.is_admin()) WITH CHECK (bucket_id = ''category-images'' AND public.is_admin())';

  EXECUTE 'DROP POLICY IF EXISTS "Admins manage documents bucket" ON storage.objects';
  EXECUTE 'CREATE POLICY "Admins manage documents bucket" ON storage.objects FOR ALL TO authenticated USING (bucket_id = ''documents'' AND public.is_admin()) WITH CHECK (bucket_id = ''documents'' AND public.is_admin())';

  EXECUTE 'DROP POLICY IF EXISTS "Public read public media buckets" ON storage.objects';
  EXECUTE 'CREATE POLICY "Public read public media buckets" ON storage.objects FOR SELECT USING (bucket_id IN (''brand-assets'', ''product-images'', ''category-images'', ''review-images'', ''cms-media'', ''media'', ''products''))';
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE 'Skipped storage.objects policy creation (not table owner); ensure Storage bucket RLS is configured in Supabase Dashboard.';
END $storage_rls$;
