-- ============================================================================
-- 20261207000001_create_abandoned_carts.sql
-- Purpose:
--   1. Create dedicated abandoned_carts table for uncompleted online checkouts
--   2. Add order_source column to orders ('checkout' | 'admin')
--   3. Provide SECURITY DEFINER RPCs for safe guest/user checkout session tracking
--      and atomic, idempotent promotion of paid abandoned carts into confirmed orders
--   4. Prevent premature GST invoice generation on pending orders
--   5. Migrate legacy unpaid Razorpay/online pending/cancelled rows from orders -> abandoned_carts
-- ============================================================================

-- ─── 1. Create abandoned_carts Table ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.abandoned_carts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_token TEXT NOT NULL UNIQUE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  customer_name TEXT,
  phone_verified BOOLEAN NOT NULL DEFAULT false,
  payment_method TEXT NOT NULL DEFAULT 'razorpay' CHECK (payment_method IN ('razorpay', 'stripe', 'cashfree', 'cod')),
  provider_order_id TEXT,
  status TEXT NOT NULL DEFAULT 'checkout_started' CHECK (
    status IN (
      'checkout_started',
      'payment_initiated',
      'payment_cancelled',
      'payment_failed',
      'recovered',
      'expired'
    )
  ),
  failure_reason TEXT,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  subtotal NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  discount_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  shipping_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  tax_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  total NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  currency TEXT NOT NULL DEFAULT 'INR',
  coupon_code TEXT,
  shipping_address JSONB NOT NULL DEFAULT '{}'::jsonb,
  billing_address JSONB,
  notes TEXT,
  recovered_order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  recovery_email_sent_at TIMESTAMPTZ,
  recovery_whatsapp_sent_at TIMESTAMPTZ,
  recovery_attempts INT NOT NULL DEFAULT 0,
  abandoned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_abandoned_carts_status ON public.abandoned_carts(status);
CREATE INDEX IF NOT EXISTS idx_abandoned_carts_created_at ON public.abandoned_carts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_abandoned_carts_abandoned_at ON public.abandoned_carts(abandoned_at DESC);
CREATE INDEX IF NOT EXISTS idx_abandoned_carts_phone ON public.abandoned_carts(phone);
CREATE INDEX IF NOT EXISTS idx_abandoned_carts_email ON public.abandoned_carts(email);
CREATE INDEX IF NOT EXISTS idx_abandoned_carts_provider_order ON public.abandoned_carts(provider_order_id);
CREATE INDEX IF NOT EXISTS idx_abandoned_carts_user_id ON public.abandoned_carts(user_id);

CREATE OR REPLACE FUNCTION public.set_abandoned_carts_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_abandoned_carts_updated_at ON public.abandoned_carts;
CREATE TRIGGER set_abandoned_carts_updated_at
  BEFORE UPDATE ON public.abandoned_carts
  FOR EACH ROW
  EXECUTE FUNCTION public.set_abandoned_carts_timestamp();

-- ─── 2. Add order_source to orders ───────────────────────────────────────────
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS order_source TEXT NOT NULL DEFAULT 'checkout';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'orders_order_source_check'
  ) THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT orders_order_source_check CHECK (order_source IN ('checkout', 'admin'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_orders_order_source ON public.orders(order_source);

-- ─── 3. RLS Policies for abandoned_carts ─────────────────────────────────────
CREATE OR REPLACE FUNCTION public.fn_is_abandoned_cart_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF (current_setting('request.jwt.claim.role', true) = 'service_role' OR auth.role() = 'service_role') THEN
    RETURN true;
  END IF;

  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role::TEXT IN ('admin', 'super_admin', 'manager')
  );
END;
$$;

ALTER TABLE public.abandoned_carts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage abandoned_carts" ON public.abandoned_carts;
DROP POLICY IF EXISTS "Users view own abandoned_carts" ON public.abandoned_carts;

CREATE POLICY "Users view own abandoned_carts"
  ON public.abandoned_carts FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.fn_is_abandoned_cart_admin());

CREATE POLICY "Admins manage abandoned_carts"
  ON public.abandoned_carts FOR ALL
  TO authenticated
  USING (public.fn_is_abandoned_cart_admin())
  WITH CHECK (public.fn_is_abandoned_cart_admin());

GRANT SELECT, INSERT, UPDATE, DELETE ON public.abandoned_carts TO authenticated, service_role;

-- ─── 4. Storefront RPC: Upsert Abandoned Cart Session ────────────────────────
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
  v_safe_status TEXT;
  v_safe_method TEXT;
