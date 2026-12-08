-- ============================================================================
-- 20261208000001_custom_order_numbering.sql
-- Purpose:
--   1. Industry-grade customizable Order ID engine (prefix, suffix, separator,
--      dynamic tokens {FY}, {YYYY}, {YY}, {MM}, {DD}, {SEQ}, {RAND:N},
--      {CHANNEL}, {PAY}, sequence padding, auto-reset cadence, casing,
--      and per-channel overrides).
--   2. Default configured to INK prefix (e.g. INK-2627-00001).
--   3. Row-locked atomic sequence counter table (order_number_counters) +
--      audit log (order_number_audit_log).
--   4. Unifies DB trigger generate_order_number(), abandoned_carts reservation,
--      promote_abandoned_cart_to_order(), and '#' normalization in get_order_tracking().
-- ============================================================================

-- ─── 1. Helper: Resolve Indian Financial Year Label (e.g. '2627') ────────────
CREATE OR REPLACE FUNCTION public.fn_resolve_fy_label(p_date DATE DEFAULT CURRENT_DATE)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_year INT;
  v_month INT;
  v_start_year INT;
  v_end_year INT;
BEGIN
  v_year := EXTRACT(YEAR FROM p_date)::INT;
  v_month := EXTRACT(MONTH FROM p_date)::INT;

  IF v_month < 4 THEN
    v_start_year := v_year - 1;
    v_end_year := v_year;
  ELSE
    v_start_year := v_year;
    v_end_year := v_year + 1;
  END IF;

  RETURN to_char(v_start_year % 100, 'FM00') || to_char(v_end_year % 100, 'FM00');
END;
$$;

-- ─── 2. Helper: Generate Clean Random Token ──────────────────────────────────
CREATE OR REPLACE FUNCTION public.fn_generate_random_token(
  p_len INT DEFAULT 4,
  p_charset TEXT DEFAULT 'alphanumeric'
)
RETURNS TEXT
LANGUAGE plpgsql
VOLATILE
AS $$
DECLARE
  v_chars TEXT;
  v_result TEXT := '';
  v_i INT;
  v_idx INT;
  v_safe_len INT;
BEGIN
  v_safe_len := GREATEST(1, LEAST(COALESCE(p_len, 4), 12));
  IF p_charset = 'numeric' THEN
    v_chars := '0123456789';
  ELSE
    -- Omit visually ambiguous characters (0, O, 1, I, L)
    v_chars := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  END IF;

  FOR v_i IN 1..v_safe_len LOOP
    v_idx := 1 + FLOOR(RANDOM() * LENGTH(v_chars))::INT;
    IF v_idx > LENGTH(v_chars) THEN
      v_idx := LENGTH(v_chars);
    END IF;
    v_result := v_result || SUBSTR(v_chars, v_idx, 1);
  END LOOP;

  RETURN v_result;
END;
$$;

