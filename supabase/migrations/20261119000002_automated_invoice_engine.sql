-- ============================================================================
-- NETRAVA — GST & Records Module Invoice Engine Migration
-- Phase P3: Automated Invoice Engine, Numbering, & Database Trigger
-- Reference: GST-PRD.md Section 4 (F2), Section 5 (Normative Formulas), Section 7
-- ============================================================================

-- ============================================================================
-- 1. HELPER FUNCTION: Resolve GST State Code from text (Name, Code, or Alias)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.fn_resolve_gst_state_code(p_state text)
RETURNS text AS $$
DECLARE
    v_clean text;
    v_padded text;
BEGIN
    IF p_state IS NULL OR trim(p_state) = '' THEN
        RETURN NULL;
    END IF;

    v_clean := lower(trim(regexp_replace(p_state, '[^a-zA-Z0-9& ]', '', 'g')));

    -- 1. If input is already 1 or 2 digits
    IF v_clean ~ '^[0-9]{1,2}$' THEN
        v_padded := lpad(v_clean, 2, '0');
        IF v_padded IN ('01','02','03','04','05','06','07','08','09','10','11','12','13','14','15','16','17','18','19','20','21','22','23','24','26','27','29','30','31','32','33','34','35','36','37','38','97','99') THEN
            RETURN v_padded;
        END IF;
    END IF;

    -- 2. State names and aliases lookup
    RETURN CASE
        WHEN v_clean IN ('jammu and kashmir', 'jammu & kashmir', 'jk', 'j&k') THEN '01'
        WHEN v_clean IN ('himachal pradesh', 'himachal', 'hp') THEN '02'
        WHEN v_clean IN ('punjab', 'pb') THEN '03'
        WHEN v_clean IN ('chandigarh', 'ch') THEN '04'
        WHEN v_clean IN ('uttarakhand', 'uttaranchal', 'uk') THEN '05'
        WHEN v_clean IN ('haryana', 'hr') THEN '06'
        WHEN v_clean IN ('delhi', 'new delhi', 'nct of delhi', 'dl') THEN '07'
        WHEN v_clean IN ('rajasthan', 'rj') THEN '08'
        WHEN v_clean IN ('uttar pradesh', 'up') THEN '09'
        WHEN v_clean IN ('bihar', 'br') THEN '10'
        WHEN v_clean IN ('sikkim', 'sk') THEN '11'
        WHEN v_clean IN ('arunachal pradesh', 'arunachal', 'ar') THEN '12'
        WHEN v_clean IN ('nagaland', 'nl') THEN '13'
        WHEN v_clean IN ('manipur', 'mn') THEN '14'
        WHEN v_clean IN ('mizoram', 'mz') THEN '15'
        WHEN v_clean IN ('tripura', 'tr') THEN '16'
        WHEN v_clean IN ('meghalaya', 'ml') THEN '17'
        WHEN v_clean IN ('assam', 'as') THEN '18'
        WHEN v_clean IN ('west bengal', 'bengal', 'wb') THEN '19'
        WHEN v_clean IN ('jharkhand', 'jh') THEN '20'
        WHEN v_clean IN ('odisha', 'orissa', 'od', 'or') THEN '21'
        WHEN v_clean IN ('chhattisgarh', 'chattisgarh', 'cg') THEN '22'
        WHEN v_clean IN ('madhya pradesh', 'mp') THEN '23'
        WHEN v_clean IN ('gujarat', 'gj') THEN '24'
        WHEN v_clean IN ('dadra and nagar haveli and daman and diu', 'dadra & nagar haveli', 'daman and diu', 'daman & diu', 'dd', 'dnh') THEN '26'
        WHEN v_clean IN ('maharashtra', 'mh') THEN '27'
        WHEN v_clean IN ('karnataka', 'ka') THEN '29'
        WHEN v_clean IN ('goa', 'ga') THEN '30'
        WHEN v_clean IN ('lakshadweep', 'ld') THEN '31'
        WHEN v_clean IN ('kerala', 'kl') THEN '32'
        WHEN v_clean IN ('tamil nadu', 'tamilnadu', 'tn') THEN '33'
        WHEN v_clean IN ('puducherry', 'pondicherry', 'py') THEN '34'
        WHEN v_clean IN ('andaman and nicobar islands', 'andaman & nicobar', 'andaman', 'an') THEN '35'
        WHEN v_clean IN ('telangana', 'ts') THEN '36'
        WHEN v_clean IN ('andhra pradesh', 'ap') THEN '37'
        WHEN v_clean IN ('ladakh', 'la') THEN '38'
        WHEN v_clean IN ('other territory') THEN '97'
        WHEN v_clean IN ('centre jurisdiction') THEN '99'
        ELSE NULL
    END;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- ============================================================================
