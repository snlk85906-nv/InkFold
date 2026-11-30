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
 * Send Phone OTP Edge Function (Production MSG91 v5)
 * Receives: { phone, type?, otpType?, action?: "send" | "resend", retryType?: "text" | "voice", turnstileToken? }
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
      phone,
      type,
      otpType,
      action = "send",
      retryType = "text",
      turnstileToken,
    } = payload;

    const resolvedType = ["signup", "login", "phone_link", "checkout"].includes(type || otpType)
      ? (type || otpType)
      : "login";

    const normalized = normalizeIndianPhone(phone);
    if (!normalized) {
      return errorResponse(
        "Please enter a valid 10-digit Indian mobile number (starting with 6, 7, 8, or 9).",
        400
      );
    }

    const { e164, msg91Mobile } = normalized;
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
      console.error("[send-phone-otp] check_otp_rate_limit RPC error:", rpcErr.message);
      return errorResponse("OTP service temporarily unavailable. Please try again shortly.", 503);
    }

    if (rateLimitResult && rateLimitResult.allowed === false) {
      await supabase.from("otp_audit_log").insert({
        phone: e164,
        otp_type: resolvedType,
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

    // 3. Voice retry via MSG91 /otp/retry when explicitly requested on resend
    const msg91AuthKey = Deno.env.get("MSG91_AUTH_KEY") || "";
    const msg91TemplateId =
      Deno.env.get("MSG91_AUTH_TEMPLATE_ID") || Deno.env.get("MSG91_OTP_TEMPLATE_ID") || "";
    const devBypass = isDevOtpBypassAllowed();

    if (action === "resend" && retryType === "voice" && msg91AuthKey) {
      const retryRes = await retryMsg91Otp(msg91Mobile, "voice");
      if (!retryRes.ok) {
        console.error("[send-phone-otp] MSG91 voice retry failed:", retryRes);
        return errorResponse(retryRes.message || "Failed to initiate voice OTP retry.", 502);
      }

      await supabase.from("otp_audit_log").insert({
        phone: e164,
        otp_type: resolvedType,
        status: "sent",
        ip_address: clientIp,
        user_agent: userAgent,
      });

      return jsonResponse({
        success: true,
        method: "voice",
        phone: e164,
        message: `Voice OTP call initiated to ${e164}`,
        cooldownSeconds: 60,
      });
    }

    // 4. Generate CSPRNG 6-digit OTP, store SHA-256 hash in otp_challenges
    const otpCode = generateNumericOtp(6);
    const otpHash = await hashOtp(e164, otpCode, resolvedType);
    const expiryMinutes = 10;
    const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000).toISOString();

    // Invalidate previous unconsumed challenges for this phone + type
    await supabase
      .from("otp_challenges")
      .update({ consumed_at: new Date().toISOString() })
      .eq("phone", e164)
      .eq("otp_type", resolvedType)
      .is("consumed_at", null);

    const { error: challengeErr } = await supabase.from("otp_challenges").insert({
      phone: e164,
      otp_type: resolvedType,
      otp_hash: otpHash,
      attempts: 0,
      max_attempts: 3,
      expires_at: expiresAt,
      ip_address: clientIp,
      user_agent: userAgent,
    });

    if (challengeErr) {
      console.error("[send-phone-otp] Failed to store otp_challenges:", challengeErr.message);
      return errorResponse("Failed to create verification challenge.", 500);
    }

    // 5. Dispatch via MSG91 WhatsApp (primary) or MSG91 SMS (fallback / explicit)
    const msg91WaNumber = Deno.env.get("MSG91_WHATSAPP_NUMBER") || "";
    const msg91WaTemplate =
      Deno.env.get("MSG91_WA_AUTH_TEMPLATE_NAME") || Deno.env.get("MSG91_WA_TEMPLATE_NAME") || "";
    const hasMsg91Wa = Boolean(msg91AuthKey && msg91WaNumber && msg91WaTemplate);
    const hasMsg91Sms = Boolean(msg91AuthKey && msg91TemplateId);

    let sendSuccess = false;
    let usedMethod: "whatsapp" | "sms" = "whatsapp";
    let debugOtp: string | null = null;

    if (hasMsg91Wa && !(action === "resend" && retryType === "sms")) {
      const waRes = await sendMsg91WhatsAppOtp({
        mobile: msg91Mobile,
        templateName: msg91WaTemplate,
        otp: otpCode,
        includeCopyButton: true,
      });
      sendSuccess = waRes.ok;
      usedMethod = "whatsapp";
      if (!sendSuccess) {
        console.error("[send-phone-otp] MSG91 WhatsApp send failed:", waRes);
      }
    }

    if (!sendSuccess && hasMsg91Sms) {
      const msg91Res = await sendMsg91Otp({
        mobile: msg91Mobile,
        templateId: msg91TemplateId,
        otp: otpCode,
        otpLength: 6,
        otpExpiryMinutes: expiryMinutes,
      });

      sendSuccess = msg91Res.ok;
      usedMethod = "sms";
      if (!sendSuccess) {
        console.error("[send-phone-otp] MSG91 SMS send failed:", msg91Res);
      }
    }

    if (!sendSuccess && !hasMsg91Wa && !hasMsg91Sms) {
      if (devBypass) {
        console.log(`[DEV MODE] Mock MSG91 WhatsApp/SMS Auth OTP for ${e164}: ${otpCode}`);
        sendSuccess = true;
        debugOtp = otpCode;
      } else {
        return errorResponse("MSG91 WhatsApp/SMS provider is not configured on the server.", 500);
      }
    }

    await supabase.from("otp_audit_log").insert({
      phone: e164,
      otp_type: resolvedType,
      status: sendSuccess ? "sent" : "failed",
      ip_address: clientIp,
      user_agent: userAgent,
    });

    if (!sendSuccess) {
      return errorResponse("Failed to dispatch OTP. Please try again.", 502);
    }

    return jsonResponse({
      success: true,
      method: usedMethod,
      phone: e164,
      message: `OTP sent successfully via ${usedMethod === "whatsapp" ? "WhatsApp" : "SMS"} to ${e164}`,
      cooldownSeconds: 60,
      ...(devBypass && debugOtp ? { debugOtp } : {}),
    });
  } catch (err: any) {
    console.error("[send-phone-otp] unexpected error:", err);
    return errorResponse(err.message || "An unexpected error occurred while sending OTP.", 500);
  }
});
