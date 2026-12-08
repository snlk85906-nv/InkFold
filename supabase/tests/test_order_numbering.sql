-- ============================================================================
-- NETRAVA — Custom Order Numbering Engine Verification Suite
-- Tests:
--   1. Default INK-FY-SEQ formatting (e.g. INK-2627-00001)
--   2. Prefix, Suffix, Separator, Casing & empty affix cleanup
--   3. Dynamic tokens ({YYYY}, {MM}, {DD}, {FY}, {RAND:4}, {CHANNEL}, {PAY})
--   4. Per-channel overrides (admin vs checkout)
--   5. Atomic counter increment & '#' normalization in get_order_tracking()
-- Run in Supabase SQL Editor or psql (wrapped in transaction rollback).
-- ============================================================================

BEGIN;

DO $$
DECLARE
  v_sample_default TEXT;
  v_sample_suffix TEXT;
  v_sample_empty_suffix TEXT;
  v_sample_hybrid TEXT;
  v_sample_admin TEXT;
  v_alloc_1 TEXT;
  v_alloc_2 TEXT;
  v_order_id UUID;
BEGIN
  -- 1. Test token formatter with prefix + FY + seq (no suffix)
  v_sample_empty_suffix := public.fn_format_order_number_tokens(
    '{PREFIX}{SEP}{FY}{SEP}{SEQ}{SEP}{SUFFIX}',
    'INK',
    '',
    '-',
    5,
    1,
    4,
    'alphanumeric',
    'uppercase',
    'checkout',
    'razorpay',
    '2026-12-08 10:00:00+05:30'::timestamptz
  );
  IF v_sample_empty_suffix <> 'INK-2627-00001' THEN
    RAISE EXCEPTION 'Expected INK-2627-00001, got %', v_sample_empty_suffix;
  END IF;

  -- 2. Test prefix + suffix + monthly token
  v_sample_suffix := public.fn_format_order_number_tokens(
    '{PREFIX}{SEP}{YYMM}{SEP}{SEQ}{SEP}{SUFFIX}',
    'INK',
    'IN',
    '-',
    4,
    42,
    4,
    'alphanumeric',
    'uppercase',
    'checkout',
    'cod',
    '2026-12-08 10:00:00+05:30'::timestamptz
  );
  IF v_sample_suffix <> 'INK-2612-0042-IN' THEN
    RAISE EXCEPTION 'Expected INK-2612-0042-IN, got %', v_sample_suffix;
  END IF;

  -- 3. Test hybrid random token length & channel/payment tags
  v_sample_hybrid := public.fn_format_order_number_tokens(
    '{PREFIX}{SEP}{CHANNEL}{SEP}{PAY}{SEP}{SEQ}{SEP}{RAND:4}',
    'INK',
    '',
    '-',
    5,
    7,
    4,
    'alphanumeric',
    'uppercase',
    'admin',
    'cod',
    '2026-12-08 10:00:00+05:30'::timestamptz
  );
  IF v_sample_hybrid !~ '^INK-ADM-COD-00007-[A-Z0-9]{4}$' THEN
    RAISE EXCEPTION 'Unexpected hybrid output: %', v_sample_hybrid;
  END IF;

  -- 4. Test sequential atomic allocation via trigger on orders
  v_alloc_1 := public.fn_allocate_order_number('checkout', 'razorpay', '2026-12-08 10:00:00+05:30'::timestamptz);
  v_alloc_2 := public.fn_allocate_order_number('checkout', 'razorpay', '2026-12-08 10:00:00+05:30'::timestamptz);
  IF v_alloc_1 = v_alloc_2 THEN
    RAISE EXCEPTION 'Duplicate allocated order numbers: % and %', v_alloc_1, v_alloc_2;
  END IF;

  -- 5. Test orders trigger auto-assignment when order_number is NULL
  INSERT INTO public.orders (
    order_number, email, phone, status, payment_status, payment_method, total, order_source
  ) VALUES (
    '', 'test-numbering@inkfold.in', '9876543210', 'confirmed', 'paid', 'razorpay', 799, 'checkout'
  )
  RETURNING id, order_number INTO v_order_id, v_sample_default;

  IF v_sample_default IS NULL OR v_sample_default = '' THEN
    RAISE EXCEPTION 'Trigger failed to populate order_number';
  END IF;

  -- 6. Test '#' stripping in check_order_number_available
  IF public.check_order_number_available('#' || v_sample_default, NULL) IS NOT FALSE THEN
    RAISE EXCEPTION 'Expected availability check to detect existing order number with #';
  END IF;

  RAISE NOTICE 'ALL CUSTOM ORDER NUMBERING TESTS PASSED! Sample allocated: %, Trigger: %', v_alloc_1, v_sample_default;
END $$;

ROLLBACK;
