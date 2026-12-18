// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { extractRequestMeta, constantTimeEqual } from "../_shared/crypto.ts";

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Builds a professional, print-ready, GST-compliant HTML Tax Invoice for Cervical Pro India.
 */
function buildInvoiceHtml(order: any, invoiceNumber: string, invoiceDate: string): string {
  const shipping = order.shipping_address || {};
  const items = order.order_items || [];
  const subtotal = Number(order.subtotal || order.total || 0);
  const discountAmount = Number(order.discount_amount || 0);
  const shippingAmount = Number(order.shipping_amount || 0);
  const taxAmount = Number(order.tax_amount || Math.round(subtotal * 0.18));
  const grandTotal = Number(order.total || subtotal - discountAmount + shippingAmount);

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Tax Invoice - ${escapeHtml(invoiceNumber)}</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
    
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background-color: #f8fafc;
      color: #1e293b;
      padding: 32px 16px;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    .invoice-card {
      max-width: 800px;
      margin: 0 auto;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05);
      overflow: hidden;
    }

    .invoice-header {
      background: linear-gradient(135deg, #064e3b 0%, #047857 100%);
      color: #ffffff;
      padding: 36px 40px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
    }

    .brand-title {
      font-size: 26px;
      font-weight: 800;
      letter-spacing: -0.5px;
      color: #ffffff;
    }

    .brand-tagline {
      font-size: 13px;
      color: #a7f3d0;
      margin-top: 4px;
      font-weight: 500;
    }

    .invoice-badge {
      text-align: right;
    }

    .invoice-badge h2 {
      font-size: 22px;
      font-weight: 800;
      letter-spacing: 1px;
      text-transform: uppercase;
      color: #34d399;
    }

    .invoice-badge p {
      font-size: 13px;
      color: #e2e8f0;
      margin-top: 4px;
    }

    .invoice-body {
      padding: 36px 40px;
    }

    .meta-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
      margin-bottom: 32px;
      padding-bottom: 24px;
      border-bottom: 1px solid #f1f5f9;
    }

    .meta-block h4 {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      color: #059669;
      margin-bottom: 8px;
    }

    .meta-block p {
      font-size: 13px;
      color: #334155;
      line-height: 1.5;
    }

    .meta-block strong {
      color: #0f172a;
    }

    .badge-status {
      display: inline-block;
      padding: 3px 8px;
      border-radius: 6px;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      background: #d1fae5;
      color: #065f46;
    }

    .table-container {
      width: 100%;
      margin-bottom: 28px;
    }

    table.items-table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
    }

    table.items-table th {
      background-color: #f8fafc;
      color: #475569;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      padding: 12px 14px;
      border-top: 1px solid #e2e8f0;
      border-bottom: 1px solid #e2e8f0;
    }

    table.items-table td {
      padding: 14px 14px;
      font-size: 13px;
      color: #334155;
      border-bottom: 1px solid #f1f5f9;
      vertical-align: top;
    }

    table.items-table tr:last-child td {
      border-bottom: 1px solid #e2e8f0;
    }

    .item-title {
      font-weight: 700;
      color: #0f172a;
    }

    .item-subtitle {
      font-size: 12px;
      color: #64748b;
      margin-top: 2px;
    }

    .summary-grid {
      display: grid;
      grid-template-columns: 1.2fr 1fr;
      gap: 32px;
      margin-top: 20px;
    }

    .notes-box {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 16px;
      font-size: 12px;
      color: #64748b;
      line-height: 1.6;
    }

    .notes-box strong {
      color: #334155;
    }

    table.totals-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }

    table.totals-table td {
      padding: 6px 0;
      color: #475569;
    }

    table.totals-table tr.grand-total td {
      padding-top: 12px;
      border-top: 2px solid #0f172a;
      font-size: 16px;
      font-weight: 800;
      color: #0f172a;
    }

    .grand-total-amount {
      color: #059669;
    }

    .invoice-footer {
      background: #f8fafc;
      border-top: 1px solid #e2e8f0;
      padding: 24px 40px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 12px;
      color: #64748b;
    }

    .authorized-signatory {
      text-align: right;
    }

    .sign-line {
      display: inline-block;
      width: 140px;
      border-bottom: 1px solid #94a3b8;
      margin-bottom: 4px;
    }

    @media print {
      body {
        background: #ffffff;
        padding: 0;
      }
      .invoice-card {
        border: none;
        box-shadow: none;
        max-width: 100%;
      }
      .no-print {
        display: none !important;
      }
    }
  </style>
