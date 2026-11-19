-- ============================================================================
-- NETRAVA — GST & Records Module Foundation Migration
-- Phase P1: Database Foundation & Schema Setup
-- Reference: GST-PRD.md Section 6 (Data Structure DDL) & Section 7 (Automation)
-- ============================================================================

-- Ensure pgcrypto extension is enabled
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. TABLE: gst_settings (Single-row store GST identity & tax engine configuration)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.gst_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    enabled BOOLEAN NOT NULL DEFAULT false,
    gstin TEXT,
    legal_name TEXT,
    trade_name TEXT,
    reg_address JSONB,
    state_code TEXT,
    state_name TEXT,
    tax_model TEXT NOT NULL DEFAULT 'inclusive' CHECK (tax_model IN ('inclusive', 'exclusive')),
    default_gst_rate NUMERIC(5,2) NOT NULL DEFAULT 18.00,
    hsn_digits SMALLINT NOT NULL DEFAULT 4 CHECK (hsn_digits IN (4, 6, 8)),
    shipping_taxable BOOLEAN NOT NULL DEFAULT true,
    shipping_gst_rate NUMERIC(5,2) DEFAULT 18.00,
    rounding_mode TEXT NOT NULL DEFAULT 'round' CHECK (rounding_mode IN ('round', 'ceil', 'floor')),
    invoice_prefix TEXT NOT NULL DEFAULT 'INV',
    cn_prefix TEXT NOT NULL DEFAULT 'CN',
    fy_auto_reset BOOLEAN NOT NULL DEFAULT true,
    current_fy TEXT NOT NULL DEFAULT '',
    invoice_counter INTEGER NOT NULL DEFAULT 0,
    cn_counter INTEGER NOT NULL DEFAULT 0,
    invoice_trigger TEXT NOT NULL DEFAULT 'on_order_confirm' CHECK (invoice_trigger IN ('on_order_confirm', 'on_payment_success')),
    place_of_supply_source TEXT NOT NULL DEFAULT 'shipping' CHECK (place_of_supply_source IN ('shipping', 'billing')),
    collect_buyer_gstin BOOLEAN NOT NULL DEFAULT true,
    footer_notes TEXT,
    terms TEXT,
    signature_url TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 2. TABLE: gst_invoices (Consecutive, Rule 46 compliant tax invoices)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.gst_invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES public.orders(id),
    invoice_number TEXT NOT NULL UNIQUE,          -- e.g. INV/2526/000042
    fy TEXT NOT NULL,                             -- e.g. 2526
    invoice_date DATE NOT NULL DEFAULT CURRENT_DATE,
    status TEXT NOT NULL DEFAULT 'issued' CHECK (status IN ('issued', 'cancelled', 'credited')),
    supply_type TEXT NOT NULL CHECK (supply_type IN ('intra', 'inter')),
    place_of_supply_state TEXT,
    place_of_supply_code TEXT,
    seller_snapshot JSONB NOT NULL,
    buyer_snapshot JSONB NOT NULL,
    is_b2b BOOLEAN NOT NULL DEFAULT false,
    taxable_value NUMERIC(12,2) NOT NULL,
    cgst_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    sgst_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    igst_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    cess_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    total_tax NUMERIC(12,2) NOT NULL,
    round_off NUMERIC(12,2) NOT NULL DEFAULT 0,
    invoice_total NUMERIC(12,2) NOT NULL,
    payment_method TEXT,
    notes TEXT,
    irn TEXT,                                     -- Phase 2 e-invoice
    irn_qr TEXT,                                  -- Phase 2 e-invoice
    meta JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indices on gst_invoices matching Section 6 exactly
CREATE INDEX IF NOT EXISTS idx_gst_invoices_date ON public.gst_invoices (invoice_date DESC);
CREATE INDEX IF NOT EXISTS idx_gst_invoices_order_id ON public.gst_invoices (order_id);
CREATE INDEX IF NOT EXISTS idx_gst_invoices_pos_date ON public.gst_invoices (place_of_supply_code, invoice_date);
CREATE INDEX IF NOT EXISTS idx_gst_invoices_status ON public.gst_invoices (status);
CREATE INDEX IF NOT EXISTS idx_gst_invoices_fy ON public.gst_invoices (fy);

