-- ============================================================================
-- Migration: 20261119000003_credit_notes_automation.sql
-- Module: GST & Records — Phase P6 (Credit Notes & RTO Integration)
-- Description:
--   1. Postgres function fn_create_credit_note(invoice_id, reason)
--   2. Atomic CN numbering {cn_prefix}/{fy}/{counter zero-padded to 6}
--   3. Auto-flips invoice status ('cancelled' on order_cancelled, 'credited' on rto/returns)
--   4. Orders trigger for status -> 'cancelled' and status -> 'rto'
--   5. Full audit logging & Realtime publication
-- ============================================================================

-- ============================================================================
-- 1. FUNCTION: fn_create_credit_note(invoice_id uuid, reason text)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.fn_create_credit_note(
    p_invoice_id UUID,
    p_reason TEXT
)
RETURNS UUID AS $$
DECLARE
    v_settings RECORD;
    v_invoice RECORD;
    v_existing_cn_id UUID;
    v_cn_id UUID;
    v_cn_number TEXT;
    v_now TIMESTAMPTZ := now();
    v_cur_year INT;
    v_cur_month INT;
    v_fy_start INT;
    v_fy_end INT;
    v_current_fy TEXT;
    v_counter INT;
    v_new_invoice_status TEXT;
BEGIN
    -- ── STEP 1: Reason Validation ──
    IF p_reason NOT IN ('order_cancelled', 'rto_return', 'customer_return', 'price_correction') THEN
        RAISE EXCEPTION 'Invalid credit note reason: %. Must be order_cancelled, rto_return, customer_return, or price_correction.', p_reason;
    END IF;

    -- ── STEP 2: Load Source Invoice ──
    SELECT * INTO v_invoice
    FROM public.gst_invoices
    WHERE id = p_invoice_id;

    IF v_invoice.id IS NULL THEN
        RAISE EXCEPTION 'Source invoice % not found.', p_invoice_id;
    END IF;

    -- ── STEP 3: Idempotency Check ──
    -- If an open credit note already exists for this invoice and reason, return it without duplicating
    SELECT id INTO v_existing_cn_id
    FROM public.gst_credit_notes
    WHERE invoice_id = p_invoice_id
      AND reason = p_reason
      AND status = 'issued'
    LIMIT 1;

    IF v_existing_cn_id IS NOT NULL THEN
        RETURN v_existing_cn_id;
    END IF;

    -- ── STEP 4: Lock gst_settings and Resolve Atomic Numbering ──
    SELECT * INTO v_settings
    FROM public.gst_settings
    LIMIT 1
    FOR UPDATE;

    IF v_settings.id IS NULL THEN
        RAISE EXCEPTION 'GST settings row not found.';
    END IF;

    -- Compute Indian Financial Year (April 1 - March 31)
    v_cur_year  := EXTRACT(YEAR FROM v_now)::INT;
    v_cur_month := EXTRACT(MONTH FROM v_now)::INT;

    IF v_cur_month >= 4 THEN
        v_fy_start := v_cur_year % 100;
        v_fy_end   := (v_cur_year + 1) % 100;
    ELSE
        v_fy_start := (v_cur_year - 1) % 100;
        v_fy_end   := v_cur_year % 100;
    END IF;

    v_current_fy := LPAD(v_fy_start::text, 2, '0') || LPAD(v_fy_end::text, 2, '0');

    -- Auto-reset counter on new FY if configured
    IF v_settings.fy_auto_reset = true AND (v_settings.current_fy IS DISTINCT FROM v_current_fy) THEN
        v_counter := 1;
        UPDATE public.gst_settings
        SET cn_counter = 1,
            current_fy = v_current_fy,
            updated_at = v_now
        WHERE id = v_settings.id;
    ELSE
        v_counter := COALESCE(v_settings.cn_counter, 0) + 1;
        UPDATE public.gst_settings
        SET cn_counter = v_counter,
            current_fy = v_current_fy,
            updated_at = v_now
        WHERE id = v_settings.id;
    END IF;

    v_cn_number := COALESCE(v_settings.cn_prefix, 'CN') || '/' || v_current_fy || '/' || LPAD(v_counter::text, 6, '0');

    -- ── STEP 5: Insert Credit Note ──
    INSERT INTO public.gst_credit_notes (
        cn_number,
        fy,
        invoice_id,
        order_id,
        reason,
        taxable_value,
        cgst_amount,
        sgst_amount,
        igst_amount,
        total,
        status,
        created_at
    ) VALUES (
        v_cn_number,
        v_current_fy,
        p_invoice_id,
        v_invoice.order_id,
        p_reason,
        v_invoice.taxable_value,
        v_invoice.cgst_amount,
        v_invoice.sgst_amount,
        v_invoice.igst_amount,
        v_invoice.invoice_total,
        'issued',
        v_now
    )
    RETURNING id INTO v_cn_id;

    -- ── STEP 6: Update Source Invoice Status ──
    IF p_reason = 'order_cancelled' THEN
        v_new_invoice_status := 'cancelled';
    ELSE
        v_new_invoice_status := 'credited';
    END IF;

    UPDATE public.gst_invoices
    SET status = v_new_invoice_status
    WHERE id = p_invoice_id;

    -- ── STEP 7: Audit Logging ──
    INSERT INTO public.gst_audit_log (
        entity,
        entity_id,
        action,
        actor_id,
        before,
        after,
        created_at
    ) VALUES (
        'gst_credit_notes',
        v_cn_id,
        'credit',
        auth.uid(),
        jsonb_build_object(
            'invoice_id', p_invoice_id,
            'previous_invoice_status', v_invoice.status
        ),
        jsonb_build_object(
            'cn_number', v_cn_number,
            'reason', p_reason,
            'total', v_invoice.invoice_total,
            'new_invoice_status', v_new_invoice_status
        ),
        v_now
    );

    RETURN v_cn_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 2. TRIGGER FUNCTION: trg_fn_orders_credit_note_automation()
