// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { getIntegrationSecretsMap, getOtpWhatsappConfig, requireAdminOrService } from "../_shared/secrets.ts";
import { sendMsg91WhatsAppBulk } from "../_shared/msg91.ts";

/**
 * Send WhatsApp Order Confirmation Edge Function
 * Supports MSG91 WhatsApp Outbound Template (primary) with Meta Cloud API fallback.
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
    const { orderId, phone, orderDetails } = payload;

    if (!phone) {
      return errorResponse("Customer phone number is required", 400);
    }

    const cleanPhone = String(phone).replace(/\D/g, "").slice(-10);
    const fullPhone = `91${cleanPhone}`;
    const e164Phone = `+${fullPhone}`;

    // 1. Fetch Order details if not fully provided
    let customerName = orderDetails?.customerName || "Valued Customer";
    let orderNumber = orderDetails?.orderNumber || "ORDER";
    let total = orderDetails?.total || 0;

    if (orderId && (!orderDetails?.orderNumber || !orderDetails?.total)) {
      try {
        const { data: orderData } = await supabase
          .from("orders")
          .select("*")
          .eq("id", orderId)
          .maybeSingle();

        if (orderData) {
          orderNumber = orderData.order_number || `ORD-${orderData.id.slice(0, 8)}`;
          total = orderData.total;
          customerName = orderData.shipping_address?.full_name || customerName;
        }
      } catch (e) {
        console.warn("Order details fetch error:", e);
      }
    }

    // 2. Fetch Store Settings
    const otpConfig = await getOtpWhatsappConfig();
    const secrets = await getIntegrationSecretsMap({
      msg91_auth_key: "MSG91_AUTH_KEY",
      meta_whatsapp_access_token: "WHATSAPP_ACCESS_TOKEN",
    });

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

    // 3. Store record in `rto_verifications`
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
    let waSuccess = false;
    let usedProvider: "msg91" | "meta" = "msg91";
    let providerRequestId: string | undefined;
    let templateNameUsed =
      otpConfig.msg91.wa_order_confirm_template ||
      rtoConfig?.wa_interactive_confirmation?.template_name ||
      "order_confirm_interactive";

    const msg91WaNumber =
      otpConfig.msg91.whatsapp_number || (Deno.env.get("MSG91_WHATSAPP_NUMBER") || "").trim();

    // 4A. Try MSG91 WhatsApp Outbound API first
    if (secrets.msg91_auth_key && msg91WaNumber && templateNameUsed) {
      const msg91Res = await sendMsg91WhatsAppBulk({
        authKey: secrets.msg91_auth_key,
        integratedNumber: msg91WaNumber,
        templateName: templateNameUsed,
        languageCode: otpConfig.msg91.whatsapp_language || "en",
        namespace: otpConfig.msg91.whatsapp_namespace || undefined,
        recipients: [
          {
            to: [fullPhone],
            components: {
              body_1: { type: "text", value: String(customerName) },
              body_2: { type: "text", value: String(orderNumber) },
              body_3: { type: "text", value: String(total) },
            },
          },
        ],
      });

      waSuccess = msg91Res.ok;
      providerRequestId = msg91Res.requestId;
      usedProvider = "msg91";

      await supabase.from("wa_message_logs").insert({
        order_id: orderId || null,
        phone: e164Phone,
        provider: "msg91",
        purpose: "order_confirm",
        template_name: templateNameUsed,
        provider_request_id: providerRequestId || null,
        status: waSuccess ? "sent" : "failed",
        error_message: waSuccess ? null : msg91Res.message || "MSG91 order confirm failed",
        raw_payload: msg91Res.raw || {},
      });
    }

    // 4B. Fallback to Meta WhatsApp Cloud API if configured
    if (!waSuccess) {
      const waToken = secrets.meta_whatsapp_access_token;
      const waPhoneNumberId = (Deno.env.get("WHATSAPP_PHONE_NUMBER_ID") || "").trim();
      const messageBody = `Hi ${customerName}, your order #${orderNumber} for ₹${total} is ready to ship. Please confirm your delivery availability below:`;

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
          usedProvider = "meta";
          providerRequestId = waResJson?.messages?.[0]?.id;

          await supabase.from("wa_message_logs").insert({
            order_id: orderId || null,
            phone: e164Phone,
            provider: "meta",
            purpose: "order_confirm",
            template_name: "interactive_order_confirm",
            provider_request_id: providerRequestId || null,
            status: waSuccess ? "sent" : "failed",
            error_message: waSuccess ? null : waResJson?.error?.message || "Meta WA failed",
            raw_payload: waResJson,
          });
        } catch (waErr) {
          console.error("WhatsApp interactive API sending error:", waErr);
        }
      } else {
        console.log(`[DEV MODE] Mock WhatsApp Order Confirmation to +${fullPhone}: #${orderNumber}`);
        waSuccess = true;
      }
    }

    return jsonResponse({
      success: waSuccess,
      provider: usedProvider,
      verificationId,
      phone: cleanPhone,
      orderNumber,
      timeoutHours,
      expiresAt,
      message: "WhatsApp order confirmation dispatched successfully.",
    });
  } catch (err: any) {
    console.error("[send-wa-confirmation] error:", err);
    return errorResponse(err.message || "Failed to send WhatsApp confirmation", 500);
  }
});
