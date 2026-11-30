import type { Order } from "@/types/database";
import type { StoreInfo, TaxConfig } from "@/types/storeSettings";
import type { GstSettings } from "@/types/gst";
import { generateBarcodeSvgData } from "@/utils/barcode";
import {
  getGstStateCode,
  numberToWordsIndian,
  calculateGstBreakdown,
} from "@/utils/gstUtils";
import {
  sanitizePrintTemplateCss,
  sanitizePrintTemplateHtml,
} from "@/utils/sanitize";

export interface PrintTemplateItemContext {
  index: number;
  product_name: string;
  variant_name: string;
  sku: string;
  hsn: string;
  quantity: number;
  unit_price: string;
  total_price: string;
}

export interface PrintTemplateContext {
  invoice_number: string;
  order: {
    order_number: string;
    date: string;
    status: string;
    payment_method: string;
    payment_status: string;
    is_prepaid: boolean;
    is_cod: boolean;
    payment_label: string;
    cod_amount: string;
    subtotal: string;
    discount_amount: string;
    shipping_amount: string;
    tax_amount: string;
    total: string;
    total_words: string;
    currency_symbol: string;
    tracking_number: string;
    awb: string;
    carrier: string;
    courier_short: string;
    routing_code: string;
    notes: string;
    coupon_code: string;
    items_count: number;
  };
  customer: {
    full_name: string;
    email: string;
    phone: string;
  };
  shipping: {
    full_name: string;
    phone: string;
    address_line_1: string;
    address_line_2: string;
    city: string;
    state: string;
    state_code: string;
    pin_code: string;
    formatted_pin: string;
    country: string;
  };
  billing: {
    full_name: string;
    phone: string;
    address_line_1: string;
    address_line_2: string;
    city: string;
    state: string;
    state_code: string;
    pin_code: string;
    country: string;
  };
  store: {
    store_name: string;
    legal_name: string;
    gstin: string;
    email: string;
    phone: string;
    address_line_1: string;
    address_line_2: string;
    city: string;
    state: string;
    state_code: string;
    pincode: string;
    country: string;
  };
  gst: {
    rate: number;
    hsn_default: string;
    is_inter_state: boolean;
    supply_type: string;
    taxable_amount: string;
    cgst: string;
    sgst: string;
    igst: string;
    cgst_rate: string;
    sgst_rate: string;
    igst_rate: string;
    total_tax: string;
  };
  items: PrintTemplateItemContext[];
  is_cod: boolean;
  is_prepaid: boolean;
  is_inter_state: boolean;
  awb: string;
}

export function generateBarcodeSvgString(
  value: string,
  height = 44,
  barWidth = 1.6
): string {
  if (!value) return "";
  try {
    const { totalWidth, bars } = generateBarcodeSvgData(value, barWidth, height);
    const rects = bars
      .map(
        (bar) =>
          `<rect x="${bar.x}" y="0" width="${bar.width}" height="${height}" fill="#000000" />`
      )
      .join("");
    return `<svg width="${totalWidth}" height="${height}" viewBox="0 0 ${totalWidth} ${height}" xmlns="http://www.w3.org/2000/svg" style="max-width:100%;height:auto;display:block;margin:0 auto;">${rects}</svg>`;
  } catch {
    return `<span style="font-family:monospace;font-weight:700;border:1px solid #000;padding:2px 6px;">${escapeHtml(value)}</span>`;
  }
}

