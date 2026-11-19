/**
 * GST & Records Module Types
 * Reference: GST-PRD.md Section 4, 5, 6
 */

export type TaxModel = "inclusive" | "exclusive";
export type SupplyType = "intra" | "inter";
export type InvoiceStatus = "issued" | "cancelled" | "credited";
export type CreditNoteStatus = "issued" | "cancelled";
export type CreditNoteReason =
  | "order_cancelled"
  | "rto_return"
  | "customer_return"
  | "price_correction";

export type GstExceptionReasonCode =
  | "missing_gstin"
  | "unmapped_state"
  | "missing_hsn"
  | "calculation_error"
  | "other";

export type InvoiceTrigger = "on_order_confirm" | "on_payment_success";
export type PlaceOfSupplySource = "shipping" | "billing";
export type RoundingMode = "round" | "ceil" | "floor";

export interface PartyAddress {
  address_line_1: string;
  address_line_2?: string | null;
  city: string;
  state: string;
  state_code: string;
  pin_code: string;
  country?: string;
}

export interface SellerSnapshot {
  legal_name: string;
  trade_name?: string | null;
  gstin: string;
  address: PartyAddress;
  phone?: string | null;
  email?: string | null;
  pan?: string | null;
}

export interface BuyerSnapshot {
  name: string;
  gstin?: string | null;
  phone: string;
  email?: string | null;
  shipping_address: PartyAddress;
  billing_address?: PartyAddress | null;
  place_of_supply_state: string;
  place_of_supply_code: string;
}

export interface GstSettings {
  id: string;
  enabled: boolean;
  gstin: string | null;
  legal_name: string | null;
  trade_name: string | null;
  reg_address: PartyAddress | null;
  state_code: string | null;
  state_name: string | null;
  tax_model: TaxModel;
  default_gst_rate: number;
  hsn_digits: 4 | 6 | 8;
  shipping_taxable: boolean;
  shipping_gst_rate: number;
  rounding_mode: RoundingMode;
  invoice_prefix: string;
  cn_prefix: string;
  fy_auto_reset: boolean;
  current_fy: string;
  invoice_counter: number;
  cn_counter: number;
  invoice_trigger: InvoiceTrigger;
  place_of_supply_source: PlaceOfSupplySource;
  collect_buyer_gstin: boolean;
  footer_notes: string | null;
  terms: string | null;
  signature_url: string | null;
  updated_at: string;
}

export interface GstInvoice {
  id: string;
  order_id: string;
  invoice_number: string;
  fy: string;
  invoice_date: string;
  status: InvoiceStatus;
  supply_type: SupplyType;
  place_of_supply_state: string | null;
  place_of_supply_code: string | null;
  seller_snapshot: SellerSnapshot;
  buyer_snapshot: BuyerSnapshot;
  is_b2b: boolean;
  taxable_value: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  cess_amount: number;
  total_tax: number;
  round_off: number;
  invoice_total: number;
  payment_method: string | null;
  notes: string | null;
  irn: string | null;
  irn_qr: string | null;
  meta: Record<string, any> | null;
  created_at: string;
  // Optional expanded relations
  items?: GstInvoiceItem[];
  credit_note?: GstCreditNote | null;
}

export interface GstInvoiceItem {
  id: string;
  invoice_id: string;
  line_no: number;
  product_id: string | null;
  title: string;
  sku: string | null;
  hsn_code: string | null;
  qty: number;
  unit_price: number;
  discount: number;
  taxable_value: number;
  gst_rate: number;
  cgst_rate: number;
  cgst_amount: number;
  sgst_rate: number;
  sgst_amount: number;
  igst_rate: number;
  igst_amount: number;
  line_total: number;
}

export interface GstCreditNote {
  id: string;
  cn_number: string;
  fy: string;
  invoice_id: string;
  order_id: string;
  reason: CreditNoteReason;
  taxable_value: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  total: number;
  status: CreditNoteStatus;
  created_at: string;
  // Optional expanded relations
  invoice?: GstInvoice | null;
}

export interface GstException {
  id: string;
  order_id: string;
  reason_code: GstExceptionReasonCode | string;
  detail: string | null;
  resolved: boolean;
  created_at: string;
  // Optional relation
  order?: {
    id: string;
    order_number: string;
    total: number;
    shipping_address?: any;
    created_at: string;
  };
}

export interface GstCustomColumnConfig {
  id: string;
  name: string;
  type: "formula";
  expr: string;
  format?: "currency" | "number" | "percentage" | "text";
}

export interface GstReportView {
  id: string;
  name: string;
  owner_id: string | null;
  is_store_default: boolean;
  columns: string[];
  filters: Record<string, any> | null;
  sorts: Array<{ colId: string; sort: "asc" | "desc" }> | null;
  custom_columns: GstCustomColumnConfig[] | null;
  created_at: string;
}

export interface GstAuditLog {
  id: string;
  entity: string;
  entity_id: string | null;
  action: string;
  actor_id: string | null;
  before: Record<string, any> | null;
  after: Record<string, any> | null;
  created_at: string;
}
