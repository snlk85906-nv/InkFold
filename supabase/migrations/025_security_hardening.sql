-- 025_security_hardening.sql
-- Production-grade security hardening:
-- 1. Prevent self-role escalation on profiles
-- 2. Restrict store_settings public read to non-sensitive keys
-- 3. Lock down reviews insert policy against rating & verification tampering
-- 4. Create secure order tracking RPC function (get_order_tracking)

-- ─── 1. PREVENT SELF-ROLE ESCALATION ON PROFILES ─────────────────────────────
CREATE OR REPLACE FUNCTION public.prevent_self_role_escalation()
RETURNS TRIGGER AS $$
BEGIN
  -- If role is being changed
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    -- Only admin or manager can modify any user's role
    IF NOT public.is_admin_or_manager() THEN
      RAISE EXCEPTION 'Access Denied: Only administrators can modify user roles.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_prevent_self_role_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_self_role_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_self_role_escalation();

-- ─── 2. RESTRICT STORE_SETTINGS PUBLIC READ ACCESS ───────────────────────────
-- Drop overly permissive "viewable by everyone" policy
DROP POLICY IF EXISTS "Store settings are viewable by everyone" ON public.store_settings;

-- Public can only view non-sensitive public display configuration keys
-- Critical keys such as 'integrations' (containing Razorpay, Stripe, Shopify, Shiprocket, Resend secrets)
-- are strictly restricted to admin or manager roles.
CREATE POLICY "Public can view non-sensitive store settings"
  ON public.store_settings FOR SELECT
  USING (
    key IN (
      'store_info',
      'homepage_config',
      'shipping_rates',
      'tax_settings',
      'cro_settings',
      'seo_defaults',
      'checkout_settings',
      'social_links'
    )
    OR public.is_admin_or_manager()
  );

-- Ensure admin write policy remains active
DROP POLICY IF EXISTS "Admins manage store settings" ON public.store_settings;
CREATE POLICY "Admins manage store settings"
  ON public.store_settings FOR ALL
  USING (public.is_admin_or_manager());

-- ─── 3. LOCK DOWN REVIEWS INSERT POLICY ──────────────────────────────────────
-- Prevent arbitrary users from injecting pre-approved or verified reviews
DROP POLICY IF EXISTS "Users insert own reviews" ON public.reviews;

CREATE POLICY "Users insert own reviews"
  ON public.reviews FOR INSERT
  WITH CHECK (
    (user_id = auth.uid() OR user_id IS NULL)
    AND is_approved = false
    AND is_verified = false
  );

-- ─── 4. SECURE ORDER TRACKING RPC (get_order_tracking) ───────────────────────
-- Allows customers and guests to securely check shipment & order status
-- without exposing full addresses, payment references, or entire order records to the public.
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
  v_clean_order_number := UPPER(TRIM(p_order_number));
  v_clean_contact := LOWER(TRIM(COALESCE(p_phone_or_email, '')));

  IF v_clean_order_number IS NULL OR v_clean_order_number = '' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Order number is required.');
  END IF;

  -- Locate order by order_number
  SELECT * INTO v_order
  FROM public.orders
  WHERE UPPER(order_number) = v_clean_order_number;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Order not found.');
  END IF;

  -- Check Authorization:
  -- 1. Admin/manager can track any order
  IF public.is_admin_or_manager() THEN
    v_is_authorized := TRUE;
  -- 2. Authenticated user owns the order
  ELSIF auth.uid() IS NOT NULL AND v_order.user_id = auth.uid() THEN
    v_is_authorized := TRUE;
  -- 3. Provided contact matches phone or email on order
  ELSIF v_clean_contact <> '' THEN
    IF v_clean_contact LIKE '%@%' THEN
      IF LOWER(COALESCE(v_order.email, '')) = v_clean_contact THEN
        v_is_authorized := TRUE;
      END IF;
    ELSE
      -- Match last 10 digits of phone
      IF RIGHT(REGEXP_REPLACE(COALESCE(v_order.phone, ''), '\D', '', 'g'), 10) = RIGHT(REGEXP_REPLACE(v_clean_contact, '\D', '', 'g'), 10) THEN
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

  -- Fetch order items (sanitized)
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

  -- Return sanitized tracking summary (redacted address, no payment secrets)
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
      'city', v_order.shipping_address->>'city',
      'state', v_order.shipping_address->>'state',
      'pin_code', v_order.shipping_address->>'pin_code',
      'order_items', COALESCE(v_items, '[]'::jsonb)
    )
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Grant execution permissions
GRANT EXECUTE ON FUNCTION public.get_order_tracking(TEXT, TEXT) TO anon, authenticated, service_role;