-- ============================================================================
-- 3. TABLE: gst_invoice_items (Per-line item tax breakdown)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.gst_invoice_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id UUID NOT NULL REFERENCES public.gst_invoices(id) ON DELETE CASCADE,
    line_no INT NOT NULL,
    product_id UUID,
    title TEXT NOT NULL,
    sku TEXT,
    hsn_code TEXT,
    qty NUMERIC(10,2) NOT NULL,
    unit_price NUMERIC(12,2) NOT NULL,
    discount NUMERIC(12,2) NOT NULL DEFAULT 0,
    taxable_value NUMERIC(12,2) NOT NULL,
    gst_rate NUMERIC(5,2) NOT NULL,
    cgst_rate NUMERIC(5,2) DEFAULT 0,
    cgst_amount NUMERIC(12,2) DEFAULT 0,
    sgst_rate NUMERIC(5,2) DEFAULT 0,
    sgst_amount NUMERIC(12,2) DEFAULT 0,
    igst_rate NUMERIC(5,2) DEFAULT 0,
    igst_amount NUMERIC(12,2) DEFAULT 0,
    line_total NUMERIC(12,2) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_gst_invoice_items_invoice_id ON public.gst_invoice_items (invoice_id);
CREATE INDEX IF NOT EXISTS idx_gst_invoice_items_hsn ON public.gst_invoice_items (hsn_code);

-- ============================================================================
-- 4. TABLE: gst_credit_notes (Credit notes for cancellations, RTO, and returns)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.gst_credit_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cn_number TEXT NOT NULL UNIQUE,               -- e.g. CN/2526/000001
    fy TEXT NOT NULL,
    invoice_id UUID NOT NULL REFERENCES public.gst_invoices(id),
    order_id UUID NOT NULL REFERENCES public.orders(id),
    reason TEXT NOT NULL CHECK (reason IN ('order_cancelled', 'rto_return', 'customer_return', 'price_correction')),
    taxable_value NUMERIC(12,2) NOT NULL,
    cgst_amount NUMERIC(12,2) DEFAULT 0,
    sgst_amount NUMERIC(12,2) DEFAULT 0,
    igst_amount NUMERIC(12,2) DEFAULT 0,
    total NUMERIC(12,2) NOT NULL,
    status TEXT NOT NULL DEFAULT 'issued' CHECK (status IN ('issued', 'cancelled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gst_credit_notes_invoice_id ON public.gst_credit_notes (invoice_id);
CREATE INDEX IF NOT EXISTS idx_gst_credit_notes_order_id ON public.gst_credit_notes (order_id);
CREATE INDEX IF NOT EXISTS idx_gst_credit_notes_created_at ON public.gst_credit_notes (created_at DESC);

-- ============================================================================
-- 5. TABLE: gst_exceptions (Orders that failed automated invoicing)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.gst_exceptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES public.orders(id),
    reason_code TEXT NOT NULL,                    -- missing_gstin | unmapped_state | missing_hsn | rate_calculation_error
    detail TEXT,
    resolved BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gst_exceptions_order_id ON public.gst_exceptions (order_id);
CREATE INDEX IF NOT EXISTS idx_gst_exceptions_resolved ON public.gst_exceptions (resolved);

-- ============================================================================
-- 6. TABLE: gst_report_views (Saved spreadsheet presets: columns, filters, sorts)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.gst_report_views (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    owner_id UUID,
    is_store_default BOOLEAN DEFAULT false,
    columns JSONB NOT NULL,
    filters JSONB,
    sorts JSONB,
    custom_columns JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gst_report_views_owner ON public.gst_report_views (owner_id);
CREATE INDEX IF NOT EXISTS idx_gst_report_views_default ON public.gst_report_views (is_store_default);

-- ============================================================================
-- 7. TABLE: gst_audit_log (Audit trail on all GST setting / CN / manual mutations)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.gst_audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity TEXT NOT NULL,                         -- gst_settings | gst_invoices | gst_credit_notes | gst_exceptions
    entity_id UUID,
    action TEXT NOT NULL,                         -- update | cancel | credit | retry
    actor_id UUID,
    before JSONB,
    after JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gst_audit_log_entity ON public.gst_audit_log (entity, entity_id);
CREATE INDEX IF NOT EXISTS idx_gst_audit_log_created_at ON public.gst_audit_log (created_at DESC);

-- ============================================================================
-- 8. ORDER & PRODUCT TABLE EXTENSIONS (Section 6)
-- ============================================================================
-- Orders extensions
ALTER TABLE public.orders
    ADD COLUMN IF NOT EXISTS gst_invoice_id UUID REFERENCES public.gst_invoices(id),
    ADD COLUMN IF NOT EXISTS place_of_supply_code TEXT,
    ADD COLUMN IF NOT EXISTS buyer_gstin TEXT;

CREATE INDEX IF NOT EXISTS idx_orders_gst_invoice_id ON public.orders(gst_invoice_id);
CREATE INDEX IF NOT EXISTS idx_orders_pos_code ON public.orders(place_of_supply_code);

-- Products extensions
ALTER TABLE public.products
    ADD COLUMN IF NOT EXISTS hsn_code TEXT,
    ADD COLUMN IF NOT EXISTS gst_rate NUMERIC(5,2),
    ADD COLUMN IF NOT EXISTS cess_rate NUMERIC(5,2) DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_products_hsn_code ON public.products(hsn_code);

-- ============================================================================
-- 9. ROW LEVEL SECURITY (RLS) POLICIES
-- Strict role guard: full access allowed only for 'admin' and 'manager'
-- ============================================================================
ALTER TABLE public.gst_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gst_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gst_invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gst_credit_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gst_exceptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gst_report_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gst_audit_log ENABLE ROW LEVEL SECURITY;

-- 9A. gst_settings policies
DROP POLICY IF EXISTS "Admin and Manager access for gst_settings" ON public.gst_settings;
CREATE POLICY "Admin and Manager access for gst_settings"
    ON public.gst_settings
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
              AND profiles.role IN ('admin', 'manager')
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
              AND profiles.role IN ('admin', 'manager')
        )
    );

-- 9B. gst_invoices policies
DROP POLICY IF EXISTS "Admin and Manager access for gst_invoices" ON public.gst_invoices;
CREATE POLICY "Admin and Manager access for gst_invoices"
    ON public.gst_invoices
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
              AND profiles.role IN ('admin', 'manager')
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
              AND profiles.role IN ('admin', 'manager')
        )
    );

