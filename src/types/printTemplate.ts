import type { InvoicePageSize, LabelPageSize } from "@/utils/printDocument";

export type PrintTemplateCategory = "invoice" | "shipping_label";

export interface PrintTemplate {
  id: string;
  name: string;
  description: string;
  type: PrintTemplateCategory;
  html_content: string;
  css_content: string;
  default_page_size: InvoicePageSize | LabelPageSize;
  is_default: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreatePrintTemplateInput {
  name: string;
  description?: string;
  type: PrintTemplateCategory;
  html_content: string;
  css_content?: string;
  default_page_size: InvoicePageSize | LabelPageSize;
  is_default?: boolean;
  is_active?: boolean;
}

export interface UpdatePrintTemplateInput {
  id: string;
  name?: string;
  description?: string;
  type?: PrintTemplateCategory;
  html_content?: string;
  css_content?: string;
  default_page_size?: InvoicePageSize | LabelPageSize;
  is_default?: boolean;
  is_active?: boolean;
}
