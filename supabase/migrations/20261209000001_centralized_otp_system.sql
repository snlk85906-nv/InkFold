-- ============================================================================
-- Migration: Centralized OTP Verification & Strict Rate-Limiting System
-- Date: 2026-12-09
-- Description:
--   1. Standardizes canonical OTP flows across otp_challenges & otp_audit_log:
--      ('LOGIN', 'SIGNUP', 'PHONE_LINK', 'CHECKOUT', 'COD_RTO_VERIFICATION')
--   2. Closes RLS exposure on otp_audit_log ("Allow insert to OTP audit") and
--      rto_verifications ("Public can view rto_verifications")
--   3. Adds atomic reserve_otp_dispatch() & finalize_otp_dispatch() RPCs with:
--      - pg_advisory_xact_lock per phone to prevent TOCTOU race conditions
--      - Verified identity/phone blocking for LOGIN, SIGNUP, PHONE_LINK, CHECKOUT
--      - Explicit bypass for COD_RTO_VERIFICATION (always triggers OTP)
--      - Strict 5-attempt quota per phone number in a rolling 24-hour window
--      - 60-second resend cooldown & per-IP abuse cap
--   4. Adds attach_rto_verification_order() RPC to safely link verified COD
--      challenge records to newly created orders without client-side table writes.
-- ============================================================================

-- ─── 1. NORMALIZE & EXPAND otp_challenges ────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.otp_challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone TEXT NOT NULL,
  otp_type TEXT NOT NULL,
  otp_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 3,
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ NULL,
  ip_address TEXT NULL,
  user_agent TEXT NULL,
  provider TEXT NULL,
  channel TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.otp_challenges
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS verification_token TEXT,
  ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS provider TEXT,
  ADD COLUMN IF NOT EXISTS channel TEXT;

-- Drop any existing otp_type CHECK constraint on otp_challenges before updating values
DO $$
DECLARE
  v_con RECORD;
BEGIN
  FOR v_con IN
    SELECT conname
      FROM pg_constraint
     WHERE conrelid = 'public.otp_challenges'::regclass
       AND contype = 'c'
       AND pg_get_constraintdef(oid) ILIKE '%otp_type%'
  LOOP
    EXECUTE format('ALTER TABLE public.otp_challenges DROP CONSTRAINT IF EXISTS %I', v_con.conname);
  END LOOP;
END $$;

UPDATE public.otp_challenges
   SET otp_type = CASE lower(trim(otp_type))
     WHEN 'login' THEN 'LOGIN'
     WHEN 'signup' THEN 'SIGNUP'
     WHEN 'phone_link' THEN 'PHONE_LINK'
     WHEN 'checkout' THEN 'CHECKOUT'
     WHEN 'cod_rto_verification' THEN 'COD_RTO_VERIFICATION'
     ELSE 'LOGIN'
   END
 WHERE otp_type IS NOT NULL;

ALTER TABLE public.otp_challenges
  ADD CONSTRAINT otp_challenges_otp_type_check
  CHECK (otp_type IN ('LOGIN', 'SIGNUP', 'PHONE_LINK', 'CHECKOUT', 'COD_RTO_VERIFICATION'));

CREATE INDEX IF NOT EXISTS idx_otp_challenges_phone_flow_created
  ON public.otp_challenges (phone, otp_type, created_at DESC);