-- ─── 3. Settings Table: order_number_settings ────────────────────────────────
CREATE TABLE IF NOT EXISTS public.order_number_settings (
  id UUID PRIMARY KEY DEFAULT '00000000-0000-0000-0000-000000000001'::UUID,
  mode TEXT NOT NULL DEFAULT 'sequential' CHECK (mode IN ('sequential', 'random', 'hybrid')),
  template TEXT NOT NULL DEFAULT '{PREFIX}{SEP}{FY}{SEP}{SEQ}',
  prefix TEXT NOT NULL DEFAULT 'INK' CHECK (prefix ~ '^[A-Za-z0-9/_-]{0,16}$'),
  suffix TEXT NOT NULL DEFAULT '' CHECK (suffix ~ '^[A-Za-z0-9/_-]{0,16}$'),
  separator TEXT NOT NULL DEFAULT '-' CHECK (separator IN ('-', '/', '_', '')),
  padding_length INT NOT NULL DEFAULT 5 CHECK (padding_length BETWEEN 3 AND 10),
  start_number BIGINT NOT NULL DEFAULT 1 CHECK (start_number >= 1),
  increment_step INT NOT NULL DEFAULT 1 CHECK (increment_step BETWEEN 1 AND 100),
  reset_cadence TEXT NOT NULL DEFAULT 'financial_year' CHECK (
    reset_cadence IN ('never', 'daily', 'monthly', 'yearly', 'financial_year')
  ),
  casing TEXT NOT NULL DEFAULT 'uppercase' CHECK (casing IN ('uppercase', 'lowercase', 'preserve')),
  random_length INT NOT NULL DEFAULT 4 CHECK (random_length BETWEEN 2 AND 10),
  random_charset TEXT NOT NULL DEFAULT 'alphanumeric' CHECK (random_charset IN ('numeric', 'alphanumeric')),
  show_hash_prefix BOOLEAN NOT NULL DEFAULT false,
  allow_admin_override BOOLEAN NOT NULL DEFAULT true,
  channel_overrides JSONB NOT NULL DEFAULT '{
    "checkout": { "enabled": false, "prefix": "INK", "suffix": "", "separate_sequence": false },
    "admin": { "enabled": false, "prefix": "ADM", "suffix": "", "separate_sequence": false },
    "abandoned_cart": { "enabled": false, "prefix": "INK", "suffix": "", "separate_sequence": false },
    "deposit": { "enabled": true, "prefix": "DEP", "suffix": "", "separate_sequence": false }
  }'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

INSERT INTO public.order_number_settings (
  id, mode, template, prefix, suffix, separator, padding_length, start_number, increment_step, reset_cadence
) VALUES (
  '00000000-0000-0000-0000-000000000001'::UUID,
  'sequential',
  '{PREFIX}{SEP}{FY}{SEP}{SEQ}',
  'INK',
  '',
  '-',
  5,
  1,
  1,
  'financial_year'
)
ON CONFLICT (id) DO NOTHING;

