// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";

/**
 * Base email layout wrapper with modern typography, dark accents, and branding.
 */
function wrapEmailHtml(title: string, bodyContent: string): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body { margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b; }
    .container { max-width: 600px; margin: 20px auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); }
    .header { background: linear-gradient(135deg, #065f46 0%, #047857 100%); padding: 32px 24px; text-align: center; color: #ffffff; }
    .header h1 { margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.5px; }
    .header p { margin: 6px 0 0; font-size: 13px; color: #a7f3d0; font-weight: 500; }
    .content { padding: 32px 24px; line-height: 1.6; font-size: 14px; color: #334155; }
    .btn { display: inline-block; background-color: #059669; color: #ffffff !important; font-weight: 700; font-size: 13px; text-decoration: none; padding: 12px 28px; border-radius: 10px; margin: 16px 0; text-transform: uppercase; letter-spacing: 0.5px; text-align: center; }
    .footer { background-color: #f1f5f9; padding: 24px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; }
    .badge { display: inline-block; background-color: #d1fae5; color: #065f46; font-weight: 700; padding: 4px 10px; border-radius: 6px; font-size: 12px; }
    .item-row { border-bottom: 1px solid #f1f5f9; padding: 12px 0; }
    .table-totals { width: 100%; margin-top: 16px; font-size: 13px; }
    .table-totals td { padding: 4px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>NETRAVA</h1>
      <p>The Tech of Buying</p>
    </div>
    <div class="content">
      ${bodyContent}
    </div>
    <div class="footer">
      <p style="margin: 0 0 6px;">Need help? Reach out to our 24/7 customer care at <a href="mailto:support@netrava.com" style="color: #059669; text-decoration: none; font-weight: 600;">support@netrava.com</a></p>
      <p style="margin: 0; color: #94a3b8;">© ${new Date().getFullYear()} NETRAVA. All rights reserved.</p>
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
    const { template_type = "order_confirmation", order_id, to, data = {} } = body;

    // 1. Fetch Store Settings for Resend API key & Email Templates
    let emailConfig: any = null;
    let emailTemplates: any = null;
    try {
      const { data: settingsRows } = await supabase
        .from("store_settings")
        .select("key, value")
        .in("key", ["integrations", "email_templates"]);

      for (const row of settingsRows || []) {
        if (row.key === "integrations") emailConfig = row.value?.email?.resend;
        if (row.key === "email_templates") emailTemplates = row.value;
      }
    } catch (err) {
      console.warn("Store settings fetch notice:", err);
    }

    const apiKey = emailConfig?.api_key || Deno.env.get("RESEND_API_KEY") || "";
    const fromName = emailConfig?.from_name || "NETRAVA";
    const fromEmail = emailConfig?.from_email || "orders@netrava.com";
    const replyTo = emailConfig?.reply_to || "support@netrava.com";

    // 2. Fetch order data if order_id provided
    let order: any = null;
    if (order_id) {
      const { data: orderRow } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .eq("id", order_id)
        .maybeSingle();

      order = orderRow;
    }

    const recipientEmail =
      to ||
      order?.email ||
      data?.email ||
      order?.shipping_address?.email ||
      "customer@example.com";

    const customerName =
      order?.shipping_address?.full_name ||
      data?.name ||
      data?.customer_name ||
      "Valued Customer";

    let subject = "Update from NETRAVA";
    let emailBodyHtml = "";

    // 3. Construct HTML Template
    switch (template_type) {
      case "order_confirmation": {
        const orderNumber = order?.order_number || data?.order_number || "ORD-RECENT";
        const items = order?.order_items || data?.items || [];
        const total = order?.total || data?.total || 0;
        const subtotal = order?.subtotal || data?.subtotal || total;
        const shipping = order?.shipping_amount || data?.shipping || 0;
        const address = order?.shipping_address || data?.shipping_address || {};

        subject = `Order Confirmed: #${orderNumber} — NETRAVA`;
        emailBodyHtml = `
          <h2 style="margin-top: 0; color: #0f172a; font-size: 20px;">Thank you for your order, ${customerName}! 🎉</h2>
          <p>We've received your order <strong class="badge">#${orderNumber}</strong> and our medical fulfillment center is preparing it for prompt dispatch.</p>
          
          <h3 style="border-bottom: 2px solid #f1f5f9; padding-bottom: 8px; margin-top: 24px; font-size: 15px;">Order Summary</h3>
          ${items
            .map(
              (item: any) => `
            <div class="item-row" style="display: flex; justify-content: space-between; align-items: center;">
              <div>
                <strong style="color: #0f172a;">${item.product_name || "Cervical Traction Device"}</strong>
                ${item.variant_name ? `<span style="font-size: 12px; color: #64748b; display: block;">Option: ${item.variant_name}</span>` : ""}
                <span style="font-size: 12px; color: #64748b;">Qty: ${item.quantity}</span>
              </div>
              <span style="font-weight: 700; color: #059669;">₹${item.total_price || item.unit_price * item.quantity}</span>
            </div>
          `
            )
            .join("")}

          <table class="table-totals">
            <tr><td>Subtotal</td><td style="text-align: right; font-weight: 600;">₹${subtotal}</td></tr>
            <tr><td>Shipping & Handling</td><td style="text-align: right; font-weight: 600; color: #059669;">${shipping === 0 ? "FREE" : `₹${shipping}`}</td></tr>
            <tr style="border-top: 1px solid #cbd5e1; font-weight: 800; font-size: 15px; color: #0f172a;">
              <td style="padding-top: 8px;">Total Paid</td>
              <td style="text-align: right; padding-top: 8px; color: #059669;">₹${total}</td>
            </tr>
          </table>

          <div style="background-color: #f8fafc; border-radius: 12px; padding: 16px; margin-top: 24px; border: 1px solid #e2e8f0;">
            <strong style="font-size: 13px; color: #0f172a; display: block; margin-bottom: 6px;">📍 Shipping To:</strong>
            <p style="margin: 0; font-size: 13px; color: #475569;">
              ${address.full_name || customerName}<br>
              ${address.address_line_1 || ""}<br>
              ${address.city || ""}, ${address.state || ""} - ${address.pin_code || ""}<br>
              Phone: ${address.phone || "On file"}
            </p>
          </div>
        `;
        break;
      }

      case "shipping_update": {
        const orderNumber = order?.order_number || data?.order_number || "ORD-RECENT";
        const awb = order?.tracking_number || data?.awb || "SR-IN-TRANSIT";
        const carrier = order?.carrier || data?.courier || "Delhivery Express (via Shiprocket)";
        const trackingUrl = order?.tracking_url || data?.trackingUrl || `https://shiprocket.co/tracking/${awb}`;

        subject = `Your Order #${orderNumber} is on the way! 🚚`;
        emailBodyHtml = `
          <h2 style="margin-top: 0; color: #0f172a; font-size: 20px;">Great news, ${customerName}! Your order has shipped 📦</h2>
          <p>Your orthopedic cervical decompression order <strong class="badge">#${orderNumber}</strong> has been handed over to our courier partner.</p>
          
          <div style="background: linear-gradient(135deg, #ecfdf5 0%, #f0fdf4 100%); border: 1px solid #a7f3d0; border-radius: 12px; padding: 20px; text-align: center; margin: 20px 0;">
            <span style="font-size: 12px; font-weight: 700; color: #047857; text-transform: uppercase; letter-spacing: 0.5px;">Courier Partner</span>
            <p style="margin: 4px 0 12px; font-size: 16px; font-weight: 800; color: #065f46;">${carrier}</p>
            <span style="font-size: 12px; color: #475569;">Air Waybill (AWB):</span>
            <p style="font-family: monospace; font-size: 18px; font-weight: 900; margin: 2px 0 14px; color: #0f172a;">${awb}</p>
            <a href="${trackingUrl}" class="btn" style="margin: 0;">Track Package Live</a>
          </div>

          <p style="font-size: 13px; color: #64748b;">Standard transit time is 2-4 business days. You will receive an SMS update on the day of delivery.</p>
        `;
        break;
      }

      case "delivery_confirmation": {
        const orderNumber = order?.order_number || data?.order_number || "ORD-RECENT";

        subject = `Delivered: Your NETRAVA Order #${orderNumber} has arrived! 🎉`;
        emailBodyHtml = `
          <h2 style="margin-top: 0; color: #0f172a; font-size: 20px;">Your package has arrived, ${customerName}! 🏡</h2>
          <p>According to courier tracking, order <strong class="badge">#${orderNumber}</strong> was successfully delivered to your doorstep.</p>
          
          <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin: 20px 0; text-align: center;">
            <p style="margin-top: 0; font-size: 14px; color: #334155; font-weight: 600;">How does your neck feel? Your experience helps other pain sufferers find relief.</p>
            <a href="https://netrava.com/products" class="btn">Write a Review ⭐️⭐️⭐️⭐️⭐️</a>
          </div>
        `;
        break;
      }

      case "review_request": {
        subject = `How is your neck pain relief? We'd love your review ⭐️`;
        emailBodyHtml = `
          <h2 style="margin-top: 0; color: #0f172a; font-size: 20px;">How is your recovery going, ${customerName}?</h2>
          <p>You've had your NETRAVA device for a few days now. We hope you're already feeling the decompression benefits and improved mobility.</p>
          
          <div style="text-align: center; margin: 24px 0;">
            <p style="font-weight: 600; color: #0f172a;">Share your honest feedback and help others suffering from chronic neck tension:</p>
            <a href="https://netrava.com/products" class="btn">Leave Verified Review</a>
          </div>
        `;
        break;
      }

      case "abandoned_cart": {
        const tpl = emailTemplates?.abandoned_cart || {};
        const items = data?.items || [];
        const total = Number(data?.total || 0);
        const couponCode = data?.coupon_code || tpl.coupon_code || "";
        const checkoutUrl = data?.checkout_url || "https://netrava.com/checkout";
        const bodyIntro =
          tpl.body_text ||
          "Looks like you left some items in your cart! Complete your checkout now before stock runs out — Cash on Delivery and instant UPI options are available.";

        subject = tpl.subject || `You left something behind in your cart — Complete your order`;
        emailBodyHtml = `
          <h2 style="margin-top: 0; color: #0f172a; font-size: 20px;">Still thinking it over, ${customerName}?</h2>
          <p>${bodyIntro}</p>

          ${items.length > 0 ? `
            <h3 style="border-bottom: 2px solid #f1f5f9; padding-bottom: 8px; margin-top: 24px; font-size: 15px;">Items in Your Cart</h3>
            ${items
              .map(
                (item: any) => `
              <div class="item-row" style="display: flex; justify-content: space-between; align-items: center;">
                <div>
                  <strong style="color: #0f172a;">${item.product_name || item.productName || "Item"}</strong>
                  ${item.variant_name || item.variantName ? `<span style="font-size: 12px; color: #64748b; display: block;">${item.variant_name || item.variantName}</span>` : ""}
                  <span style="font-size: 12px; color: #64748b;">Qty: ${item.quantity || 1}</span>
                </div>
                <span style="font-weight: 700; color: #059669;">₹${item.total_price || (item.unit_price || item.unitPrice || 0) * (item.quantity || 1)}</span>
              </div>
            `
              )
              .join("")}
            <table class="table-totals">
              <tr style="font-weight: 800; font-size: 15px; color: #0f172a;">
                <td style="padding-top: 8px;">Cart Total</td>
                <td style="text-align: right; padding-top: 8px; color: #059669;">₹${total}</td>
              </tr>
            </table>
          ` : ""}

          ${couponCode ? `
            <div style="background-color: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 12px; padding: 16px; margin: 20px 0; text-align: center;">
              <span style="font-size: 11px; font-weight: 800; color: #047857; text-transform: uppercase;">Special Offer</span>
              <p style="margin: 6px 0 8px; font-size: 13px; color: #065f46;">Use code at checkout to complete your order:</p>
              <span style="display: inline-block; background-color: #ffffff; border: 2px dashed #059669; padding: 6px 16px; border-radius: 8px; font-family: monospace; font-size: 16px; font-weight: 900; color: #059669; letter-spacing: 1.5px;">${couponCode}</span>
            </div>
          ` : ""}

          <div style="text-align: center; margin-top: 20px;">
            <a href="${checkoutUrl}" class="btn">Complete Your Order</a>
          </div>
        `;
        break;
      }

      case "welcome":
      default: {
        subject = `Welcome to NETRAVA — The Tech of Buying 🌿`;
        emailBodyHtml = `
          <h2 style="margin-top: 0; color: #0f172a; font-size: 20px;">Welcome to the NETRAVA family, ${customerName}! 👋</h2>
          <p>Thank you for joining our community taking control of their wellness and lifestyle.</p>
          
          <div style="background-color: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 12px; padding: 20px; margin: 20px 0; text-align: center;">
            <span style="font-size: 11px; font-weight: 800; color: #047857; text-transform: uppercase;">Your Welcome Gift</span>
            <p style="margin: 6px 0 10px; font-size: 14px; color: #065f46;">Use promo code at checkout for <strong>Flat 10% OFF</strong>:</p>
            <span style="display: inline-block; background-color: #ffffff; border: 2px dashed #059669; padding: 8px 18px; border-radius: 8px; font-family: monospace; font-size: 18px; font-weight: 900; color: #059669; letter-spacing: 2px;">WELCOME10</span>
          </div>

          <div style="text-align: center;">
            <a href="https://netrava.com/products" class="btn">Explore Products</a>
          </div>
        `;
        break;
      }
    }

    const fullHtml = wrapEmailHtml(subject, emailBodyHtml);

    // 4. Send via Resend REST API
    let resendId = `msg_sim_${Date.now()}`;
    if (apiKey) {
      try {
        const resendResponse = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            from: `${fromName} <${fromEmail}>`,
            to: [recipientEmail],
            reply_to: replyTo,
            subject,
            html: fullHtml,
          }),
        });

        const resendData = await resendResponse.json();
        if (resendData?.id) {
          resendId = resendData.id;
        }
      } catch (resendErr) {
        console.warn("Resend API fetch error:", resendErr);
      }
    }

    return jsonResponse({
      success: true,
      id: resendId,
      template: template_type,
      recipient: recipientEmail,
      message: `Email "${template_type}" processed successfully.`,
    });
  } catch (error: any) {
    console.error("Send order email error:", error);
    return errorResponse(error.message || "Failed to send email", 400);
  }
});