ALTER TABLE public.otp_challenges ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service role full access on otp_challenges" ON public.otp_challenges;
CREATE POLICY "Service role full access on otp_challenges"
  ON public.otp_challenges
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- ─── 2. NORMALIZE, INDEX & LOCK DOWN otp_audit_log ──────────────────────────
DO $$
DECLARE
  v_con RECORD;
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'otp_audit_log'
  ) THEN
    ALTER TABLE public.otp_audit_log
      ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
      ADD COLUMN IF NOT EXISTS order_id UUID NULL,
      ADD COLUMN IF NOT EXISTS error_code TEXT,
      ADD COLUMN IF NOT EXISTS provider TEXT,
      ADD COLUMN IF NOT EXISTS channel TEXT;

    -- Normalize ip_address to TEXT (schema.sql uses TEXT while 022 used INET)
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'otp_audit_log'
        AND column_name = 'ip_address'
        AND data_type = 'inet'
    ) THEN
      ALTER TABLE public.otp_audit_log
        ALTER COLUMN ip_address TYPE TEXT USING host(ip_address);
    END IF;

    -- Drop existing otp_type and status CHECK constraints dynamically
    FOR v_con IN
      SELECT conname
        FROM pg_constraint
       WHERE conrelid = 'public.otp_audit_log'::regclass
         AND contype = 'c'
         AND (
           pg_get_constraintdef(oid) ILIKE '%otp_type%'
           OR pg_get_constraintdef(oid) ILIKE '%status%'
         )
    LOOP
      EXECUTE format('ALTER TABLE public.otp_audit_log DROP CONSTRAINT IF EXISTS %I', v_con.conname);
    END LOOP;

    UPDATE public.otp_audit_log
       SET otp_type = CASE lower(trim(otp_type))
         WHEN 'login' THEN 'LOGIN'
         WHEN 'signup' THEN 'SIGNUP'
         WHEN 'phone_link' THEN 'PHONE_LINK'
         WHEN 'checkout' THEN 'CHECKOUT'
         WHEN 'cod_rto_verification' THEN 'COD_RTO_VERIFICATION'
         WHEN 'password_reset' THEN 'PASSWORD_RESET'
         ELSE 'LOGIN'
       END
     WHERE otp_type IS NOT NULL;

    ALTER TABLE public.otp_audit_log
      ADD CONSTRAINT otp_audit_log_otp_type_check
      CHECK (otp_type IN ('LOGIN', 'SIGNUP', 'PHONE_LINK', 'CHECKOUT', 'COD_RTO_VERIFICATION', 'PASSWORD_RESET'));

    ALTER TABLE public.otp_audit_log
      ADD CONSTRAINT otp_audit_log_status_check
      CHECK (status IN ('pending_dispatch', 'sent', 'verified', 'failed', 'expired', 'rate_limited', 'blocked_verified'));

    -- Partial covering index for rolling 24h quota & cooldown lookups
    CREATE INDEX IF NOT EXISTS idx_otp_audit_phone_quota_24h
      ON public.otp_audit_log (phone, created_at DESC)
      WHERE status IN ('pending_dispatch', 'sent');

    CREATE INDEX IF NOT EXISTS idx_otp_audit_ip_created
      ON public.otp_audit_log (ip_address, created_at DESC);

    -- Close ALL legacy permissive insert/select policies (including "Allow insert to OTP audit" from 022)
    ALTER TABLE public.otp_audit_log ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Allow insert to OTP audit" ON public.otp_audit_log;
    DROP POLICY IF EXISTS "Allow public insert on otp_audit_log" ON public.otp_audit_log;
    DROP POLICY IF EXISTS "Allow authenticated insert on otp_audit_log" ON public.otp_audit_log;
    DROP POLICY IF EXISTS "Enable insert for all users" ON public.otp_audit_log;
    DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON public.otp_audit_log;
    DROP POLICY IF EXISTS "Admins view OTP audit" ON public.otp_audit_log;
    DROP POLICY IF EXISTS "Service role full access on otp_audit_log" ON public.otp_audit_log;

    CREATE POLICY "Service role full access on otp_audit_log"
      ON public.otp_audit_log
      FOR ALL
      TO service_role
      USING (true)
      WITH CHECK (true);

    CREATE POLICY "Admins view OTP audit"
      ON public.otp_audit_log
      FOR SELECT
      TO authenticated
      USING (public.is_admin());
  END IF;
END $$;