-- 9C. gst_invoice_items policies
DROP POLICY IF EXISTS "Admin and Manager access for gst_invoice_items" ON public.gst_invoice_items;
CREATE POLICY "Admin and Manager access for gst_invoice_items"
    ON public.gst_invoice_items
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
              AND profiles.role IN ('admin', 'manager')
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
              AND profiles.role IN ('admin', 'manager')
        )
    );

-- 9D. gst_credit_notes policies
DROP POLICY IF EXISTS "Admin and Manager access for gst_credit_notes" ON public.gst_credit_notes;
CREATE POLICY "Admin and Manager access for gst_credit_notes"
    ON public.gst_credit_notes
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
              AND profiles.role IN ('admin', 'manager')
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
              AND profiles.role IN ('admin', 'manager')
        )
    );

-- 9E. gst_exceptions policies
DROP POLICY IF EXISTS "Admin and Manager access for gst_exceptions" ON public.gst_exceptions;
CREATE POLICY "Admin and Manager access for gst_exceptions"
    ON public.gst_exceptions
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
              AND profiles.role IN ('admin', 'manager')
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
              AND profiles.role IN ('admin', 'manager')
        )
    );

-- 9F. gst_report_views policies
DROP POLICY IF EXISTS "Admin and Manager access for gst_report_views" ON public.gst_report_views;
CREATE POLICY "Admin and Manager access for gst_report_views"
    ON public.gst_report_views
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
              AND profiles.role IN ('admin', 'manager')
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
              AND profiles.role IN ('admin', 'manager')
        )
    );

-- 9G. gst_audit_log policies
DROP POLICY IF EXISTS "Admin and Manager access for gst_audit_log" ON public.gst_audit_log;
CREATE POLICY "Admin and Manager access for gst_audit_log"
    ON public.gst_audit_log
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
              AND profiles.role IN ('admin', 'manager')
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
              AND profiles.role IN ('admin', 'manager')
        )
    );

-- ============================================================================
-- 10. DEFAULT SINGLE-ROW INSERTION FOR gst_settings (Task 3)
-- ============================================================================
INSERT INTO public.gst_settings (
    id,
    enabled,
    tax_model,
    default_gst_rate,
    hsn_digits,
    shipping_taxable,
    shipping_gst_rate,
    rounding_mode,
    invoice_prefix,
    cn_prefix,
    fy_auto_reset,
    current_fy,
    invoice_counter,
    cn_counter,
    invoice_trigger,
    place_of_supply_source,
    collect_buyer_gstin,
    footer_notes,
    terms
) VALUES (
    '00000000-0000-0000-0000-000000000001',
    false,
    'inclusive',
    18.00,
    4,
    true,
    18.00,
    'round',
    'INV',
    'CN',
    true,
    '',
    0,
    0,
    'on_order_confirm',
    'shipping',
    true,
    'Thank you for your business. For customer care, email support@netrava.in',
    'Goods once sold are subject to store return & warranty policy.'
)
ON CONFLICT (id) DO NOTHING;