-- 2. HELPER FUNCTION: Calculate Indian Financial Year Label ('2526' for FY 25-26)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.fn_get_current_fy(p_date date DEFAULT CURRENT_DATE)
RETURNS text AS $$
DECLARE
    v_year int;
    v_month int;
    v_start_year int;
    v_end_year int;
BEGIN
    v_year := EXTRACT(YEAR FROM p_date)::int;
    v_month := EXTRACT(MONTH FROM p_date)::int;

    IF v_month < 4 THEN
        v_start_year := v_year - 1;
        v_end_year := v_year;
    ELSE
        v_start_year := v_year;
        v_end_year := v_year + 1;
    END IF;

    RETURN to_char(v_start_year % 100, 'FM00') || to_char(v_end_year % 100, 'FM00');
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- ============================================================================
-- 3. CORE FUNCTION: fn_generate_gst_invoice(order_id uuid)
-- Implements F2 Steps 1 to 8 + Section 5 Normative Tax Formulas
-- ============================================================================
CREATE OR REPLACE FUNCTION public.fn_generate_gst_invoice(p_order_id uuid)
RETURNS uuid AS $$
DECLARE
    v_settings public.gst_settings%ROWTYPE;
    v_order public.orders%ROWTYPE;
    v_existing_invoice_id uuid;

    v_pos_raw text;
    v_pos_code text;
    v_pos_state text;
    v_seller_state_code text;
    v_supply_type text;

    v_current_fy text;
    v_counter int;
    v_invoice_number text;

    v_item RECORD;
    v_line_no int := 0;
    v_product_hsn text;
    v_product_rate numeric(5,2);
    v_product_cess numeric(5,2);

    v_line_discount numeric(12,2);
    v_gross_line numeric(12,2);
    v_taxable_line numeric(12,2);
    v_tax_line numeric(12,2);
    v_cgst_line numeric(12,2) := 0;
    v_sgst_line numeric(12,2) := 0;
    v_igst_line numeric(12,2) := 0;
    v_cess_line numeric(12,2) := 0;
    v_line_total numeric(12,2);

    v_total_taxable numeric(12,2) := 0;
    v_total_cgst numeric(12,2) := 0;
    v_total_sgst numeric(12,2) := 0;
    v_total_igst numeric(12,2) := 0;
    v_total_cess numeric(12,2) := 0;
    v_total_tax numeric(12,2) := 0;
    v_unrounded_total numeric(12,2) := 0;
    v_final_invoice_total numeric(12,2) := 0;
    v_round_off numeric(12,2) := 0;

    v_invoice_id uuid;
    v_seller_snapshot jsonb;
    v_buyer_snapshot jsonb;
    v_is_b2b boolean := false;
