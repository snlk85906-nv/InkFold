-- ============================================================
-- get_order_tracking — Supabase RPC Function
-- Called by TrackOrderPage.tsx via supabase.rpc("get_order_tracking", ...)
--
-- Parameters:
--   p_order_number    TEXT  — e.g. "ORD-983719" (already uppercased by frontend)
--   p_phone_or_email  TEXT  — optional phone or email for extra validation
--
-- Returns: JSONB
--   On success: { "success": true, "order": { ...order fields, "order_items": [...] } }
--   On not found: { "success": false, "error": "No order found..." }
--
-- SECURITY DEFINER: runs as the function owner, bypasses RLS so both
-- authenticated and anonymous (guest) users can look up their orders.
-- ============================================================

CREATE OR REPLACE FUNCTION public.get_order_tracking(
  p_order_number   TEXT,
  p_phone_or_email TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order        RECORD;
  v_items        JSONB;
  v_order_json   JSONB;
  v_clean_number TEXT;
  v_clean_contact TEXT;
BEGIN
  -- Normalise inputs
  v_clean_number  := UPPER(TRIM(COALESCE(p_order_number, '')));
  v_clean_contact := LOWER(TRIM(COALESCE(p_phone_or_email, '')));

  IF v_clean_number = '' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Order ID is required.');
  END IF;

  -- Look up the order (exact order_number match)
  SELECT
    o.id,
    o.order_number,
    o.user_id,
    o.email,
    o.phone,
    o.status,
    o.payment_status,
    o.payment_method,
    o.subtotal,
    o.discount_amount,
    o.shipping_amount,
    o.tax_amount,
    o.total,
    o.currency,
    o.coupon_code,
    o.shipping_address,
    o.billing_address,
    o.tracking_number,
    o.tracking_url,
    o.carrier,
    o.notes,
    o.created_at,
    o.updated_at
  INTO v_order
  FROM public.orders o
  WHERE o.order_number = v_clean_number
  LIMIT 1;

  -- Order not found at all
  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'error',   'No order found matching the provided Order ID. Please check and try again.'
    );
  END IF;

  -- Optional contact validation: if a phone/email was supplied, verify it matches
  IF v_clean_contact <> '' THEN
    IF LOWER(v_order.email) <> v_clean_contact
       AND REGEXP_REPLACE(v_order.phone, '[^0-9]', '', 'g') <> REGEXP_REPLACE(v_clean_contact, '[^0-9]', '', 'g')
    THEN
      RETURN jsonb_build_object(
        'success', false,
        'error',   'No order found matching the provided Order ID and contact details. Please check and try again.'
      );
    END IF;
  END IF;

  -- Fetch order items
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'id',           oi.id,
      'order_id',     oi.order_id,
      'product_id',   oi.product_id,
      'variant_id',   oi.variant_id,
      'product_name', oi.product_name,
      'variant_name', oi.variant_name,
      'sku',          oi.sku,
      'quantity',     oi.quantity,
      'unit_price',   oi.unit_price,
      'total_price',  oi.total_price,
      'image_url',    oi.image_url
    )
    ORDER BY oi.created_at
  ), '[]'::jsonb)
  INTO v_items
  FROM public.order_items oi
  WHERE oi.order_id = v_order.id;

  -- Build the order JSON (safe — no sensitive payment details exposed to public)
  v_order_json := jsonb_build_object(
    'id',              v_order.id,
    'order_number',    v_order.order_number,
    'status',          v_order.status,
    'payment_status',  v_order.payment_status,
    'payment_method',  v_order.payment_method,
    'subtotal',        v_order.subtotal,
    'discount_amount', v_order.discount_amount,
    'shipping_amount', v_order.shipping_amount,
    'tax_amount',      v_order.tax_amount,
    'total',           v_order.total,
    'currency',        v_order.currency,
    'coupon_code',     v_order.coupon_code,
    'shipping_address',v_order.shipping_address,
    'tracking_number', v_order.tracking_number,
    'tracking_url',    v_order.tracking_url,
    'carrier',         v_order.carrier,
    'notes',           v_order.notes,
    'created_at',      v_order.created_at,
    'updated_at',      v_order.updated_at,
    'order_items',     v_items
  );

  RETURN jsonb_build_object('success', true, 'order', v_order_json);

EXCEPTION
  WHEN OTHERS THEN
    RETURN jsonb_build_object(
      'success', false,
      'error',   'Unable to retrieve order details. Please try again later.'
    );
END;
$$;

-- Grant execute to both anon (public tracking page) and authenticated users
GRANT EXECUTE ON FUNCTION public.get_order_tracking(TEXT, TEXT) TO anon;
GRANT EXECUTE ON FUNCTION public.get_order_tracking(TEXT, TEXT) TO authenticated;
