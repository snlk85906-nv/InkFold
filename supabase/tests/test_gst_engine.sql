-- ============================================================================
-- NETRAVA — GST Invoice Engine Verification Test Suite
-- Tests all 5 Acceptance Criteria from Prompt 3 & GST-PRD.md Section 10
-- Run directly in Supabase SQL Editor or via psql
-- ============================================================================

DO $$
DECLARE
    v_test_prod_id uuid;
    v_order_intra_id uuid;
    v_order_inter_id uuid;
    v_order_dupe_id uuid;
    v_order_missing_gstin_id uuid;
    v_order_conc_id uuid;

    v_inv_intra_id uuid;
    v_inv_intra RECORD;
    v_inv_inter_id uuid;
    v_inv_inter RECORD;
    v_inv_dupe_id1 uuid;
    v_inv_dupe_id2 uuid;

    v_original_gstin text;
    v_exc_count int;
    v_invoice_numbers text[];
    v_inv_num text;
    v_last_seq int := -1;
    v_curr_seq int;
    i int;
    v_seq_parts text[];
BEGIN
    RAISE NOTICE '============================================================';
    RAISE NOTICE 'STARTING GST AUTOMATED INVOICE ENGINE TEST SUITE';
    RAISE NOTICE '============================================================';

    -- ── 0. SETUP: Ensure GST Settings are configured & enabled ──
    SELECT gstin INTO v_original_gstin FROM public.gst_settings LIMIT 1;

    UPDATE public.gst_settings
    SET
        enabled = true,
        gstin = '27AAAAA0000A1Z5',
        legal_name = 'NETRAVA Healthcare Technologies Pvt. Ltd.',
        state_code = '27',
        state_name = 'Maharashtra',
        tax_model = 'inclusive',
        default_gst_rate = 18.00,
        invoice_prefix = 'INV',
        shipping_taxable = true,
        shipping_gst_rate = 18.00,
        rounding_mode = 'round'
    WHERE id IS NOT NULL;

    -- Ensure a test product exists
    SELECT id INTO v_test_prod_id FROM public.products LIMIT 1;
    IF v_test_prod_id IS NULL THEN
        INSERT INTO public.products (
            id, name, slug, base_price, is_taxable, tax_rate, hsn_code, gst_rate, cess_rate, stock_quantity, description
        ) VALUES (
            gen_random_uuid(),
            'Test Traction Collar',
            'test-traction-collar',
            1499.00,
            true,
            18.00,
            '90211000',
            18.00,
            0,
            100,
            'Test product'
        ) RETURNING id INTO v_test_prod_id;
    ELSE
        UPDATE public.products
        SET hsn_code = '90211000', gst_rate = 18.00, cess_rate = 0
        WHERE id = v_test_prod_id;
    END IF;

    -- ─────────────────────────────────────────────────────────────
    -- TEST 1: Intra-state Order produces CGST = SGST and IGST = 0
    -- ─────────────────────────────────────────────────────────────
    RAISE NOTICE 'Running Test 1: Intra-state Order Tax Splitting...';
    v_order_intra_id := gen_random_uuid();

    INSERT INTO public.orders (
        id, order_number, email, phone, status, payment_status, payment_method,
        subtotal, discount_amount, shipping_amount, tax_amount, total, currency,
        shipping_address
    ) VALUES (
        v_order_intra_id,
        'TEST-INTRA-001',
        'customer.intra@example.com',
        '9876543210',
        'confirmed',
        'paid',
        'cod',
        1499.00,
        0,
        0,
        228.66,
        1499.00,
        'INR',
        jsonb_build_object(
            'full_name', 'Rohan Deshmukh',
            'address_line_1', 'FC Road',
            'city', 'Pune',
            'state', 'Maharashtra',
            'pin_code', '411004'
        )
    );

    INSERT INTO public.order_items (
        order_id, product_id, product_name, sku, quantity, unit_price, total_price
    ) VALUES (
        v_order_intra_id, v_test_prod_id, 'Test Traction Collar', 'CP-TEST-01', 1, 1499.00, 1499.00
    );

    -- Invoke invoice generation
    v_inv_intra_id := public.fn_generate_gst_invoice(v_order_intra_id);

    SELECT * INTO v_inv_intra FROM public.gst_invoices WHERE id = v_inv_intra_id;

    ASSERT v_inv_intra.supply_type = 'intra', 'Test 1 Failed: supply_type must be intra';
    ASSERT v_inv_intra.cgst_amount > 0, 'Test 1 Failed: cgst_amount must be > 0';
    ASSERT v_inv_intra.sgst_amount > 0, 'Test 1 Failed: sgst_amount must be > 0';
    ASSERT v_inv_intra.cgst_amount = v_inv_intra.sgst_amount, 'Test 1 Failed: CGST and SGST must be identical';
    ASSERT v_inv_intra.igst_amount = 0, 'Test 1 Failed: IGST must be 0 for intra-state';
    ASSERT v_inv_intra.invoice_total = 1499.00, 'Test 1 Failed: Invoice total must equal 1499.00';
    RAISE NOTICE '  ✓ Test 1 PASSED: Intra-state split CGST (₹%) = SGST (₹%), IGST = 0', v_inv_intra.cgst_amount, v_inv_intra.sgst_amount;

    -- ─────────────────────────────────────────────────────────────
    -- TEST 2: Inter-state Order produces IGST only (CGST = 0, SGST = 0)
    -- ─────────────────────────────────────────────────────────────
    RAISE NOTICE 'Running Test 2: Inter-state Order Tax Calculation...';
    v_order_inter_id := gen_random_uuid();

    INSERT INTO public.orders (
        id, order_number, email, phone, status, payment_status, payment_method,
        subtotal, discount_amount, shipping_amount, tax_amount, total, currency,
        shipping_address
    ) VALUES (
        v_order_inter_id,
        'TEST-INTER-002',
        'customer.inter@example.com',
        '9876543211',
        'confirmed',
        'paid',
        'razorpay',
        1499.00,
        0,
        0,
        228.66,
        1499.00,
        'INR',
        jsonb_build_object(
            'full_name', 'Karthik Rao',
            'address_line_1', 'Indiranagar',
            'city', 'Bengaluru',
            'state', 'Karnataka',
            'pin_code', '560038'
        )
    );

    INSERT INTO public.order_items (
        order_id, product_id, product_name, sku, quantity, unit_price, total_price
    ) VALUES (
        v_order_inter_id, v_test_prod_id, 'Test Traction Collar', 'CP-TEST-01', 1, 1499.00, 1499.00
    );

    v_inv_inter_id := public.fn_generate_gst_invoice(v_order_inter_id);

    SELECT * INTO v_inv_inter FROM public.gst_invoices WHERE id = v_inv_inter_id;

    ASSERT v_inv_inter.supply_type = 'inter', 'Test 2 Failed: supply_type must be inter';
    ASSERT v_inv_inter.cgst_amount = 0, 'Test 2 Failed: CGST must be 0 for inter-state';
    ASSERT v_inv_inter.sgst_amount = 0, 'Test 2 Failed: SGST must be 0 for inter-state';
    ASSERT v_inv_inter.igst_amount > 0, 'Test 2 Failed: IGST must be > 0 for inter-state';
    ASSERT v_inv_inter.total_tax = v_inv_inter.igst_amount, 'Test 2 Failed: Total tax must equal IGST';
    RAISE NOTICE '  ✓ Test 2 PASSED: Inter-state levy IGST only (₹%), CGST = 0, SGST = 0', v_inv_inter.igst_amount;

    -- ─────────────────────────────────────────────────────────────
    -- TEST 3: Idempotency (Re-running trigger is a no-op)
    -- ─────────────────────────────────────────────────────────────
    RAISE NOTICE 'Running Test 3: Idempotency Verification...';
    v_order_dupe_id := gen_random_uuid();

    INSERT INTO public.orders (
        id, order_number, email, phone, status, payment_status, payment_method,
        subtotal, discount_amount, shipping_amount, tax_amount, total, currency,
        shipping_address
    ) VALUES (
        v_order_dupe_id, 'TEST-DUPE-003', 'test@example.com', '9876543212',
        'confirmed', 'paid', 'cod', 1499.00, 0, 0, 228.66, 1499.00, 'INR',
        jsonb_build_object('full_name', 'Anil Verma', 'state', 'Delhi', 'pin_code', '110001')
    );
    INSERT INTO public.order_items (order_id, product_id, product_name, sku, quantity, unit_price, total_price)
    VALUES (v_order_dupe_id, v_test_prod_id, 'Test Traction Collar', 'CP-TEST-01', 1, 1499.00, 1499.00);

    v_inv_dupe_id1 := public.fn_generate_gst_invoice(v_order_dupe_id);
    -- Second invocation on the same order:
    v_inv_dupe_id2 := public.fn_generate_gst_invoice(v_order_dupe_id);

    ASSERT v_inv_dupe_id1 = v_inv_dupe_id2, 'Test 3 Failed: Idempotency violated, returned different IDs';
    SELECT count(*) INTO i FROM public.gst_invoices WHERE order_id = v_order_dupe_id;
    ASSERT i = 1, 'Test 3 Failed: Multiple invoices created for one order';
    RAISE NOTICE '  ✓ Test 3 PASSED: Idempotent execution (1 invoice created, second call returned same ID)';

    -- ─────────────────────────────────────────────────────────────
    -- TEST 4: 20 Sequential Orders Verification (Strictly Gap-Free & No Duplicates)
    -- ─────────────────────────────────────────────────────────────
    RAISE NOTICE 'Running Test 4: 20 Sequential Orders Consecutive Numbering...';
    v_invoice_numbers := ARRAY[]::text[];

    FOR i IN 1..20 LOOP
        v_order_conc_id := gen_random_uuid();
        INSERT INTO public.orders (
            id, order_number, email, phone, status, payment_status, payment_method,
            subtotal, discount_amount, shipping_amount, tax_amount, total, currency,
            shipping_address
        ) VALUES (
            v_order_conc_id, 'TEST-CONC-' || i, 'test' || i || '@example.com', '9876543200',
            'confirmed', 'paid', 'cod', 999.00, 0, 0, 152.39, 999.00, 'INR',
            jsonb_build_object('full_name', 'Customer ' || i, 'state', 'Maharashtra', 'pin_code', '400001')
        );
        INSERT INTO public.order_items (order_id, product_id, product_name, sku, quantity, unit_price, total_price)
        VALUES (v_order_conc_id, v_test_prod_id, 'Test Traction Collar', 'CP-TEST-01', 1, 999.00, 999.00);

        v_inv_num := (SELECT invoice_number FROM public.gst_invoices WHERE id = public.fn_generate_gst_invoice(v_order_conc_id));
        v_invoice_numbers := array_append(v_invoice_numbers, v_inv_num);

        -- Extract counter integer
        v_seq_parts := string_to_array(v_inv_num, '/');
        v_curr_seq := v_seq_parts[3]::int;

        IF v_last_seq != -1 THEN
            ASSERT v_curr_seq = v_last_seq + 1, 'Test 4 Failed: Gap or duplicate detected between ' || v_last_seq || ' and ' || v_curr_seq;
        END IF;
        v_last_seq := v_curr_seq;
    END LOOP;

    RAISE NOTICE '  ✓ Test 4 PASSED: 20 sequential orders produced strictly sequential numbers: % ... %',
        v_invoice_numbers[1], v_invoice_numbers[20];

    -- ─────────────────────────────────────────────────────────────
    -- TEST 5: Missing GSTIN writes to gst_exceptions WITHOUT failing order
    -- ─────────────────────────────────────────────────────────────
    RAISE NOTICE 'Running Test 5: Error Isolation & Exceptions Queue...';

    -- Temporarily invalidate store GSTIN
    UPDATE public.gst_settings SET gstin = '' WHERE id IS NOT NULL;

    v_order_missing_gstin_id := gen_random_uuid();

    -- This INSERT simulates customer order placement
    INSERT INTO public.orders (
        id, order_number, email, phone, status, payment_status, payment_method,
        subtotal, discount_amount, shipping_amount, tax_amount, total, currency,
        shipping_address
    ) VALUES (
        v_order_missing_gstin_id, 'TEST-FAIL-005', 'test@fail.com', '9876543299',
        'confirmed', 'paid', 'cod', 1499.00, 0, 0, 228.66, 1499.00, 'INR',
        jsonb_build_object('full_name', 'Fail Test', 'state', 'Maharashtra', 'pin_code', '400001')
    );
    INSERT INTO public.order_items (order_id, product_id, product_name, sku, quantity, unit_price, total_price)
    VALUES (v_order_missing_gstin_id, v_test_prod_id, 'Test Traction Collar', 'CP-TEST-01', 1, 1499.00, 1499.00);

    -- Invoke invoice generation with missing GSTIN
    PERFORM public.fn_generate_gst_invoice(v_order_missing_gstin_id);

    SELECT count(*) INTO v_exc_count
    FROM public.gst_exceptions
    WHERE order_id = v_order_missing_gstin_id AND reason_code = 'missing_gstin';

    ASSERT v_exc_count >= 1, 'Test 5 Failed: gst_exceptions row not created for missing GSTIN';

    -- Restore store GSTIN
    UPDATE public.gst_settings SET gstin = COALESCE(v_original_gstin, '27AAAAA0000A1Z5') WHERE id IS NOT NULL;

    RAISE NOTICE '  ✓ Test 5 PASSED: Missing GSTIN captured in gst_exceptions without aborting transaction.';

    -- ── CLEANUP TEST DATA ──
    DELETE FROM public.gst_exceptions WHERE order_id IN (v_order_intra_id, v_order_inter_id, v_order_dupe_id, v_order_missing_gstin_id);
    DELETE FROM public.gst_invoice_items WHERE invoice_id IN (SELECT id FROM public.gst_invoices WHERE order_id IN (v_order_intra_id, v_order_inter_id, v_order_dupe_id));
    DELETE FROM public.gst_invoices WHERE order_id IN (v_order_intra_id, v_order_inter_id, v_order_dupe_id);
    DELETE FROM public.order_items WHERE order_id IN (v_order_intra_id, v_order_inter_id, v_order_dupe_id, v_order_missing_gstin_id);
    DELETE FROM public.orders WHERE id IN (v_order_intra_id, v_order_inter_id, v_order_dupe_id, v_order_missing_gstin_id);

    RAISE NOTICE '============================================================';
    RAISE NOTICE 'ALL 5 GST INVOICE ENGINE VERIFICATION TESTS PASSED!';
    RAISE NOTICE '============================================================';
END $$;
