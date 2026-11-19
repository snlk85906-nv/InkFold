-- ============================================================================
-- Migration: 20261119000004_compliance_reports_rpc.sql
-- Module: GST & Records — Phase P7 (Compliance Reports)
-- Description:
--   High-performance server-side Postgres RPC aggregation functions for GSTR-1
--   sections (B2B, B2CL, B2CS, 9B CDNR/CDNUR, HSN Summary) and GSTR-3B Outward
--   Supplies Helper. Handles 50k+ invoices in sub-second responses.
-- ============================================================================

-- ============================================================================
-- 1. FUNCTION: fn_gstr1_summary(p_from_date, p_to_date)
-- KPI Strip & Reconciliation totals: sum of B2CS + B2B + B2CL = register total
-- ============================================================================
CREATE OR REPLACE FUNCTION public.fn_gstr1_summary(
    p_from_date DATE,
    p_to_date DATE
)
RETURNS JSONB AS $$
DECLARE
    v_result JSONB;
BEGIN
    WITH inv_totals AS (
        SELECT
            COUNT(*)::bigint AS total_invoices,
            COALESCE(SUM(taxable_value), 0)::numeric(14,2) AS total_taxable,
            COALESCE(SUM(cgst_amount), 0)::numeric(14,2) AS total_cgst,
            COALESCE(SUM(sgst_amount), 0)::numeric(14,2) AS total_sgst,
            COALESCE(SUM(igst_amount), 0)::numeric(14,2) AS total_igst,
            COALESCE(SUM(cess_amount), 0)::numeric(14,2) AS total_cess,
            COALESCE(SUM(total_tax), 0)::numeric(14,2) AS total_tax,
            COALESCE(SUM(invoice_total), 0)::numeric(14,2) AS total_invoice_amount
        FROM public.gst_invoices
        WHERE invoice_date BETWEEN p_from_date AND p_to_date
          AND status != 'cancelled'
    ),
    b2b_totals AS (
        SELECT
            COUNT(*)::bigint AS b2b_count,
            COALESCE(SUM(taxable_value), 0)::numeric(14,2) AS b2b_taxable,
            COALESCE(SUM(total_tax), 0)::numeric(14,2) AS b2b_tax,
            COALESCE(SUM(invoice_total), 0)::numeric(14,2) AS b2b_total
        FROM public.gst_invoices
        WHERE invoice_date BETWEEN p_from_date AND p_to_date
          AND status != 'cancelled'
          AND (is_b2b = true OR (buyer_snapshot->>'gstin' IS NOT NULL AND length(trim(buyer_snapshot->>'gstin')) >= 15))
    ),
    b2cl_totals AS (
        SELECT
            COUNT(*)::bigint AS b2cl_count,
            COALESCE(SUM(taxable_value), 0)::numeric(14,2) AS b2cl_taxable,
            COALESCE(SUM(total_tax), 0)::numeric(14,2) AS b2cl_tax,
            COALESCE(SUM(invoice_total), 0)::numeric(14,2) AS b2cl_total
        FROM public.gst_invoices
        WHERE invoice_date BETWEEN p_from_date AND p_to_date
          AND status != 'cancelled'
          AND (is_b2b = false AND (buyer_snapshot->>'gstin' IS NULL OR length(trim(buyer_snapshot->>'gstin')) < 15))
          AND supply_type = 'inter'
          AND invoice_total > 250000
    ),
    b2cs_totals AS (
        SELECT
            COUNT(*)::bigint AS b2cs_count,
            COALESCE(SUM(taxable_value), 0)::numeric(14,2) AS b2cs_taxable,
            COALESCE(SUM(cgst_amount), 0)::numeric(14,2) AS b2cs_cgst,
            COALESCE(SUM(sgst_amount), 0)::numeric(14,2) AS b2cs_sgst,
            COALESCE(SUM(igst_amount), 0)::numeric(14,2) AS b2cs_igst,
            COALESCE(SUM(total_tax), 0)::numeric(14,2) AS b2cs_tax,
            COALESCE(SUM(invoice_total), 0)::numeric(14,2) AS b2cs_total
        FROM public.gst_invoices
        WHERE invoice_date BETWEEN p_from_date AND p_to_date
          AND status != 'cancelled'
          AND (is_b2b = false AND (buyer_snapshot->>'gstin' IS NULL OR length(trim(buyer_snapshot->>'gstin')) < 15))
          AND NOT (supply_type = 'inter' AND invoice_total > 250000)
    ),
    cn_totals AS (
        SELECT
            COUNT(*)::bigint AS cn_count,
            COALESCE(SUM(taxable_value), 0)::numeric(14,2) AS cn_taxable,
            COALESCE(SUM(cgst_amount), 0)::numeric(14,2) AS cn_cgst,
            COALESCE(SUM(sgst_amount), 0)::numeric(14,2) AS cn_sgst,
            COALESCE(SUM(igst_amount), 0)::numeric(14,2) AS cn_igst,
            COALESCE(SUM(cgst_amount + sgst_amount + igst_amount), 0)::numeric(14,2) AS cn_tax,
            COALESCE(SUM(total), 0)::numeric(14,2) AS cn_total
        FROM public.gst_credit_notes
        WHERE created_at::date BETWEEN p_from_date AND p_to_date
    )
    SELECT jsonb_build_object(
        'total_invoices', inv.total_invoices,
        'total_taxable', inv.total_taxable,
        'total_cgst', inv.total_cgst,
        'total_sgst', inv.total_sgst,
        'total_igst', inv.total_igst,
        'total_cess', inv.total_cess,
        'total_tax', inv.total_tax,
        'total_invoice_amount', inv.total_invoice_amount,
        'b2b_count', b2b.b2b_count,
        'b2b_taxable', b2b.b2b_taxable,
        'b2b_tax', b2b.b2b_tax,
        'b2b_total', b2b.b2b_total,
        'b2cl_count', b2cl.b2cl_count,
        'b2cl_taxable', b2cl.b2cl_taxable,
        'b2cl_tax', b2cl.b2cl_tax,
        'b2cl_total', b2cl.b2cl_total,
        'b2cs_count', b2cs.b2cs_count,
        'b2cs_taxable', b2cs.b2cs_taxable,
        'b2cs_cgst', b2cs.b2cs_cgst,
        'b2cs_sgst', b2cs.b2cs_sgst,
        'b2cs_igst', b2cs.b2cs_igst,
        'b2cs_tax', b2cs.b2cs_tax,
        'b2cs_total', b2cs.b2cs_total,
        'cn_count', cn.cn_count,
        'cn_taxable', cn.cn_taxable,
        'cn_cgst', cn.cn_cgst,
        'cn_sgst', cn.cn_sgst,
        'cn_igst', cn.cn_igst,
        'cn_tax', cn.cn_tax,
        'cn_total', cn.cn_total,
        -- Exact reconciliation math:
        'expected_b2cs_taxable', (inv.total_taxable - b2b.b2b_taxable - b2cl.b2cl_taxable),
        'expected_b2cs_tax', (inv.total_tax - b2b.b2b_tax - b2cl.b2cl_tax),
        'b2cs_taxable_variance', (b2cs.b2cs_taxable - (inv.total_taxable - b2b.b2b_taxable - b2cl.b2cl_taxable)),
        'b2cs_tax_variance', (b2cs.b2cs_tax - (inv.total_tax - b2b.b2b_tax - b2cl.b2cl_tax))
    ) INTO v_result
    FROM inv_totals inv, b2b_totals b2b, b2cl_totals b2cl, b2cs_totals b2cs, cn_totals cn;

    RETURN v_result;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- ============================================================================
