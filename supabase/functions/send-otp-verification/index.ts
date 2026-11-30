// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";
import {
  normalizeIndianPhone,
  extractRequestMeta,
  generateNumericOtp,
  hashOtp,
  isDevOtpBypassAllowed,
} from "../_shared/crypto.ts";
import {
  sendMsg91Otp,
  sendMsg91WhatsAppOtp,
  retryMsg91Otp,
  verifyTurnstileToken,
} from "../_shared/msg91.ts";

/**
 * Send Checkout / RTO OTP Verification Edge Function (Production MSG91 + WhatsApp)
 * Receives: { orderId?, phone, method?: "sms" | "whatsapp" | "both", action?: "send" | "resend", retryType?: "text" | "voice", turnstileToken? }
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
      phone,
      method = "whatsapp",
      action = "send",
      retryType = "text",
      turnstileToken,
    } = payload;

    const normalized = normalizeIndianPhone(phone);
    if (!normalized) {
      return errorResponse(
        "Please enter a valid 10-digit Indian mobile number (starting with 6, 7, 8, or 9).",
        400
      );
    }

    const { cleanDigits, e164, msg91Mobile } = normalized;
    const { clientIp, userAgent } = extractRequestMeta(req);

    // 1. Optional Cloudflare Turnstile verification
    const turnstile = await verifyTurnstileToken(turnstileToken, clientIp);
    if (!turnstile.ok) {
      return errorResponse(turnstile.error || "Security verification failed.", 403);
    }

    // 2. Fail-closed rate limit check
    const { data: rateLimitResult, error: rpcErr } = await supabase.rpc("check_otp_rate_limit", {
      p_phone: e164,
      p_ip: clientIp,
    });

    if (rpcErr) {
      console.error("[send-otp-verification] check_otp_rate_limit RPC error:", rpcErr.message);
      return errorResponse("OTP service temporarily unavailable. Please try again shortly.", 503);
    }

    if (rateLimitResult && rateLimitResult.allowed === false) {
      await supabase.from("otp_audit_log").insert({
        phone: e164,
        otp_type: "checkout",
        status: "rate_limited",
        ip_address: clientIp,
        user_agent: userAgent,
      });

      return jsonResponse(
        {
          success: false,
          rateLimited: true,
          reason: rateLimitResult.reason || "rate_limited",
          retry_after: rateLimitResult.retry_after_seconds || (rateLimitResult.retry_after_minutes || 1) * 60,
          message: rateLimitResult.message || "Too many OTP requests. Please try again later.",
        },
        429
      );
    }

    const msg91AuthKey = Deno.env.get("MSG91_AUTH_KEY") || "";
    const msg91TemplateId =
      Deno.env.get("MSG91_RTO_TEMPLATE_ID") || Deno.env.get("MSG91_OTP_TEMPLATE_ID") || "";
    const devBypass = isDevOtpBypassAllowed();

    // 3. Voice retry via MSG91 /otp/retry when explicitly requested on resend
    if (action === "resend" && retryType === "voice" && msg91AuthKey) {
      const retryRes = await retryMsg91Otp(msg91Mobile, "voice");
      if (!retryRes.ok) {
        return errorResponse(retryRes.message || "Failed to initiate voice OTP call.", 502);
      }

      await supabase.from("otp_audit_log").insert({
        phone: e164,
        otp_type: "checkout",
        status: "sent",
        ip_address: clientIp,
        user_agent: userAgent,
      });

      return jsonResponse({
        success: true,
        phone: cleanDigits,
        method: "voice",
        message: "Voice OTP call initiated.",
      });
    }

    // 4. Fetch RTO OTP expiry config
    let rtoConfig: any = null;
    try {
      const { data: configRow } = await supabase
        .from("store_settings")
        .select("value")
        .eq("key", "rto_config")
        .maybeSingle();
      rtoConfig = configRow?.value;
    } catch {
      // use default
    }

    const expiryMinutes = rtoConfig?.otp_verification?.expiry_minutes || 5;
    const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000).toISOString();

    // 5. Generate CSPRNG 4-digit OTP and store SHA-256 hash (no plaintext otp_code)
    const otpCode = generateNumericOtp(4);
    const otpHash = await hashOtp(cleanDigits, otpCode, "checkout");

    const verificationType = method === "whatsapp" ? "otp_whatsapp" : "otp_sms";

    const { data: verificationRecord, error: dbError } = await supabase
      .from("rto_verifications")
      .insert({
        order_id: orderId || null,
        phone: cleanDigits,
        verification_type: verificationType,
        status: "sent",
        otp_code: null,
        otp_hash: otpHash,
        attempt_count: 0,
        otp_expires_at: expiresAt,
        response_data: { method, expiryMinutes, attempts: 0 },
      })
      .select("id")
      .single();

    if (dbError) {
      console.error("[send-otp-verification] DB insert error:", dbError.message);
      return errorResponse("Failed to create verification challenge.", 500);
    }

    const verificationId = verificationRecord?.id;

    // 6. Dispatch via MSG91 WhatsApp (primary), Meta Cloud API, or MSG91 SMS (fallback / explicit)
    let smsSuccess = false;
    let waSuccess = false;
    const wantsSms = method === "sms" || method === "both";
    const wantsWa = method === "whatsapp" || method === "both";

    const msg91WaNumber = Deno.env.get("MSG91_WHATSAPP_NUMBER") || "";
    const msg91WaTemplate =
      Deno.env.get("MSG91_WA_RTO_TEMPLATE_NAME") || Deno.env.get("MSG91_WA_TEMPLATE_NAME") || "";
    const hasMsg91Wa = Boolean(msg91AuthKey && msg91WaNumber && msg91WaTemplate);

    const waToken = Deno.env.get("WHATSAPP_ACCESS_TOKEN") || "";
    const waPhoneNumberId = Deno.env.get("WHATSAPP_PHONE_NUMBER_ID") || "";
    const waTemplateName = Deno.env.get("WHATSAPP_OTP_TEMPLATE_NAME") || "netrava_order_otp";
    const hasMetaWa = Boolean(waToken && waPhoneNumberId);

    if (wantsWa) {
      if (hasMsg91Wa) {
        const waRes = await sendMsg91WhatsAppOtp({
          mobile: msg91Mobile,
          templateName: msg91WaTemplate,
          otp: otpCode,
          includeCopyButton: true,
        });
        waSuccess = waRes.ok;
        if (!waSuccess) {
          console.error("[send-otp-verification] MSG91 WhatsApp error:", waRes);
        }
      } else if (hasMetaWa) {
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
              to: msg91Mobile,
              type: "template",
              template: {
                name: waTemplateName,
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
          waSuccess = res.ok;
        } catch (waErr) {
          console.error("[send-otp-verification] Meta WhatsApp API error:", waErr);
        }
      }
    }

    if (wantsSms || (wantsWa && !waSuccess)) {
      if (msg91AuthKey && msg91TemplateId) {
        const msg91Res = await sendMsg91Otp({
          mobile: msg91Mobile,
          templateId: msg91TemplateId,
          otp: otpCode,
          otpLength: 4,
          otpExpiryMinutes: expiryMinutes,
        });
        smsSuccess = msg91Res.ok;
        if (!smsSuccess) {
          console.error("[send-otp-verification] MSG91 SMS error:", msg91Res);
        }
      } else if (devBypass && !waSuccess) {
        console.log(`[DEV MODE] Mock MSG91 Checkout OTP for +${msg91Mobile}: ${otpCode}`);
        smsSuccess = true;
      }
    }

    const overallSuccess = smsSuccess || waSuccess;

    await supabase.from("otp_audit_log").insert({
      phone: e164,
      otp_type: "checkout",
      status: overallSuccess ? "sent" : "failed",
      ip_address: clientIp,
      user_agent: userAgent,
    });

    if (!overallSuccess) {
      return errorResponse(
        "Failed to dispatch OTP via MSG91/WhatsApp. Please try again or pay online.",
        502
      );
    }

    return jsonResponse({
      success: true,
      verificationId,
      phone: cleanDigits,
      method: smsSuccess && !waSuccess ? "sms" : method,
      expiresAt,
      expiryMinutes,
      message: `OTP sent successfully to +91 ${cleanDigits}.`,
      ...(devBypass ? { debugOtp: otpCode } : {}),
    });
  } catch (err: any) {
    console.error("[send-otp-verification] error:", err);
    return errorResponse(err.message || "Failed to send OTP verification.", 500);
  }
});