BEGIN
    -- ── STEP 1: Load Settings with Row Lock & Idempotency Check ──
    SELECT * INTO v_settings
    FROM public.gst_settings
    LIMIT 1
    FOR UPDATE;

    -- Exit gracefully if GST engine is disabled
    IF v_settings.id IS NULL OR v_settings.enabled IS NOT TRUE THEN
        RETURN NULL;
    END IF;

    -- Check if invoice already exists for this order (Idempotency)
    SELECT id INTO v_existing_invoice_id
    FROM public.gst_invoices
    WHERE order_id = p_order_id;

    IF v_existing_invoice_id IS NOT NULL THEN
        RETURN v_existing_invoice_id;
    END IF;

    -- Load target order
    SELECT * INTO v_order
    FROM public.orders
    WHERE id = p_order_id;

    IF v_order.id IS NULL THEN
        RETURN NULL;
    END IF;

    -- Check for missing store GSTIN
    IF v_settings.gstin IS NULL OR trim(v_settings.gstin) = '' OR length(trim(v_settings.gstin)) != 15 THEN
        INSERT INTO public.gst_exceptions (order_id, reason_code, detail, resolved)
        VALUES (p_order_id, 'missing_gstin', 'Store GSTIN is missing or invalid in GST Settings', false);
        RETURN NULL;
    END IF;

    -- ── STEP 2: Resolve Place of Supply (POS) & Supply Type (intra vs inter) ──
    IF v_settings.place_of_supply_source = 'billing' AND v_order.billing_address IS NOT NULL THEN
        v_pos_raw := COALESCE(v_order.billing_address->>'state', v_order.shipping_address->>'state');
    ELSE
        v_pos_raw := v_order.shipping_address->>'state';
    END IF;

    v_pos_code := public.fn_resolve_gst_state_code(v_pos_raw);
    v_seller_state_code := COALESCE(v_settings.state_code, substring(trim(v_settings.gstin) from 1 for 2));

    IF v_pos_code IS NULL THEN
        INSERT INTO public.gst_exceptions (order_id, reason_code, detail, resolved)
        VALUES (
            p_order_id,
            'unmapped_state',
            'Cannot map customer state "' || COALESCE(v_pos_raw, 'NULL') || '" to a statutory 2-digit GST state code',
            false
        );
        RETURN NULL;
    END IF;

    v_pos_state := COALESCE(v_pos_raw, 'Unknown');
    v_supply_type := CASE WHEN v_pos_code = v_seller_state_code THEN 'intra' ELSE 'inter' END;

    -- Store resolved POS code on orders table
    UPDATE public.orders
    SET place_of_supply_code = v_pos_code
    WHERE id = p_order_id;

    -- ── STEP 3: Atomic Invoice Number Allocation (No gaps, no duplicates) ──
    v_current_fy := public.fn_get_current_fy(CURRENT_DATE);

    -- Check for April 1st financial year rollover
    IF v_settings.fy_auto_reset = true AND v_settings.current_fy != v_current_fy THEN
        v_counter := 1;
        UPDATE public.gst_settings
        SET invoice_counter = 1,
            current_fy = v_current_fy,
            updated_at = now()
        WHERE id = v_settings.id;
    ELSE
        UPDATE public.gst_settings
        SET invoice_counter = invoice_counter + 1,
            current_fy = v_current_fy,
            updated_at = now()
        WHERE id = v_settings.id
        RETURNING invoice_counter INTO v_counter;
    END IF;

    v_invoice_number := COALESCE(NULLIF(trim(v_settings.invoice_prefix), ''), 'INV') || '/' || v_current_fy || '/' || lpad(v_counter::text, 6, '0');

    -- ── STEP 4: Build Seller & Buyer JSON Snapshots ──
    v_seller_snapshot := jsonb_build_object(
        'legal_name', COALESCE(v_settings.legal_name, 'NETRAVA Healthcare Technologies Pvt. Ltd.'),
        'trade_name', COALESCE(v_settings.trade_name, 'NETRAVA'),
        'gstin', v_settings.gstin,
        'state_code', v_seller_state_code,
        'state_name', COALESCE(v_settings.state_name, 'Maharashtra'),
        'address', COALESCE(v_settings.reg_address, '{}'::jsonb)
    );

    v_is_b2b := (v_order.buyer_gstin IS NOT NULL AND length(trim(v_order.buyer_gstin)) = 15);

    v_buyer_snapshot := jsonb_build_object(
        'name', COALESCE(v_order.shipping_address->>'full_name', 'Customer'),
        'phone', v_order.phone,
        'email', v_order.email,
        'gstin', v_order.buyer_gstin,
        'is_b2b', v_is_b2b,
        'place_of_supply_state', v_pos_state,
        'place_of_supply_code', v_pos_code,
        'shipping_address', v_order.shipping_address,
        'billing_address', v_order.billing_address
    );

    -- ── STEP 5: Create Master gst_invoices Record (with preliminary zeroes) ──
    v_invoice_id := gen_random_uuid();

    INSERT INTO public.gst_invoices (
        id,
        order_id,
        invoice_number,
        fy,
        invoice_date,
        status,
        supply_type,
        place_of_supply_state,
        place_of_supply_code,
        seller_snapshot,
        buyer_snapshot,
        is_b2b,
        taxable_value,
        cgst_amount,
        sgst_amount,
        igst_amount,
        cess_amount,
        total_tax,
        round_off,
        invoice_total,
        payment_method,
        notes
    ) VALUES (
        v_invoice_id,
        p_order_id,
        v_invoice_number,
        v_current_fy,
        CURRENT_DATE,
        'issued',
        v_supply_type,
        v_pos_state,
        v_pos_code,
        v_seller_snapshot,
        v_buyer_snapshot,
        v_is_b2b,
        0, 0, 0, 0, 0, 0, 0, 0,
        v_order.payment_method,
        COALESCE(v_order.notes, '')
    );

    -- ── STEP 6: Line Items Tax Computation (Section 5 Normative Formulas) ──
    FOR v_item IN
        SELECT
            oi.id,
            oi.product_id,
            oi.product_name,
            oi.sku,
            oi.quantity,
            oi.unit_price,
            oi.total_price,
            p.hsn_code,
            p.gst_rate,
            p.cess_rate
        FROM public.order_items oi
        LEFT JOIN public.products p ON p.id = oi.product_id
        WHERE oi.order_id = p_order_id
        ORDER BY oi.id ASC
    LOOP
        v_line_no := v_line_no + 1;

        -- Resolve HSN (Product Override -> fallback standard 90211000)
        v_product_hsn := COALESCE(v_item.hsn_code, '90211000');
        -- Resolve GST Rate (Product Override -> Settings Default -> 18.00)
        v_product_rate := COALESCE(v_item.gst_rate, v_settings.default_gst_rate, 18.00);
        v_product_cess := COALESCE(v_item.cess_rate, 0);

        -- Proportionally distribute order discount if any
        IF v_order.subtotal > 0 AND v_order.discount_amount > 0 THEN
            v_line_discount := ROUND((v_item.total_price / v_order.subtotal) * v_order.discount_amount, 2);
        ELSE
            v_line_discount := 0;
        END IF;

        v_gross_line := (v_item.unit_price * v_item.quantity) - v_line_discount;
        IF v_gross_line < 0 THEN
            v_gross_line := 0;
        END IF;

        -- Section 5 Tax Formulas: Inclusive vs Exclusive
        IF v_settings.tax_model = 'inclusive' THEN
            v_taxable_line := ROUND(v_gross_line / (1.0 + (v_product_rate / 100.0)), 2);
            v_tax_line := v_gross_line - v_taxable_line;

            IF v_supply_type = 'intra' THEN
                v_cgst_line := ROUND(v_tax_line / 2.0, 2);
                v_sgst_line := v_tax_line - v_cgst_line;
                v_igst_line := 0;
            ELSE
                v_cgst_line := 0;
                v_sgst_line := 0;
                v_igst_line := v_tax_line;
            END IF;
        ELSE
            -- Tax-Exclusive pricing
            v_taxable_line := v_gross_line;
            IF v_supply_type = 'intra' THEN
                v_cgst_line := ROUND(v_taxable_line * (v_product_rate / 200.0), 2);
                v_sgst_line := v_cgst_line;
                v_igst_line := 0;
            ELSE
                v_cgst_line := 0;
                v_sgst_line := 0;
                v_igst_line := ROUND(v_taxable_line * (v_product_rate / 100.0), 2);
            END IF;
            v_tax_line := v_cgst_line + v_sgst_line + v_igst_line;
        END IF;

        -- Cess calculation if applicable
        IF v_product_cess > 0 THEN
            v_cess_line := ROUND(v_taxable_line * (v_product_cess / 100.0), 2);
        ELSE
            v_cess_line := 0;
        END IF;

        v_line_total := v_taxable_line + v_cgst_line + v_sgst_line + v_igst_line + v_cess_line;

        -- Accumulate totals
        v_total_taxable := v_total_taxable + v_taxable_line;
        v_total_cgst := v_total_cgst + v_cgst_line;
        v_total_sgst := v_total_sgst + v_sgst_line;
        v_total_igst := v_total_igst + v_igst_line;
        v_total_cess := v_total_cess + v_cess_line;

        -- INSERT item breakdown row
        INSERT INTO public.gst_invoice_items (
            invoice_id,
            line_no,
            product_id,
            title,
            sku,
            hsn_code,
            qty,
            unit_price,
            discount,
            taxable_value,
            gst_rate,
            cgst_rate,
            cgst_amount,
            sgst_rate,
            sgst_amount,
            igst_rate,
            igst_amount,
            line_total
        ) VALUES (
            v_invoice_id,
            v_line_no,
            v_item.product_id,
            v_item.product_name,
            v_item.sku,
            v_product_hsn,
            v_item.quantity,
            v_item.unit_price,
            v_line_discount,
            v_taxable_line,
            v_product_rate,
            CASE WHEN v_supply_type = 'intra' THEN (v_product_rate / 2.0) ELSE 0 END,
            v_cgst_line,
            CASE WHEN v_supply_type = 'intra' THEN (v_product_rate / 2.0) ELSE 0 END,
            v_sgst_line,
            CASE WHEN v_supply_type = 'inter' THEN v_product_rate ELSE 0 END,
            v_igst_line,
            v_line_total
        );
    END LOOP;

    -- ── STEP 7: Shipping Tax Line (if taxable & fee > 0) ──
    IF v_settings.shipping_taxable = true AND v_order.shipping_amount > 0 THEN
        v_line_no := v_line_no + 1;
        v_product_rate := COALESCE(v_settings.shipping_gst_rate, 18.00);

        IF v_settings.tax_model = 'inclusive' THEN
            v_taxable_line := ROUND(v_order.shipping_amount / (1.0 + (v_product_rate / 100.0)), 2);
            v_tax_line := v_order.shipping_amount - v_taxable_line;

            IF v_supply_type = 'intra' THEN
                v_cgst_line := ROUND(v_tax_line / 2.0, 2);
                v_sgst_line := v_tax_line - v_cgst_line;
                v_igst_line := 0;
            ELSE
                v_cgst_line := 0;
                v_sgst_line := 0;
                v_igst_line := v_tax_line;
            END IF;
        ELSE
            v_taxable_line := v_order.shipping_amount;
            IF v_supply_type = 'intra' THEN
                v_cgst_line := ROUND(v_taxable_line * (v_product_rate / 200.0), 2);
                v_sgst_line := v_cgst_line;
                v_igst_line := 0;
            ELSE
                v_cgst_line := 0;
                v_sgst_line := 0;
                v_igst_line := ROUND(v_taxable_line * (v_product_rate / 100.0), 2);
            END IF;
        END IF;

        v_line_total := v_taxable_line + v_cgst_line + v_sgst_line + v_igst_line;

        v_total_taxable := v_total_taxable + v_taxable_line;
        v_total_cgst := v_total_cgst + v_cgst_line;
        v_total_sgst := v_total_sgst + v_sgst_line;
        v_total_igst := v_total_igst + v_igst_line;

        INSERT INTO public.gst_invoice_items (
            invoice_id,
            line_no,
            product_id,
            title,
            sku,
            hsn_code,
            qty,
            unit_price,
            discount,
            taxable_value,
            gst_rate,
            cgst_rate,
            cgst_amount,
            sgst_rate,
            sgst_amount,
            igst_rate,
            igst_amount,
            line_total
        ) VALUES (
            v_invoice_id,
            v_line_no,
            NULL,
            'Shipping & Handling Charges',
            'SHIP-CHARGE',
            '996813', -- Standard SAC for goods transport / courier
            1,
            v_order.shipping_amount,
            0,
            v_taxable_line,
            v_product_rate,
            CASE WHEN v_supply_type = 'intra' THEN (v_product_rate / 2.0) ELSE 0 END,
            v_cgst_line,
            CASE WHEN v_supply_type = 'intra' THEN (v_product_rate / 2.0) ELSE 0 END,
            v_sgst_line,
            CASE WHEN v_supply_type = 'inter' THEN v_product_rate ELSE 0 END,
            v_igst_line,
            v_line_total
        );
    END IF;

    -- ── STEP 8: Final Rounding & Master Record Update ──
    v_total_tax := v_total_cgst + v_total_sgst + v_total_igst + v_total_cess;
    v_unrounded_total := v_total_taxable + v_total_tax;

    IF v_settings.rounding_mode = 'ceil' THEN
        v_final_invoice_total := CEIL(v_unrounded_total);
    ELSIF v_settings.rounding_mode = 'floor' THEN
        v_final_invoice_total := FLOOR(v_unrounded_total);
    ELSE
        v_final_invoice_total := ROUND(v_unrounded_total);
    END IF;

    v_round_off := v_final_invoice_total - v_unrounded_total;

    -- Update master invoice record with computed totals
    UPDATE public.gst_invoices
    SET
        taxable_value = v_total_taxable,
        cgst_amount   = v_total_cgst,
        sgst_amount   = v_total_sgst,
        igst_amount   = v_total_igst,
        cess_amount   = v_total_cess,
        total_tax     = v_total_tax,
        round_off     = v_round_off,
        invoice_total = v_final_invoice_total
    WHERE id = v_invoice_id;

    -- Link invoice to orders table
    UPDATE public.orders
    SET gst_invoice_id = v_invoice_id
    WHERE id = p_order_id;

    RETURN v_invoice_id;