</head>
<body>
  <div class="invoice-card">
    <div class="invoice-header">
      <div>
        <h1 class="brand-title">NETRAVA</h1>
        <p class="brand-tagline">The Tech of Buying</p>
      </div>
      <div class="invoice-badge">
        <h2>TAX INVOICE</h2>
        <p><strong>Invoice No:</strong> ${escapeHtml(invoiceNumber)}</p>
        <p><strong>Date:</strong> ${escapeHtml(invoiceDate)}</p>
      </div>
    </div>

    <div class="invoice-body">
      <div class="meta-grid">
        <div class="meta-block">
          <h4>Sold By (Seller)</h4>
          <p>
            <strong>NETRAVA Tech Pvt. Ltd.</strong><br>
            Plot 42, Ortho Care Park, Andheri East<br>
            Mumbai, Maharashtra - 400069, India<br>
            <strong>GSTIN:</strong> 27AABCC1234F1Z5<br>
            <strong>Support:</strong> support@netrava.com | +91 98765 43210
          </p>
        </div>

        <div class="meta-block">
          <h4>Billed & Shipped To</h4>
          <p>
            <strong>${escapeHtml(shipping.full_name || order.email || "Valued Customer")}</strong><br>
            ${escapeHtml(shipping.address_line_1 || "Customer Address")}<br>
            ${shipping.address_line_2 ? `${escapeHtml(shipping.address_line_2)}<br>` : ""}
            ${escapeHtml(shipping.city || "")}, ${escapeHtml(shipping.state || "")} - ${escapeHtml(shipping.pin_code || "")}<br>
            <strong>Phone:</strong> ${escapeHtml(shipping.phone || order.phone || "On file")}<br>
            <strong>Email:</strong> ${escapeHtml(order.email || "On file")}
          </p>
        </div>
      </div>

      <div class="meta-grid" style="margin-bottom: 24px;">
        <div class="meta-block">
          <h4>Order Reference</h4>
          <p>
            <strong>Order ID:</strong> #${escapeHtml(order.order_number || order.id.slice(0, 8))}<br>
            <strong>Order Date:</strong> ${escapeHtml(new Date(order.created_at).toLocaleDateString("en-IN", { dateStyle: "long" }))}<br>
            <strong>Payment Method:</strong> ${escapeHtml((order.payment_method || "Online").toUpperCase())}
          </p>
        </div>
        <div class="meta-block">
          <h4>Payment & Fulfillment Status</h4>
          <p>
            <strong>Payment Status:</strong> <span class="badge-status">${escapeHtml((order.payment_status || "paid").toUpperCase())}</span><br>
            ${order.payment_id ? `<strong>Payment Ref:</strong> ${escapeHtml(order.payment_id)}<br>` : ""}
            ${order.tracking_number ? `<strong>AWB / Tracking:</strong> ${escapeHtml(order.tracking_number)} (${escapeHtml(order.carrier || "Courier")})<br>` : ""}
          </p>
        </div>
      </div>

      <div class="table-container">
        <table class="items-table">
          <thead>
            <tr>
              <th style="width: 5%;">#</th>
              <th style="width: 45%;">Item Description</th>
              <th style="width: 15%; text-align: center;">HSN / SKU</th>
              <th style="width: 10%; text-align: center;">Qty</th>
              <th style="width: 12%; text-align: right;">Unit Price</th>
              <th style="width: 13%; text-align: right;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${items.length > 0 ? items.map((item: any, idx: number) => `
              <tr>
                <td>${idx + 1}</td>
                <td>
                  <div class="item-title">${escapeHtml(item.product_name || "Orthopedic Cervical Traction Device")}</div>
                  ${item.variant_name ? `<div class="item-subtitle">Option: ${escapeHtml(item.variant_name)}</div>` : ""}
                </td>
                <td style="text-align: center; font-family: monospace; font-size: 12px;">${escapeHtml(item.sku || "9021.10.00")}</td>
                <td style="text-align: center; font-weight: 600;">${Number(item.quantity || 1)}</td>
                <td style="text-align: right;">₹${Number(item.unit_price || 0).toLocaleString("en-IN")}</td>
                <td style="text-align: right; font-weight: 700;">₹${Number(item.total_price || item.unit_price * item.quantity).toLocaleString("en-IN")}</td>
              </tr>
            `).join("") : `
              <tr>
                <td>1</td>
                <td>
                  <div class="item-title">Cervical Traction Device Pro</div>
                  <div class="item-subtitle">Standard Orthopedic Model</div>
                </td>
                <td style="text-align: center;">9021.10.00</td>
                <td style="text-align: center; font-weight: 600;">1</td>
                <td style="text-align: right;">₹${grandTotal.toLocaleString("en-IN")}</td>
                <td style="text-align: right; font-weight: 700;">₹${grandTotal.toLocaleString("en-IN")}</td>
              </tr>
            `}
          </tbody>
        </table>
      </div>

      <div class="summary-grid">
        <div class="notes-box">
          <strong>Terms & Conditions:</strong><br>
          • 30-Day Risk-Free Money Back Guarantee applicable as per store policy.<br>
          • Goods once sold are covered under 1-Year Comprehensive Replacement Warranty.<br>
          • Medical Device Disclaimer: Intended for cervical spine decompression & ergonomic support.<br>
          • Computer-generated tax invoice issued in accordance with Section 31 of CGST Act.
        </div>

        <div>
          <table class="totals-table">
            <tr>
              <td>Subtotal (Tax Inclusive)</td>
              <td style="text-align: right; font-weight: 600;">₹${subtotal.toLocaleString("en-IN")}</td>
            </tr>
            ${discountAmount > 0 ? `
              <tr>
                <td style="color: #059669;">Coupon / Promotional Discount</td>
                <td style="text-align: right; font-weight: 600; color: #059669;">-₹${discountAmount.toLocaleString("en-IN")}</td>
              </tr>
            ` : ""}
            <tr>
              <td>Estimated GST (18% Included)</td>
              <td style="text-align: right; font-weight: 500; color: #64748b;">₹${taxAmount.toLocaleString("en-IN")}</td>
            </tr>
            <tr>
              <td>Shipping & Express Handling</td>
              <td style="text-align: right; font-weight: 600; color: #059669;">${shippingAmount === 0 ? "FREE" : `₹${shippingAmount.toLocaleString("en-IN")}`}</td>
            </tr>
            <tr class="grand-total">
              <td>Total Amount Payable</td>
              <td style="text-align: right;" class="grand-total-amount">₹${grandTotal.toLocaleString("en-IN")}</td>
            </tr>
          </table>
        </div>
      </div>
    </div>

    <div class="invoice-footer">
      <div>
        <p>Thank you for choosing <strong>NETRAVA</strong>.</p>
        <p style="font-size: 11px; margin-top: 2px;">This is a digitally verified invoice and does not require a physical signature.</p>
      </div>
      <div class="authorized-signatory">
        <div class="sign-line"></div>
        <p style="font-weight: 700; color: #0f172a;">Authorized Signatory</p>
        <p style="font-size: 10px;">NETRAVA</p>
      </div>
    </div>
  </div>
</body>
</html>
  `.trim();
}

