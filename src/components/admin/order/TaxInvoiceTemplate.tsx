import React from "react";
import type { Order } from "@/types/database";
import type { StoreInfo, TaxConfig } from "@/types/storeSettings";
import { formatPrice } from "@/lib/utils";
import {
  getGstStateCode,
  numberToWordsIndian,
  calculateGstBreakdown,
} from "@/utils/gstUtils";
import { Barcode } from "@/components/common/Barcode";

interface TaxInvoiceTemplateProps {
  order: Order & {
    order_items?: any[];
    customer?: {
      full_name?: string | null;
      email?: string | null;
      phone?: string | null;
    } | null;
  };
  storeInfo?: StoreInfo | null;
  taxConfig?: TaxConfig | null;
  id?: string;
}

export const TaxInvoiceTemplate: React.FC<TaxInvoiceTemplateProps> = ({
  order,
  storeInfo,
  taxConfig,
  id = "tax-invoice-printable",
}) => {
  const storeName = storeInfo?.store_name || "NETRAVA";
  const legalName = storeInfo?.legal_name || "NETRAVA Tech Pvt. Ltd.";
  const storeAddress = storeInfo?.address || {
    line1: "123 Health Innovation Boulevard",
    line2: "Medical Tech Park",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "400001",
    country: "India",
  };
  const storePhone = storeInfo?.contact_phone || "+91-9876543210";
  const storeEmail = storeInfo?.support_email || storeInfo?.contact_email || "support@netrava.in";

  const supplierState = storeAddress.state || "Maharashtra";
  const supplierStateCode = getGstStateCode(supplierState);

  const buyerAddress = order.shipping_address || ({} as any);
  const buyerState = buyerAddress.state || "Karnataka";
  const buyerStateCode = getGstStateCode(buyerState);

  const isInterState =
    supplierState.toLowerCase().trim() !== buyerState.toLowerCase().trim();

  const gstRate = taxConfig?.gst_rate || 18;
  const hsnDefault = taxConfig?.hsn_code_default || "9019";

  const invoiceNumber = `INV-${order.order_number}`;
  const invoiceDate = new Date(order.created_at).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const gstBreakdown = calculateGstBreakdown(
    order.total,
    gstRate,
    supplierState,
    buyerState
  );

  return (
    <div
      id={id}
      className="bg-white text-black p-6 sm:p-8 max-w-[800px] mx-auto border border-slate-300 shadow-sm print:border-0 print:shadow-none print:p-0 print:max-w-none text-[11px] leading-tight font-sans"
      style={{ fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}
    >
      {/* ── 1. Invoice Top Header ── */}
      <div className="flex items-start justify-between border-b-2 border-black pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-black tracking-tight uppercase font-heading text-black">
              {storeName}
            </span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 border border-black rounded text-black uppercase">
              Official Store
            </span>
          </div>
          <p className="text-[10px] text-neutral-600 mt-0.5 font-medium">
            {storeInfo?.tagline || "The Tech of Buying — Premium Orthopedic & Wellness"}
          </p>
        </div>

        <div className="text-right">
          <h1 className="text-xl font-black uppercase tracking-wider text-black">
            TAX INVOICE
          </h1>
          <p className="text-[10px] text-neutral-600 font-semibold">
            Original for Recipient
          </p>
          <p className="text-[9px] text-neutral-500">
            (Issued under Rule 46 of CGST Rules, 2017)
          </p>
        </div>
      </div>

      {/* ── 2. Supplier & Invoice Metadata Row ── */}
      <div className="grid grid-cols-2 gap-4 py-3 border-b border-black text-[10px]">
        {/* Sold By / Supplier */}
        <div className="space-y-0.5">
          <span className="font-bold uppercase tracking-wider text-neutral-500 block text-[9px]">
            Sold By / Registered Supplier:
          </span>
          <p className="font-bold text-[11px] text-black">{legalName}</p>
          <p className="text-neutral-700">
            {storeAddress.line1}
            {storeAddress.line2 ? `, ${storeAddress.line2}` : ""}
          </p>
          <p className="text-neutral-700">
            {storeAddress.city}, {storeAddress.state} - <strong>{storeAddress.pincode}</strong>
          </p>
          <p className="text-neutral-700">
            <strong>GSTIN:</strong> 27AABCN1234F1Z5 &nbsp;|&nbsp; <strong>State Code:</strong> {supplierStateCode} ({supplierState})
          </p>
          <p className="text-neutral-700">
            <strong>PAN:</strong> AABCN1234F &nbsp;|&nbsp; <strong>CIN:</strong> U74999MH2022PTC384912
          </p>
          <p className="text-neutral-600">
            Support: {storeEmail} | Tel: {storePhone}
          </p>
        </div>

        {/* Invoice Numbers & Details */}
        <div className="space-y-1 text-right">
          <div className="inline-block text-left bg-neutral-50 border border-neutral-300 p-2 rounded">
            <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[10px]">
              <span className="text-neutral-600 font-medium">Invoice No:</span>
              <span className="font-mono font-bold text-black">{invoiceNumber}</span>

              <span className="text-neutral-600 font-medium">Invoice Date:</span>
              <span className="font-semibold text-black">{invoiceDate}</span>

              <span className="text-neutral-600 font-medium">Order No:</span>
              <span className="font-mono font-bold text-black">{order.order_number}</span>

              <span className="text-neutral-600 font-medium">Order Date:</span>
              <span className="text-black">{invoiceDate}</span>

              <span className="text-neutral-600 font-medium">Place of Supply:</span>
              <span className="font-bold text-black">
                {buyerState} ({buyerStateCode})
              </span>

              <span className="text-neutral-600 font-medium">Reverse Charge:</span>
              <span className="font-semibold text-black">No</span>

              <span className="text-neutral-600 font-medium">Payment Mode:</span>
              <span className="font-bold text-black uppercase">
                {order.payment_method === "razorpay"
                  ? "Prepaid (Razorpay)"
                  : order.payment_method === "cod"
                  ? "Cash on Delivery"
                  : order.payment_method}
              </span>

              {order.payment_id && (
                <>
                  <span className="text-neutral-600 font-medium">Transaction ID:</span>
                  <span className="font-mono text-[9px] text-neutral-800 break-all">
                    {order.payment_id}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── 3. Billing & Shipping Parties ── */}
      <div className="grid grid-cols-2 gap-4 py-3 border-b border-black text-[10px]">
        {/* Bill To */}
        <div className="border border-neutral-300 rounded p-2.5 bg-neutral-50/50">
          <span className="font-bold uppercase tracking-wider text-neutral-600 block text-[9px] border-b border-neutral-200 pb-1 mb-1">
            Bill To (Customer Details):
          </span>
          <p className="font-bold text-[11px] text-black">
            {buyerAddress.full_name || order.customer?.full_name || "Guest Customer"}
          </p>
          <p className="text-neutral-700">{buyerAddress.address_line_1}</p>
          {buyerAddress.address_line_2 && (
            <p className="text-neutral-700">{buyerAddress.address_line_2}</p>
          )}
          <p className="text-neutral-700">
            {buyerAddress.city}, {buyerAddress.state} - <strong>{buyerAddress.pin_code}</strong>
          </p>
          <p className="text-neutral-700">
            <strong>State:</strong> {buyerState} &nbsp;|&nbsp; <strong>State Code:</strong> {buyerStateCode}
          </p>
          <p className="text-neutral-700 font-mono mt-0.5">
            📞 {buyerAddress.phone || order.phone} &nbsp;|&nbsp; ✉️ {order.email}
          </p>
        </div>

        {/* Ship To */}
        <div className="border border-neutral-300 rounded p-2.5 bg-neutral-50/50">
          <span className="font-bold uppercase tracking-wider text-neutral-600 block text-[9px] border-b border-neutral-200 pb-1 mb-1">
            Ship To (Consignee Delivery Details):
          </span>
          <p className="font-bold text-[11px] text-black">
            {buyerAddress.full_name || order.customer?.full_name || "Guest Customer"}
          </p>
          <p className="text-neutral-700">{buyerAddress.address_line_1}</p>
          {buyerAddress.address_line_2 && (
            <p className="text-neutral-700">{buyerAddress.address_line_2}</p>
          )}
          <p className="text-neutral-700">
            {buyerAddress.city}, {buyerAddress.state} - <strong>{buyerAddress.pin_code}</strong>
          </p>
          <p className="text-neutral-700 font-mono mt-0.5">
            📞 {buyerAddress.phone || order.phone}
          </p>

          {(order.carrier || order.tracking_number) && (
            <div className="mt-1.5 pt-1 border-t border-neutral-200 text-[9px]">
              <span className="text-neutral-500">Shipped via:</span>{" "}
              <strong className="text-black">{order.carrier || "Shiprocket Express"}</strong>
              {order.tracking_number && (
                <span className="block font-mono text-[9px] text-neutral-700">
                  AWB #: <strong>{order.tracking_number}</strong>
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── 4. Itemized Goods Table ── */}
      <div className="py-3">
        <table className="w-full text-left border-collapse border border-black text-[10px]">
          <thead>
            <tr className="bg-neutral-100 border-b border-black text-black font-bold">
              <th className="p-1.5 border-r border-black w-7 text-center">#</th>
              <th className="p-1.5 border-r border-black">Description of Goods</th>
              <th className="p-1.5 border-r border-black text-center w-14">HSN</th>
              <th className="p-1.5 border-r border-black text-center w-8">Qty</th>
              <th className="p-1.5 border-r border-black text-right w-16">Unit Rate</th>
              <th className="p-1.5 border-r border-black text-right w-14">Discount</th>
              <th className="p-1.5 border-r border-black text-right w-16">Taxable Val</th>
              {isInterState ? (
                <th className="p-1.5 border-r border-black text-right w-20">IGST ({gstRate}%)</th>
              ) : (
                <>
                  <th className="p-1.5 border-r border-black text-right w-14">CGST ({gstRate / 2}%)</th>
                  <th className="p-1.5 border-r border-black text-right w-14">SGST ({gstRate / 2}%)</th>
                </>
              )}
              <th className="p-1.5 text-right w-18">Total (₹)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-300">
            {(order.order_items || []).map((item, idx) => {
              const itemTotal = item.total_price || item.unit_price * item.quantity;
              const itemBreakdown = calculateGstBreakdown(
                itemTotal,
                gstRate,
                supplierState,
                buyerState
              );

              return (
                <tr key={item.id} className="align-top">
                  <td className="p-1.5 border-r border-black text-center font-mono">
                    {idx + 1}
                  </td>
                  <td className="p-1.5 border-r border-black">
                    <p className="font-bold text-black">{item.product_name}</p>
                    <div className="flex items-center gap-2 text-[9px] text-neutral-500 mt-0.5">
                      {item.variant_name && <span>Variant: {item.variant_name}</span>}
                      {item.sku && <span className="font-mono">SKU: {item.sku}</span>}
                    </div>
                  </td>
                  <td className="p-1.5 border-r border-black text-center font-mono text-neutral-700">
                    {hsnDefault}
                  </td>
                  <td className="p-1.5 border-r border-black text-center font-bold">
                    {item.quantity}
                  </td>
                  <td className="p-1.5 border-r border-black text-right font-mono">
                    ₹{item.unit_price.toFixed(2)}
                  </td>
                  <td className="p-1.5 border-r border-black text-right font-mono text-neutral-600">
                    ₹0.00
                  </td>
                  <td className="p-1.5 border-r border-black text-right font-mono font-semibold">
                    ₹{itemBreakdown.taxableAmount.toFixed(2)}
                  </td>
                  {isInterState ? (
                    <td className="p-1.5 border-r border-black text-right font-mono">
                      ₹{itemBreakdown.igstAmount.toFixed(2)}
                    </td>
                  ) : (
                    <>
                      <td className="p-1.5 border-r border-black text-right font-mono">
                        ₹{itemBreakdown.cgstAmount.toFixed(2)}
                      </td>
                      <td className="p-1.5 border-r border-black text-right font-mono">
                        ₹{itemBreakdown.sgstAmount.toFixed(2)}
                      </td>
                    </>
                  )}
                  <td className="p-1.5 text-right font-mono font-bold text-black">
                    ₹{itemTotal.toFixed(2)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ── 5. Financial Summary & Amount in Words ── */}
      <div className="grid grid-cols-12 gap-4 py-2 border-t-2 border-black">
        {/* Left Side: Amount in Words, Bank / Return Info, Barcode */}
        <div className="col-span-7 space-y-3">
          <div className="border border-neutral-300 rounded p-2 bg-neutral-50/50">
            <span className="text-[9px] uppercase tracking-wider font-bold text-neutral-600 block">
              Total Invoice Amount in Words:
            </span>
            <p className="font-bold text-[11px] text-black italic">
              {numberToWordsIndian(order.total)}
            </p>
          </div>

          <div className="text-[9px] text-neutral-600 space-y-1">
            <p className="font-bold text-black uppercase tracking-wider">
              Terms &amp; Conditions / Warranty:
            </p>
            <ol className="list-decimal pl-3 space-y-0.5">
              <li>Goods once sold are covered under our 30-Day Relief Guarantee.</li>
              <li>Subject to Mumbai jurisdiction only.</li>
              <li>All orthopedic devices are for personal wellness and physical support.</li>
              <li>This is a computer-generated tax invoice and requires no physical seal.</li>
            </ol>
          </div>

          {/* Barcode of Order for warehouse scanner */}
          <div className="pt-1">
            <Barcode
              value={order.order_number}
              height={32}
              barWidth={1.4}
              label={`ORDER: ${order.order_number}`}
            />
          </div>
        </div>

        {/* Right Side: Totals Calculation Table */}
        <div className="col-span-5">
          <div className="border border-black divide-y divide-neutral-300 text-[10px]">
            <div className="flex justify-between p-1.5 bg-neutral-50">
              <span className="font-medium text-neutral-700">Taxable Value:</span>
              <span className="font-mono font-bold">₹{gstBreakdown.taxableAmount.toFixed(2)}</span>
            </div>

            {order.discount_amount > 0 && (
              <div className="flex justify-between p-1.5 text-emerald-700">
                <span>Coupon Discount {order.coupon_code ? `(${order.coupon_code})` : ""}:</span>
                <span className="font-mono font-bold">-₹{order.discount_amount.toFixed(2)}</span>
              </div>
            )}

            <div className="flex justify-between p-1.5">
              <span className="text-neutral-700">Shipping &amp; Courier Handling:</span>
              <span className="font-mono font-semibold">
                {order.shipping_amount === 0 ? "FREE" : `₹${order.shipping_amount.toFixed(2)}`}
              </span>
            </div>

            {isInterState ? (
              <div className="flex justify-between p-1.5">
                <span className="text-neutral-700">Integrated GST (IGST {gstRate}%):</span>
                <span className="font-mono font-semibold">₹{gstBreakdown.igstAmount.toFixed(2)}</span>
              </div>
            ) : (
              <>
                <div className="flex justify-between p-1.5">
                  <span className="text-neutral-700">Central GST (CGST {gstRate / 2}%):</span>
                  <span className="font-mono font-semibold">₹{gstBreakdown.cgstAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between p-1.5">
                  <span className="text-neutral-700">State GST (SGST {gstRate / 2}%):</span>
                  <span className="font-mono font-semibold">₹{gstBreakdown.sgstAmount.toFixed(2)}</span>
                </div>
              </>
            )}

            <div className="flex justify-between p-2 bg-neutral-100 font-bold text-xs border-t-2 border-black text-black">
              <span className="uppercase">Grand Total (Net Payable):</span>
              <span className="font-mono text-sm">₹{order.total.toFixed(2)}</span>
            </div>
          </div>

          {/* Authorized Signatory Box */}
          <div className="mt-4 border border-neutral-400 rounded p-2 text-center bg-neutral-50/50">
            <p className="text-[9px] text-neutral-500">For {legalName}</p>
            <div className="h-8 flex items-center justify-center">
              <span className="font-serif italic text-neutral-400 text-xs tracking-wider">
                Authorized Signatory
              </span>
            </div>
            <p className="text-[9px] font-bold text-black border-t border-neutral-300 pt-1">
              Authorised Signatory / Digital Signature
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
