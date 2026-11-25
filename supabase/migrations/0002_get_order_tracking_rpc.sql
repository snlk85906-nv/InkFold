-- Migration: 0002_get_order_tracking_rpc.sql
-- Public order tracking RPC function
-- SECURITY DEFINER bypasses RLS so any visitor (anon or authenticated)
-- can look up an order by order number, with optional contact verification.

CREATE OR REPLACE FUNCTION public.get_order_tracking(
  p_order_number    TEXT,
  p_phone_or_email  TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order  RECORD;
  v_items  JSONB;
  v_result JSONB;
BEGIN
  -- Find order by order_number (normalize to uppercase)
  SELECT * INTO v_order
  FROM public.orders
  WHERE order_number = UPPER(TRIM(p_order_number))
  LIMIT 1;

  -- Not found
  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'No order found with that Order ID. Please check and try again.'
    );
  END IF;

  -- Optional contact verification (phone or email)
  IF p_phone_or_email IS NOT NULL AND TRIM(p_phone_or_email) != '' THEN
    IF v_order.email NOT ILIKE TRIM(p_phone_or_email)
       AND (
         REGEXP_REPLACE(TRIM(p_phone_or_email), '[^0-9]', '', 'g') = ''
         OR (
           REGEXP_REPLACE(COALESCE(v_order.phone, ''), '[^0-9]', '', 'g') != REGEXP_REPLACE(TRIM(p_phone_or_email), '[^0-9]', '', 'g')
           AND (
             LENGTH(REGEXP_REPLACE(TRIM(p_phone_or_email), '[^0-9]', '', 'g')) < 10
             OR RIGHT(REGEXP_REPLACE(COALESCE(v_order.phone, ''), '[^0-9]', '', 'g'), 10) != RIGHT(REGEXP_REPLACE(TRIM(p_phone_or_email), '[^0-9]', '', 'g'), 10)
           )
         )
       ) THEN
      RETURN jsonb_build_object(
        'success', false,
        'error', 'Contact details do not match. Please check your phone number or email.'
      );
    END IF;
  END IF;

  -- Fetch order items
  SELECT jsonb_agg(
    jsonb_build_object(
      'id',           oi.id,
      'order_id',     oi.order_id,
      'product_name', oi.product_name,
      'variant_name', oi.variant_name,
      'sku',          oi.sku,
      'quantity',     oi.quantity,
      'unit_price',   oi.unit_price,
      'total_price',  oi.total_price,
      'image_url',    oi.image_url
    )
    ORDER BY oi.created_at
  ) INTO v_items
  FROM public.order_items oi
  WHERE oi.order_id = v_order.id;

  -- Return safe order data (no sensitive payment credentials exposed)
  v_result := jsonb_build_object(
    'success', true,
    'order', jsonb_build_object(
      'id',               v_order.id,
      'order_number',     v_order.order_number,
      'status',           v_order.status,
      'payment_method',   v_order.payment_method,
      'payment_status',   v_order.payment_status,
      'subtotal',         v_order.subtotal,
      'discount_amount',  v_order.discount_amount,
      'shipping_amount',  v_order.shipping_amount,
      'tax_amount',       v_order.tax_amount,
      'total',            v_order.total,
      'currency',         v_order.currency,
      'shipping_address', v_order.shipping_address,
      'tracking_number',  v_order.tracking_number,
      'tracking_url',     v_order.tracking_url,
      'carrier',          v_order.carrier,
      'phone',            v_order.phone,
      'created_at',       v_order.created_at,
      'updated_at',       v_order.updated_at,
      'order_items',      COALESCE(v_items, '[]'::jsonb)
    )
  );

  RETURN v_result;

EXCEPTION
  WHEN OTHERS THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Unable to retrieve order details. Please try again later.'
    );
END;
$$;

-- Grant execute to anon (unauthenticated visitors) and authenticated users
GRANT EXECUTE ON FUNCTION public.get_order_tracking(TEXT, TEXT) TO anon;
GRANT EXECUTE ON FUNCTION public.get_order_tracking(TEXT, TEXT) TO authenticated;
