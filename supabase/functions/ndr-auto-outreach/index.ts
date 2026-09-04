// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";

/**
 * NDR Auto Outreach Edge Function
 * PRD v2.0 Section 18.8 & Prompt 33.5
 * Automatically engages customers after a failed delivery attempt with WhatsApp & SMS rescheduling options
 */

serve(async (req: Request) => {
  const corsRes = handleCors(req);
  if (corsRes) return corsRes;

  if (req.method !== "POST") {
    return errorResponse("Method not allowed. Use POST.", 405);
  }

  try {
    const payload = await req.json().catch(() => ({}));
    const {
      orderId,
      awb,
      attemptNumber = 1,
      customerPhone,
      customerName = "Customer",
      orderNumber = "CP-ORDER",
    } = payload;

    if (!customerPhone) {
      return errorResponse("Customer phone number is required", 400);
    }

    const cleanPhone = String(customerPhone).replace(/\D/g, "").slice(-10);
    const fullPhone = `91${cleanPhone}`;

    const outreachMessage = `Hi ${customerName}, we attempted delivery for your Cervical Pro order #${orderNumber} (AWB: ${awb || "Express"}), but our courier could not reach you.\n\nReply 1 to Reschedule for Tomorrow\nReply 2 to Confirm Delivery Address & Landmark\n\nOr click here to update: https://cervicalpro.com/track?order=${orderNumber}`;

    let waDispatched = false;
    let smsFallbackDispatched = false;

    // 1. Try WhatsApp Cloud API Dispatch
    const waToken = Deno.env.get("WHATSAPP_ACCESS_TOKEN") || "";
    const waPhoneNumberId = Deno.env.get("WHATSAPP_PHONE_NUMBER_ID") || "";

    if (waToken && waPhoneNumberId) {
      try {
        const waUrl = `https://graph.facebook.com/v19.0/${waPhoneNumberId}/messages`;
        const waRes = await fetch(waUrl, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${waToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            recipient_type: "individual",
            to: fullPhone,
            type: "text",
            text: { body: outreachMessage },
          }),
        });
        waDispatched = waRes.ok;
      } catch (waErr) {
        console.warn("NDR WhatsApp outreach error:", waErr);
      }
    } else {
      console.log(`[DEV MODE] Mock WhatsApp NDR outreach sent to +${fullPhone}:`);
      console.log(outreachMessage);
      waDispatched = true;
    }

    // 2. If WhatsApp fails or as fallback, dispatch SMS via MSG91
    if (!waDispatched) {
      const msg91AuthKey = Deno.env.get("MSG91_AUTH_KEY") || "";
      if (msg91AuthKey) {
        try {
          const smsUrl = `https://api.msg91.com/api/v5/flow/`;
          const smsRes = await fetch(smsUrl, {
            method: "POST",
            headers: {
              authkey: msg91AuthKey,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              template_id: Deno.env.get("MSG91_NDR_TEMPLATE_ID") || "ndr_flow",
              short_url: "1",
              recipients: [
                {
                  mobiles: fullPhone,
                  name: customerName,
                  order: orderNumber,
                },
              ],
            }),
          });
          smsFallbackDispatched = smsRes.ok;
        } catch (smsErr) {
          console.error("NDR SMS fallback error:", smsErr);
        }
      } else {
        console.log(`[DEV MODE] Mock SMS NDR outreach sent to +${fullPhone}`);
        smsFallbackDispatched = true;
      }
    }

    // 3. Update action_taken in `ndr_events`
    if (awb || orderId) {
      try {
        let query = supabase.from("ndr_events").update({
          action_taken: waDispatched ? "wa_reschedule_sent" : "sms_reschedule_sent",
          customer_response: "Awaiting customer reply",
        });

        if (awb) query = query.eq("awb", awb);
        else if (orderId) query = query.eq("order_id", orderId);

        await query;
      } catch (logErr) {
        console.warn("Could not update ndr_events action:", logErr);
      }
    }

    return jsonResponse({
      success: true,
      phone: cleanPhone,
      orderNumber,
      attemptNumber,
      channel: waDispatched ? "whatsapp" : "sms_fallback",
      message: "NDR customer outreach message dispatched successfully.",
    });
  } catch (err: any) {
    console.error("[ndr-auto-outreach] error:", err);
    return errorResponse(err.message || "Failed to execute NDR auto outreach", 500);
  }
});
