-- ============================================================================
-- 023_seed_auth_data.sql
-- Authentication System Seed Data (PRD Section 19)
-- Mobile OTP + Google OAuth Configurations, OTP Audit Logs & Profile Updates
-- ============================================================================

-- Ensure pgcrypto extension is available
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. STORE SETTINGS — AUTH CONFIGURATION (PRD Section 19.9)
-- ============================================================================
INSERT INTO store_settings (key, value)
VALUES (
  'auth_config',
  jsonb_build_object(
    'primary_method', 'phone_otp',
    'google_oauth_enabled', true,
    'guest_checkout_enabled', true,
    'otp_provider', 'msg91',
    'otp_length', 6,
    'otp_expiry_seconds', 300,
    'otp_max_attempts', 3,
    'otp_resend_cooldown_seconds', 60,
    'otp_hourly_limit', 3,
    'otp_daily_limit', 10,
    'otp_ip_hourly_limit', 20,
    'country_code_default', '+91',
    'country_codes_allowed', jsonb_build_array('+91'),
    'dlt_template_id', '120716XXXXXXXXXX',
    'session_duration_days', 7,
    'max_concurrent_sessions', 3,
    'phone_linking_required_for_google', true,
    'profile_completion_required', false,
    'checkout_auth_required', true
  )
)
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  updated_at = NOW();

-- ============================================================================
-- 2. OTP AUDIT LOG SAMPLE DATA (PRD Section 19.2 & 19.3)
-- ============================================================================
-- 20+ realistic OTP request & verification audit records over the last 7 days.
-- Covers diverse statuses (sent, verified, failed, expired, rate_limited)
-- and types (signup, login, phone_link, checkout).

INSERT INTO otp_audit_log (
  phone, otp_type, status, ip_address, user_agent, attempt_count, created_at
)
VALUES
  -- ─── 2A. VERIFIED LOGS (Successful Signups, Logins, Checkouts, Phone Links) ─────
  (
    '+919820112233', 'login', 'verified',
    '103.21.124.45'::inet,
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
    1, NOW() - INTERVAL '6 days 18 hours'
  ),
  (
    '+919820112233', 'checkout', 'verified',
    '103.21.124.45'::inet,
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
    1, NOW() - INTERVAL '1 day 2 hours'
  ),
  (
    '+919845012345', 'signup', 'verified',
    '49.207.180.12'::inet,
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    1, NOW() - INTERVAL '5 days 14 hours'
  ),
  (
    '+919845012345', 'phone_link', 'verified',
    '49.207.180.12'::inet,
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    1, NOW() - INTERVAL '5 days 13 hours 55 minutes'
  ),
  (
    '+919811023456', 'login', 'verified',
    '152.57.34.120'::inet,
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    1, NOW() - INTERVAL '4 days 20 hours'
  ),
  (
    '+919822034567', 'login', 'verified',
    '106.51.72.88'::inet,
    'Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.6312.118 Mobile Safari/537.36',
    1, NOW() - INTERVAL '4 days 9 hours'
  ),
  (
    '+919840045678', 'checkout', 'verified',
    '182.74.241.10'::inet,
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    1, NOW() - INTERVAL '3 days 16 hours'
  ),
  (
    '+919830056789', 'signup', 'verified',
    '115.187.42.90'::inet,
    'Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1',
    1, NOW() - INTERVAL '3 days 11 hours'
  ),
  (
    '+919829067890', 'phone_link', 'verified',
    '122.160.198.54'::inet,
    'Mozilla/5.0 (Linux; Android 13; Pixel 7 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
    1, NOW() - INTERVAL '2 days 22 hours'
  ),
  (
    '+919872078901', 'login', 'verified',
    '157.39.112.44'::inet,
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    1, NOW() - INTERVAL '2 days 15 hours'
  ),
  (
    '+918750123456', 'signup', 'verified',
    '223.187.65.18'::inet,
    'Mozilla/5.0 (Linux; Android 14; SM-S928B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
    1, NOW() - INTERVAL '2 days 4 hours'
  ),
  (
    '+918744678901', 'signup', 'verified',
    '103.248.92.11'::inet,
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_4_1) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4.1 Safari/605.1.15',
    1, NOW() - INTERVAL '10 hours'
  ),

  -- ─── 2B. FAILED ATTEMPTS (Wrong OTP entries) ───────────────────────
  (
    '+918765234567', 'login', 'failed',
    '117.201.88.32'::inet,
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1',
    2, NOW() - INTERVAL '1 day 19 hours'
  ),
  (
    '+918765234567', 'login', 'verified',
    '117.201.88.32'::inet,
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1',
    1, NOW() - INTERVAL '1 day 18 hours 55 minutes'
  ),
  (
    '+918712567890', 'login', 'failed',
    '117.211.75.40'::inet,
    'Mozilla/5.0 (Linux; Android 12; Redmi Note 11) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Mobile Safari/537.36',
    3, NOW() - INTERVAL '14 hours'
  ),
  (
    '+917612345678', 'checkout', 'failed',
    '103.57.185.22'::inet,
    'Mozilla/5.0 (Linux; Android 11; vivo 1906) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
    3, NOW() - INTERVAL '8 hours'
  ),
  (
    '+919123499001', 'login', 'failed',
    '103.228.156.42'::inet,
    'Mozilla/5.0 (Linux; Android 12; M2004J19C) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Mobile Safari/537.36',
    3, NOW() - INTERVAL '45 minutes'
  ),

  -- ─── 2C. EXPIRED OTPS (Timed out after 5 minutes) ──────────────────
  (
    '+918790345678', 'checkout', 'expired',
    '183.82.110.65'::inet,
    'Mozilla/5.0 (Linux; Android 14; OnePlus 12) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
    1, NOW() - INTERVAL '1 day 12 hours'
  ),
  (
    '+918790345678', 'checkout', 'verified',
    '183.82.110.65'::inet,
    'Mozilla/5.0 (Linux; Android 14; OnePlus 12) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
    1, NOW() - INTERVAL '1 day 11 hours 50 minutes'
  ),
  (
    '+917623456789', 'login', 'expired',
    '157.39.24.89'::inet,
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Mobile/15E148 Safari/604.1',
    1, NOW() - INTERVAL '6 hours'
  ),
  (
    '+919400011223', 'checkout', 'expired',
    '117.216.48.95'::inet,
    'Mozilla/5.0 (Linux; Android 13; SM-M336BU) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
    1, NOW() - INTERVAL '20 minutes'
  ),

  -- ─── 2D. RATE LIMITED OTPS (Spam / Bot / Burner Prevention) ────────
  (
    '+917001998877', 'signup', 'rate_limited',
    '185.220.101.5'::inet,
    'Mozilla/5.0 (X11; Linux x86_64; rv:109.0) Gecko/20100101 Firefox/119.0',
    4, NOW() - INTERVAL '3 hours'
  ),
  (
    '+917002887766', 'signup', 'rate_limited',
    '194.26.29.112'::inet,
    'Python-urllib/3.10',
    5, NOW() - INTERVAL '2 hours'
  ),
  (
    '+917003776655', 'checkout', 'rate_limited',
    '185.246.128.80'::inet,
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:109.0) Gecko/20100101 Firefox/118.0',
    4, NOW() - INTERVAL '1 hour 30 minutes'
  ),

  -- ─── 2E. CURRENT / SENT OTPS (Recent in-flight requests) ────────────
  (
    '+918700456789', 'login', 'sent',
    '122.170.21.14'::inet,
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    1, NOW() - INTERVAL '18 hours'
  ),
  (
    '+917634567890', 'checkout', 'sent',
    '223.189.14.78'::inet,
    'Mozilla/5.0 (Linux; Android 13; Realme 10 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Mobile Safari/537.36',
    1, NOW() - INTERVAL '4 hours'
  ),
  (
    '+919820112233', 'login', 'sent',
    '103.21.124.45'::inet,
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
    1, NOW() - INTERVAL '5 minutes'
  );