-- 2. FUNCTION: fn_gstr1_b2b(p_from_date, p_to_date)
-- GSTR-1 Section 4A/4B/4C/6B/6C: Invoice-wise Registered Supplies
-- ============================================================================
CREATE OR REPLACE FUNCTION public.fn_gstr1_b2b(
    p_from_date DATE,
    p_to_date DATE
)
RETURNS TABLE (
    invoice_id UUID,
    buyer_gstin TEXT,
    receiver_name TEXT,
    invoice_number TEXT,
    invoice_date DATE,
    invoice_total NUMERIC(12,2),
    place_of_supply_code TEXT,
    place_of_supply_state TEXT,
    pos_display TEXT,
    reverse_charge TEXT,
    invoice_type TEXT,
    gst_rate NUMERIC(5,2),
    taxable_value NUMERIC(12,2),
    igst_amount NUMERIC(12,2),
    cgst_amount NUMERIC(12,2),
    sgst_amount NUMERIC(12,2),
    cess_amount NUMERIC(12,2)
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        i.id AS invoice_id,
        COALESCE(NULLIF(trim(i.buyer_snapshot->>'gstin'), ''), 'URP') AS buyer_gstin,
        COALESCE(NULLIF(trim(i.buyer_snapshot->>'legal_name'), ''), NULLIF(trim(i.buyer_snapshot->>'name'), ''), 'Registered Buyer') AS receiver_name,
        i.invoice_number,
        i.invoice_date,
        i.invoice_total,
        i.place_of_supply_code,
        i.place_of_supply_state,
        (i.place_of_supply_code || '-' || i.place_of_supply_state) AS pos_display,
        'N'::TEXT AS reverse_charge,
        'Regular'::TEXT AS invoice_type,
        item.gst_rate,
        ROUND(SUM(item.taxable_value), 2) AS taxable_value,
        ROUND(SUM(item.igst_amount), 2) AS igst_amount,
        ROUND(SUM(item.cgst_amount), 2) AS cgst_amount,
        ROUND(SUM(item.sgst_amount), 2) AS sgst_amount,
        0.00::NUMERIC(12,2) AS cess_amount
    FROM public.gst_invoices i
    JOIN public.gst_invoice_items item ON item.invoice_id = i.id
    WHERE i.invoice_date BETWEEN p_from_date AND p_to_date
      AND i.status != 'cancelled'
      AND (i.is_b2b = true OR (i.buyer_snapshot->>'gstin' IS NOT NULL AND length(trim(i.buyer_snapshot->>'gstin')) >= 15))
    GROUP BY
        i.id,
        i.buyer_snapshot,
        i.invoice_number,
        i.invoice_date,
        i.invoice_total,
        i.place_of_supply_code,
        i.place_of_supply_state,
        item.gst_rate
    ORDER BY i.invoice_date DESC, i.invoice_number DESC;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- ============================================================================
-- 3. FUNCTION: fn_gstr1_b2cl(p_from_date, p_to_date)
-- GSTR-1 Section 5: Large Inter-state Unregistered Supplies (> ₹2,50,000)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.fn_gstr1_b2cl(
    p_from_date DATE,
    p_to_date DATE
)
RETURNS TABLE (
    invoice_id UUID,
    invoice_number TEXT,
    invoice_date DATE,
    invoice_total NUMERIC(12,2),
    place_of_supply_code TEXT,
    place_of_supply_state TEXT,
    pos_display TEXT,
    applicable_percent NUMERIC(5,2),
    gst_rate NUMERIC(5,2),
    taxable_value NUMERIC(12,2),
    igst_amount NUMERIC(12,2),
    cess_amount NUMERIC(12,2)
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        i.id AS invoice_id,
        i.invoice_number,
        i.invoice_date,
        i.invoice_total,
        i.place_of_supply_code,
        i.place_of_supply_state,
        (i.place_of_supply_code || '-' || i.place_of_supply_state) AS pos_display,
        100.00::NUMERIC(5,2) AS applicable_percent,
        item.gst_rate,
        ROUND(SUM(item.taxable_value), 2) AS taxable_value,
        ROUND(SUM(item.igst_amount), 2) AS igst_amount,
        0.00::NUMERIC(12,2) AS cess_amount
    FROM public.gst_invoices i
    JOIN public.gst_invoice_items item ON item.invoice_id = i.id
    WHERE i.invoice_date BETWEEN p_from_date AND p_to_date
      AND i.status != 'cancelled'
      AND (i.is_b2b = false AND (i.buyer_snapshot->>'gstin' IS NULL OR length(trim(i.buyer_snapshot->>'gstin')) < 15))
      AND i.supply_type = 'inter'
      AND i.invoice_total > 250000
    GROUP BY
        i.id,
        i.invoice_number,
        i.invoice_date,
        i.invoice_total,
        i.place_of_supply_code,
        i.place_of_supply_state,
        item.gst_rate
    ORDER BY i.invoice_date DESC, i.invoice_number DESC;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- ============================================================================
-- 4. FUNCTION: fn_gstr1_b2cs(p_from_date, p_to_date)
-- GSTR-1 Section 7: Small Unregistered Supplies (Aggregated by POS & Rate)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.fn_gstr1_b2cs(
    p_from_date DATE,
    p_to_date DATE
)
RETURNS TABLE (
    supply_type TEXT,
    place_of_supply_code TEXT,
    place_of_supply_state TEXT,
    pos_display TEXT,
    applicable_percent NUMERIC(5,2),
    gst_rate NUMERIC(5,2),
    taxable_value NUMERIC(12,2),
    cgst_amount NUMERIC(12,2),
    sgst_amount NUMERIC(12,2),
    igst_amount NUMERIC(12,2),
    cess_amount NUMERIC(12,2),
    total_tax NUMERIC(12,2),
    total_value NUMERIC(12,2),
    invoice_count BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        i.supply_type,
        i.place_of_supply_code,
        i.place_of_supply_state,
        (i.place_of_supply_code || '-' || i.place_of_supply_state) AS pos_display,
        100.00::NUMERIC(5,2) AS applicable_percent,
        item.gst_rate,
        ROUND(SUM(item.taxable_value), 2) AS taxable_value,
        ROUND(SUM(item.cgst_amount), 2) AS cgst_amount,
        ROUND(SUM(item.sgst_amount), 2) AS sgst_amount,
        ROUND(SUM(item.igst_amount), 2) AS igst_amount,
        0.00::NUMERIC(12,2) AS cess_amount,
        ROUND(SUM(item.cgst_amount + item.sgst_amount + item.igst_amount), 2) AS total_tax,
        ROUND(SUM(item.taxable_value + item.cgst_amount + item.sgst_amount + item.igst_amount), 2) AS total_value,
        COUNT(DISTINCT i.id)::BIGINT AS invoice_count
    FROM public.gst_invoices i
    JOIN public.gst_invoice_items item ON item.invoice_id = i.id
    WHERE i.invoice_date BETWEEN p_from_date AND p_to_date
      AND i.status != 'cancelled'
      AND (i.is_b2b = false AND (i.buyer_snapshot->>'gstin' IS NULL OR length(trim(i.buyer_snapshot->>'gstin')) < 15))
      AND NOT (i.supply_type = 'inter' AND i.invoice_total > 250000)
    GROUP BY
        i.supply_type,
        i.place_of_supply_code,
        i.place_of_supply_state,
        item.gst_rate
    ORDER BY i.place_of_supply_code ASC, item.gst_rate ASC;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- ============================================================================
-- 5. FUNCTION: fn_gstr1_cdn(p_from_date, p_to_date)
-- GSTR-1 Section 9B: Credit & Debit Notes (CDNR & CDNUR)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.fn_gstr1_cdn(
    p_from_date DATE,
    p_to_date DATE
)
RETURNS TABLE (
    cn_id UUID,
    cn_number TEXT,
    cn_date DATE,
    note_type TEXT,
    buyer_type TEXT,
    buyer_gstin TEXT,
    receiver_name TEXT,
    place_of_supply_code TEXT,
    place_of_supply_state TEXT,
    pos_display TEXT,
    reverse_charge TEXT,
    original_invoice_number TEXT,
    original_invoice_date DATE,
    reason TEXT,
    gst_rate NUMERIC(5,2),
    taxable_value NUMERIC(12,2),
    cgst_amount NUMERIC(12,2),
    sgst_amount NUMERIC(12,2),
    igst_amount NUMERIC(12,2),
    cess_amount NUMERIC(12,2),
    total_amount NUMERIC(12,2)
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        cn.id AS cn_id,
        cn.cn_number,
        cn.created_at::DATE AS cn_date,
        'C'::TEXT AS note_type,
        CASE
            WHEN (i.is_b2b OR (i.buyer_snapshot->>'gstin' IS NOT NULL AND length(trim(i.buyer_snapshot->>'gstin')) >= 15))
            THEN 'CDNR'::TEXT
            ELSE 'CDNUR'::TEXT
        END AS buyer_type,
        COALESCE(NULLIF(trim(i.buyer_snapshot->>'gstin'), ''), 'URP') AS buyer_gstin,
        COALESCE(NULLIF(trim(i.buyer_snapshot->>'legal_name'), ''), NULLIF(trim(i.buyer_snapshot->>'name'), ''), 'Customer') AS receiver_name,
        i.place_of_supply_code,
        i.place_of_supply_state,
        (i.place_of_supply_code || '-' || i.place_of_supply_state) AS pos_display,
        'N'::TEXT AS reverse_charge,
        i.invoice_number AS original_invoice_number,
        i.invoice_date AS original_invoice_date,
        cn.reason,
        COALESCE(
            (SELECT item.gst_rate FROM public.gst_invoice_items item WHERE item.invoice_id = i.id LIMIT 1),
            18.00
        )::NUMERIC(5,2) AS gst_rate,
        cn.taxable_value,
        cn.cgst_amount,
        cn.sgst_amount,
        cn.igst_amount,
        0.00::NUMERIC(12,2) AS cess_amount,
        cn.total AS total_amount
    FROM public.gst_credit_notes cn
    JOIN public.gst_invoices i ON i.id = cn.invoice_id
    WHERE cn.created_at::DATE BETWEEN p_from_date AND p_to_date
    ORDER BY cn.created_at DESC, cn.cn_number DESC;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- ============================================================================
-- 6. FUNCTION: fn_gstr1_hsn(p_from_date, p_to_date)
-- GSTR-1 Section 12: HSN Summary (Respects gst_settings.hsn_digits 4/6/8)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.fn_gstr1_hsn(
    p_from_date DATE,
    p_to_date DATE
)
RETURNS TABLE (
    hsn_code TEXT,
    description TEXT,
    uqc TEXT,
    total_quantity NUMERIC(10,2),
    total_value NUMERIC(12,2),
    gst_rate NUMERIC(5,2),
    taxable_value NUMERIC(12,2),
    igst_amount NUMERIC(12,2),
    cgst_amount NUMERIC(12,2),
    sgst_amount NUMERIC(12,2),
    cess_amount NUMERIC(12,2)
) AS $$
DECLARE
    v_digits INT := 4;
BEGIN
    SELECT COALESCE(hsn_digits, 4) INTO v_digits FROM public.gst_settings LIMIT 1;
    IF v_digits IS NULL OR v_digits NOT IN (2, 4, 6, 8) THEN
        v_digits := 4;
    END IF;

    RETURN QUERY
    SELECT
        SUBSTRING(COALESCE(NULLIF(trim(item.hsn_code), ''), '998319') FROM 1 FOR v_digits) AS hsn_code,
        MAX(item.title) AS description,
        'NOS'::TEXT AS uqc,
        ROUND(SUM(item.qty), 2) AS total_quantity,
        ROUND(SUM(item.line_total), 2) AS total_value,
        item.gst_rate,
        ROUND(SUM(item.taxable_value), 2) AS taxable_value,
        ROUND(SUM(item.igst_amount), 2) AS igst_amount,
        ROUND(SUM(item.cgst_amount), 2) AS cgst_amount,
        ROUND(SUM(item.sgst_amount), 2) AS sgst_amount,
        0.00::NUMERIC(12,2) AS cess_amount
    FROM public.gst_invoices i
    JOIN public.gst_invoice_items item ON item.invoice_id = i.id
    WHERE i.invoice_date BETWEEN p_from_date AND p_to_date
      AND i.status != 'cancelled'
    GROUP BY
        SUBSTRING(COALESCE(NULLIF(trim(item.hsn_code), ''), '998319') FROM 1 FOR v_digits),
        item.gst_rate
    ORDER BY hsn_code ASC, item.gst_rate ASC;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- ============================================================================
-- 7. FUNCTION: fn_gstr3b_summary(p_from_date, p_to_date)
-- GSTR-3B Table 3.1 Outward Taxable Supplies (Net of Credit Notes)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.fn_gstr3b_summary(
    p_from_date DATE,
    p_to_date DATE
)
RETURNS JSONB AS $$
DECLARE
    v_result JSONB;
BEGIN
    WITH gross_supplies AS (
        SELECT
            COALESCE(SUM(taxable_value), 0)::NUMERIC(14,2) AS gross_taxable,
            COALESCE(SUM(cgst_amount), 0)::NUMERIC(14,2) AS gross_cgst,
            COALESCE(SUM(sgst_amount), 0)::NUMERIC(14,2) AS gross_sgst,
            COALESCE(SUM(igst_amount), 0)::NUMERIC(14,2) AS gross_igst,
            COALESCE(SUM(cess_amount), 0)::NUMERIC(14,2) AS gross_cess
        FROM public.gst_invoices
        WHERE invoice_date BETWEEN p_from_date AND p_to_date
          AND status != 'cancelled'
    ),
    credit_notes AS (
        SELECT
            COALESCE(SUM(taxable_value), 0)::NUMERIC(14,2) AS cn_taxable,
            COALESCE(SUM(cgst_amount), 0)::NUMERIC(14,2) AS cn_cgst,
            COALESCE(SUM(sgst_amount), 0)::NUMERIC(14,2) AS cn_sgst,
            COALESCE(SUM(igst_amount), 0)::NUMERIC(14,2) AS cn_igst,
            0.00::NUMERIC(14,2) AS cn_cess
        FROM public.gst_credit_notes
        WHERE created_at::DATE BETWEEN p_from_date AND p_to_date
    )
    SELECT jsonb_build_object(
        'table_3_1_a', jsonb_build_object(
            'nature_of_supplies', '3.1(a) Outward taxable supplies (other than zero rated, nil rated and exempted)',
            'gross_taxable', g.gross_taxable,
            'cn_taxable', cn.cn_taxable,
            'net_taxable', (g.gross_taxable - cn.cn_taxable),
            'net_igst', (g.gross_igst - cn.cn_igst),
            'net_cgst', (g.gross_cgst - cn.cn_cgst),
            'net_sgst', (g.gross_sgst - cn.cn_sgst),
            'net_cess', (g.gross_cess - cn.cn_cess),
            'net_tax', ((g.gross_igst + g.gross_cgst + g.gross_sgst + g.gross_cess) - (cn.cn_igst + cn.cn_cgst + cn.cn_sgst + cn.cn_cess))
        ),
        'table_3_1_b', jsonb_build_object(
            'nature_of_supplies', '3.1(b) Outward taxable supplies (zero rated)',
            'taxable_value', 0.00,
            'igst', 0.00,
            'cess', 0.00
        ),
        'table_3_1_c', jsonb_build_object(
            'nature_of_supplies', '3.1(c) Other outward supplies (Nil rated, exempted)',
            'taxable_value', 0.00
        ),
        'table_3_1_d', jsonb_build_object(
            'nature_of_supplies', '3.1(d) Inward supplies (liable to reverse charge)',
            'taxable_value', 0.00,
            'igst', 0.00,
            'cgst', 0.00,
            'sgst', 0.00,
            'cess', 0.00
        ),
        'table_3_1_e', jsonb_build_object(
            'nature_of_supplies', '3.1(e) Non-GST outward supplies',
            'taxable_value', 0.00
        )
    ) INTO v_result
    FROM gross_supplies g, credit_notes cn;

    RETURN v_result;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- ============================================================================
-- 8. PERMISSIONS: Grant execution to authenticated users
-- ============================================================================
GRANT EXECUTE ON FUNCTION public.fn_gstr1_summary(DATE, DATE) TO authenticated;
GRANT EXECUTE ON FUNCTION public.fn_gstr1_b2b(DATE, DATE) TO authenticated;
GRANT EXECUTE ON FUNCTION public.fn_gstr1_b2cl(DATE, DATE) TO authenticated;
GRANT EXECUTE ON FUNCTION public.fn_gstr1_b2cs(DATE, DATE) TO authenticated;
GRANT EXECUTE ON FUNCTION public.fn_gstr1_cdn(DATE, DATE) TO authenticated;
GRANT EXECUTE ON FUNCTION public.fn_gstr1_hsn(DATE, DATE) TO authenticated;
GRANT EXECUTE ON FUNCTION public.fn_gstr3b_summary(DATE, DATE) TO authenticated;
