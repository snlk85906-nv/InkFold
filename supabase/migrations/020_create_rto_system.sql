-- 020_create_rto_system.sql
-- Return to Origin (RTO) Control System Database Schema (PRD Section 18.3)

-- ─── 1. RTO RISK PROFILES ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS rto_risk_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone TEXT NOT NULL UNIQUE,
  email TEXT,
  risk_score INT DEFAULT 0 CHECK (risk_score >= 0 AND risk_score <= 100),
  total_orders INT DEFAULT 0,
  successful_deliveries INT DEFAULT 0,
  rto_count INT DEFAULT 0,
  rto_percentage DECIMAL(5,2) DEFAULT 0.00,
  last_rto_date TIMESTAMPTZ,
  phone_age_days INT DEFAULT 0,
  is_burner_phone BOOLEAN DEFAULT FALSE,
  risk_tier TEXT DEFAULT 'low' CHECK (risk_tier IN ('low', 'medium', 'high', 'critical')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rto_risk_phone ON rto_risk_profiles(phone);
CREATE INDEX IF NOT EXISTS idx_rto_risk_tier ON rto_risk_profiles(risk_tier);
CREATE INDEX IF NOT EXISTS idx_rto_risk_score ON rto_risk_profiles(risk_score);

DROP TRIGGER IF EXISTS set_rto_risk_profiles_updated_at ON rto_risk_profiles;
CREATE TRIGGER set_rto_risk_profiles_updated_at
  BEFORE UPDATE ON rto_risk_profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ─── 2. PINCODE RTO INTELLIGENCE ──────────────────────────────────
CREATE TABLE IF NOT EXISTS pincode_rto_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pincode TEXT NOT NULL UNIQUE,
  state TEXT,
  city TEXT,
  zone TEXT DEFAULT 'metro' CHECK (zone IN ('metro', 'tier2', 'tier3', 'rural')),
  is_cod_enabled BOOLEAN DEFAULT TRUE,
  is_serviceable BOOLEAN DEFAULT TRUE,
  total_deliveries INT DEFAULT 0,
  rto_count INT DEFAULT 0,
  rto_percentage DECIMAL(5,2) DEFAULT 0.00,
  avg_delivery_days DECIMAL(3,1),
  carrier_performance JSONB DEFAULT '{}'::jsonb,
  risk_level TEXT DEFAULT 'low' CHECK (risk_level IN ('low', 'medium', 'high', 'blocked')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pincode_rto ON pincode_rto_data(pincode);
CREATE INDEX IF NOT EXISTS idx_pincode_cod ON pincode_rto_data(is_cod_enabled);
CREATE INDEX IF NOT EXISTS idx_pincode_risk ON pincode_rto_data(risk_level);

DROP TRIGGER IF EXISTS set_pincode_rto_data_updated_at ON pincode_rto_data;
CREATE TRIGGER set_pincode_rto_data_updated_at
  BEFORE UPDATE ON pincode_rto_data
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ─── 3. PRODUCT RTO SETTINGS (Per SKU) ────────────────────────────
CREATE TABLE IF NOT EXISTS product_rto_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL UNIQUE REFERENCES products(id) ON DELETE CASCADE,
  cod_enabled BOOLEAN DEFAULT TRUE,
  require_partial_deposit BOOLEAN DEFAULT FALSE,
  partial_deposit_amount DECIMAL(10,2) DEFAULT 0.00,
  max_cod_quantity INT DEFAULT 10,
  risk_tier TEXT DEFAULT 'low' CHECK (risk_tier IN ('low', 'medium', 'high')),
  require_otp BOOLEAN DEFAULT FALSE,
  require_manual_approval BOOLEAN DEFAULT FALSE,
  prepaid_only_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_rto ON product_rto_settings(product_id);

DROP TRIGGER IF EXISTS set_product_rto_settings_updated_at ON product_rto_settings;
CREATE TRIGGER set_product_rto_settings_updated_at
  BEFORE UPDATE ON product_rto_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ─── 4. RTO VERIFICATION LOG ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS rto_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  phone TEXT NOT NULL,
  verification_type TEXT NOT NULL CHECK (
    verification_type IN ('otp_sms', 'otp_whatsapp', 'wa_interactive', 'manual_call', 'admin_override')
  ),
  status TEXT DEFAULT 'pending' CHECK (
    status IN ('pending', 'sent', 'verified', 'failed', 'expired', 'cancelled_by_customer')
  ),
  otp_code TEXT,
  otp_expires_at TIMESTAMPTZ,
  response_data JSONB DEFAULT '{}'::jsonb,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rto_verification_order ON rto_verifications(order_id);
CREATE INDEX IF NOT EXISTS idx_rto_verification_phone ON rto_verifications(phone);
CREATE INDEX IF NOT EXISTS idx_rto_verification_status ON rto_verifications(status);

-- ─── 5. NDR (NON-DELIVERY REPORT) LOG ─────────────────────────────
CREATE TABLE IF NOT EXISTS ndr_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  shipment_id TEXT,
  awb TEXT,
  carrier TEXT,
  attempt_number INT DEFAULT 1,
  ndr_reason TEXT,
  ndr_code TEXT,
  action_taken TEXT,
  customer_response TEXT,
  rescheduled_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ndr_order ON ndr_events(order_id);
CREATE INDEX IF NOT EXISTS idx_ndr_awb ON ndr_events(awb);
CREATE INDEX IF NOT EXISTS idx_ndr_attempt ON ndr_events(order_id, attempt_number);

-- ─── 6. RTO ANALYTICS DAILY AGGREGATE ────────────────────────────
CREATE TABLE IF NOT EXISTS rto_analytics_daily (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL,
  carrier TEXT,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  state TEXT,
  payment_method TEXT,
  risk_tier TEXT,
  total_shipments INT DEFAULT 0,
  total_delivered INT DEFAULT 0,
  total_rto INT DEFAULT 0,
  rto_percentage DECIMAL(5,2) DEFAULT 0.00,
  rto_cost_estimated DECIMAL(10,2) DEFAULT 0.00,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_rto_analytics_daily UNIQUE(date, carrier, product_id, state, payment_method, risk_tier)
);

CREATE INDEX IF NOT EXISTS idx_rto_analytics_date ON rto_analytics_daily(date);
CREATE INDEX IF NOT EXISTS idx_rto_analytics_product ON rto_analytics_daily(product_id);

DROP TRIGGER IF EXISTS set_rto_analytics_daily_updated_at ON rto_analytics_daily;
CREATE TRIGGER set_rto_analytics_daily_updated_at
  BEFORE UPDATE ON rto_analytics_daily
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ─── 7. UPDATE ORDERS TABLE ───────────────────────────────────────
-- Add 'pending_verification' and 'rto' status enum values
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;

ALTER TABLE orders ADD CONSTRAINT orders_status_check CHECK (
  status IN (
    'pending',
    'pending_verification',
    'confirmed',
    'processing',
    'shipped',
    'out_for_delivery',
    'delivered',
    'cancelled',
    'refunded',
    'rto'
  )
);

-- Add risk_score and risk_tier columns
ALTER TABLE orders ADD COLUMN IF NOT EXISTS risk_score INT DEFAULT 0 CHECK (risk_score >= 0 AND risk_score <= 100);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS risk_tier TEXT DEFAULT 'low' CHECK (risk_tier IN ('low', 'medium', 'high', 'critical'));

CREATE INDEX IF NOT EXISTS idx_orders_risk_score ON orders(risk_score);
CREATE INDEX IF NOT EXISTS idx_orders_risk_tier ON orders(risk_tier);

-- ─── 8. ROW LEVEL SECURITY (RLS) POLICIES ─────────────────────────
-- 1. rto_risk_profiles: Admin read/write, no public access
ALTER TABLE rto_risk_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage rto_risk_profiles" ON rto_risk_profiles;
CREATE POLICY "Admins manage rto_risk_profiles"
  ON rto_risk_profiles FOR ALL
  USING (is_admin_or_manager());

-- 2. pincode_rto_data: Public read (for checkout pincode check), Admin write
ALTER TABLE pincode_rto_data ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Pincode data viewable by everyone" ON pincode_rto_data;
CREATE POLICY "Pincode data viewable by everyone"
  ON pincode_rto_data FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admins manage pincode_rto_data" ON pincode_rto_data;
CREATE POLICY "Admins manage pincode_rto_data"
  ON pincode_rto_data FOR ALL
  USING (is_admin_or_manager());

-- 3. product_rto_settings: Public read (joined with products), Admin write
ALTER TABLE product_rto_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Product RTO settings viewable by everyone" ON product_rto_settings;
CREATE POLICY "Product RTO settings viewable by everyone"
  ON product_rto_settings FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admins manage product_rto_settings" ON product_rto_settings;
CREATE POLICY "Admins manage product_rto_settings"
  ON product_rto_settings FOR ALL
  USING (is_admin_or_manager());

-- 4. rto_verifications: Admin read/write, no public access
ALTER TABLE rto_verifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage rto_verifications" ON rto_verifications;
CREATE POLICY "Admins manage rto_verifications"
  ON rto_verifications FOR ALL
  USING (is_admin_or_manager());

-- 5. ndr_events: Admin read/write, no public access
ALTER TABLE ndr_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage ndr_events" ON ndr_events;
CREATE POLICY "Admins manage ndr_events"
  ON ndr_events FOR ALL
  USING (is_admin_or_manager());

-- 6. rto_analytics_daily: Admin read only
ALTER TABLE rto_analytics_daily ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins view rto_analytics_daily" ON rto_analytics_daily;
CREATE POLICY "Admins view rto_analytics_daily"
  ON rto_analytics_daily FOR SELECT
  USING (is_admin_or_manager());

DROP POLICY IF EXISTS "Admins manage rto_analytics_daily" ON rto_analytics_daily;
CREATE POLICY "Admins manage rto_analytics_daily"
  ON rto_analytics_daily FOR ALL
  USING (is_admin_or_manager());
