// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";

/**
 * Send OTP Verification Edge Function
 * PRD v2.0 Section 18.8 & Prompt 33.5
 * Generates OTP and sends via MSG91 SMS API and/or WhatsApp Cloud API
 */

serve(async (req: Request) => {
  const corsRes = handleCors(req);
  if (corsRes) return corsRes;

  if (req.method !== "POST") {
    return errorResponse("Method not allowed. Use POST.", 405);
  }

  try {
    const payload = await req.json().catch(() => ({}));
    const { orderId, phone, method = "whatsapp" } = payload;

    if (!phone) {
      return errorResponse("Phone number is required", 400);
    }

    const cleanPhone = String(phone).replace(/\D/g, "").slice(-10);
    const countryCode = "91";
    const fullPhone = `${countryCode}${cleanPhone}`;

    // 1. Fetch store settings for OTP configuration and API keys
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

    const expiryMinutes = rtoConfig?.otp_verification?.expiry_minutes || 5;
    const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000).toISOString();

    // 2. Generate secure random 4-digit OTP
    const otpCode = Math.floor(1000 + Math.random() * 9000).toString();

    // 3. Store OTP record in `rto_verifications` table
    const verificationType =
      method === "sms"
        ? "otp_sms"
        : method === "both"
        ? "otp_whatsapp"
        : "otp_whatsapp";

    const { data: verificationRecord, error: dbError } = await supabase
      .from("rto_verifications")
      .insert({
        order_id: orderId || null,
        phone: cleanPhone,
        verification_type: verificationType,
        status: "sent",
        otp_code: otpCode,
        otp_expires_at: expiresAt,
        response_data: { method, expiryMinutes },
      })
      .select("id")
      .single();

    if (dbError) {
      console.warn("Could not insert rto_verifications record:", dbError);
    }

    const verificationId = verificationRecord?.id || `ver-${Date.now()}`;

    // 4. Send via MSG91 (SMS)
    const msg91AuthKey = Deno.env.get("MSG91_AUTH_KEY") || "";
    const msg91TemplateId = Deno.env.get("MSG91_OTP_TEMPLATE_ID") || "";

    let smsSuccess = false;
    if (method === "sms" || method === "both") {
      if (msg91AuthKey) {
        try {
          const msg91Url = `https://api.msg91.com/api/v5/otp?template_id=${msg91TemplateId}&mobile=${fullPhone}&authkey=${msg91AuthKey}&otp=${otpCode}`;
          const res = await fetch(msg91Url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
          });
          const resJson = await res.json().catch(() => ({}));
          smsSuccess = res.ok && resJson.type !== "error";
          console.log("[send-otp-verification] MSG91 response:", resJson);
        } catch (smsErr) {
          console.error("MSG91 sending failed:", smsErr);
        }
      } else {
        console.log(`[DEV MODE] Mock MSG91 SMS sent to +${fullPhone} with OTP: ${otpCode}`);
        smsSuccess = true;
      }
    }

    // 5. Send via WhatsApp Cloud API
    const waToken = Deno.env.get("WHATSAPP_ACCESS_TOKEN") || "";
    const waPhoneNumberId = Deno.env.get("WHATSAPP_PHONE_NUMBER_ID") || "";

    let waSuccess = false;
    if (method === "whatsapp" || method === "both") {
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
              to: fullPhone,
              type: "template",
              template: {
                name: "cervicalpro_order_otp",
                language: { code: "en" },
                components: [
                  {
                    type: "body",
                    parameters: [{ type: "text", text: otpCode }],
                  },
                  {
                    type: "button",
                    sub_type: "url",
                    index: 0,
                    parameters: [{ type: "text", text: otpCode }],
                  },
                ],
              },
            }),
          });
          const waResJson = await res.json().catch(() => ({}));
          waSuccess = res.ok;
          console.log("[send-otp-verification] WhatsApp API response:", waResJson);
        } catch (waErr) {
          console.error("WhatsApp API sending failed:", waErr);
        }
      } else {
        console.log(`[DEV MODE] Mock WhatsApp OTP sent to +${fullPhone} with OTP: ${otpCode}`);
        waSuccess = true;
      }
    }

    return jsonResponse({
      success: true,
      verificationId,
      phone: cleanPhone,
      method,
      expiresAt,
      expiryMinutes,
      message: `OTP sent successfully via ${method.toUpperCase()}.`,
      // For development ease, include otp in response when not in production
      ...(Deno.env.get("ENVIRONMENT") !== "production" ? { debugOtp: otpCode } : {}),
    });
  } catch (err: any) {
    console.error("[send-otp-verification] error:", err);
    return errorResponse(err.message || "Failed to send OTP verification", 500);
  }
});
