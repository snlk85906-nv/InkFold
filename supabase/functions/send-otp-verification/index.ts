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
 * Send Checkout / RTO OTP Verification Edge Function
 * Multi-Provider: MSG91 (WhatsApp + SMS + Voice), 2Factor.in (SMS + Voice), Google Firebase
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
      method,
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

    // 1B. Handle client-side Firebase send failure reporting & automatic server fallback
    if (action === "firebase_failed") {
      const { auditLogId, verificationId, firebaseErrorCode } = payload;

      if (!verificationId) {
        return errorResponse("Missing verificationId for Firebase failure report.", 400);
      }

      const twoMinutesAgoIso = new Date(Date.now() - 2 * 60 * 1000).toISOString();
      const { data: existingVer } = await supabase
        .from("rto_verifications")
        .select("*")
        .eq("id", verificationId)
        .eq("phone", cleanDigits)
        .eq("status", "sent")
        .gte("created_at", twoMinutesAgoIso)
        .maybeSingle();

      if (!existingVer || existingVer?.response_data?.provider !== "firebase") {
        return errorResponse("No matching active Firebase verification challenge found.", 404);
      }

      if (auditLogId) {
        await supabase
          .from("otp_audit_log")
          .update({ status: "failed" })
          .eq("id", auditLogId)
          .eq("phone", e164)
          .eq("provider", "firebase")
          .eq("status", "sent");
      }

      const otpConfig = await getOtpWhatsappConfig();
      const checkoutCfg = otpConfig.checkout_otp;
      const fallbackProvider = checkoutCfg.fallback_provider || "none";

      if (fallbackProvider !== "msg91" && fallbackProvider !== "2factor") {
        await supabase
          .from("rto_verifications")
          .update({
            status: "failed",
            response_data: {
              ...(existingVer.response_data || {}),
              firebaseErrorCode: firebaseErrorCode || "unknown",
            },
          })
          .eq("id", verificationId);

        return jsonResponse({
          success: false,
          fallbackUsed: false,
          message: "Firebase OTP send failure recorded.",
        });
      }

      const otpLength: 4 | 6 = checkoutCfg.otp_length === 6 ? 6 : 4;
      const otpCode = generateNumericOtp(otpLength);
      const otpHash = await hashOtp(cleanDigits, otpCode, "checkout");
      const expiryMinutes = checkoutCfg.expiry_minutes || 5;
      const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000).toISOString();
      const cooldownSeconds = checkoutCfg.resend_cooldown_seconds || 60;
      const requestedMethod = method || "whatsapp";
      const verificationType = requestedMethod === "sms" ? "otp_sms" : "otp_whatsapp";

      await supabase
        .from("rto_verifications")
        .update({
          verification_type: verificationType,
          status: "sent",
          otp_hash: otpHash,
          attempt_count: 0,
          otp_expires_at: expiresAt,
          response_data: {
            provider: fallbackProvider,
            method: requestedMethod,
            expiryMinutes,
            otpLength,
            attempts: 0,
            fallbackFrom: "firebase",
            firebaseErrorCode: firebaseErrorCode || "unknown",
          },
        })
        .eq("id", verificationId);

      const dispatchRes = await dispatchOtpViaProviders({
        flow: "checkout",
        e164Phone: e164,
        msg91Mobile,
        cleanDigits,
        otpCode,
        otpLength,
        expiryMinutes,
        methodOverride: method || null,
        providerOverride: fallbackProvider,
        retryType,
        orderId,
      });

      const devBypass = isDevOtpBypassAllowed();
      let overallSuccess = dispatchRes.ok;
      let usedProvider = dispatchRes.providerUsed;
      let usedChannel = dispatchRes.channelUsed === "none" ? "sms" : dispatchRes.channelUsed;

      if (!overallSuccess && devBypass) {
        overallSuccess = true;
        usedProvider = "dev_mock";
      }

      await supabase.from("otp_audit_log").insert({
        phone: e164,
        otp_type: "checkout",
        status: overallSuccess ? "sent" : "failed",
        provider: usedProvider === "none" ? fallbackProvider : usedProvider,
        channel: usedChannel,
        ip_address: clientIp,
        user_agent: userAgent,
      });

      if (!overallSuccess) {
        await supabase
          .from("rto_verifications")
          .update({ status: "failed" })
          .eq("id", verificationId);

        return errorResponse(
          dispatchRes.error || "Failed to dispatch fallback OTP. Please try again or pay online.",
          502
        );
      }

      return jsonResponse({
        success: true,
        clientDriven: false,
        fallbackUsed: true,
        provider: usedProvider,
        verificationId,
        phone: cleanDigits,
        method: usedChannel,
        otpLength,
        expiresAt,
        expiryMinutes,
        cooldownSeconds,
        message: `OTP sent via fallback (${usedProvider}) to +91 ${cleanDigits}.`,
        ...(devBypass ? { debugOtp: otpCode } : {}),
      });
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
          retry_after:
            rateLimitResult.retry_after_seconds || (rateLimitResult.retry_after_minutes || 1) * 60,
          message: rateLimitResult.message || "Too many OTP requests. Please try again later.",
        },
        429
      );
    }

    // 3. Load unified OTP & RTO configuration
    const otpConfig = await getOtpWhatsappConfig();
    let rtoConfig: any = null;
    try {
      const { data: configRow } = await supabase
        .from("store_settings")
        .select("value")
        .eq("key", "rto_config")
        .maybeSingle();
      rtoConfig = configRow?.value;
    } catch {
      // ignore
    }

    const checkoutCfg = otpConfig.checkout_otp;
    const activeProvider = checkoutCfg.primary_provider || "msg91";
    const expiryMinutes =
      checkoutCfg.expiry_minutes || rtoConfig?.otp_verification?.expiry_minutes || 5;
    const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000).toISOString();
    const cooldownSeconds = checkoutCfg.resend_cooldown_seconds || 60;

    // 4. Firebase Phone Auth branch (client dispatches SMS via SDK; server creates verification record)
    if (activeProvider === "firebase") {
      const { data: verificationRecord, error: dbError } = await supabase
        .from("rto_verifications")
        .insert({
          order_id: orderId || null,
          phone: cleanDigits,
          verification_type: "otp_sms",
          status: "sent",
          otp_code: null,
          otp_hash: null,
          attempt_count: 0,
          otp_expires_at: expiresAt,
          response_data: { provider: "firebase", method: "sms", expiryMinutes, otpLength: 6 },
        })
        .select("id")
        .single();

      if (dbError) {
        return errorResponse("Failed to initialize verification challenge.", 500);
      }

      const { data: auditRow } = await supabase
        .from("otp_audit_log")
        .insert({
          phone: e164,
          otp_type: "checkout",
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
        fallbackProvider: checkoutCfg.fallback_provider || "none",
        auditLogId: auditRow?.id || null,
        verificationId: verificationRecord?.id,
        phone: cleanDigits,
        method: "sms",
        otpLength: 6,
        expiresAt,
        expiryMinutes,
        cooldownSeconds,
        message: `Ready to dispatch Firebase SMS verification to +91 ${cleanDigits}.`,
      });
    }

    const msg91AuthKey = await getIntegrationSecret("msg91_auth_key", "MSG91_AUTH_KEY");
    const devBypass = isDevOtpBypassAllowed();

    // 5. Voice retry via MSG91 /otp/retry when explicitly requested on resend
    if (action === "resend" && retryType === "voice" && activeProvider === "msg91" && msg91AuthKey) {
      const retryRes = await retryMsg91Otp(msg91Mobile, "voice", msg91AuthKey);
      if (!retryRes.ok) {
        return errorResponse(retryRes.message || "Failed to initiate voice OTP call.", 502);
      }

      await supabase.from("otp_audit_log").insert({
        phone: e164,
        otp_type: "checkout",
        status: "sent",
        provider: "msg91",
        channel: "voice",
        ip_address: clientIp,
        user_agent: userAgent,
      });

      return jsonResponse({
        success: true,
        provider: "msg91",
        phone: cleanDigits,
        method: "voice",
        message: "Voice OTP call initiated.",
      });
    }

    // 6. Generate CSPRNG OTP (4 or 6 digits) and store SHA-256 hash
    const otpLength: 4 | 6 = checkoutCfg.otp_length === 6 ? 6 : 4;
    const otpCode = generateNumericOtp(otpLength);
    const otpHash = await hashOtp(cleanDigits, otpCode, "checkout");

    const requestedMethod = method || rtoConfig?.otp_verification?.method || "whatsapp";
    const verificationType = requestedMethod === "sms" ? "otp_sms" : "otp_whatsapp";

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
        response_data: {
          provider: activeProvider,
          method: requestedMethod,
          expiryMinutes,
          otpLength,
          attempts: 0,
        },
      })
      .select("id")
      .single();

    if (dbError) {
      console.error("[send-otp-verification] DB insert error:", dbError.message);
      return errorResponse("Failed to create verification challenge.", 500);
    }

    const verificationId = verificationRecord?.id;

    // 7. Dispatch via unified multi-provider router
    const dispatchRes = await dispatchOtpViaProviders({
      flow: "checkout",
      e164Phone: e164,
      msg91Mobile,
      cleanDigits,
      otpCode,
      otpLength,
      expiryMinutes,
      methodOverride: method || null,
      retryType,
      orderId,
    });

    let overallSuccess = dispatchRes.ok;
    let usedProvider = dispatchRes.providerUsed;
    let usedChannel = dispatchRes.channelUsed === "none" ? "sms" : dispatchRes.channelUsed;

    if (!overallSuccess && devBypass) {
      console.log(`[DEV MODE] Mock Checkout OTP (${activeProvider}) for +${msg91Mobile}: ${otpCode}`);
      overallSuccess = true;
      usedProvider = "dev_mock";
    }

    await supabase.from("otp_audit_log").insert({
      phone: e164,
      otp_type: "checkout",
      status: overallSuccess ? "sent" : "failed",
      provider: usedProvider === "none" ? activeProvider : usedProvider,
      channel: usedChannel,
      ip_address: clientIp,
      user_agent: userAgent,
    });

    if (!overallSuccess) {
      return errorResponse(
        dispatchRes.error || "Failed to dispatch OTP. Please try again or pay online.",
        502
      );
    }

    return jsonResponse({
      success: true,
      clientDriven: false,
      provider: usedProvider,
      verificationId,
      phone: cleanDigits,
      method: usedChannel,
      otpLength,
      expiresAt,
      expiryMinutes,
      cooldownSeconds,
      message: `OTP sent successfully to +91 ${cleanDigits}.`,
      ...(devBypass ? { debugOtp: otpCode } : {}),
    });
  } catch (err: any) {
    console.error("[send-otp-verification] error:", err);
    return errorResponse(err.message || "Failed to send OTP verification.", 500);
  }
});
