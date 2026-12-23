-- ============================================================================
-- 20261223000001_netrava_wa_crm_sync.sql
-- Purpose:
--   Phase 1 — NETRAVA WA CRM V2 Real-Time Sync Infrastructure
--   1. Additive CRM readiness columns on profiles, orders, and abandoned_carts
--      (phone, customer_name, customer_email, currency, total_paise, courier,
--      whatsapp_opt_in, abandoned_notified_at, checkout_url) with zero breaking changes.
--   2. Webhook outbox & audit log table: public.netrava_webhook_deliveries
--      (RLS enabled, REVOKE ALL from anon/authenticated; service_role only).
--   3. Extensions (pg_net, pg_cron) + private Vault-backed async HTTP bridge
--      helpers (private.dispatch_netrava_sync) that never block checkout.
--   4. Non-blocking triggers on public.profiles and public.orders + 5-minute
--      pg_cron sweep for abandoned_carts older than 20 minutes.
-- ============================================================================

-- ─── 1. ADDITIVE SCHEMA READINESS (PROFILES, ORDERS, ABANDONED_CARTS) ────────

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS full_name TEXT,
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS whatsapp_opt_in BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS customer_name TEXT,
  ADD COLUMN IF NOT EXISTS customer_email TEXT,
  ADD COLUMN IF NOT EXISTS courier TEXT,
  ADD COLUMN IF NOT EXISTS whatsapp_opt_in BOOLEAN NOT NULL DEFAULT true;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
      FROM information_schema.columns
     WHERE table_schema = 'public'
       AND table_name = 'orders'
       AND column_name = 'total_paise'
  ) THEN
    ALTER TABLE public.orders
      ADD COLUMN total_paise BIGINT GENERATED ALWAYS AS (ROUND(COALESCE(total, 0) * 100)::BIGINT) STORED;
  END IF;
END $$;

-- Backfill additive order columns cleanly for existing records
UPDATE public.orders
SET
  customer_name = COALESCE(NULLIF(TRIM(customer_name), ''), NULLIF(TRIM(shipping_address->>'full_name'), '')),
  customer_email = COALESCE(NULLIF(TRIM(customer_email), ''), NULLIF(TRIM(email), '')),
  courier = COALESCE(NULLIF(TRIM(courier), ''), NULLIF(TRIM(carrier), ''))
WHERE customer_name IS NULL
   OR customer_email IS NULL
   OR (courier IS NULL AND carrier IS NOT NULL);

ALTER TABLE public.abandoned_carts
  ADD COLUMN IF NOT EXISTS customer_name TEXT,
  ADD COLUMN IF NOT EXISTS customer_email TEXT,
  ADD COLUMN IF NOT EXISTS abandoned_notified_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS whatsapp_opt_in BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS checkout_url TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
      FROM information_schema.columns
     WHERE table_schema = 'public'
       AND table_name = 'abandoned_carts'
       AND column_name = 'total_paise'
  ) THEN
    ALTER TABLE public.abandoned_carts
      ADD COLUMN total_paise BIGINT GENERATED ALWAYS AS (ROUND(COALESCE(total, 0) * 100)::BIGINT) STORED;
  END IF;
END $$;

UPDATE public.abandoned_carts
SET customer_email = COALESCE(NULLIF(TRIM(customer_email), ''), NULLIF(TRIM(email), ''))
WHERE customer_email IS NULL;

-- Partial index for fast 5-minute abandoned cart sweep
CREATE INDEX IF NOT EXISTS idx_abandoned_carts_netrava_sweep
  ON public.abandoned_carts (abandoned_at ASC)
  WHERE abandoned_notified_at IS NULL
    AND recovered_order_id IS NULL
    AND status IN ('checkout_started', 'payment_initiated', 'payment_cancelled', 'payment_failed');

-- Index to match orders against abandoned cart phone numbers during sweep dedupe
CREATE INDEX IF NOT EXISTS idx_orders_created_at_desc
  ON public.orders (created_at DESC);

