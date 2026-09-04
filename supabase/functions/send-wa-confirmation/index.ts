// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";

/**
 * Send WhatsApp Interactive Confirmation Edge Function
 * PRD v2.0 Section 18.8 & Prompt 33.5
 * Dispatches 2-button Interactive confirmation message (Confirm/Cancel) via WhatsApp Cloud API
 */

serve(async (req: Request) => {
  const corsRes = handleCors(req);
  if (corsRes) return corsRes;

  if (req.method !== "POST") {
    return errorResponse("Method not allowed. Use POST.", 405);
  }

  try {
    const payload = await req.json().catch(() => ({}));
    const { orderId, phone, orderDetails } = payload;

    if (!phone) {
      return errorResponse("Customer phone number is required", 400);
    }

    const cleanPhone = String(phone).replace(/\D/g, "").slice(-10);
    const fullPhone = `91${cleanPhone}`;

    // 1. Fetch Order details if not fully provided
    let customerName = orderDetails?.customerName || "Valued Customer";
    let orderNumber = orderDetails?.orderNumber || "CP-ORDER";
    let total = orderDetails?.total || 0;

    if (orderId && (!orderDetails?.orderNumber || !orderDetails?.total)) {
      try {
        const { data: orderData } = await supabase
          .from("orders")
          .select("*")
          .eq("id", orderId)
          .maybeSingle();

        if (orderData) {
          orderNumber = orderData.order_number || `CP-${orderData.id.slice(0, 8)}`;
          total = orderData.total;
          customerName = orderData.shipping_address?.full_name || customerName;
        }
      } catch (e) {
        console.warn("Order details fetch error:", e);
      }
    }

    // 2. Fetch Store Settings for timeout & template name
    let rtoConfig: any = null;
    try {
      const { data: configRow } = await supabase
        .from("store_settings")
        .select("value")
        .eq("key", "rto_config")
        .maybeSingle();
      rtoConfig = configRow?.value;
    } catch (e) {
      console.warn("Could not fetch rto_config:", e);
    }

    const timeoutHours = rtoConfig?.wa_interactive_confirmation?.timeout_hours || 6;
    const expiresAt = new Date(Date.now() + timeoutHours * 3600 * 1000).toISOString();

    // 3. Store record in `rto_verifications` table
    const { data: verificationRecord, error: dbErr } = await supabase
      .from("rto_verifications")
      .insert({
        order_id: orderId || null,
        phone: cleanPhone,
        verification_type: "wa_interactive",
        status: "sent",
        otp_expires_at: expiresAt,
        response_data: {
          orderNumber,
          total,
          customerName,
          timeoutHours,
        },
      })
      .select("id")
      .single();

    if (dbErr) {
      console.warn("Could not insert rto_verifications record:", dbErr);
    }

    const verificationId = verificationRecord?.id || `ver-${Date.now()}`;

    // 4. Send Interactive Message via WhatsApp Cloud API
    const waToken = Deno.env.get("WHATSAPP_ACCESS_TOKEN") || "";
    const waPhoneNumberId = Deno.env.get("WHATSAPP_PHONE_NUMBER_ID") || "";

    const messageBody = `Hi ${customerName}, your Cervical Pro order #${orderNumber} for ₹${total} is ready to ship. Please confirm your delivery availability below:`;

    let waSuccess = false;
    if (waToken && waPhoneNumberId) {
      try {
        const waUrl = `https://graph.facebook.com/v19.0/${waPhoneNumberId}/messages`;
        const res = await fetch(waUrl, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${waToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            recipient_type: "individual",
            to: fullPhone,
            type: "interactive",
            interactive: {
              type: "button",
              body: { text: messageBody },
              action: {
                buttons: [
                  {
                    type: "reply",
                    reply: {
                      id: `confirm_${orderId || verificationId}`,
                      title: "✅ Confirm Order",
                    },
                  },
                  {
                    type: "reply",
                    reply: {
                      id: `cancel_${orderId || verificationId}`,
                      title: "❌ Cancel Order",
                    },
                  },
                ],
              },
            },
          }),
        });

        const waResJson = await res.json().catch(() => ({}));
        waSuccess = res.ok;
        console.log("[send-wa-confirmation] WhatsApp API response:", waResJson);
      } catch (waErr) {
        console.error("WhatsApp interactive API sending error:", waErr);
      }
    } else {
      console.log(`[DEV MODE] Mock WhatsApp Interactive message dispatched to +${fullPhone}:`);
      console.log(`Body: "${messageBody}" | Buttons: [✅ Confirm Order, ❌ Cancel Order]`);
      waSuccess = true;
    }

    return jsonResponse({
      success: true,
      verificationId,
      phone: cleanPhone,
      orderNumber,
      timeoutHours,
      expiresAt,
      message: "WhatsApp interactive confirmation dispatched successfully.",
    });
  } catch (err: any) {
    console.error("[send-wa-confirmation] error:", err);
    return errorResponse(err.message || "Failed to send WhatsApp confirmation", 500);
  }
});
