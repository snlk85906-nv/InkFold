-- ============================================================================
-- Migration: 20261119000006_gst_retention_hardening.sql
-- Module: GST & Records — Final Hardening & Compliance Enforcement
-- Description:
--   1. Strict 72-Month Statutory Retention Enforcement:
--      Prevents HARD DELETES on gst_invoices, gst_credit_notes, and gst_audit_log.
--      Invoices and Credit Notes can only be cancelled or credited (soft-cancel).
--   2. Additional performance composite indexes for high-volume filing queries.
-- ============================================================================

-- ============================================================================
-- 1. HARD-DELETE PREVENTION TRIGGER FUNCTION
-- ============================================================================
CREATE OR REPLACE FUNCTION public.fn_prevent_gst_hard_delete()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Statutory GST records are protected under Section 36 of CGST Act, 2017 (72-month audit retention). Hard deletes are strictly prohibited. Cancel or credit the document instead.';
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Apply delete protection trigger on gst_invoices
DROP TRIGGER IF EXISTS trg_prevent_delete_gst_invoices ON public.gst_invoices;
CREATE TRIGGER trg_prevent_delete_gst_invoices
    BEFORE DELETE ON public.gst_invoices
    FOR EACH ROW
    EXECUTE FUNCTION public.fn_prevent_gst_hard_delete();

-- Apply delete protection trigger on gst_credit_notes
DROP TRIGGER IF EXISTS trg_prevent_delete_gst_credit_notes ON public.gst_credit_notes;
CREATE TRIGGER trg_prevent_delete_gst_credit_notes
    BEFORE DELETE ON public.gst_credit_notes
    FOR EACH ROW
    EXECUTE FUNCTION public.fn_prevent_gst_hard_delete();

-- Apply delete protection trigger on gst_audit_log (Immutable audit trail)
DROP TRIGGER IF EXISTS trg_prevent_delete_gst_audit_log ON public.gst_audit_log;
CREATE TRIGGER trg_prevent_delete_gst_audit_log
    BEFORE DELETE ON public.gst_audit_log
    FOR EACH ROW
    EXECUTE FUNCTION public.fn_prevent_gst_hard_delete();

-- ============================================================================
-- 2. COMPOSITE PERFORMANCE INDEXES FOR HIGH-VOLUME FILING
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_gst_invoices_b2b_date
    ON public.gst_invoices (is_b2b, invoice_date DESC)
    WHERE status != 'cancelled';

CREATE INDEX IF NOT EXISTS idx_gst_invoices_b2cl_perf
    ON public.gst_invoices (supply_type, invoice_total, invoice_date DESC)
    WHERE status != 'cancelled' AND is_b2b = false;

CREATE INDEX IF NOT EXISTS idx_gst_invoice_items_rate_hsn
    ON public.gst_invoice_items (invoice_id, gst_rate, hsn_code);