-- Automatically creates a credit note when an order is cancelled or RTO'd
-- ============================================================================
CREATE OR REPLACE FUNCTION public.trg_fn_orders_credit_note_automation()
RETURNS TRIGGER AS $$
DECLARE
    v_invoice_id UUID;
    v_gst_enabled BOOLEAN;
BEGIN
    -- Check if GST engine is enabled
    SELECT enabled INTO v_gst_enabled
    FROM public.gst_settings
    LIMIT 1;

    IF v_gst_enabled IS NOT TRUE THEN
        RETURN NEW;
    END IF;

    -- Only proceed on status transition
    IF OLD.status IS NOT DISTINCT FROM NEW.status THEN
        RETURN NEW;
    END IF;

    -- Resolve invoice_id (either directly on order or by query)
    v_invoice_id := NEW.gst_invoice_id;
    IF v_invoice_id IS NULL THEN
        SELECT id INTO v_invoice_id
        FROM public.gst_invoices
        WHERE order_id = NEW.id
        LIMIT 1;
    END IF;

    -- If no invoice exists for this order, nothing to credit
    IF v_invoice_id IS NULL THEN
        RETURN NEW;
    END IF;

    -- 1. Order Cancelled (Pre-shipment cancellation)
    IF NEW.status = 'cancelled' THEN
        PERFORM public.fn_create_credit_note(v_invoice_id, 'order_cancelled');
    -- 2. RTO Return / Delivered back to warehouse
    ELSIF NEW.status IN ('rto', 'refunded') THEN
        PERFORM public.fn_create_credit_note(v_invoice_id, 'rto_return');
    END IF;

    RETURN NEW;
EXCEPTION
    WHEN OTHERS THEN
        -- Log exception to gst_exceptions so order update doesn't crash
        INSERT INTO public.gst_exceptions (order_id, reason_code, detail, resolved)
        VALUES (
            NEW.id,
            'credit_note_trigger_error',
            'Error in trg_fn_orders_credit_note_automation: ' || SQLERRM,
            false
        );
        RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Attach trigger to orders table
DROP TRIGGER IF EXISTS trg_orders_credit_note_automation ON public.orders;
CREATE TRIGGER trg_orders_credit_note_automation
    AFTER UPDATE OF status
    ON public.orders
    FOR EACH ROW
    EXECUTE FUNCTION public.trg_fn_orders_credit_note_automation();

-- ============================================================================
-- 3. ENABLE SUPABASE REALTIME REPLICATION FOR gst_credit_notes
-- ============================================================================
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        BEGIN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.gst_credit_notes;
        EXCEPTION WHEN duplicate_object THEN NULL;
        END;
    END IF;
END;
$$;