BEGIN
  IF p_session_token IS NULL OR trim(p_session_token) = '' THEN
    RAISE EXCEPTION 'session_token is required';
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
    session_token,
    user_id,
    email,
    phone,
    customer_name,
    phone_verified,
    payment_method,
    status,
    failure_reason,
    items,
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
    abandoned_at
  )
  VALUES (
    trim(p_session_token),
    COALESCE(auth.uid(), p_user_id),
    COALESCE(NULLIF(trim(p_email), ''), 'guest@checkout.in'),
    COALESCE(trim(p_phone), ''),
    p_customer_name,
    COALESCE(p_phone_verified, false),
    v_safe_method,
    v_safe_status,
    NULL,
    COALESCE(p_items, '[]'::jsonb),
    COALESCE(p_subtotal, 0),
    COALESCE(p_discount_amount, 0),
    COALESCE(p_shipping_amount, 0),
    COALESCE(p_tax_amount, 0),
    COALESCE(p_total, 0),
    COALESCE(NULLIF(trim(p_currency), ''), 'INR'),
    p_coupon_code,
    COALESCE(p_shipping_address, '{}'::jsonb),
    COALESCE(p_billing_address, p_shipping_address, '{}'::jsonb),
    p_notes,
    NOW()
  )
  ON CONFLICT (session_token) DO UPDATE SET
    user_id = COALESCE(EXCLUDED.user_id, abandoned_carts.user_id),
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

