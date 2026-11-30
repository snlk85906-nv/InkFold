-- ============================================================================
-- Migration: Production-Grade MSG91 OTP Hardening
-- Date: 2026-11-28
-- Description:
--   1. Creates `otp_challenges` for hashed, single-use, attempt-limited OTPs
--   2. Hardens `rto_verifications` (adds `otp_hash`, `attempt_count`, `verification_token`, `verified_ip`)
--   3. Locks down RLS on `otp_challenges` and `otp_audit_log` to `service_role`
--   4. Hardens `check_otp_rate_limit(p_phone, p_ip)` with cooldown, hourly, daily, and IP caps
-- ============================================================================

-- 1. Create otp_challenges table
CREATE TABLE IF NOT EXISTS public.otp_challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text NOT NULL,
  otp_type text NOT NULL CHECK (otp_type IN ('login', 'signup', 'phone_link', 'checkout')),
  otp_hash text NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  max_attempts integer NOT NULL DEFAULT 3,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz NULL,
  ip_address text NULL,
  user_agent text NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_otp_challenges_phone_type_created
  ON public.otp_challenges (phone, otp_type, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_otp_challenges_expires_at
  ON public.otp_challenges (expires_at);

ALTER TABLE public.otp_challenges ENABLE ROW LEVEL SECURITY;

-- Service-role only: drop any accidental public policies
DROP POLICY IF EXISTS "Service role full access on otp_challenges" ON public.otp_challenges;
CREATE POLICY "Service role full access on otp_challenges"
  ON public.otp_challenges
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- 2. Harden rto_verifications (only if table exists)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'rto_verifications'
  ) THEN
    ALTER TABLE public.rto_verifications
      ADD COLUMN IF NOT EXISTS otp_hash text,
      ADD COLUMN IF NOT EXISTS attempt_count integer NOT NULL DEFAULT 0,
      ADD COLUMN IF NOT EXISTS verification_token text,
      ADD COLUMN IF NOT EXISTS verified_ip text;

    -- Scrub any legacy plaintext OTPs
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'rto_verifications' AND column_name = 'otp_code'
    ) THEN
      UPDATE public.rto_verifications SET otp_code = NULL WHERE otp_code IS NOT NULL;
    END IF;
  END IF;
END $$;

-- 3. Lock down otp_audit_log writes to service_role only (if table exists)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'otp_audit_log'
  ) THEN
    ALTER TABLE public.otp_audit_log ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Allow public insert on otp_audit_log" ON public.otp_audit_log;
    DROP POLICY IF EXISTS "Allow authenticated insert on otp_audit_log" ON public.otp_audit_log;
    DROP POLICY IF EXISTS "Enable insert for all users" ON public.otp_audit_log;
    DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON public.otp_audit_log;

    DROP POLICY IF EXISTS "Service role full access on otp_audit_log" ON public.otp_audit_log;
    CREATE POLICY "Service role full access on otp_audit_log"
      ON public.otp_audit_log
      FOR ALL
      TO service_role
      USING (true)
      WITH CHECK (true);
  END IF;
END $$;

-- 4. Hardened check_otp_rate_limit RPC
CREATE OR REPLACE FUNCTION public.check_otp_rate_limit(
  p_phone text,
  p_ip text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_last_sent_at timestamptz;
  v_seconds_since_last integer;
  v_phone_hourly_count integer := 0;
  v_phone_daily_count integer := 0;
  v_ip_hourly_count integer := 0;
BEGIN
  -- 1. 60-second resend cooldown per phone
  SELECT created_at
    INTO v_last_sent_at
    FROM public.otp_audit_log
   WHERE phone = p_phone
     AND status = 'sent'
   ORDER BY created_at DESC
   LIMIT 1;

  IF v_last_sent_at IS NOT NULL THEN
    v_seconds_since_last := FLOOR(EXTRACT(EPOCH FROM (now() - v_last_sent_at)))::integer;
    IF v_seconds_since_last < 60 THEN
      RETURN jsonb_build_object(
        'allowed', false,
        'reason', 'cooldown',
        'retry_after_seconds', (60 - v_seconds_since_last),
        'retry_after_minutes', 1,
        'message', format('Please wait %s seconds before requesting another OTP.', (60 - v_seconds_since_last))
      );
    END IF;
  END IF;

  -- 2. Per-phone hourly limit (max 5 sends per hour)
  SELECT COUNT(*)
    INTO v_phone_hourly_count
    FROM public.otp_audit_log
   WHERE phone = p_phone
     AND status = 'sent'
     AND created_at >= (now() - interval '1 hour');

  IF v_phone_hourly_count >= 5 THEN
    RETURN jsonb_build_object(
      'allowed', false,
      'reason', 'phone_hourly_limit',
      'retry_after_minutes', 60,
      'message', 'Too many OTP requests for this number. Please try again in 1 hour.'
    );
  END IF;

  -- 3. Per-phone daily limit (max 10 sends per 24 hours)
  SELECT COUNT(*)
    INTO v_phone_daily_count
    FROM public.otp_audit_log
   WHERE phone = p_phone
     AND status = 'sent'
     AND created_at >= (now() - interval '24 hours');

  IF v_phone_daily_count >= 10 THEN
    RETURN jsonb_build_object(
      'allowed', false,
      'reason', 'phone_daily_limit',
      'retry_after_minutes', 1440,
      'message', 'Daily OTP limit reached for this number. Please try again tomorrow.'
    );
  END IF;

  -- 4. Per-IP hourly limit (max 15 sends per hour)
  IF p_ip IS NOT NULL AND length(trim(p_ip)) > 0 THEN
    SELECT COUNT(*)
      INTO v_ip_hourly_count
      FROM public.otp_audit_log
     WHERE ip_address = p_ip
       AND status IN ('sent', 'rate_limited')
       AND created_at >= (now() - interval '1 hour');

    IF v_ip_hourly_count >= 15 THEN
      RETURN jsonb_build_object(
        'allowed', false,
        'reason', 'ip_hourly_limit',
        'retry_after_minutes', 60,
        'message', 'Too many OTP requests from this network. Please try again later.'
      );
    END IF;
  END IF;

  RETURN jsonb_build_object('allowed', true);
END;
$$;

REVOKE ALL ON FUNCTION public.check_otp_rate_limit(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_otp_rate_limit(text, text) TO service_role;
