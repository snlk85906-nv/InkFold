-- Fix `operator does not exist: uuid = text` in public.validate_coupon_code
-- by casting v_prod_id, v_prod.category_id, and v_coupon.target_ids to TEXT / TEXT[].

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
       OR (v_coupon.applies_to = 'product' AND v_prod_id::TEXT = ANY(COALESCE(v_coupon.target_ids::TEXT[], ARRAY[]::TEXT[])))
       OR (v_coupon.applies_to = 'category' AND v_prod.category_id::TEXT = ANY(COALESCE(v_coupon.target_ids::TEXT[], ARRAY[]::TEXT[]))) THEN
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
