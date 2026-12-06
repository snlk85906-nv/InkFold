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
import { retryMsg91Otp, verifyTurnstileToken } from "../_shared/msg91.ts";
import { getIntegrationSecret, getOtpWhatsappConfig } from "../_shared/secrets.ts";
import { dispatchOtpViaProviders } from "../_shared/otpProviders.ts";

/**
 * Send Phone OTP Edge Function (Multi-Provider: MSG91, 2Factor.in, Google Firebase)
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

    const { cleanDigits, e164, msg91Mobile } = normalized;
    const { clientIp, userAgent } = extractRequestMeta(req);

    // 1. Optional Cloudflare Turnstile verification
    const turnstile = await verifyTurnstileToken(turnstileToken, clientIp);
    if (!turnstile.ok) {
      return errorResponse(turnstile.error || "Security verification failed.", 403);
    }

    // 1B. Handle client-side Firebase send failure reporting & automatic server fallback
    if (action === "firebase_failed") {
      const { auditLogId, firebaseErrorCode } = payload;

      if (!auditLogId) {
        return errorResponse("Missing auditLogId for Firebase failure report.", 400);
      }

      const twoMinutesAgoIso = new Date(Date.now() - 2 * 60 * 1000).toISOString();
      const { data: existingAudit } = await supabase
        .from("otp_audit_log")
        .select("id")
        .eq("id", auditLogId)
        .eq("phone", e164)
        .eq("provider", "firebase")
        .eq("status", "sent")
        .gte("created_at", twoMinutesAgoIso)
        .maybeSingle();

      if (!existingAudit) {
        return errorResponse("No matching active Firebase audit entry found.", 404);
      }

      await supabase
        .from("otp_audit_log")
        .update({ status: "failed" })
        .eq("id", auditLogId);

      const otpConfig = await getOtpWhatsappConfig();
      const authCfg = otpConfig.auth_otp;
      const fallbackProvider = authCfg.fallback_provider || "none";
      const cooldownSeconds = authCfg.resend_cooldown_seconds || 60;

      if (fallbackProvider !== "msg91" && fallbackProvider !== "2factor") {
        return jsonResponse({
          success: false,
          fallbackUsed: false,
          firebaseErrorCode: firebaseErrorCode || "unknown",
          message: "Firebase OTP send failure recorded.",
        });
      }

      const otpLength: 4 | 6 = 6;
      const otpCode = generateNumericOtp(otpLength);
      const otpHash = await hashOtp(e164, otpCode, resolvedType);
      const expirySeconds = authCfg.expiry_seconds || 300;
      const expiryMinutes = Math.max(1, Math.round(expirySeconds / 60));
      const expiresAt = new Date(Date.now() + expirySeconds * 1000).toISOString();
      const maxAttempts = authCfg.max_attempts || 3;

      await supabase
        .from("otp_challenges")
        .update({ consumed_at: new Date().toISOString() })
        .eq("phone", e164)
        .eq("otp_type", resolvedType)
        .is("consumed_at", null);

      const { data: insertedChallenge, error: challengeErr } = await supabase
        .from("otp_challenges")
        .insert({
          phone: e164,
          otp_type: resolvedType,
          otp_hash: otpHash,
          attempts: 0,
          max_attempts: maxAttempts,
          expires_at: expiresAt,
          provider: fallbackProvider,
          channel: authCfg.channel_priority === "sms_only" ? "sms" : "whatsapp",
          ip_address: clientIp,
          user_agent: userAgent,
        })
        .select("id")
        .single();

      if (challengeErr) {
        return errorResponse("Failed to create fallback verification challenge.", 500);
      }

      const dispatchRes = await dispatchOtpViaProviders({
        flow: "auth",
        e164Phone: e164,
        msg91Mobile,
        cleanDigits,
        otpCode,
        otpLength,
        expiryMinutes,
        providerOverride: fallbackProvider,
        retryType,
      });

      const devBypass = isDevOtpBypassAllowed();
      let sendSuccess = dispatchRes.ok;
      let usedProvider = dispatchRes.providerUsed;
      let usedMethod: "whatsapp" | "sms" | "voice" =
        dispatchRes.channelUsed === "none" ? "sms" : dispatchRes.channelUsed;
      let debugOtp: string | null = null;

      if (!sendSuccess && devBypass) {
        sendSuccess = true;
        usedProvider = "dev_mock";
        debugOtp = otpCode;
      }

      if (sendSuccess && insertedChallenge?.id) {
        await supabase
          .from("otp_challenges")
          .update({ provider: usedProvider, channel: usedMethod })
          .eq("id", insertedChallenge.id);
      }

      await supabase.from("otp_audit_log").insert({
        phone: e164,
        otp_type: resolvedType,
        status: sendSuccess ? "sent" : "failed",
        provider: usedProvider === "none" ? fallbackProvider : usedProvider,
        channel: usedMethod,
        ip_address: clientIp,
        user_agent: userAgent,
      });

      if (!sendSuccess) {
        return errorResponse(dispatchRes.error || "Failed to dispatch fallback OTP.", 502);
      }

      return jsonResponse({
        success: true,
        clientDriven: false,
        fallbackUsed: true,
        provider: usedProvider,
        method: usedMethod,
        phone: e164,
        otpLength,
        message: `OTP sent via fallback (${usedProvider}) to ${e164}`,
        cooldownSeconds,
        ...(devBypass && debugOtp ? { debugOtp } : {}),
      });
    }

    // 2. Fail-closed rate limit check (runs for ALL providers including Firebase)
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
          retry_after:
            rateLimitResult.retry_after_seconds || (rateLimitResult.retry_after_minutes || 1) * 60,
          message: rateLimitResult.message || "Too many OTP requests. Please try again later.",
        },
        429
      );
    }

    const otpConfig = await getOtpWhatsappConfig();
    const authCfg = otpConfig.auth_otp;
    const cooldownSeconds = authCfg.resend_cooldown_seconds || 60;
    const activeProvider = authCfg.primary_provider || "msg91";

    // 3. Firebase Phone Auth is client-driven (SDK + reCAPTCHA dispatches SMS on browser)
    if (activeProvider === "firebase") {
      const { data: auditRow } = await supabase
        .from("otp_audit_log")
        .insert({
          phone: e164,
          otp_type: resolvedType,
          status: "sent",
          provider: "firebase",
          channel: "sms",
          ip_address: clientIp,
          user_agent: userAgent,
        })
        .select("id")
        .single();

      return jsonResponse({
        success: true,
        clientDriven: true,
        provider: "firebase",
        fallbackProvider: authCfg.fallback_provider || "none",
        auditLogId: auditRow?.id || null,
        method: "sms",
        phone: e164,
        otpLength: 6,
        cooldownSeconds,
        message: `Ready to dispatch Firebase SMS verification to ${e164}`,
      });
    }

    const msg91AuthKey = await getIntegrationSecret("msg91_auth_key", "MSG91_AUTH_KEY");
    const devBypass = isDevOtpBypassAllowed();

    // 4. Voice retry via MSG91 /otp/retry when explicitly requested on resend with MSG91
    if (action === "resend" && retryType === "voice" && activeProvider === "msg91" && msg91AuthKey) {
      const retryRes = await retryMsg91Otp(msg91Mobile, "voice", msg91AuthKey);
      if (!retryRes.ok) {
        console.error("[send-phone-otp] MSG91 voice retry failed:", retryRes);
        return errorResponse(retryRes.message || "Failed to initiate voice OTP retry.", 502);
      }

      await supabase.from("otp_audit_log").insert({
        phone: e164,
        otp_type: resolvedType,
        status: "sent",
        provider: "msg91",
        channel: "voice",
        ip_address: clientIp,
        user_agent: userAgent,
      });

      return jsonResponse({
        success: true,
        provider: "msg91",
        method: "voice",
        phone: e164,
        message: `Voice OTP call initiated to ${e164}`,
        cooldownSeconds,
      });
    }

    // 5. Generate CSPRNG 6-digit OTP & store SHA-256 hash in otp_challenges
    const otpLength: 4 | 6 = 6;
    const otpCode = generateNumericOtp(otpLength);
    const otpHash = await hashOtp(e164, otpCode, resolvedType);
    const expirySeconds = authCfg.expiry_seconds || 300;
    const expiryMinutes = Math.max(1, Math.round(expirySeconds / 60));
    const expiresAt = new Date(Date.now() + expirySeconds * 1000).toISOString();
    const maxAttempts = authCfg.max_attempts || 3;

    // Invalidate previous unconsumed challenges for this phone + type
    await supabase
      .from("otp_challenges")
      .update({ consumed_at: new Date().toISOString() })
      .eq("phone", e164)
      .eq("otp_type", resolvedType)
      .is("consumed_at", null);

    const { data: insertedChallenge, error: challengeErr } = await supabase
      .from("otp_challenges")
      .insert({
        phone: e164,
        otp_type: resolvedType,
        otp_hash: otpHash,
        attempts: 0,
        max_attempts: maxAttempts,
        expires_at: expiresAt,
        provider: activeProvider,
        channel: authCfg.channel_priority === "sms_only" ? "sms" : "whatsapp",
        ip_address: clientIp,
        user_agent: userAgent,
      })
      .select("id")
      .single();

    if (challengeErr) {
      console.error("[send-phone-otp] Failed to store otp_challenges:", challengeErr.message);
      return errorResponse("Failed to create verification challenge.", 500);
    }

    // 6. Dispatch via unified multi-provider router (MSG91 / 2Factor + automatic fallback)
    const dispatchRes = await dispatchOtpViaProviders({
      flow: "auth",
      e164Phone: e164,
      msg91Mobile,
      cleanDigits,
      otpCode,
      otpLength,
      expiryMinutes,
      methodOverride: action === "resend" && retryType === "text" ? null : null,
      retryType,
    });

    let sendSuccess = dispatchRes.ok;
    let usedProvider = dispatchRes.providerUsed;
    let usedMethod: "whatsapp" | "sms" | "voice" =
      dispatchRes.channelUsed === "none" ? "sms" : dispatchRes.channelUsed;
    let debugOtp: string | null = null;

    if (!sendSuccess && devBypass) {
      console.log(`[DEV MODE] Mock Auth OTP (${activeProvider}) for ${e164}: ${otpCode}`);
      sendSuccess = true;
      usedProvider = "dev_mock";
      debugOtp = otpCode;
    }

    if (sendSuccess && insertedChallenge?.id) {
      await supabase
        .from("otp_challenges")
        .update({ provider: usedProvider, channel: usedMethod })
        .eq("id", insertedChallenge.id);
    }

    await supabase.from("otp_audit_log").insert({
      phone: e164,
      otp_type: resolvedType,
      status: sendSuccess ? "sent" : "failed",
      provider: usedProvider === "none" ? activeProvider : usedProvider,
      channel: usedMethod,
      ip_address: clientIp,
      user_agent: userAgent,
    });

    if (!sendSuccess) {
      return errorResponse(dispatchRes.error || "Failed to dispatch OTP. Please try again.", 502);
    }

    return jsonResponse({
      success: true,
      clientDriven: false,
      provider: usedProvider,
      method: usedMethod,
      phone: e164,
      otpLength,
      message: `OTP sent successfully via ${
        usedMethod === "whatsapp" ? "WhatsApp" : usedMethod === "voice" ? "Voice Call" : "SMS"
      } to ${e164}`,
      cooldownSeconds,
      ...(devBypass && debugOtp ? { debugOtp } : {}),
    });
  } catch (err: any) {
    console.error("[send-phone-otp] unexpected error:", err);
    return errorResponse(err.message || "An unexpected error occurred while sending OTP.", 500);
  }
});