-- ─── 2. KEEP ALIAS COLUMNS IN SYNC WITHOUT BREAKING EXISTING CODE ────────────

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.sync_orders_netrava_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_catalog
AS $$
BEGIN
  NEW.customer_name := COALESCE(
    NULLIF(TRIM(NEW.customer_name), ''),
    NULLIF(TRIM(NEW.shipping_address->>'full_name'), '')
  );

  NEW.customer_email := COALESCE(
    NULLIF(TRIM(NEW.customer_email), ''),
    NULLIF(TRIM(NEW.email), '')
  );

  IF TG_OP = 'INSERT' THEN
    NEW.carrier := COALESCE(NULLIF(TRIM(NEW.carrier), ''), NULLIF(TRIM(NEW.courier), ''));
    NEW.courier := COALESCE(NULLIF(TRIM(NEW.courier), ''), NULLIF(TRIM(NEW.carrier), ''));
  ELSE
    IF NEW.courier IS DISTINCT FROM OLD.courier AND NEW.carrier IS NOT DISTINCT FROM OLD.carrier THEN
      NEW.carrier := NEW.courier;
    ELSIF NEW.carrier IS DISTINCT FROM OLD.carrier AND NEW.courier IS NOT DISTINCT FROM OLD.courier THEN
      NEW.courier := NEW.carrier;
    ELSE
      NEW.carrier := COALESCE(NULLIF(TRIM(NEW.carrier), ''), NULLIF(TRIM(NEW.courier), ''));
      NEW.courier := COALESCE(NULLIF(TRIM(NEW.courier), ''), NULLIF(TRIM(NEW.carrier), ''));
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_orders_sync_netrava_columns ON public.orders;
CREATE TRIGGER trg_orders_sync_netrava_columns
  BEFORE INSERT OR UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION private.sync_orders_netrava_columns();

