-- ============================================================================
-- Migration: 20261119000005_exceptions_and_audit.sql
-- Module: GST & Records — Phase P8 (Exceptions Queue & Audit Trail)
-- Description:
--   1. RPC function fn_retry_gst_exception(p_exception_id) to re-invoke invoice engine
--   2. RPC function fn_retry_all_gst_exceptions() for bulk triage
--   3. Audit log tracking for settings, credit notes, and exceptions
--   4. Realtime publication on gst_exceptions
-- ============================================================================

-- ============================================================================
-- 1. FUNCTION: fn_retry_gst_exception(p_exception_id UUID)
-- Re-runs invoice generation for an order in the exception queue.
-- Marks exception as resolved on success, or updates detail on failure.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.fn_retry_gst_exception(
    p_exception_id UUID
)
RETURNS JSONB AS $$
DECLARE
    v_exc RECORD;
    v_invoice_id UUID;
    v_inv RECORD;
BEGIN
    -- 1. Load exception row
    SELECT * INTO v_exc
    FROM public.gst_exceptions
    WHERE id = p_exception_id;

    IF v_exc.id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Exception record not found');
    END IF;

    -- 2. Call invoice generator
    v_invoice_id := public.fn_generate_gst_invoice(v_exc.order_id);

    IF v_invoice_id IS NOT NULL THEN
        -- Mark exception resolved
        UPDATE public.gst_exceptions
        SET resolved = true
        WHERE id = p_exception_id;

        -- Load invoice details
        SELECT invoice_number, invoice_total INTO v_inv
        FROM public.gst_invoices
        WHERE id = v_invoice_id;

        -- Record audit log
        INSERT INTO public.gst_audit_log (
            entity,
            entity_id,
            action,
            actor_id,
            before,
            after
        ) VALUES (
            'gst_exceptions',
            p_exception_id,
            'retry_resolved',
            auth.uid(),
            jsonb_build_object('order_id', v_exc.order_id, 'reason_code', v_exc.reason_code, 'resolved', false),
            jsonb_build_object('order_id', v_exc.order_id, 'invoice_id', v_invoice_id, 'invoice_number', v_inv.invoice_number, 'resolved', true)
        );

        RETURN jsonb_build_object(
            'success', true,
            'invoice_id', v_invoice_id,
            'invoice_number', v_inv.invoice_number
        );
    ELSE
        -- Reload exception to see updated error detail if any
        SELECT detail INTO v_exc
        FROM public.gst_exceptions
        WHERE id = p_exception_id;

        RETURN jsonb_build_object(
            'success', false,
            'error', COALESCE(v_exc.detail, 'Invoicing conditions still not satisfied. Check settings or order address.')
        );
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 2. FUNCTION: fn_retry_all_gst_exceptions()
-- Bulk retry all unresolved exceptions in queue
-- ============================================================================
CREATE OR REPLACE FUNCTION public.fn_retry_all_gst_exceptions()
RETURNS JSONB AS $$
DECLARE
    v_rec RECORD;
    v_res JSONB;
    v_total INT := 0;
    v_resolved INT := 0;
    v_failed INT := 0;
BEGIN
    FOR v_rec IN
        SELECT id FROM public.gst_exceptions
        WHERE resolved = false
        ORDER BY created_at ASC
    LOOP
        v_total := v_total + 1;
        v_res := public.fn_retry_gst_exception(v_rec.id);
        IF (v_res->>'success')::boolean = true THEN
            v_resolved := v_resolved + 1;
        ELSE
            v_failed := v_failed + 1;
        END IF;
    END LOOP;

    RETURN jsonb_build_object(
        'total', v_total,
        'resolved', v_resolved,
        'failed', v_failed
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 3. PERMISSIONS: Grant RPC execution to authenticated users
-- ============================================================================
GRANT EXECUTE ON FUNCTION public.fn_retry_gst_exception(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.fn_retry_all_gst_exceptions() TO authenticated;

-- ============================================================================
-- 4. REALTIME: Add gst_exceptions to realtime publication
-- ============================================================================
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = 'gst_exceptions'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.gst_exceptions;
    END IF;
EXCEPTION
    WHEN OTHERS THEN
        NULL;
END;
$$;
