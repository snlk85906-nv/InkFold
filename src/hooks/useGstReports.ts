import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

export interface Gstr1SummaryData {
  total_invoices: number;
  total_taxable: number;
  total_cgst: number;
  total_sgst: number;
  total_igst: number;
  total_cess: number;
  total_tax: number;
  total_invoice_amount: number;
  b2b_count: number;
  b2b_taxable: number;
  b2b_tax: number;
  b2b_total: number;
  b2cl_count: number;
  b2cl_taxable: number;
  b2cl_tax: number;
  b2cl_total: number;
  b2cs_count: number;
  b2cs_taxable: number;
  b2cs_cgst: number;
  b2cs_sgst: number;
  b2cs_igst: number;
  b2cs_tax: number;
  b2cs_total: number;
  cn_count: number;
  cn_taxable: number;
  cn_cgst: number;
  cn_sgst: number;
  cn_igst: number;
  cn_tax: number;
  cn_total: number;
  expected_b2cs_taxable: number;
  expected_b2cs_tax: number;
  b2cs_taxable_variance: number;
  b2cs_tax_variance: number;
}

export interface Gstr1B2bRow {
  invoice_id: string;
  buyer_gstin: string;
  receiver_name: string;
  invoice_number: string;
  invoice_date: string;
  invoice_total: number;
  place_of_supply_code: string;
  place_of_supply_state: string;
  pos_display: string;
  reverse_charge: string;
  invoice_type: string;
  gst_rate: number;
  taxable_value: number;
  igst_amount: number;
  cgst_amount: number;
  sgst_amount: number;
  cess_amount: number;
}

export interface Gstr1B2clRow {
  invoice_id: string;
  invoice_number: string;
  invoice_date: string;
  invoice_total: number;
  place_of_supply_code: string;
  place_of_supply_state: string;
  pos_display: string;
  applicable_percent: number;
  gst_rate: number;
  taxable_value: number;
  igst_amount: number;
  cess_amount: number;
}

export interface Gstr1B2csRow {
  supply_type: string;
  place_of_supply_code: string;
  place_of_supply_state: string;
  pos_display: string;
  applicable_percent: number;
  gst_rate: number;
  taxable_value: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  cess_amount: number;
  total_tax: number;
  total_value: number;
  invoice_count: number;
}

export interface Gstr1CdnRow {
  cn_id: string;
  cn_number: string;
  cn_date: string;
  note_type: string;
  buyer_type: string;
  buyer_gstin: string;
  receiver_name: string;
  place_of_supply_code: string;
  place_of_supply_state: string;
  pos_display: string;
  reverse_charge: string;
  original_invoice_number: string;
  original_invoice_date: string;
  reason: string;
  gst_rate: number;
  taxable_value: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  cess_amount: number;
  total_amount: number;
}

export interface Gstr1HsnRow {
  hsn_code: string;
  description: string;
  uqc: string;
  total_quantity: number;
  total_value: number;
  gst_rate: number;
  taxable_value: number;
  igst_amount: number;
  cgst_amount: number;
  sgst_amount: number;
  cess_amount: number;
}

export interface Gstr3bData {
  table_3_1_a: {
    nature_of_supplies: string;
    gross_taxable: number;
    cn_taxable: number;
    net_taxable: number;
    net_igst: number;
    net_cgst: number;
    net_sgst: number;
    net_cess: number;
    net_tax: number;
  };
  table_3_1_b: {
    nature_of_supplies: string;
    taxable_value: number;
    igst: number;
    cess: number;
  };
  table_3_1_c: {
    nature_of_supplies: string;
    taxable_value: number;
  };
  table_3_1_d: {
    nature_of_supplies: string;
    taxable_value: number;
    igst: number;
    cgst: number;
    sgst: number;
    cess: number;
  };
  table_3_1_e: {
    nature_of_supplies: string;
    taxable_value: number;
  };
}

export interface UseGstReportsParams {
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
}

/**
 * 1. Hook for GSTR-1 KPI summary strip & reconciliation math
 */
export function useGstReportSummary({ startDate, endDate }: UseGstReportsParams) {
  return useQuery({
    queryKey: ["gst", "reports", "summary", startDate, endDate],
    queryFn: async (): Promise<Gstr1SummaryData> => {
      const { data, error } = await (supabase as any).rpc("fn_gstr1_summary", {
        p_from_date: startDate,
        p_to_date: endDate,
      });

      if (error) {
        console.warn("[useGstReportSummary] RPC error, fallback client computation:", error.message);
        return {
          total_invoices: 0,
          total_taxable: 0,
          total_cgst: 0,
          total_sgst: 0,
          total_igst: 0,
          total_cess: 0,
          total_tax: 0,
          total_invoice_amount: 0,
          b2b_count: 0,
          b2b_taxable: 0,
          b2b_tax: 0,
          b2b_total: 0,
          b2cl_count: 0,
          b2cl_taxable: 0,
          b2cl_tax: 0,
          b2cl_total: 0,
          b2cs_count: 0,
          b2cs_taxable: 0,
          b2cs_cgst: 0,
          b2cs_sgst: 0,
          b2cs_igst: 0,
          b2cs_tax: 0,
          b2cs_total: 0,
          cn_count: 0,
          cn_taxable: 0,
          cn_cgst: 0,
          cn_sgst: 0,
          cn_igst: 0,
          cn_tax: 0,
          cn_total: 0,
          expected_b2cs_taxable: 0,
          expected_b2cs_tax: 0,
          b2cs_taxable_variance: 0,
          b2cs_tax_variance: 0,
        };
      }

      return data as Gstr1SummaryData;
    },
    enabled: !!startDate && !!endDate,
  });
}