-- ─── 5. Storefront RPC: Update Abandoned Cart Outcome ────────────────────────
CREATE OR REPLACE FUNCTION public.mark_abandoned_cart_status(
  p_session_token TEXT,
  p_status TEXT,
  p_provider_order_id TEXT DEFAULT NULL,
  p_failure_reason TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_session_token IS NULL OR trim(p_session_token) = '' THEN
    RETURN false;
  END IF;

  IF p_status NOT IN ('checkout_started', 'payment_initiated', 'payment_cancelled', 'payment_failed', 'expired') THEN
    RETURN false;
  END IF;

  UPDATE public.abandoned_carts
  SET
    status = p_status,
    provider_order_id = COALESCE(p_provider_order_id, provider_order_id),
    failure_reason = COALESCE(p_failure_reason, failure_reason),
    abandoned_at = NOW(),
    updated_at = NOW()
  WHERE session_token = trim(p_session_token)
    AND status <> 'recovered';

  RETURN FOUND;
END;
$$;

-- ─── 6. Storefront RPC: Mark Abandoned Cart Recovered (e.g., Switched to COD) ─
CREATE OR REPLACE FUNCTION public.mark_abandoned_cart_recovered(
  p_session_token TEXT,
  p_order_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_session_token IS NULL OR trim(p_session_token) = '' OR p_order_id IS NULL THEN
    RETURN false;
  END IF;

  UPDATE public.abandoned_carts
  SET
    status = 'recovered',
    recovered_order_id = p_order_id,
    updated_at = NOW()
  WHERE session_token = trim(p_session_token);

  RETURN FOUND;
END;
$$;

-- ─── 7. Atomic Promotion RPC: Abandoned Cart -> Paid Confirmed Order ─────────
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

  -- Generate order number cleanly whether or not order_number_seq exists
  IF to_regclass('public.order_number_seq') IS NOT NULL THEN
    v_new_order_number := 'ORD-' || LPAD(nextval('public.order_number_seq')::TEXT, 5, '0');
  ELSE
    v_new_order_number := 'ORD-' || LPAD((FLOOR(100000 + RANDOM() * 899999))::TEXT, 6, '0');
  END IF;

  -- Insert order initially as pending so order_items exist before confirmed/paid triggers run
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

  -- Align payment_method safely for both TEXT and ENUM columns
  IF v_cart.payment_method = 'stripe' THEN
    UPDATE public.orders SET payment_method = 'stripe' WHERE id = v_new_order_id;
  ELSIF v_cart.payment_method = 'cashfree' THEN
    UPDATE public.orders SET payment_method = 'cashfree' WHERE id = v_new_order_id;
  ELSIF v_cart.payment_method = 'cod' THEN
    UPDATE public.orders SET payment_method = 'cod' WHERE id = v_new_order_id;
  END IF;

  -- Insert order line items from JSON snapshot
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
      order_id,
      product_id,
      variant_id,
      product_name,
      variant_name,
      sku,
      quantity,
      unit_price,
      total_price,
      image_url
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

  -- Promote order to confirmed + paid (triggers stock decrement & GST invoice generation with items present)
  UPDATE public.orders
  SET
    status = 'confirmed',
    payment_status = 'paid',
    payment_id = COALESCE(p_payment_id, payment_id),
    updated_at = NOW()
  WHERE id = v_new_order_id;

  -- Mark abandoned cart recovered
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

GRANT EXECUTE ON FUNCTION public.upsert_abandoned_cart TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.mark_abandoned_cart_status TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.mark_abandoned_cart_recovered TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.promote_abandoned_cart_to_order TO anon, authenticated, service_role;

-- ─── 8. Harden GST Trigger Against Unpaid Pending Orders ─────────────────────
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'fn_generate_gst_invoice') THEN
    CREATE OR REPLACE FUNCTION public.trg_fn_orders_gst_invoice()
    RETURNS TRIGGER AS $fn$
    DECLARE
        v_enabled boolean;
        v_trigger_mode text;
    BEGIN
        SELECT enabled, invoice_trigger INTO v_enabled, v_trigger_mode
        FROM public.gst_settings
        LIMIT 1;

        IF v_enabled IS NOT TRUE THEN
            RETURN NEW;
        END IF;

        IF TG_OP = 'INSERT' THEN
            IF v_trigger_mode = 'on_order_confirm' AND NEW.status::TEXT IN ('confirmed', 'processing', 'shipped', 'delivered') THEN
                PERFORM public.fn_generate_gst_invoice(NEW.id);
            ELSIF v_trigger_mode = 'on_payment_success' AND NEW.payment_status::TEXT = 'paid' THEN
                PERFORM public.fn_generate_gst_invoice(NEW.id);
            END IF;
        ELSIF TG_OP = 'UPDATE' THEN
            IF v_trigger_mode = 'on_payment_success' THEN
                IF NEW.payment_status::TEXT = 'paid' AND (OLD.payment_status::TEXT IS DISTINCT FROM 'paid') AND NEW.gst_invoice_id IS NULL THEN
                    PERFORM public.fn_generate_gst_invoice(NEW.id);
                END IF;
            ELSIF v_trigger_mode = 'on_order_confirm' THEN
                IF (NEW.status::TEXT = 'confirmed' AND (OLD.status::TEXT IS DISTINCT FROM 'confirmed')) AND NEW.gst_invoice_id IS NULL THEN
                    PERFORM public.fn_generate_gst_invoice(NEW.id);
                END IF;
            END IF;
        END IF;

        RETURN NEW;
    END;
    $fn$ LANGUAGE plpgsql SECURITY DEFINER;
  END IF;
END $$;

-- ─── 9. Backfill Legacy Unpaid Online Attempts from orders -> abandoned_carts ─
DO $$
DECLARE
  v_rec RECORD;
  v_items JSONB;
BEGIN
  FOR v_rec IN
    SELECT o.*
    FROM public.orders o
    WHERE o.payment_method::TEXT IN ('razorpay', 'stripe', 'cashfree')
      AND o.payment_status::TEXT IN ('pending', 'failed')
      AND o.status::TEXT IN ('pending', 'cancelled')
      AND o.payment_id IS NULL
      AND o.gst_invoice_id IS NULL
      AND o.order_source = 'checkout'
      AND NOT EXISTS (SELECT 1 FROM public.gst_invoices gi WHERE gi.order_id = o.id)
      AND NOT EXISTS (SELECT 1 FROM public.gst_credit_notes gcn WHERE gcn.order_id = o.id)
      AND NOT EXISTS (SELECT 1 FROM public.gst_exceptions ge WHERE ge.order_id = o.id)
  LOOP
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'product_id', oi.product_id,
          'variant_id', oi.variant_id,
          'product_name', oi.product_name,
          'variant_name', oi.variant_name,
          'sku', oi.sku,
          'quantity', oi.quantity,
          'unit_price', oi.unit_price,
          'total_price', oi.total_price,
          'image_url', oi.image_url
        )
      ),
      '[]'::jsonb
    ) INTO v_items
    FROM public.order_items oi
    WHERE oi.order_id = v_rec.id;

    INSERT INTO public.abandoned_carts (
      session_token,
      user_id,
      email,
      phone,
      customer_name,
      phone_verified,
      payment_method,
      status,
      items,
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
      abandoned_at,
      created_at,
      updated_at
    ) VALUES (
      'legacy_' || v_rec.id::text,
      v_rec.user_id,
      v_rec.email,
      v_rec.phone,
      COALESCE(v_rec.shipping_address->>'full_name', NULL),
      true,
      v_rec.payment_method::TEXT,
      CASE WHEN v_rec.payment_status::TEXT = 'failed' THEN 'payment_failed' ELSE 'payment_cancelled' END,
      v_items,
      v_rec.subtotal,
      v_rec.discount_amount,
      v_rec.shipping_amount,
      v_rec.tax_amount,
      v_rec.total,
      v_rec.currency,
      v_rec.coupon_code,
      v_rec.shipping_address,
      v_rec.billing_address,
      v_rec.notes,
      v_rec.updated_at,
      v_rec.created_at,
      v_rec.updated_at
    )
    ON CONFLICT (session_token) DO NOTHING;

    DELETE FROM public.orders WHERE id = v_rec.id;
  END LOOP;
END $$;