-- ============================================================================
-- 3. UPDATE EXISTING SEED PROFILES (Safely updates existing auth profiles)
-- ============================================================================
-- Step 3a: Default baseline for all existing profiles in public.profiles
UPDATE public.profiles
SET
  phone_verified = TRUE,
  auth_provider = 'phone',
  login_count = CASE WHEN COALESCE(login_count, 0) = 0 THEN 3 ELSE login_count END,
  last_login_at = CASE WHEN last_login_at IS NULL THEN NOW() - INTERVAL '2 days' ELSE last_login_at END,
  updated_at = NOW();

-- Step 3b: Set 2-3 profiles to auth_provider = 'google' with phone_verified = true (already linked)
-- and 1 profile to auth_provider = 'google' with phone_verified = false (mandatory linking flow test)
WITH ranked_profiles AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY created_at ASC, id ASC) as rn
  FROM public.profiles
)
UPDATE public.profiles p
SET
  auth_provider = CASE
    WHEN rp.rn = 2 THEN 'google'
    WHEN rp.rn = 3 THEN 'google'
    WHEN rp.rn = 4 THEN 'google'
    ELSE 'phone'
  END,
  phone_verified = CASE
    WHEN rp.rn = 4 THEN FALSE -- Unlinked Google user for testing mandatory phone linking flow
    ELSE TRUE
  END,
  google_email = CASE
    WHEN rp.rn IN (2, 3, 4) THEN COALESCE(p.email, 'google.user.' || rp.rn || '@gmail.com')
    ELSE p.google_email
  END,
  google_avatar_url = CASE
    WHEN rp.rn = 2 THEN 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&q=80'
    WHEN rp.rn = 3 THEN 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&q=80'
    WHEN rp.rn = 4 THEN 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&q=80'
    ELSE p.google_avatar_url
  END,
  phone_linked_at = CASE
    WHEN rp.rn IN (2, 3) THEN NOW() - INTERVAL '5 days'
    WHEN rp.rn = 4 THEN NULL
    ELSE p.phone_linked_at
  END,
  login_count = CASE
    WHEN rp.rn = 1 THEN 12
    WHEN rp.rn = 2 THEN 7
    WHEN rp.rn = 3 THEN 4
    WHEN rp.rn = 4 THEN 1
    ELSE (COALESCE(p.login_count, 1) + (rp.rn % 5))
  END,
  last_login_at = CASE
    WHEN rp.rn = 1 THEN NOW() - INTERVAL '3 hours'
    WHEN rp.rn = 2 THEN NOW() - INTERVAL '1 day 4 hours'
    WHEN rp.rn = 3 THEN NOW() - INTERVAL '2 days 10 hours'
    WHEN rp.rn = 4 THEN NOW() - INTERVAL '15 minutes'
    ELSE NOW() - ((rp.rn % 7 + 1) || ' days')::INTERVAL
  END,
  updated_at = NOW()
FROM ranked_profiles rp
WHERE p.id = rp.id;

-- ============================================================================
-- 4. TEST ADMIN USER SETUP GUIDE
-- ============================================================================
-- To create the first admin user:
-- 1. Sign up via phone OTP at /register
-- 2. Go to Supabase Dashboard → Authentication → Users
-- 3. Find your user, copy the UUID
-- 4. Run: UPDATE profiles SET role = 'admin' WHERE id = '<your-uuid>';
