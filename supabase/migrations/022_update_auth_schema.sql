-- 022_update_auth_schema.sql
-- Complete Mobile OTP + Google OAuth schema updates according to PRD v2.0 Section 19.3

-- ─── 1. UPDATE PROFILES TABLE ────────────────────────────────────────
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone_verified BOOLEAN DEFAULT FALSE;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS auth_provider TEXT DEFAULT 'phone'
  CHECK (auth_provider IN ('phone', 'google', 'both'));
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone_linked_at TIMESTAMPTZ;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS google_email TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS google_avatar_url TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS login_count INT DEFAULT 0;

-- Index for phone lookup (critical for RTO risk scoring)
CREATE INDEX IF NOT EXISTS idx_profiles_phone ON public.profiles(phone) WHERE phone IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_profiles_phone_verified ON public.profiles(phone_verified);
CREATE INDEX IF NOT EXISTS idx_profiles_auth_provider ON public.profiles(auth_provider);

-- ─── 2. OTP AUDIT LOG (Security & Rate Limiting) ────────────────────
CREATE TABLE IF NOT EXISTS public.otp_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone TEXT NOT NULL,
  otp_type TEXT NOT NULL CHECK (otp_type IN ('signup', 'login', 'phone_link', 'checkout', 'password_reset')),
  status TEXT NOT NULL CHECK (status IN ('sent', 'verified', 'failed', 'expired', 'rate_limited')),
  ip_address INET,
  user_agent TEXT,
  attempt_count INT DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_otp_audit_phone ON public.otp_audit_log(phone, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_otp_audit_ip ON public.otp_audit_log(ip_address, created_at DESC);

-- RLS: Admin only for select, allow inserts for auth logging
ALTER TABLE public.otp_audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins view OTP audit" ON public.otp_audit_log;
CREATE POLICY "Admins view OTP audit"
  ON public.otp_audit_log FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'manager'))
  );

DROP POLICY IF EXISTS "Allow insert to OTP audit" ON public.otp_audit_log;
CREATE POLICY "Allow insert to OTP audit"
  ON public.otp_audit_log FOR INSERT WITH CHECK (true);

-- ─── 3. UPDATE handle_new_user TRIGGER ──────────────────────────────
-- The existing trigger creates a profile on auth.users INSERT.
-- Handles both phone and Google OAuth flows.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_provider TEXT;
  v_phone TEXT;
  v_phone_verified BOOLEAN := FALSE;
  v_google_email TEXT;
  v_google_avatar TEXT;
  v_email TEXT;
BEGIN
  -- Determine auth provider
  IF NEW.raw_user_meta_data->>'provider' = 'google' OR NEW.app_metadata->>'provider' = 'google' THEN
    v_provider := 'google';
    v_google_email := NEW.email;
    v_google_avatar := NEW.raw_user_meta_data->>'avatar_url';
    v_phone := NULL;
    v_phone_verified := FALSE;
    v_email := NEW.email;
  ELSE
    v_provider := 'phone';
    v_phone := NEW.phone;
    v_phone_verified := TRUE;  -- Phone OTP means phone is verified
    v_email := NEW.email;
  END IF;

  INSERT INTO public.profiles (
    id, email, full_name, phone, phone_verified, auth_provider,
    google_email, google_avatar_url, role, last_login_at, login_count
  )
  VALUES (
    NEW.id,
    v_email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''),
    v_phone,
    v_phone_verified,
    v_provider,
    v_google_email,
    v_google_avatar,
    'customer',
    NOW(),
    1
  )
  ON CONFLICT (id) DO UPDATE SET
    email = COALESCE(EXCLUDED.email, profiles.email),
    last_login_at = NOW(),
    login_count = COALESCE(profiles.login_count, 0) + 1;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ─── 4. FUNCTION: LINK PHONE TO GOOGLE USER ─────────────────────────
CREATE OR REPLACE FUNCTION public.link_phone_to_account(
  p_user_id UUID,
  p_phone TEXT
)
RETURNS BOOLEAN AS $$
BEGIN
  -- Check if phone is already linked to another account
  IF EXISTS (
    SELECT 1 FROM public.profiles
    WHERE phone = p_phone AND id != p_user_id AND phone_verified = TRUE
  ) THEN
    RAISE EXCEPTION 'Phone number already linked to another account';
  END IF;

  -- Update profile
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

  -- Update auth.users phone field if possible
  BEGIN
    UPDATE auth.users SET
      phone = p_phone,
      phone_confirmed_at = NOW()
    WHERE id = p_user_id;
  EXCEPTION
    WHEN OTHERS THEN
      -- In case auth.users is restricted
      NULL;
  END;

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ─── 5. FUNCTION: CHECK PHONE RATE LIMITS ───────────────────────────
CREATE OR REPLACE FUNCTION public.check_otp_rate_limit(
  p_phone TEXT,
  p_ip INET DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
  v_hourly_count INT;
  v_daily_count INT;
  v_ip_count INT;
BEGIN
  -- Check hourly limit (max 3 OTPs per phone per hour)
  SELECT COUNT(*) INTO v_hourly_count
  FROM public.otp_audit_log
  WHERE phone = p_phone
    AND status = 'sent'
    AND created_at > NOW() - INTERVAL '1 hour';

  IF v_hourly_count >= 3 THEN
    RETURN jsonb_build_object(
      'allowed', false,
      'reason', 'hourly_limit',
      'message', 'Too many OTP requests. Please try again after 1 hour.',
      'retry_after_minutes', 60
    );
  END IF;

  -- Check daily limit (max 10 OTPs per phone per day)
  SELECT COUNT(*) INTO v_daily_count
  FROM public.otp_audit_log
  WHERE phone = p_phone
    AND status = 'sent'
    AND created_at > NOW() - INTERVAL '24 hours';

  IF v_daily_count >= 10 THEN
    RETURN jsonb_build_object(
      'allowed', false,
      'reason', 'daily_limit',
      'message', 'Daily OTP limit reached. Please try again tomorrow.',
      'retry_after_minutes', 1440
    );
  END IF;

  -- Check IP-based limit (max 20 OTPs per IP per hour — anti-abuse)
  IF p_ip IS NOT NULL THEN
    SELECT COUNT(*) INTO v_ip_count
    FROM public.otp_audit_log
    WHERE ip_address = p_ip
      AND status = 'sent'
      AND created_at > NOW() - INTERVAL '1 hour';

    IF v_ip_count >= 20 THEN
      RETURN jsonb_build_object(
        'allowed', false,
        'reason', 'ip_limit',
        'message', 'Too many requests from this network. Please try again later.',
        'retry_after_minutes', 60
      );
    END IF;
  END IF;

  RETURN jsonb_build_object('allowed', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