-- ─── 3. LOCK DOWN rto_verifications RLS ──────────────────────────────────────
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'rto_verifications'
  ) THEN
    ALTER TABLE public.rto_verifications
      ADD COLUMN IF NOT EXISTS challenge_id UUID REFERENCES public.otp_challenges(id) ON DELETE SET NULL;

    ALTER TABLE public.rto_verifications ENABLE ROW LEVEL SECURITY;

    -- Remove dangerous public SELECT policy from 026_fix_admin_rls_policies.sql
    DROP POLICY IF EXISTS "Public can view rto_verifications" ON public.rto_verifications;
    DROP POLICY IF EXISTS "Admins manage rto_verifications" ON public.rto_verifications;
    DROP POLICY IF EXISTS "Service role full access on rto_verifications" ON public.rto_verifications;

    CREATE POLICY "Service role full access on rto_verifications"
      ON public.rto_verifications
      FOR ALL
      TO service_role
      USING (true)
      WITH CHECK (true);

    CREATE POLICY "Admins manage rto_verifications"
      ON public.rto_verifications
      FOR ALL
      TO authenticated
      USING (public.is_admin())
      WITH CHECK (public.is_admin());
  END IF;
END $$;

-- ─── 4. ATOMIC OTP VALIDATION & QUOTA RESERVATION RPC ────────────────────────
CREATE OR REPLACE FUNCTION public.reserve_otp_dispatch(
  p_phone TEXT,
  p_flow TEXT,
  p_user_id UUID DEFAULT NULL,
  p_ip TEXT DEFAULT NULL,
  p_user_agent TEXT DEFAULT NULL,
  p_order_id UUID DEFAULT NULL,
  p_cooldown_seconds INTEGER DEFAULT 60,
  p_daily_limit INTEGER DEFAULT 5
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_flow TEXT := upper(trim(COALESCE(p_flow, '')));
  v_caller_phone TEXT;
  v_caller_phone_verified BOOLEAN := FALSE;
  v_phone_owner_id UUID;
  v_phone_already_verified BOOLEAN := FALSE;
  v_daily_count INTEGER := 0;
  v_oldest_in_window TIMESTAMPTZ;
  v_last_sent_at TIMESTAMPTZ;
  v_seconds_since_last INTEGER;
  v_ip_hourly_count INTEGER := 0;
  v_reset_at TIMESTAMPTZ;
  v_retry_after_seconds INTEGER;
  v_audit_id UUID;
  v_parsed_ip INET;
  v_ip_text TEXT;
BEGIN
  -- Validate flow
  IF v_flow NOT IN ('LOGIN', 'SIGNUP', 'PHONE_LINK', 'CHECKOUT', 'COD_RTO_VERIFICATION') THEN
    RETURN jsonb_build_object(
      'allowed', false,
      'status_code', 400,
      'error_code', 'INVALID_FLOW',
      'message', 'Unsupported OTP verification flow.'
    );
  END IF;

  -- Validate canonical E.164 Indian mobile (+91[6-9]XXXXXXXXX)
  IF p_phone IS NULL OR p_phone !~ '^\+91[6-9][0-9]{9}$' THEN
    RETURN jsonb_build_object(
      'allowed', false,
      'status_code', 400,
      'error_code', 'INVALID_PHONE',
      'message', 'Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.'
    );
  END IF;

  -- Sanitize IP into normalized TEXT (compatible with both TEXT and INET schemas)
  IF p_ip IS NOT NULL AND length(trim(p_ip)) > 0 THEN
    BEGIN
      v_parsed_ip := trim(p_ip)::INET;
      v_ip_text := host(v_parsed_ip);
    EXCEPTION WHEN OTHERS THEN
      v_ip_text := left(trim(p_ip), 64);
    END;
  END IF;

  -- Serialize concurrent OTP requests for the same phone number (prevents TOCTOU race)
  PERFORM pg_advisory_xact_lock(hashtext('otp_dispatch:' || p_phone));

  -- ── A. Verified Identity / Phone Guard (Bypassed ONLY for COD_RTO_VERIFICATION) ──
  IF v_flow <> 'COD_RTO_VERIFICATION' THEN
    IF p_user_id IS NOT NULL THEN
      SELECT phone, COALESCE(phone_verified, false)
        INTO v_caller_phone, v_caller_phone_verified
        FROM public.profiles
       WHERE id = p_user_id
       LIMIT 1;
    END IF;

    SELECT id, COALESCE(phone_verified, false)
      INTO v_phone_owner_id, v_phone_already_verified
      FROM public.profiles
     WHERE phone IN (p_phone, right(p_phone, 10))
       AND COALESCE(phone_verified, false) = true
     LIMIT 1;

    -- 1) Active authenticated session already verified
    IF p_user_id IS NOT NULL AND v_caller_phone_verified THEN
      IF v_flow IN ('LOGIN', 'SIGNUP', 'PHONE_LINK') OR (v_flow = 'CHECKOUT' AND right(COALESCE(v_caller_phone, ''), 10) = right(p_phone, 10)) THEN
        INSERT INTO public.otp_audit_log (
          phone, otp_type, status, ip_address, user_agent, user_id, order_id, error_code
        ) VALUES (
          p_phone, v_flow, 'blocked_verified', v_ip_text, p_user_agent, p_user_id, p_order_id, 'IDENTITY_ALREADY_VERIFIED'
        );

        RETURN jsonb_build_object(
          'allowed', false,
          'status_code', 409,
          'already_verified', true,
          'belongs_to_caller', true,
          'error_code', 'IDENTITY_ALREADY_VERIFIED',
          'message', CASE
            WHEN v_flow = 'CHECKOUT' THEN 'Your mobile number is already verified.'
            WHEN v_flow = 'PHONE_LINK' THEN 'Your account already has a verified mobile number.'
            ELSE 'Your account is already signed in and mobile-verified.'
          END
        );
      END IF;
    END IF;

    -- 2) Target phone number is already verified on a profile
    IF v_phone_already_verified THEN
      IF v_flow = 'SIGNUP' THEN
        INSERT INTO public.otp_audit_log (
          phone, otp_type, status, ip_address, user_agent, user_id, order_id, error_code
        ) VALUES (
          p_phone, v_flow, 'blocked_verified', v_ip_text, p_user_agent, p_user_id, p_order_id, 'PHONE_ALREADY_VERIFIED'
        );

        RETURN jsonb_build_object(
          'allowed', false,
          'status_code', 409,
          'already_verified', true,
          'belongs_to_caller', false,
          'error_code', 'PHONE_ALREADY_VERIFIED',
          'message', 'This mobile number is already registered and verified. Please log in instead.'
        );
      ELSIF v_flow = 'PHONE_LINK' THEN
        INSERT INTO public.otp_audit_log (
          phone, otp_type, status, ip_address, user_agent, user_id, order_id, error_code
        ) VALUES (
          p_phone, v_flow, 'blocked_verified', v_ip_text, p_user_agent, p_user_id, p_order_id, 'PHONE_ALREADY_VERIFIED'
        );

        RETURN jsonb_build_object(
          'allowed', false,
          'status_code', 409,
          'already_verified', true,
          'belongs_to_caller', (p_user_id IS NOT NULL AND v_phone_owner_id = p_user_id),
          'error_code', 'PHONE_ALREADY_VERIFIED',
          'message', 'This mobile number is already verified and linked to an account.'
        );
      ELSIF v_flow = 'CHECKOUT' THEN
        INSERT INTO public.otp_audit_log (
          phone, otp_type, status, ip_address, user_agent, user_id, order_id, error_code
        ) VALUES (
          p_phone, v_flow, 'blocked_verified', v_ip_text, p_user_agent, p_user_id, p_order_id, 'PHONE_ALREADY_VERIFIED'
        );

        RETURN jsonb_build_object(
          'allowed', false,
          'status_code', 409,
          'already_verified', true,
          'belongs_to_caller', (p_user_id IS NOT NULL AND v_phone_owner_id = p_user_id),
          'error_code', 'PHONE_ALREADY_VERIFIED',
          'message', 'This mobile number is already verified.'
        );
      END IF;
    END IF;
  END IF;

  -- ── B. Strict Rolling 24-Hour Quota Check (Max 5 Dispatches per Phone) ──
  SELECT COUNT(*)::INTEGER, MIN(created_at)
    INTO v_daily_count, v_oldest_in_window
    FROM public.otp_audit_log
   WHERE phone = p_phone
     AND status IN ('pending_dispatch', 'sent')
     AND created_at >= (now() - INTERVAL '24 hours');

  IF v_daily_count >= p_daily_limit THEN
    v_reset_at := COALESCE(v_oldest_in_window + INTERVAL '24 hours', now() + INTERVAL '24 hours');
    v_retry_after_seconds := GREATEST(1, CEIL(EXTRACT(EPOCH FROM (v_reset_at - now())))::INTEGER);

    INSERT INTO public.otp_audit_log (
      phone, otp_type, status, ip_address, user_agent, user_id, order_id, error_code
    ) VALUES (
      p_phone, v_flow, 'rate_limited', v_ip_text, p_user_agent, p_user_id, p_order_id, 'OTP_DAILY_LIMIT_EXCEEDED'
    );

    RETURN jsonb_build_object(
      'allowed', false,
      'status_code', 429,
      'rate_limited', true,
      'error_code', 'OTP_DAILY_LIMIT_EXCEEDED',
      'reason', 'phone_daily_limit',
      'retry_after_seconds', v_retry_after_seconds,
      'daily_quota_limit', p_daily_limit,
      'daily_quota_used', v_daily_count,
      'remaining_daily_quota', 0,
      'reset_at', v_reset_at,
      'message', format('Daily limit of %s OTP requests reached for this mobile number. Please try again later.', p_daily_limit)
    );
  END IF;

  -- ── C. Resend Cooldown Check (Default 60 seconds) ──
  SELECT created_at
    INTO v_last_sent_at
    FROM public.otp_audit_log
   WHERE phone = p_phone
     AND status IN ('pending_dispatch', 'sent')
   ORDER BY created_at DESC
   LIMIT 1;

  IF v_last_sent_at IS NOT NULL THEN
    v_seconds_since_last := FLOOR(EXTRACT(EPOCH FROM (now() - v_last_sent_at)))::INTEGER;
    IF v_seconds_since_last < p_cooldown_seconds THEN
      v_retry_after_seconds := GREATEST(1, p_cooldown_seconds - v_seconds_since_last);

      INSERT INTO public.otp_audit_log (
        phone, otp_type, status, ip_address, user_agent, user_id, order_id, error_code
      ) VALUES (
        p_phone, v_flow, 'rate_limited', v_ip_text, p_user_agent, p_user_id, p_order_id, 'OTP_COOLDOWN_ACTIVE'
      );

      RETURN jsonb_build_object(
        'allowed', false,
        'status_code', 429,
        'rate_limited', true,
        'error_code', 'OTP_COOLDOWN_ACTIVE',
        'reason', 'cooldown',
        'retry_after_seconds', v_retry_after_seconds,
        'daily_quota_limit', p_daily_limit,
        'daily_quota_used', v_daily_count,
        'remaining_daily_quota', GREATEST(0, p_daily_limit - v_daily_count),
        'message', format('Please wait %s seconds before requesting another OTP.', v_retry_after_seconds)
      );
    END IF;
  END IF;

  -- ── D. Per-IP Hourly Abuse Guard (Max 20 requests/hour per IP) ──
  IF v_ip_text IS NOT NULL THEN
    SELECT COUNT(*)::INTEGER
      INTO v_ip_hourly_count
      FROM public.otp_audit_log
     WHERE ip_address::TEXT = v_ip_text
       AND status IN ('pending_dispatch', 'sent', 'rate_limited')
       AND created_at >= (now() - INTERVAL '1 hour');

    IF v_ip_hourly_count >= 20 THEN
      INSERT INTO public.otp_audit_log (
        phone, otp_type, status, ip_address, user_agent, user_id, order_id, error_code
      ) VALUES (
        p_phone, v_flow, 'rate_limited', v_ip_text, p_user_agent, p_user_id, p_order_id, 'OTP_IP_RATE_LIMIT_EXCEEDED'
      );

      RETURN jsonb_build_object(
        'allowed', false,
        'status_code', 429,
        'rate_limited', true,
        'error_code', 'OTP_IP_RATE_LIMIT_EXCEEDED',
        'reason', 'ip_hourly_limit',
        'retry_after_seconds', 3600,
        'daily_quota_limit', p_daily_limit,
        'daily_quota_used', v_daily_count,
        'remaining_daily_quota', GREATEST(0, p_daily_limit - v_daily_count),
        'message', 'Too many OTP requests from this network. Please try again later.'
      );
    END IF;
  END IF;

  -- ── E. Reserve Dispatch Slot Atomically ──
  INSERT INTO public.otp_audit_log (
    phone, otp_type, status, ip_address, user_agent, user_id, order_id
  ) VALUES (
    p_phone, v_flow, 'pending_dispatch', v_ip_text, p_user_agent, p_user_id, p_order_id
  )
  RETURNING id INTO v_audit_id;

  RETURN jsonb_build_object(
    'allowed', true,
    'status_code', 200,
    'audit_log_id', v_audit_id,
    'daily_quota_limit', p_daily_limit,
    'daily_quota_used', v_daily_count + 1,
    'remaining_daily_quota', GREATEST(0, p_daily_limit - (v_daily_count + 1)),
    'cooldown_seconds', p_cooldown_seconds
  );
