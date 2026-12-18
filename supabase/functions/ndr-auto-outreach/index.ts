// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { getIntegrationSecretsMap, getOtpWhatsappConfig, requireAdminOrService } from "../_shared/secrets.ts";
import { sendMsg91SmsFlow, sendMsg91WhatsAppBulk } from "../_shared/msg91.ts";

/**
 * NDR Auto Outreach Edge Function
 * Routes WhatsApp NDR outreach through MSG91 WhatsApp Outbound (with Meta Cloud API & MSG91 SMS fallback).
 */
serve(async (req: Request) => {
  const corsRes = handleCors(req);
  if (corsRes) return corsRes;

  if (req.method !== "POST") {
    return errorResponse("Method not allowed. Use POST.", 405);
  }

  const authCheck = await requireAdminOrService(req);
  if (!authCheck.ok) {
    return errorResponse(authCheck.error || "Forbidden", authCheck.status || 403);
  }

  try {
    const payload = await req.json().catch(() => ({}));
    const {
      orderId,
      awb,
      attemptNumber = 1,
      customerPhone,
      customerName = "Customer",
      orderNumber = "ORDER",
    } = payload;

    if (!customerPhone) {
      return errorResponse("Customer phone number is required", 400);
    }

    const cleanPhone = String(customerPhone).replace(/\D/g, "").slice(-10);
    const fullPhone = `91${cleanPhone}`;
    const e164Phone = `+${fullPhone}`;

    const otpConfig = await getOtpWhatsappConfig();
    const secrets = await getIntegrationSecretsMap({
      msg91_auth_key: "MSG91_AUTH_KEY",
      meta_whatsapp_access_token: "WHATSAPP_ACCESS_TOKEN",
    });

    const msg91AuthKey = secrets.msg91_auth_key;
    const msg91WaNumber =
      otpConfig.msg91.whatsapp_number || (Deno.env.get("MSG91_WHATSAPP_NUMBER") || "").trim();
    const ndrWaTemplate = otpConfig.msg91.wa_ndr_template || Deno.env.get("MSG91_WA_NDR_TEMPLATE") || "";
    const ndrSmsTemplate =
      otpConfig.msg91.sms_ndr_template_id || Deno.env.get("MSG91_NDR_TEMPLATE_ID") || "";

    let waDispatched = false;
    let smsFallbackDispatched = false;

    // 1A. Try MSG91 WhatsApp Template Dispatch
    if (msg91AuthKey && msg91WaNumber && ndrWaTemplate) {
      const msg91Wa = await sendMsg91WhatsAppBulk({
        authKey: msg91AuthKey,
        integratedNumber: msg91WaNumber,
        templateName: ndrWaTemplate,
        languageCode: otpConfig.msg91.whatsapp_language || "en",
        namespace: otpConfig.msg91.whatsapp_namespace || undefined,
        recipients: [
          {
            to: [fullPhone],
            components: {
              body_1: { type: "text", value: String(customerName) },
              body_2: { type: "text", value: String(orderNumber) },
              body_3: { type: "text", value: String(awb || "Express") },
            },
          },
        ],
      });

      waDispatched = msg91Wa.ok;
      await supabase.from("wa_message_logs").insert({
        order_id: orderId || null,
        phone: e164Phone,
        provider: "msg91",
        purpose: "ndr",
        template_name: ndrWaTemplate,
        provider_request_id: msg91Wa.requestId || null,
        status: waDispatched ? "sent" : "failed",
        error_message: waDispatched ? null : msg91Wa.message || "MSG91 NDR WA failed",
        raw_payload: msg91Wa.raw || {},
      });
    }

    // 1B. Fallback to Meta WhatsApp Cloud API if configured
    if (!waDispatched) {
      const waToken = secrets.meta_whatsapp_access_token;
      const waPhoneNumberId = (Deno.env.get("WHATSAPP_PHONE_NUMBER_ID") || "").trim();
      const outreachMessage = `Hi ${customerName}, we attempted delivery for your order #${orderNumber} (AWB: ${awb || "Express"}), but our courier could not reach you.\n\nReply 1 to Reschedule for Tomorrow\nReply 2 to Confirm Delivery Address`;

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
          const raw = await waRes.json().catch(() => ({}));
          waDispatched = waRes.ok;

          await supabase.from("wa_message_logs").insert({
            order_id: orderId || null,
            phone: e164Phone,
            provider: "meta",
            purpose: "ndr",
            template_name: "meta_text_ndr",
            provider_request_id: raw?.messages?.[0]?.id || null,
            status: waDispatched ? "sent" : "failed",
            error_message: waDispatched ? null : raw?.error?.message || "Meta NDR failed",
            raw_payload: raw,
          });
        } catch (waErr) {
          console.warn("NDR WhatsApp outreach error:", waErr);
        }
      }
    }

    // 2. If WhatsApp failed or unavailable, dispatch SMS via MSG91 Flow
    if (!waDispatched && msg91AuthKey && ndrSmsTemplate) {
      const smsRes = await sendMsg91SmsFlow({
        authKey: msg91AuthKey,
        templateId: ndrSmsTemplate,
        recipients: [
          {
            mobiles: fullPhone,
            name: customerName,
            order: orderNumber,
          },
        ],
      });
      smsFallbackDispatched = smsRes.ok;
    } else if (!waDispatched && !msg91AuthKey) {
      console.log(`[DEV MODE] Mock NDR outreach for +${fullPhone} (Order #${orderNumber})`);
      smsFallbackDispatched = true;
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
      success: waDispatched || smsFallbackDispatched,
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