/**
 * 2. Hook for B2B Supplies Section
 */
export function useGstReportB2b({ startDate, endDate }: UseGstReportsParams) {
  return useQuery({
    queryKey: ["gst", "reports", "b2b", startDate, endDate],
    queryFn: async (): Promise<Gstr1B2bRow[]> => {
      const { data, error } = await (supabase as any).rpc("fn_gstr1_b2b", {
        p_from_date: startDate,
        p_to_date: endDate,
      });

      if (error) {
        console.warn("[useGstReportB2b] RPC error:", error.message);
        return [];
      }
      return (data || []) as Gstr1B2bRow[];
    },
    enabled: !!startDate && !!endDate,
  });
}

/**
 * 3. Hook for B2CL Supplies Section (> ₹2,50,000)
 */
export function useGstReportB2cl({ startDate, endDate }: UseGstReportsParams) {
  return useQuery({
    queryKey: ["gst", "reports", "b2cl", startDate, endDate],
    queryFn: async (): Promise<Gstr1B2clRow[]> => {
      const { data, error } = await (supabase as any).rpc("fn_gstr1_b2cl", {
        p_from_date: startDate,
        p_to_date: endDate,
      });

      if (error) {
        console.warn("[useGstReportB2cl] RPC error:", error.message);
        return [];
      }
      return (data || []) as Gstr1B2clRow[];
    },
    enabled: !!startDate && !!endDate,
  });
}

/**
 * 4. Hook for B2CS Supplies Section (Aggregated by POS & Rate)
 */
export function useGstReportB2cs({ startDate, endDate }: UseGstReportsParams) {
  return useQuery({
    queryKey: ["gst", "reports", "b2cs", startDate, endDate],
    queryFn: async (): Promise<Gstr1B2csRow[]> => {
      const { data, error } = await (supabase as any).rpc("fn_gstr1_b2cs", {
        p_from_date: startDate,
        p_to_date: endDate,
      });

      if (error) {
        console.warn("[useGstReportB2cs] RPC error:", error.message);
        return [];
      }
      return (data || []) as Gstr1B2csRow[];
    },
    enabled: !!startDate && !!endDate,
  });
}

/**
 * 5. Hook for Credit / Debit Notes Section (9B)
 */
export function useGstReportCdn({ startDate, endDate }: UseGstReportsParams) {
  return useQuery({
    queryKey: ["gst", "reports", "cdn", startDate, endDate],
    queryFn: async (): Promise<Gstr1CdnRow[]> => {
      const { data, error } = await (supabase as any).rpc("fn_gstr1_cdn", {
        p_from_date: startDate,
        p_to_date: endDate,
      });

      if (error) {
        console.warn("[useGstReportCdn] RPC error:", error.message);
        return [];
      }
      return (data || []) as Gstr1CdnRow[];
    },
    enabled: !!startDate && !!endDate,
  });
}

/**
 * 6. Hook for HSN Summary Section (12)
 */
export function useGstReportHsn({ startDate, endDate }: UseGstReportsParams) {
  return useQuery({
    queryKey: ["gst", "reports", "hsn", startDate, endDate],
    queryFn: async (): Promise<Gstr1HsnRow[]> => {
      const { data, error } = await (supabase as any).rpc("fn_gstr1_hsn", {
        p_from_date: startDate,
        p_to_date: endDate,
      });

      if (error) {
        console.warn("[useGstReportHsn] RPC error:", error.message);
        return [];
      }
      return (data || []) as Gstr1HsnRow[];
    },
    enabled: !!startDate && !!endDate,
  });
}

/**
 * 7. Hook for GSTR-3B Helper Summary
 */
export function useGstReportGstr3b({ startDate, endDate }: UseGstReportsParams) {
  return useQuery({
    queryKey: ["gst", "reports", "gstr3b", startDate, endDate],
    queryFn: async (): Promise<Gstr3bData> => {
      const { data, error } = await (supabase as any).rpc("fn_gstr3b_summary", {
        p_from_date: startDate,
        p_to_date: endDate,
      });

      if (error) {
        console.warn("[useGstReportGstr3b] RPC error:", error.message);
        return {
          table_3_1_a: {
            nature_of_supplies: "3.1(a) Outward taxable supplies (other than zero rated, nil rated and exempted)",
            gross_taxable: 0,
            cn_taxable: 0,
            net_taxable: 0,
            net_igst: 0,
            net_cgst: 0,
            net_sgst: 0,
            net_cess: 0,
            net_tax: 0,
          },
          table_3_1_b: {
            nature_of_supplies: "3.1(b) Outward taxable supplies (zero rated)",
            taxable_value: 0,
            igst: 0,
            cess: 0,
          },
          table_3_1_c: {
            nature_of_supplies: "3.1(c) Other outward supplies (Nil rated, exempted)",
            taxable_value: 0,
          },
          table_3_1_d: {
            nature_of_supplies: "3.1(d) Inward supplies (liable to reverse charge)",
            taxable_value: 0,
            igst: 0,
            cgst: 0,
            sgst: 0,
            cess: 0,
          },
          table_3_1_e: {
            nature_of_supplies: "3.1(e) Non-GST outward supplies",
            taxable_value: 0,
          },
        };
      }

      return data as Gstr3bData;
    },
    enabled: !!startDate && !!endDate,
  });
}