END;
$$;

REVOKE ALL ON FUNCTION public.reserve_otp_dispatch(TEXT, TEXT, UUID, TEXT, TEXT, UUID, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_otp_dispatch(TEXT, TEXT, UUID, TEXT, TEXT, UUID, INTEGER, INTEGER) TO service_role;

-- ─── 5. FINALIZE DISPATCH RPC ────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.finalize_otp_dispatch(
  p_audit_log_id UUID,
  p_status TEXT,
  p_provider TEXT DEFAULT NULL,
  p_channel TEXT DEFAULT NULL,
  p_error_code TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_audit_log_id IS NULL THEN
    RETURN;
  END IF;

  UPDATE public.otp_audit_log
     SET status = CASE
           WHEN p_status IN ('sent', 'failed') THEN p_status
           ELSE 'failed'
         END,
         provider = COALESCE(p_provider, provider),
         channel = COALESCE(p_channel, channel),
         error_code = COALESCE(p_error_code, error_code)
   WHERE id = p_audit_log_id;
END;
$$;

REVOKE ALL ON FUNCTION public.finalize_otp_dispatch(UUID, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finalize_otp_dispatch(UUID, TEXT, TEXT, TEXT, TEXT) TO service_role;

-- ─── 6. UPDATE LEGACY check_otp_rate_limit TO STRICT 5 / 24H ─────────────────
CREATE OR REPLACE FUNCTION public.check_otp_rate_limit(
  p_phone TEXT,
  p_ip TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_last_sent_at TIMESTAMPTZ;
  v_seconds_since_last INTEGER;
  v_phone_daily_count INTEGER := 0;
  v_oldest_in_window TIMESTAMPTZ;
  v_ip_hourly_count INTEGER := 0;
  v_parsed_ip INET;
  v_ip_text TEXT;
  v_reset_at TIMESTAMPTZ;
  v_retry_after INTEGER;
BEGIN
  SELECT COUNT(*)::INTEGER, MIN(created_at)
    INTO v_phone_daily_count, v_oldest_in_window
    FROM public.otp_audit_log
   WHERE phone = p_phone
     AND status IN ('pending_dispatch', 'sent')
     AND created_at >= (now() - INTERVAL '24 hours');

  IF v_phone_daily_count >= 5 THEN
    v_reset_at := COALESCE(v_oldest_in_window + INTERVAL '24 hours', now() + INTERVAL '24 hours');
    v_retry_after := GREATEST(1, CEIL(EXTRACT(EPOCH FROM (v_reset_at - now())))::INTEGER);
    RETURN jsonb_build_object(
      'allowed', false,
      'reason', 'phone_daily_limit',
      'error_code', 'OTP_DAILY_LIMIT_EXCEEDED',
      'retry_after_seconds', v_retry_after,
      'retry_after_minutes', CEIL(v_retry_after / 60.0)::INTEGER,
      'daily_quota_limit', 5,
      'daily_quota_used', v_phone_daily_count,
      'remaining_daily_quota', 0,
      'reset_at', v_reset_at,
      'message', 'Daily limit of 5 OTP requests reached for this mobile number. Please try again later.'
    );
  END IF;

  SELECT created_at
    INTO v_last_sent_at
    FROM public.otp_audit_log
   WHERE phone = p_phone
     AND status IN ('pending_dispatch', 'sent')
   ORDER BY created_at DESC
   LIMIT 1;

  IF v_last_sent_at IS NOT NULL THEN
    v_seconds_since_last := FLOOR(EXTRACT(EPOCH FROM (now() - v_last_sent_at)))::INTEGER;
    IF v_seconds_since_last < 60 THEN
      RETURN jsonb_build_object(
        'allowed', false,
        'reason', 'cooldown',
        'error_code', 'OTP_COOLDOWN_ACTIVE',
        'retry_after_seconds', (60 - v_seconds_since_last),
        'retry_after_minutes', 1,
        'daily_quota_limit', 5,
        'daily_quota_used', v_phone_daily_count,
        'remaining_daily_quota', GREATEST(0, 5 - v_phone_daily_count),
        'message', format('Please wait %s seconds before requesting another OTP.', (60 - v_seconds_since_last))
      );
    END IF;
  END IF;

  IF p_ip IS NOT NULL AND length(trim(p_ip)) > 0 THEN
    BEGIN
      v_parsed_ip := trim(p_ip)::INET;
      v_ip_text := host(v_parsed_ip);
    EXCEPTION WHEN OTHERS THEN
      v_ip_text := left(trim(p_ip), 64);
    END;

    IF v_ip_text IS NOT NULL THEN
      SELECT COUNT(*)::INTEGER
        INTO v_ip_hourly_count
        FROM public.otp_audit_log
       WHERE ip_address::TEXT = v_ip_text
         AND status IN ('pending_dispatch', 'sent', 'rate_limited')
         AND created_at >= (now() - INTERVAL '1 hour');

      IF v_ip_hourly_count >= 20 THEN
        RETURN jsonb_build_object(
          'allowed', false,
          'reason', 'ip_hourly_limit',
          'error_code', 'OTP_IP_RATE_LIMIT_EXCEEDED',
          'retry_after_seconds', 3600,
          'retry_after_minutes', 60,
          'message', 'Too many OTP requests from this network. Please try again later.'
        );
      END IF;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'allowed', true,
    'daily_quota_limit', 5,
    'daily_quota_used', v_phone_daily_count,
    'remaining_daily_quota', GREATEST(0, 5 - v_phone_daily_count)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.check_otp_rate_limit(TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_otp_rate_limit(TEXT, TEXT) TO service_role;

-- ─── 7. SAFE SERVER-SIDE LINKAGE OF VERIFIED COD OTP TO ORDER ────────────────
CREATE OR REPLACE FUNCTION public.attach_rto_verification_order(
  p_verification_id UUID,
  p_order_id UUID,
  p_verification_token TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_updated INTEGER := 0;
BEGIN
  IF p_verification_id IS NULL OR p_order_id IS NULL OR COALESCE(trim(p_verification_token), '') = '' THEN
    RETURN FALSE;
  END IF;

  UPDATE public.rto_verifications
     SET order_id = p_order_id
   WHERE id = p_verification_id
     AND status = 'verified'
     AND verification_token = p_verification_token
     AND order_id IS NULL;

  GET DIAGNOSTICS v_updated = ROW_COUNT;

  IF v_updated > 0 THEN
    UPDATE public.otp_challenges
       SET order_id = p_order_id
     WHERE id = (
       SELECT challenge_id FROM public.rto_verifications WHERE id = p_verification_id
     )
       AND order_id IS NULL;
  END IF;

  RETURN v_updated > 0;
END;
$$;

REVOKE ALL ON FUNCTION public.attach_rto_verification_order(UUID, UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.attach_rto_verification_order(UUID, UUID, TEXT) TO anon, authenticated, service_role;