export function buildPrintTemplateContext(
  order: Order & {
    order_items?: any[];
    customer?: {
      full_name?: string | null;
      email?: string | null;
      phone?: string | null;
    } | null;
  },
  storeInfo?: StoreInfo | null,
  taxConfig?: TaxConfig | null,
  gstSettings?: GstSettings | null
): PrintTemplateContext {
  const storeName = storeInfo?.store_name || "NETRAVA";
  const legalName = gstSettings?.legal_name || storeInfo?.legal_name || "NETRAVA Tech Pvt. Ltd.";
  const storeAddress = storeInfo?.address || {
    line1: "123 Health Innovation Boulevard",
    line2: "Medical Tech Park",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "400001",
    country: "India",
  };
  const supplierState = gstSettings?.state_name || storeAddress.state || "Maharashtra";
  const supplierStateCode = gstSettings?.state_code || getGstStateCode(supplierState);
  const storeGstin = gstSettings?.gstin || "27AABCN1234F1Z5";

  const shippingAddr = order.shipping_address || ({} as any);
  const billingAddr = order.billing_address || shippingAddr;
  const buyerState = shippingAddr.state || "Karnataka";
  const buyerStateCode = getGstStateCode(buyerState);
  const isInterState =
    supplierState.toLowerCase().trim() !== buyerState.toLowerCase().trim();

  const gstRate = taxConfig?.gst_rate || gstSettings?.default_gst_rate || 18;
  const hsnDefault = taxConfig?.hsn_code_default || "9019";
  const gstBreakdown = calculateGstBreakdown(
    order.total,
    gstRate,
    supplierState,
    buyerState
  );

  const isPrepaid =
    order.payment_status === "paid" || order.payment_method !== "cod";
  const isCod = !isPrepaid;
  const codAmount = isPrepaid ? 0 : order.total;
  const awb = order.tracking_number || order.order_number;
  const courierName = order.carrier || "Express Courier";
  const courierShort = courierName.split("(")[0].trim().toUpperCase();

  const destPin = shippingAddr.pin_code || "000000";
  const formattedPin =
    destPin.length === 6 ? `${destPin.slice(0, 3)} ${destPin.slice(3)}` : destPin;
  const destCity = shippingAddr.city || "HUB";
  const routingCode = `${destCity.slice(0, 3).toUpperCase()}/${destPin.slice(0, 3)}`;

  const orderDate = new Date(order.created_at).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const rawItems = order.order_items || [];
  const items: PrintTemplateItemContext[] = rawItems.map((item, idx) => {
    const unitPrice = Number(item.unit_price || 0);
    const qty = Number(item.quantity || 1);
    const lineTotal = Number(item.total_price ?? unitPrice * qty);
    return {
      index: idx + 1,
      product_name: item.product_name || "Item",
      variant_name: item.variant_name || "",
      sku: item.sku || "-",
      hsn: item.hsn_code || hsnDefault,
      quantity: qty,
      unit_price: unitPrice.toFixed(2),
      total_price: lineTotal.toFixed(2),
    };
  });

  const itemsCount = items.reduce((sum, it) => sum + it.quantity, 0);

  return {
    invoice_number: `INV-${order.order_number}`,
    order: {
      order_number: order.order_number,
      date: orderDate,
      status: order.status,
      payment_method: order.payment_method,
      payment_status: order.payment_status,
      is_prepaid: isPrepaid,
      is_cod: isCod,
      payment_label: isPrepaid ? "PREPAID" : "CASH ON DELIVERY (COD)",
      cod_amount: codAmount.toFixed(2),
      subtotal: Number(order.subtotal || 0).toFixed(2),
      discount_amount: Number(order.discount_amount || 0).toFixed(2),
      shipping_amount: Number(order.shipping_amount || 0).toFixed(2),
      tax_amount: Number(order.tax_amount || 0).toFixed(2),
      total: Number(order.total || 0).toFixed(2),
      total_words: numberToWordsIndian(Math.round(Number(order.total || 0))),
      currency_symbol: "₹",
      tracking_number: order.tracking_number || "",
      awb,
      carrier: courierName,
      courier_short: courierShort,
      routing_code: routingCode,
      notes: order.notes || "",
      coupon_code: order.coupon_code || "",
      items_count: itemsCount,
    },
    customer: {
      full_name:
        shippingAddr.full_name || order.customer?.full_name || "Customer",
      email: order.email || order.customer?.email || "",
      phone: shippingAddr.phone || order.phone || order.customer?.phone || "",
    },
    shipping: {
      full_name: shippingAddr.full_name || "Customer",
      phone: shippingAddr.phone || order.phone || "",
      address_line_1: shippingAddr.address_line_1 || "",
      address_line_2: shippingAddr.address_line_2 || "",
      city: shippingAddr.city || "",
      state: buyerState,
      state_code: buyerStateCode,
      pin_code: destPin,
      formatted_pin: formattedPin,
      country: shippingAddr.country || "India",
    },
    billing: {
      full_name: billingAddr.full_name || shippingAddr.full_name || "Customer",
      phone: billingAddr.phone || shippingAddr.phone || order.phone || "",
      address_line_1: billingAddr.address_line_1 || "",
      address_line_2: billingAddr.address_line_2 || "",
      city: billingAddr.city || "",
      state: billingAddr.state || buyerState,
      state_code: getGstStateCode(billingAddr.state || buyerState),
      pin_code: billingAddr.pin_code || destPin,
      country: billingAddr.country || "India",
    },
    store: {
      store_name: storeName,
      legal_name: legalName,
      gstin: storeGstin,
      email: storeInfo?.support_email || storeInfo?.contact_email || "support@netrava.in",
      phone: storeInfo?.contact_phone || "+91-9876543210",
      address_line_1: storeAddress.line1 || "",
      address_line_2: storeAddress.line2 || "",
      city: storeAddress.city || "",
      state: supplierState,
      state_code: supplierStateCode,
      pincode: storeAddress.pincode || "",
      country: storeAddress.country || "India",
    },
    gst: {
      rate: gstRate,
      hsn_default: hsnDefault,
      is_inter_state: isInterState,
      supply_type: isInterState ? "Inter-State (IGST)" : "Intra-State (CGST + SGST)",
      taxable_amount: gstBreakdown.taxableAmount.toFixed(2),
      cgst: gstBreakdown.cgstAmount.toFixed(2),
      sgst: gstBreakdown.sgstAmount.toFixed(2),
      igst: gstBreakdown.igstAmount.toFixed(2),
      cgst_rate: gstBreakdown.cgstRate.toFixed(1),
      sgst_rate: gstBreakdown.sgstRate.toFixed(1),
      igst_rate: gstBreakdown.igstRate.toFixed(1),
      total_tax: gstBreakdown.totalTax.toFixed(2),
    },
    items,
    is_cod: isCod,
    is_prepaid: isPrepaid,
    is_inter_state: isInterState,
    awb,
  };
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function resolvePath(obj: Record<string, any>, path: string): unknown {
  const parts = path.trim().split(".");
  let current: any = obj;
  for (const part of parts) {
    if (current == null || typeof current !== "object") return undefined;
    current = current[part];
  }
  return current;
}

function interpolateBlock(template: string, scope: Record<string, any>): string {
  let output = template;

  // 1. {{#each arrayPath}}...{{/each}}
  output = output.replace(
    /\{\{#each\s+([\w.]+)\s*\}\}([\s\S]*?)\{\{\/each\}\}/g,
    (_, path: string, inner: string) => {
      const arr = resolvePath(scope, path);
      if (!Array.isArray(arr)) return "";
      return arr
        .map((item, idx) => {
          const itemScope =
            typeof item === "object" && item !== null
              ? { ...scope, ...item, "@index": idx + 1 }
              : { ...scope, this: item, "@index": idx + 1 };
          return interpolateBlock(inner, itemScope);
        })
        .join("");
    }
  );

  // 2. {{#if conditionPath}}...{{else}}...{{/if}} and {{#if conditionPath}}...{{/if}}
  output = output.replace(
    /\{\{#if\s+([\w.]+)\s*\}\}([\s\S]*?)\{\{\/if\}\}/g,
    (_, path: string, inner: string) => {
      const val = resolvePath(scope, path);
      const isTruthy = Array.isArray(val) ? val.length > 0 : Boolean(val);
      const elseParts = inner.split(/\{\{else\}\}/);
      if (isTruthy) {
        return interpolateBlock(elseParts[0], scope);
      }
      return elseParts[1] ? interpolateBlock(elseParts[1], scope) : "";
    }
  );

  // 3. {{{barcode:path}}} or {{barcode:path}}
  output = output.replace(
    /\{\{\{?barcode:([\w.]+)\s*\}\}\}?/g,
    (_, path: string) => {
      const val = resolvePath(scope, path);
      return val ? generateBarcodeSvgString(String(val)) : "";
    }
  );

  // 4. {{{rawPath}}} (un-escaped, sanitized later)
  output = output.replace(/\{\{\{\s*([\w.@]+)\s*\}\}\}/g, (_, path: string) => {
    const val = resolvePath(scope, path);
    return val === undefined || val === null ? "" : String(val);
  });

  // 5. {{escapedPath}}
  output = output.replace(/\{\{\s*([\w.@]+)\s*\}\}/g, (_, path: string) => {
    const val = resolvePath(scope, path);
    return val === undefined || val === null ? "" : escapeHtml(String(val));
  });

  return output;
}

/**
 * Renders and sanitizes a custom HTML/CSS print template with order context.
 */
export function renderPrintTemplate(
  htmlTemplate: string,
  cssTemplate: string,
  context: PrintTemplateContext
): { html: string; css: string } {
  const interpolatedHtml = interpolateBlock(htmlTemplate, context as unknown as Record<string, any>);
  return {
    html: sanitizePrintTemplateHtml(interpolatedHtml),
    css: sanitizePrintTemplateCss(cssTemplate),
  };
}

/**
 * Splits a standalone uploaded .html file (which may contain <style> and <body>)
 * into separate html_content and css_content strings.
 */
export function splitCombinedHtmlUpload(rawHtml: string): {
  html: string;
  css: string;
} {
  if (typeof window === "undefined" || !window.DOMParser) {
    return { html: rawHtml, css: "" };
  }

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(rawHtml, "text/html");
    const styles: string[] = [];

    doc.querySelectorAll("style").forEach((styleEl) => {
      if (styleEl.textContent) {
        styles.push(styleEl.textContent.trim());
      }
      styleEl.remove();
    });

    const bodyHtml = doc.body?.innerHTML?.trim() || rawHtml;
    return {
      html: bodyHtml,
      css: styles.join("\n\n"),
    };
  } catch {
    return { html: rawHtml, css: "" };
  }
}

export interface TemplateVariableDoc {
  token: string;
  label: string;
  category: "Order" | "Shipping" | "Store & GST" | "Items & Logic";
}

export const TEMPLATE_VARIABLES_REFERENCE: TemplateVariableDoc[] = [
  { token: "{{order.order_number}}", label: "Order Number", category: "Order" },
  { token: "{{invoice_number}}", label: "Invoice Number (INV-...)", category: "Order" },
  { token: "{{order.date}}", label: "Order Date", category: "Order" },
  { token: "{{order.awb}}", label: "AWB / Tracking Number", category: "Order" },
  { token: "{{{{{barcode:order.awb}}}}}", label: "AWB SVG Barcode", category: "Order" },
  { token: "{{order.courier_short}}", label: "Courier Name", category: "Order" },
  { token: "{{order.routing_code}}", label: "Routing Hub Code", category: "Order" },
  { token: "{{order.payment_label}}", label: "PREPAID / COD Banner", category: "Order" },
  { token: "{{order.cod_amount}}", label: "COD Collect Amount", category: "Order" },
  { token: "{{order.total}}", label: "Grand Total", category: "Order" },
  { token: "{{order.total_words}}", label: "Total in Words", category: "Order" },
  { token: "{{shipping.full_name}}", label: "Recipient Name", category: "Shipping" },
  { token: "{{shipping.phone}}", label: "Recipient Phone", category: "Shipping" },
  { token: "{{shipping.address_line_1}}", label: "Address Line 1", category: "Shipping" },
  { token: "{{shipping.address_line_2}}", label: "Address Line 2", category: "Shipping" },
  { token: "{{shipping.city}}", label: "City", category: "Shipping" },
  { token: "{{shipping.state}}", label: "State", category: "Shipping" },
  { token: "{{shipping.formatted_pin}}", label: "Formatted PIN Code", category: "Shipping" },
  { token: "{{store.store_name}}", label: "Store Name", category: "Store & GST" },
  { token: "{{store.legal_name}}", label: "Legal Company Name", category: "Store & GST" },
  { token: "{{store.gstin}}", label: "Store GSTIN", category: "Store & GST" },
  { token: "{{gst.taxable_amount}}", label: "Taxable Value", category: "Store & GST" },
  { token: "{{gst.cgst}}", label: "CGST Amount", category: "Store & GST" },
  { token: "{{gst.sgst}}", label: "SGST Amount", category: "Store & GST" },
  { token: "{{gst.igst}}", label: "IGST Amount", category: "Store & GST" },
  { token: "{{#each items}}...{{/each}}", label: "Loop Order Items", category: "Items & Logic" },
  { token: "{{#if is_cod}}...{{else}}...{{/if}}", label: "COD vs Prepaid Block", category: "Items & Logic" },
];