CREATE OR REPLACE FUNCTION private.sync_abandoned_carts_netrava_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_catalog
AS $$
BEGIN
  NEW.customer_email := COALESCE(
    NULLIF(TRIM(NEW.customer_email), ''),
    NULLIF(TRIM(NEW.email), '')
  );
  NEW.customer_name := COALESCE(
    NULLIF(TRIM(NEW.customer_name), ''),
    NULLIF(TRIM(NEW.shipping_address->>'full_name'), '')
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_abandoned_carts_sync_netrava_columns ON public.abandoned_carts;
CREATE TRIGGER trg_abandoned_carts_sync_netrava_columns
  BEFORE INSERT OR UPDATE ON public.abandoned_carts
  FOR EACH ROW
  EXECUTE FUNCTION private.sync_abandoned_carts_netrava_columns();

-- ─── 3. UPDATE CART UPSERT & ORDER PROMOTION RPCS ────────────────────────────

DROP FUNCTION IF EXISTS public.upsert_abandoned_cart(
  TEXT, UUID, TEXT, TEXT, TEXT, BOOLEAN, TEXT, TEXT, JSONB,
  NUMERIC, NUMERIC, NUMERIC, NUMERIC, NUMERIC, TEXT, TEXT, JSONB, JSONB, TEXT
);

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
  p_notes TEXT DEFAULT NULL,
  p_whatsapp_opt_in BOOLEAN DEFAULT true,
  p_checkout_url TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_id UUID;
  v_existing_user_id UUID;
  v_safe_status TEXT;
  v_safe_method TEXT;
  v_clean_email TEXT;
BEGIN
  IF p_session_token IS NULL OR length(trim(p_session_token)) < 8 THEN
    RAISE EXCEPTION 'Valid session_token is required';
  END IF;

  SELECT user_id INTO v_existing_user_id
  FROM public.abandoned_carts
  WHERE session_token = trim(p_session_token)
  LIMIT 1;

  IF v_existing_user_id IS NOT NULL
     AND auth.uid() IS DISTINCT FROM v_existing_user_id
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

  v_clean_email := COALESCE(NULLIF(trim(p_email), ''), 'guest@checkout.in');

  INSERT INTO public.abandoned_carts (
    session_token, user_id, email, customer_email, phone, customer_name, phone_verified,
    payment_method, status, failure_reason, items,
    subtotal, discount_amount, shipping_amount, tax_amount, total,
    currency, coupon_code, shipping_address, billing_address, notes,
    whatsapp_opt_in, checkout_url, abandoned_at
  )
  VALUES (
    trim(p_session_token),
    CASE
      WHEN COALESCE(current_setting('request.jwt.claim.role', true), '') = 'service_role' THEN p_user_id
      ELSE auth.uid()
    END,
    v_clean_email,
    NULLIF(trim(p_email), ''),
    COALESCE(trim(p_phone), ''),
    NULLIF(trim(p_customer_name), ''),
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
    COALESCE(p_whatsapp_opt_in, true),
    NULLIF(trim(p_checkout_url), ''),
    NOW()
  )
  ON CONFLICT (session_token) DO UPDATE SET
    user_id = COALESCE(abandoned_carts.user_id, EXCLUDED.user_id),
    email = CASE
      WHEN EXCLUDED.email = 'guest@checkout.in' AND abandoned_carts.email <> 'guest@checkout.in'
        THEN abandoned_carts.email
      ELSE EXCLUDED.email
    END,
    customer_email = COALESCE(EXCLUDED.customer_email, abandoned_carts.customer_email),
    phone = COALESCE(NULLIF(EXCLUDED.phone, ''), abandoned_carts.phone),
    customer_name = COALESCE(EXCLUDED.customer_name, abandoned_carts.customer_name),
    phone_verified = abandoned_carts.phone_verified OR EXCLUDED.phone_verified,
    payment_method = EXCLUDED.payment_method,
    status = CASE
      WHEN abandoned_carts.status = 'recovered' THEN 'recovered'
      WHEN abandoned_carts.status IN ('payment_initiated', 'payment_cancelled', 'payment_failed')
           AND EXCLUDED.status = 'checkout_started'
        THEN abandoned_carts.status
      ELSE EXCLUDED.status
    END,
    failure_reason = CASE
      WHEN EXCLUDED.status = 'payment_initiated' THEN NULL
      ELSE abandoned_carts.failure_reason
    END,
    items = CASE
      WHEN jsonb_array_length(COALESCE(EXCLUDED.items, '[]'::jsonb)) > 0 THEN EXCLUDED.items
      ELSE abandoned_carts.items
    END,
    subtotal = EXCLUDED.subtotal,
    discount_amount = EXCLUDED.discount_amount,
    shipping_amount = EXCLUDED.shipping_amount,
    tax_amount = EXCLUDED.tax_amount,
    total = EXCLUDED.total,
    currency = EXCLUDED.currency,
    coupon_code = EXCLUDED.coupon_code,
    shipping_address = CASE
      WHEN EXCLUDED.shipping_address <> '{}'::jsonb THEN EXCLUDED.shipping_address
      ELSE abandoned_carts.shipping_address
    END,
    billing_address = CASE
      WHEN EXCLUDED.billing_address IS NOT NULL AND EXCLUDED.billing_address <> '{}'::jsonb THEN EXCLUDED.billing_address
      ELSE abandoned_carts.billing_address
    END,
    notes = COALESCE(EXCLUDED.notes, abandoned_carts.notes),
    whatsapp_opt_in = COALESCE(EXCLUDED.whatsapp_opt_in, abandoned_carts.whatsapp_opt_in),
    checkout_url = COALESCE(EXCLUDED.checkout_url, abandoned_carts.checkout_url),
    abandoned_at = NOW(),
    updated_at = NOW()
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.upsert_abandoned_cart(
  TEXT, UUID, TEXT, TEXT, TEXT, BOOLEAN, TEXT, TEXT, JSONB,
  NUMERIC, NUMERIC, NUMERIC, NUMERIC, NUMERIC, TEXT, TEXT, JSONB, JSONB, TEXT, BOOLEAN, TEXT
) TO anon, authenticated, service_role;

-- Update promote_abandoned_cart_to_order preserving custom order numbering & service_role-only access
CREATE OR REPLACE FUNCTION public.promote_abandoned_cart_to_order(
  p_abandoned_cart_id UUID,
  p_payment_id TEXT DEFAULT NULL,
  p_provider_order_id TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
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
    customer_email,
    customer_name,
    phone,
    whatsapp_opt_in,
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
    COALESCE(v_cart.customer_email, v_cart.email),
    COALESCE(v_cart.customer_name, v_cart.shipping_address->>'full_name'),
    v_cart.phone,
    COALESCE(v_cart.whatsapp_opt_in, true),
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

REVOKE ALL ON FUNCTION public.promote_abandoned_cart_to_order(UUID, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.promote_abandoned_cart_to_order(UUID, TEXT, TEXT) TO service_role;

-- ─── 4. WEBHOOK OUTBOX & AUDIT TABLE (public.netrava_webhook_deliveries) ────

CREATE TABLE IF NOT EXISTS public.netrava_webhook_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL CHECK (
    event_type IN (
      'customer.created',
      'cart.abandoned',
      'order.created',
      'order.shipped',
      'order.delivered',
      'order.cancelled'
    )
  ),
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'sent', 'deduplicated', 'failed', 'skipped')
  ),
  http_status INTEGER,
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  response_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_netrava_deliveries_status_updated
  ON public.netrava_webhook_deliveries (status, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_netrava_deliveries_entity
  ON public.netrava_webhook_deliveries (entity_type, entity_id);

CREATE INDEX IF NOT EXISTS idx_netrava_deliveries_event_type_created
  ON public.netrava_webhook_deliveries (event_type, created_at DESC);

CREATE OR REPLACE FUNCTION private.set_netrava_deliveries_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_catalog
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_netrava_deliveries_updated_at ON public.netrava_webhook_deliveries;
CREATE TRIGGER trg_netrava_deliveries_updated_at
  BEFORE UPDATE ON public.netrava_webhook_deliveries
  FOR EACH ROW
  EXECUTE FUNCTION private.set_netrava_deliveries_updated_at();

ALTER TABLE public.netrava_webhook_deliveries ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.netrava_webhook_deliveries FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.netrava_webhook_deliveries TO service_role;

DROP POLICY IF EXISTS "Service role full access on netrava_webhook_deliveries" ON public.netrava_webhook_deliveries;
CREATE POLICY "Service role full access on netrava_webhook_deliveries"
  ON public.netrava_webhook_deliveries
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- ─── 5. EXTENSIONS & VAULT-BACKED NON-BLOCKING pg_net DISPATCH ──────────────

CREATE EXTENSION IF NOT EXISTS pg_net;
CREATE EXTENSION IF NOT EXISTS pg_cron;

CREATE OR REPLACE FUNCTION private.dispatch_netrava_sync(p_payload JSONB)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = private, public, vault, net, pg_catalog
AS $$
DECLARE
  v_project_url TEXT;
  v_bridge_secret TEXT;
  v_target_url TEXT;
  v_request_id BIGINT;
BEGIN
  SELECT NULLIF(TRIM(decrypted_secret), '')
    INTO v_project_url
    FROM vault.decrypted_secrets
   WHERE name IN ('netrava_project_url', 'project_url')
   ORDER BY CASE name WHEN 'netrava_project_url' THEN 1 ELSE 2 END
   LIMIT 1;

  IF v_project_url IS NULL THEN
    v_project_url := NULLIF(TRIM(current_setting('app.settings.supabase_url', true)), '');
  END IF;

  SELECT NULLIF(TRIM(decrypted_secret), '')
    INTO v_bridge_secret
    FROM vault.decrypted_secrets
   WHERE name = 'netrava_bridge_secret'
   LIMIT 1;

  IF v_bridge_secret IS NULL THEN
    v_bridge_secret := NULLIF(TRIM(current_setting('app.settings.netrava_bridge_secret', true)), '');
  END IF;

  IF v_project_url IS NULL OR v_bridge_secret IS NULL THEN
    RAISE NOTICE '[netrava-sync] Skipping pg_net dispatch: Vault secrets netrava_project_url / netrava_bridge_secret not yet configured.';
    RETURN NULL;
  END IF;

  v_target_url := RTRIM(v_project_url, '/') || '/functions/v1/netrava-sync';

  SELECT net.http_post(
    url := v_target_url,
    body := COALESCE(p_payload, '{}'::jsonb),
    params := '{}'::jsonb,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'X-Bridge-Secret', v_bridge_secret
    ),
    timeout_milliseconds := 5000
  ) INTO v_request_id;

  RETURN v_request_id;
EXCEPTION
  WHEN OTHERS THEN
    -- Non-blocking guarantee: CRM webhook queuing must NEVER roll back customer or order writes.
    RAISE WARNING '[netrava-sync] Non-fatal dispatch error: %', SQLERRM;
    RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION private.dispatch_netrava_sync(JSONB) FROM PUBLIC, anon, authenticated;

-- ─── 6. DATABASE TRIGGERS: PROFILES (customer.created) & ORDERS ───────────────

CREATE OR REPLACE FUNCTION private.trg_profiles_netrava_sync()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = private, public, pg_catalog
AS $$
DECLARE
  v_new_phone TEXT := NULLIF(TRIM(COALESCE(NEW.phone, '')), '');
  v_old_phone TEXT := NULLIF(TRIM(COALESCE(OLD.phone, '')), '');
BEGIN
  IF v_new_phone IS NULL THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' OR (TG_OP = 'UPDATE' AND v_old_phone IS NULL) THEN
    PERFORM private.dispatch_netrava_sync(
      jsonb_build_object(
        'eventType', 'customer.created',
        'entityType', 'customer',
        'entityId', NEW.id::text,
        'customerId', NEW.id::text
      )
    );
  END IF;

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '[netrava-sync] Profile trigger warning: %', SQLERRM;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_netrava_sync ON public.profiles;
CREATE TRIGGER trg_profiles_netrava_sync
  AFTER INSERT OR UPDATE OF phone ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION private.trg_profiles_netrava_sync();

CREATE OR REPLACE FUNCTION private.trg_orders_netrava_sync()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = private, public, pg_catalog
AS $$
DECLARE
  v_event_type TEXT := NULL;
  v_new_status TEXT := LOWER(COALESCE(NEW.status::text, ''));
  v_old_status TEXT := LOWER(COALESCE(OLD.status::text, ''));
  v_new_pay TEXT := LOWER(COALESCE(NEW.payment_status::text, ''));
  v_old_pay TEXT := LOWER(COALESCE(OLD.payment_status::text, ''));
  v_new_track TEXT := NULLIF(TRIM(COALESCE(NEW.tracking_number, '')), '');
  v_old_track TEXT := NULLIF(TRIM(COALESCE(OLD.tracking_number, '')), '');
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF v_new_status IN ('delivered', 'completed') THEN
      v_event_type := 'order.delivered';
    ELSIF v_new_status IN ('shipped', 'dispatched', 'in_transit', 'out_for_delivery') THEN
      v_event_type := 'order.shipped';
    ELSIF v_new_status IN ('cancelled', 'refunded') OR v_new_pay = 'refunded' THEN
      v_event_type := 'order.cancelled';
    ELSIF v_new_status IN ('confirmed', 'processing') OR v_new_pay IN ('paid', 'partial') THEN
      v_event_type := 'order.created';
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF v_new_status IN ('delivered', 'completed')
       AND v_old_status NOT IN ('delivered', 'completed') THEN
      v_event_type := 'order.delivered';
    ELSIF (v_new_status IN ('cancelled', 'refunded') AND v_old_status NOT IN ('cancelled', 'refunded'))
       OR (v_new_pay = 'refunded' AND v_old_pay IS DISTINCT FROM 'refunded') THEN
      v_event_type := 'order.cancelled';
    ELSIF (
      v_new_status IN ('shipped', 'dispatched', 'in_transit', 'out_for_delivery')
      AND v_old_status NOT IN ('shipped', 'dispatched', 'in_transit', 'out_for_delivery')
    ) OR (
      v_new_status IN ('shipped', 'dispatched', 'in_transit', 'out_for_delivery')
      AND v_new_track IS NOT NULL
      AND v_new_track IS DISTINCT FROM v_old_track
    ) THEN
      v_event_type := 'order.shipped';
    ELSIF (
      v_new_status IN ('confirmed', 'processing')
      AND v_old_status IN ('pending', 'pending_verification')
    ) OR (
      v_new_pay IN ('paid', 'partial')
      AND v_old_pay NOT IN ('paid', 'partial')
      AND v_new_status NOT IN ('shipped', 'dispatched', 'in_transit', 'out_for_delivery', 'delivered', 'completed', 'cancelled', 'refunded', 'rto')
    ) THEN
      v_event_type := 'order.created';
    END IF;
  END IF;

  IF v_event_type IS NOT NULL THEN
    PERFORM private.dispatch_netrava_sync(
      jsonb_build_object(
        'eventType', v_event_type,
        'entityType', 'order',
        'entityId', NEW.id::text,
        'orderId', NEW.id::text,
        'trackingNumber', v_new_track
      )
    );
  END IF;

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '[netrava-sync] Order trigger warning: %', SQLERRM;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_orders_netrava_sync ON public.orders;
CREATE TRIGGER trg_orders_netrava_sync
  AFTER INSERT OR UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION private.trg_orders_netrava_sync();

-- ─── 7. PG_CRON SCHEDULED ABANDONED CART SWEEP (EVERY 5 MINUTES) ───────────────

DO $$
DECLARE
  v_job_id BIGINT;
BEGIN
  FOR v_job_id IN
    SELECT jobid FROM cron.job WHERE jobname = 'netrava-sweep-abandoned-carts'
  LOOP
    PERFORM cron.unschedule(v_job_id);
  END LOOP;

  PERFORM cron.schedule(
    'netrava-sweep-abandoned-carts',
    '*/5 * * * *',
    $cron$
    SELECT private.dispatch_netrava_sync(
      jsonb_build_object('mode', 'sweep_abandoned_carts')
    );
    $cron$
  );
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE '[netrava-sync] pg_cron scheduling skipped or deferred: %', SQLERRM;
END $$;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA private FROM PUBLIC, anon, authenticated;