EXCEPTION
    WHEN OTHERS THEN
        -- Log exception without aborting the order placement transaction
        INSERT INTO public.gst_exceptions (order_id, reason_code, detail, resolved)
        VALUES (
            p_order_id,
            'calculation_error',
            'SQL Exception in fn_generate_gst_invoice: ' || SQLERRM || ' (State: ' || SQLSTATE || ')',
            false
        );
        RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 4. DATABASE TRIGGER FUNCTION: trg_fn_orders_gst_invoice()
-- Dispatches based on live gst_settings.invoice_trigger configuration
-- ============================================================================
CREATE OR REPLACE FUNCTION public.trg_fn_orders_gst_invoice()
RETURNS TRIGGER AS $$
DECLARE
    v_enabled boolean;
    v_trigger_mode text;
BEGIN
    -- Read current store configuration
    SELECT enabled, invoice_trigger INTO v_enabled, v_trigger_mode
    FROM public.gst_settings
    LIMIT 1;

    -- Skip if GST engine is disabled
    IF v_enabled IS NOT TRUE THEN
        RETURN NEW;
    END IF;

    IF TG_OP = 'INSERT' THEN
        -- On order placement / confirm
        IF v_trigger_mode = 'on_order_confirm' THEN
            PERFORM public.fn_generate_gst_invoice(NEW.id);
        END IF;
    ELSIF TG_OP = 'UPDATE' THEN
        -- On payment success (transition to 'paid')
        IF v_trigger_mode = 'on_payment_success' THEN
            IF NEW.payment_status = 'paid' AND (OLD.payment_status IS DISTINCT FROM 'paid') AND NEW.gst_invoice_id IS NULL THEN
                PERFORM public.fn_generate_gst_invoice(NEW.id);
            END IF;
        -- On status transition to 'confirmed' (if inserted as pending or draft)
        ELSIF v_trigger_mode = 'on_order_confirm' THEN
            IF (NEW.status = 'confirmed' AND (OLD.status IS DISTINCT FROM 'confirmed')) AND NEW.gst_invoice_id IS NULL THEN
                PERFORM public.fn_generate_gst_invoice(NEW.id);
            END IF;
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Attach trigger to orders table
DROP TRIGGER IF EXISTS trg_orders_gst_invoice ON public.orders;
CREATE TRIGGER trg_orders_gst_invoice
    AFTER INSERT OR UPDATE OF status, payment_status
    ON public.orders
    FOR EACH ROW
    EXECUTE FUNCTION public.trg_fn_orders_gst_invoice();

-- ============================================================================
-- 5. ENABLE SUPABASE REALTIME REPLICATION
-- Adds gst_invoices, gst_credit_notes, and gst_exceptions to realtime stream
-- ============================================================================
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        BEGIN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.gst_invoices;
        EXCEPTION WHEN duplicate_object THEN NULL;
        END;

        BEGIN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.gst_credit_notes;
        EXCEPTION WHEN duplicate_object THEN NULL;
        END;

        BEGIN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.gst_exceptions;
        EXCEPTION WHEN duplicate_object THEN NULL;
        END;
    END IF;
END $$;