-- ─── 4. Atomic Sequence Counters Table ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.order_number_counters (
  scope_key TEXT PRIMARY KEY,
  last_value BIGINT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── 5. Audit Log Table ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.order_number_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action TEXT NOT NULL CHECK (action IN ('settings_updated', 'counter_reset')),
  actor_id UUID,
  actor_email TEXT,
  before_config JSONB,
  after_config JSONB,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_number_audit_created_at
  ON public.order_number_audit_log(created_at DESC);

-- ─── 6. RLS Policies ─────────────────────────────────────────────────────────
ALTER TABLE public.order_number_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_number_counters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_number_audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read order number settings" ON public.order_number_settings;
CREATE POLICY "Public read order number settings"
  ON public.order_number_settings FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admin manage order number settings" ON public.order_number_settings;
CREATE POLICY "Admin manage order number settings"
  ON public.order_number_settings FOR ALL
  USING (public.is_admin_or_manager())
  WITH CHECK (public.is_admin_or_manager());

DROP POLICY IF EXISTS "Admin manage order number counters" ON public.order_number_counters;
CREATE POLICY "Admin manage order number counters"
  ON public.order_number_counters FOR ALL
  USING (public.is_admin_or_manager())
  WITH CHECK (public.is_admin_or_manager());

DROP POLICY IF EXISTS "Admin read order number audit log" ON public.order_number_audit_log;
CREATE POLICY "Admin read order number audit log"
  ON public.order_number_audit_log FOR SELECT
  USING (public.is_admin_or_manager());

DROP POLICY IF EXISTS "Admin insert order number audit log" ON public.order_number_audit_log;
CREATE POLICY "Admin insert order number audit log"
  ON public.order_number_audit_log FOR INSERT
  WITH CHECK (public.is_admin_or_manager());

-- ─── 7. Token Formatter Function ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.fn_format_order_number_tokens(
  p_template TEXT,
  p_prefix TEXT,
  p_suffix TEXT,
  p_separator TEXT,
  p_padding_length INT,
  p_seq_value BIGINT,
  p_random_length INT,
  p_random_charset TEXT,
  p_casing TEXT,
  p_channel TEXT DEFAULT 'checkout',
  p_payment_method TEXT DEFAULT NULL,
  p_created_at TIMESTAMPTZ DEFAULT NOW()
)
RETURNS TEXT
LANGUAGE plpgsql
VOLATILE
AS $$
DECLARE
  v_local_ts TIMESTAMP;
  v_sep TEXT;
  v_seq_str TEXT;
  v_fy TEXT;
  v_channel_code TEXT;
  v_pay_code TEXT;
  v_out TEXT;
  v_match TEXT[];
  v_rand_n INT;
BEGIN
  v_local_ts := COALESCE(p_created_at, NOW()) AT TIME ZONE 'Asia/Kolkata';
  v_sep := COALESCE(p_separator, '');
  v_fy := public.fn_resolve_fy_label(v_local_ts::DATE);

  IF LENGTH(p_seq_value::TEXT) >= GREATEST(1, p_padding_length) THEN
    v_seq_str := p_seq_value::TEXT;
  ELSE
    v_seq_str := LPAD(p_seq_value::TEXT, GREATEST(1, p_padding_length), '0');
  END IF;

  v_channel_code := CASE LOWER(COALESCE(p_channel, 'checkout'))
    WHEN 'admin' THEN 'ADM'
    WHEN 'abandoned_cart' THEN 'REC'
    WHEN 'deposit' THEN 'DEP'
    ELSE 'WEB'
  END;

  v_pay_code := CASE LOWER(COALESCE(p_payment_method, ''))
    WHEN 'cod' THEN 'COD'
    WHEN 'razorpay' THEN 'PRE'
    WHEN 'stripe' THEN 'PRE'
    WHEN 'cashfree' THEN 'PRE'
    ELSE 'ORD'
  END;

  v_out := COALESCE(NULLIF(TRIM(p_template), ''), '{PREFIX}{SEP}{SEQ}');
  v_out := REPLACE(v_out, '{PREFIX}', COALESCE(p_prefix, ''));
  v_out := REPLACE(v_out, '{SUFFIX}', COALESCE(p_suffix, ''));
  v_out := REPLACE(v_out, '{SEP}', v_sep);
  v_out := REPLACE(v_out, '{SEQ}', v_seq_str);
  v_out := REPLACE(v_out, '{FY}', v_fy);
  v_out := REPLACE(v_out, '{YYYY}', to_char(v_local_ts, 'YYYY'));
  v_out := REPLACE(v_out, '{YY}', to_char(v_local_ts, 'YY'));
  v_out := REPLACE(v_out, '{MM}', to_char(v_local_ts, 'MM'));
  v_out := REPLACE(v_out, '{DD}', to_char(v_local_ts, 'DD'));
  v_out := REPLACE(v_out, '{YYMM}', to_char(v_local_ts, 'YYMM'));
  v_out := REPLACE(v_out, '{YYYYMMDD}', to_char(v_local_ts, 'YYYYMMDD'));
  v_out := REPLACE(v_out, '{CHANNEL}', v_channel_code);
  v_out := REPLACE(v_out, '{PAY}', v_pay_code);

  -- Replace parameterized random tokens {RAND:N}
  LOOP
    v_match := regexp_match(v_out, '\{RAND:(\d{1,2})\}');
    EXIT WHEN v_match IS NULL;
    v_rand_n := GREATEST(1, LEAST(v_match[1]::INT, 12));
    v_out := regexp_replace(
      v_out,
      '\{RAND:\d{1,2}\}',
      public.fn_generate_random_token(v_rand_n, p_random_charset),
      ''
    );
  END LOOP;

  -- Replace plain {RAND}
  WHILE POSITION('{RAND}' IN v_out) > 0 LOOP
    v_out := regexp_replace(
      v_out,
      '\{RAND\}',
      public.fn_generate_random_token(COALESCE(p_random_length, 4), p_random_charset),
      ''
    );
  END LOOP;

  -- Clean duplicate or dangling separators when optional prefix/suffix are blank
  IF v_sep <> '' THEN
    v_out := regexp_replace(v_out, v_sep || '{2,}', v_sep, 'g');
    v_out := TRIM(BOTH v_sep FROM v_out);
  END IF;

  -- Fallback if template collapsed to empty string
  IF v_out IS NULL OR TRIM(v_out) = '' THEN
    v_out := 'INK-' || v_seq_str;
  END IF;

  -- Strip '#' if ever injected, and enforce safe max length for Razorpay receipt (40 max, target <=32)
  v_out := REPLACE(TRIM(v_out), '#', '');
  IF LENGTH(v_out) > 32 THEN
    v_out := LEFT(v_out, 32);
  END IF;

  IF p_casing = 'lowercase' THEN
    v_out := LOWER(v_out);
  ELSIF p_casing = 'uppercase' THEN
    v_out := UPPER(v_out);
  END IF;

  RETURN v_out;
END;
$$;

-- ─── 8. Atomic Order Number Allocator ────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.fn_allocate_order_number(
  p_channel TEXT DEFAULT 'checkout',
  p_payment_method TEXT DEFAULT NULL,
  p_created_at TIMESTAMPTZ DEFAULT NOW()
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_settings public.order_number_settings%ROWTYPE;
  v_local_ts TIMESTAMP;
  v_channel TEXT;
  v_ch_cfg JSONB;
  v_prefix TEXT;
  v_suffix TEXT;
  v_template TEXT;
  v_scope_prefix TEXT := '';
  v_scope_key TEXT;
  v_initial_val BIGINT;
  v_next_seq BIGINT := 1;
  v_candidate TEXT;
  v_attempt INT := 0;
  v_exists BOOLEAN := FALSE;
BEGIN
  SELECT * INTO v_settings
  FROM public.order_number_settings
  LIMIT 1;

  IF NOT FOUND THEN
    -- Self-heal default settings if table is empty
    v_settings.mode := 'sequential';
    v_settings.template := '{PREFIX}{SEP}{FY}{SEP}{SEQ}';
    v_settings.prefix := 'INK';
    v_settings.suffix := '';
    v_settings.separator := '-';
    v_settings.padding_length := 5;
    v_settings.start_number := 1;
    v_settings.increment_step := 1;
    v_settings.reset_cadence := 'financial_year';
    v_settings.casing := 'uppercase';
    v_settings.random_length := 4;
    v_settings.random_charset := 'alphanumeric';
    v_settings.channel_overrides := '{}'::jsonb;
  END IF;

  v_local_ts := COALESCE(p_created_at, NOW()) AT TIME ZONE 'Asia/Kolkata';
  v_channel := LOWER(COALESCE(NULLIF(TRIM(p_channel), ''), 'checkout'));

  v_prefix := v_settings.prefix;
  v_suffix := v_settings.suffix;
  v_template := v_settings.template;

  -- Apply per-channel overrides when enabled
  v_ch_cfg := v_settings.channel_overrides -> v_channel;
  IF v_ch_cfg IS NOT NULL AND COALESCE((v_ch_cfg->>'enabled')::BOOLEAN, false) = true THEN
    IF v_ch_cfg ? 'prefix' AND (v_ch_cfg->>'prefix') IS NOT NULL THEN
      v_prefix := v_ch_cfg->>'prefix';
    END IF;
    IF v_ch_cfg ? 'suffix' AND (v_ch_cfg->>'suffix') IS NOT NULL THEN
      v_suffix := v_ch_cfg->>'suffix';
    END IF;
    IF v_ch_cfg ? 'template' AND NULLIF(TRIM(v_ch_cfg->>'template'), '') IS NOT NULL THEN
      v_template := v_ch_cfg->>'template';
    END IF;
    IF COALESCE((v_ch_cfg->>'separate_sequence')::BOOLEAN, false) = true THEN
      v_scope_prefix := 'channel:' || v_channel || ':';
    END IF;
  END IF;

  -- Determine counter reset scope key
  v_scope_key := v_scope_prefix || CASE v_settings.reset_cadence
    WHEN 'daily' THEN 'day:' || to_char(v_local_ts, 'YYYYMMDD')
    WHEN 'monthly' THEN 'month:' || to_char(v_local_ts, 'YYYYMM')
    WHEN 'yearly' THEN 'year:' || to_char(v_local_ts, 'YYYY')
    WHEN 'financial_year' THEN 'fy:' || public.fn_resolve_fy_label(v_local_ts::DATE)
    ELSE 'global'
  END;

  v_initial_val := GREATEST(v_settings.start_number - v_settings.increment_step, 0);

  LOOP
    v_attempt := v_attempt + 1;

    -- Allocate sequence value unless pure random mode without {SEQ}
    IF v_settings.mode <> 'random' OR POSITION('{SEQ}' IN v_template) > 0 THEN
      IF v_attempt = 1 OR v_settings.mode <> 'random' THEN
        INSERT INTO public.order_number_counters (scope_key, last_value, updated_at)
        VALUES (v_scope_key, v_initial_val, NOW())
        ON CONFLICT (scope_key) DO NOTHING;

        SELECT last_value INTO v_next_seq
        FROM public.order_number_counters
        WHERE scope_key = v_scope_key
        FOR UPDATE;

        v_next_seq := v_next_seq + v_settings.increment_step;

        UPDATE public.order_number_counters
        SET last_value = v_next_seq,
            updated_at = NOW()
        WHERE scope_key = v_scope_key;
      END IF;
    END IF;

    v_candidate := public.fn_format_order_number_tokens(
      v_template,
      v_prefix,
      v_suffix,
      v_settings.separator,
      v_settings.padding_length,
      v_next_seq,
      v_settings.random_length,
      v_settings.random_charset,
      v_settings.casing,
      v_channel,
      p_payment_method,
      p_created_at
    );

    -- Check uniqueness against orders AND reserved abandoned_carts
    SELECT EXISTS (
      SELECT 1 FROM public.orders WHERE UPPER(order_number) = UPPER(v_candidate)
      UNION ALL
      SELECT 1 FROM public.abandoned_carts WHERE UPPER(reserved_order_number) = UPPER(v_candidate)
    ) INTO v_exists;

    EXIT WHEN NOT v_exists;

    IF v_attempt >= 25 THEN
      -- Guaranteed unique fallback if user configured a non-unique static template
      v_candidate := LEFT(v_candidate, 24) || '-' || public.fn_generate_random_token(6, 'alphanumeric');
      EXIT;
    END IF;
  END LOOP;

  RETURN v_candidate;
END;
$$;

-- ─── 9. Abandoned Cart Reservation Support ───────────────────────────────────
ALTER TABLE public.abandoned_carts
  ADD COLUMN IF NOT EXISTS reserved_order_number TEXT;

CREATE INDEX IF NOT EXISTS idx_abandoned_carts_reserved_order_number
  ON public.abandoned_carts(reserved_order_number)
  WHERE reserved_order_number IS NOT NULL;

CREATE OR REPLACE FUNCTION public.reserve_abandoned_cart_order_number(
  p_abandoned_cart_id UUID
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cart public.abandoned_carts%ROWTYPE;
  v_reserved TEXT;
BEGIN
  IF p_abandoned_cart_id IS NULL THEN
    RETURN public.fn_allocate_order_number('checkout', NULL, NOW());
  END IF;

  SELECT * INTO v_cart
  FROM public.abandoned_carts
  WHERE id = p_abandoned_cart_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN public.fn_allocate_order_number('checkout', NULL, NOW());
  END IF;

  IF v_cart.reserved_order_number IS NOT NULL AND TRIM(v_cart.reserved_order_number) <> '' THEN
    RETURN v_cart.reserved_order_number;
  END IF;

  v_reserved := public.fn_allocate_order_number(
    'checkout',
    v_cart.payment_method::TEXT,
    NOW()
  );

  UPDATE public.abandoned_carts
  SET reserved_order_number = v_reserved,
      updated_at = NOW()
  WHERE id = v_cart.id;

  RETURN v_reserved;
END;
$$;

GRANT EXECUTE ON FUNCTION public.reserve_abandoned_cart_order_number(UUID) TO anon, authenticated, service_role;

-- ─── 10. Update Orders Trigger to Use Custom Allocator ───────────────────────
CREATE OR REPLACE FUNCTION public.generate_order_number()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_channel TEXT;
BEGIN
  IF NEW.order_number IS NULL OR TRIM(NEW.order_number) = '' THEN
    v_channel := COALESCE(NULLIF(TRIM(NEW.order_source), ''), 'checkout');
    NEW.order_number := public.fn_allocate_order_number(
      v_channel,
      NEW.payment_method::TEXT,
      COALESCE(NEW.created_at, NOW())
    );
  ELSE
    -- Normalize accidental '#' prefix if passed manually
    NEW.order_number := LTRIM(TRIM(NEW.order_number), '#');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_order_number ON public.orders;
CREATE TRIGGER set_order_number
  BEFORE INSERT ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.generate_order_number();

-- ─── 11. Update promote_abandoned_cart_to_order to Use Reserved / Custom ID ──
CREATE OR REPLACE FUNCTION public.promote_abandoned_cart_to_order(
  p_abandoned_cart_id UUID,
  p_payment_id TEXT DEFAULT NULL,
  p_provider_order_id TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cart public.abandoned_carts%ROWTYPE;
  v_existing_order RECORD;
  v_new_order_id UUID;
  v_new_order_number TEXT;
  v_item JSONB;
  v_prod_id UUID;
  v_var_id UUID;
  v_qty INT;
  v_unit_price NUMERIC(10,2);
  v_total_price NUMERIC(10,2);
  v_reserved_taken BOOLEAN := FALSE;
BEGIN
  SELECT * INTO v_cart
  FROM public.abandoned_carts
  WHERE id = p_abandoned_cart_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Abandoned cart session not found.');
  END IF;

  -- Idempotency: if already promoted, return the existing order
  IF v_cart.recovered_order_id IS NOT NULL THEN
    SELECT id, order_number INTO v_existing_order
    FROM public.orders
    WHERE id = v_cart.recovered_order_id;

    IF FOUND THEN
      RETURN jsonb_build_object(
        'success', true,
        'already_recovered', true,
        'order_id', v_existing_order.id,
        'order_number', v_existing_order.order_number
      );
    END IF;
  END IF;

  -- Reuse reserved order number from payment session if available & unused
  IF v_cart.reserved_order_number IS NOT NULL AND TRIM(v_cart.reserved_order_number) <> '' THEN
    SELECT EXISTS (
      SELECT 1 FROM public.orders WHERE UPPER(order_number) = UPPER(v_cart.reserved_order_number)
    ) INTO v_reserved_taken;

    IF NOT v_reserved_taken THEN
      v_new_order_number := v_cart.reserved_order_number;
    END IF;
  END IF;

  IF v_new_order_number IS NULL THEN
    v_new_order_number := public.fn_allocate_order_number(
      'checkout',
      COALESCE(v_cart.payment_method::TEXT, 'razorpay'),
      NOW()
    );
  END IF;

  INSERT INTO public.orders (
    user_id,
    order_number,
    email,
    phone,
    status,
    payment_status,
    payment_method,
    payment_id,
    subtotal,
    discount_amount,
    shipping_amount,
    tax_amount,
    total,
    currency,
    coupon_code,
    shipping_address,
    billing_address,
    notes,
    risk_score,
    risk_tier,
    order_source
  ) VALUES (
    v_cart.user_id,
    v_new_order_number,
    v_cart.email,
    v_cart.phone,
    'pending',
    'pending',
    'razorpay',
    p_payment_id,
    v_cart.subtotal,
    v_cart.discount_amount,
    v_cart.shipping_amount,
    v_cart.tax_amount,
    v_cart.total,
    COALESCE(v_cart.currency, 'INR'),
    v_cart.coupon_code,
    v_cart.shipping_address,
    COALESCE(v_cart.billing_address, v_cart.shipping_address),
    v_cart.notes,
    0,
    'low',
    'checkout'
  )
  RETURNING id, order_number INTO v_new_order_id, v_new_order_number;

  IF v_cart.payment_method = 'stripe' THEN
    UPDATE public.orders SET payment_method = 'stripe' WHERE id = v_new_order_id;
  ELSIF v_cart.payment_method = 'cashfree' THEN
    UPDATE public.orders SET payment_method = 'cashfree' WHERE id = v_new_order_id;
  ELSIF v_cart.payment_method = 'cod' THEN
    UPDATE public.orders SET payment_method = 'cod' WHERE id = v_new_order_id;
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(COALESCE(v_cart.items, '[]'::jsonb))
  LOOP
    v_prod_id := NULL;
    v_var_id := NULL;

    IF (v_item->>'product_id') ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' THEN
      v_prod_id := (v_item->>'product_id')::UUID;
    ELSIF (v_item->>'productId') ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' THEN
      v_prod_id := (v_item->>'productId')::UUID;
    END IF;

    IF (v_item->>'variant_id') ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' THEN
      v_var_id := (v_item->>'variant_id')::UUID;
    ELSIF (v_item->>'variantId') ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' THEN
      v_var_id := (v_item->>'variantId')::UUID;
    END IF;

    v_qty := GREATEST(1, COALESCE((v_item->>'quantity')::INT, 1));
    v_unit_price := COALESCE((v_item->>'unit_price')::NUMERIC, (v_item->>'unitPrice')::NUMERIC, 0);
    v_total_price := COALESCE((v_item->>'total_price')::NUMERIC, v_unit_price * v_qty);

    INSERT INTO public.order_items (
      order_id, product_id, variant_id, product_name, variant_name, sku,
      quantity, unit_price, total_price, image_url
    ) VALUES (
      v_new_order_id,
      v_prod_id,
      v_var_id,
      COALESCE(v_item->>'product_name', v_item->>'productName', 'Item'),
      COALESCE(v_item->>'variant_name', v_item->>'variantName', v_item->>'bundleName'),
      v_item->>'sku',
      v_qty,
      v_unit_price,
      v_total_price,
      COALESCE(v_item->>'image_url', v_item->>'imageUrl')
    );
  END LOOP;

  UPDATE public.orders
  SET
    status = 'confirmed',
    payment_status = 'paid',
    payment_id = COALESCE(p_payment_id, payment_id),
    updated_at = NOW()
  WHERE id = v_new_order_id;

  UPDATE public.abandoned_carts
  SET
    status = 'recovered',
    recovered_order_id = v_new_order_id,
    provider_order_id = COALESCE(p_provider_order_id, provider_order_id),
    updated_at = NOW()
  WHERE id = v_cart.id;

  RETURN jsonb_build_object(
    'success', true,
    'already_recovered', false,
    'order_id', v_new_order_id,
    'order_number', v_new_order_number
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.promote_abandoned_cart_to_order(UUID, TEXT, TEXT) TO anon, authenticated, service_role;

-- ─── 12. Admin Counter Management & Availability RPCs ────────────────────────
CREATE OR REPLACE FUNCTION public.reset_order_number_counter(
  p_scope_key TEXT,
  p_next_number BIGINT,
  p_reason TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_settings public.order_number_settings%ROWTYPE;
  v_prev_val BIGINT := 0;
  v_new_last_val BIGINT;
  v_actor_email TEXT;
BEGIN
  IF NOT public.is_admin_or_manager() THEN
    RETURN jsonb_build_object('success', false, 'error', 'Unauthorized: Admin privileges required.');
  END IF;

  IF p_next_number IS NULL OR p_next_number < 1 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Next sequence number must be at least 1.');
  END IF;

  SELECT * INTO v_settings FROM public.order_number_settings LIMIT 1;
  v_new_last_val := GREATEST(0, p_next_number - COALESCE(v_settings.increment_step, 1));

  SELECT last_value INTO v_prev_val
  FROM public.order_number_counters
  WHERE scope_key = p_scope_key;

  INSERT INTO public.order_number_counters (scope_key, last_value, updated_at)
  VALUES (p_scope_key, v_new_last_val, NOW())
  ON CONFLICT (scope_key) DO UPDATE
    SET last_value = EXCLUDED.last_value,
        updated_at = NOW();

  SELECT email INTO v_actor_email FROM auth.users WHERE id = auth.uid();

  INSERT INTO public.order_number_audit_log (
    action, actor_id, actor_email, before_config, after_config, reason
  ) VALUES (
    'counter_reset',
    auth.uid(),
    v_actor_email,
    jsonb_build_object('scope_key', p_scope_key, 'last_value', COALESCE(v_prev_val, 0)),
    jsonb_build_object('scope_key', p_scope_key, 'last_value', v_new_last_val, 'next_number', p_next_number),
    COALESCE(NULLIF(TRIM(p_reason), ''), 'Manual counter adjustment by admin')
  );

  RETURN jsonb_build_object(
    'success', true,
    'scope_key', p_scope_key,
    'last_value', v_new_last_val,
    'next_number', p_next_number
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.reset_order_number_counter(TEXT, BIGINT, TEXT) TO authenticated, service_role;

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

GRANT EXECUTE ON FUNCTION public.check_order_number_available(TEXT, UUID) TO authenticated, service_role;

-- ─── 13. Normalize '#' in get_order_tracking RPC ────────────────────────────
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
BEGIN
  v_clean_order_number := LTRIM(UPPER(TRIM(COALESCE(p_order_number, ''))), '#');
  v_clean_contact := LOWER(TRIM(COALESCE(p_phone_or_email, '')));

  IF v_clean_order_number IS NULL OR v_clean_order_number = '' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Order number is required.');
  END IF;

  SELECT * INTO v_order
  FROM public.orders
  WHERE LTRIM(UPPER(order_number), '#') = v_clean_order_number;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Order not found.');
  END IF;

  -- Phone or email is optional: when provided, verify it matches the order
  IF v_clean_contact <> '' AND NOT public.is_admin_or_manager() AND NOT (auth.uid() IS NOT NULL AND v_order.user_id = auth.uid()) THEN
    IF v_clean_contact LIKE '%@%' THEN
      IF LOWER(COALESCE(v_order.email, '')) = v_clean_contact THEN
        v_is_authorized := TRUE;
      END IF;
    ELSE
      IF LENGTH(REGEXP_REPLACE(v_clean_contact, '\D', '', 'g')) >= 10
         AND RIGHT(REGEXP_REPLACE(COALESCE(v_order.phone, ''), '\D', '', 'g'), 10) = RIGHT(REGEXP_REPLACE(v_clean_contact, '\D', '', 'g'), 10) THEN
        v_is_authorized := TRUE;
      END IF;
    END IF;

    IF NOT v_is_authorized THEN
      RETURN jsonb_build_object(
        'success', false,
        'error', 'Contact details do not match this order. Please check your phone number or email.'
      );
    END IF;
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