serve(async (req: Request) => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    const body = await req.json().catch(() => ({}));
    const { order_id, orderId } = body;
    const targetOrderId = order_id || orderId;

    if (!targetOrderId) {
      return errorResponse("Missing order_id in request body.", 400);
    }

    const { clientIp } = extractRequestMeta(req);
    const { data: rl } = await supabase.rpc("consume_rate_limit", {
      p_scope: "generate_invoice",
      p_subject: `${clientIp || "noip"}:${String(targetOrderId).slice(0, 64)}`,
      p_limit: 20,
      p_window_seconds: 3600,
    });
    if (rl && rl.allowed === false) {
      return jsonResponse(
        { success: false, error: "Too many invoice requests. Please try again later.", rateLimited: true },
        429,
        { "Retry-After": String(rl.retry_after_seconds || 60) }
      );
    }

    // 1. Fetch Order and Line Items
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .eq("id", targetOrderId)
      .maybeSingle();

    if (orderError || !order) {
      return errorResponse(
        "Access denied: Order not found or you are not authorized to view this invoice.",
        403
      );
    }

    // Authorization & IDOR protection:
    // Ensure caller is internal service role, order owner, admin/manager, or provides matching contact info
    const authHeader = req.headers.get("Authorization");
    let isAuthorized = false;

    if (authHeader) {
      try {
        const token = authHeader.replace(/^Bearer\s+/i, "").trim();
        const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
        if (serviceKey && constantTimeEqual(token, serviceKey)) {
          isAuthorized = true;
        } else {
          const { data: { user: caller } } = await supabase.auth.getUser(token);
          if (caller) {
            if (order.user_id && order.user_id === caller.id) {
              isAuthorized = true;
            } else {
              const { data: profile } = await supabase
                .from("profiles")
                .select("role")
                .eq("id", caller.id)
                .maybeSingle();
              if (profile && ["admin", "super_admin", "manager"].includes(profile.role)) {
                isAuthorized = true;
              }
            }
          }
        }
      } catch (authErr) {
        console.warn("Caller token verification notice:", authErr);
      }
    }

    // Guest verification fallback: match full 10-digit phone or exact email provided in request
    if (!isAuthorized && (body.phone || body.email)) {
      const inputPhone = String(body.phone || "").replace(/\D/g, "").slice(-10);
      const inputEmail = String(body.email || "").trim().toLowerCase();
      const orderPhone = String(order.phone || order.shipping_address?.phone || "").replace(/\D/g, "").slice(-10);
      const orderEmail = String(order.email || "").trim().toLowerCase();

      if (
        (inputPhone.length === 10 && orderPhone.length === 10 && inputPhone === orderPhone) ||
        (inputEmail && orderEmail && inputEmail === orderEmail)
      ) {
        isAuthorized = true;
      }
    }

    if (!isAuthorized) {
      return errorResponse(
        "Access denied: Order not found or you are not authorized to view this invoice.",
        403
      );
    }

    const orderNumber = order.order_number || order.id.slice(0, 8).toUpperCase();
    let invoiceNumber = `INV-${orderNumber}`;
    try {
      const { data: gstInvoice } = await supabase
        .from("gst_invoices")
        .select("invoice_number")
        .eq("order_id", order.id)
        .maybeSingle();
      if (gstInvoice?.invoice_number) {
        invoiceNumber = gstInvoice.invoice_number;
      }
    } catch {
      // Fallback to INV-<orderNumber>
    }
    const invoiceDate = new Date(order.created_at || Date.now()).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    // 2. Generate HTML Invoice
    const invoiceHtml = buildInvoiceHtml(order, invoiceNumber, invoiceDate);

    // 3. Upload Invoice to Supabase Storage 'documents' Bucket
    const storagePath = `invoices/${invoiceNumber}.html`;
    let downloadUrl = "";

    try {
      const { error: uploadError } = await supabase.storage
        .from("documents")
        .upload(storagePath, invoiceHtml, {
          contentType: "text/html; charset=utf-8",
          upsert: true,
        });

      if (uploadError) {
        console.warn("Storage upload notice (continuing with inline generation):", uploadError.message);
      } else {
        // Create signed download URL (valid for 7 days)
        const { data: signedData } = await supabase.storage
          .from("documents")
          .createSignedUrl(storagePath, 60 * 60 * 24 * 7);

        if (signedData?.signedUrl) {
          downloadUrl = signedData.signedUrl;
        }
      }
    } catch (storageErr) {
      console.warn("Supabase storage invoice upload error:", storageErr);
    }

    return jsonResponse({
      success: true,
      orderId: targetOrderId,
      orderNumber,
      invoiceNumber,
      invoiceDate,
      downloadUrl,
      storagePath,
      html: invoiceHtml,
    });
  } catch (error: any) {
    console.error("Invoice generation error:", error);
    return errorResponse(error.message || "Failed to generate invoice", 500);
  }
});
