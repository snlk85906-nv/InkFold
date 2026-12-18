// @ts-nocheck
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { supabase } from "./supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "./cors.ts";
import {
  normalizeIndianPhone,
  extractRequestMeta,
  generateNumericOtp,
  hashOtp,
  constantTimeEqual,
  signVerificationProof,
  isDevOtpBypassAllowed,
} from "./crypto.ts";
import { retryMsg91Otp, verifyTurnstileToken } from "./msg91.ts";
import { getIntegrationSecret, getOtpWhatsappConfig } from "./secrets.ts";
import { dispatchOtpViaProviders } from "./otpProviders.ts";
import { verifyFirebasePhoneIdToken } from "./firebaseAuth.ts";

export type OtpFlow =
  | "LOGIN"
  | "SIGNUP"
  | "PHONE_LINK"
  | "CHECKOUT"
  | "COD_RTO_VERIFICATION";

export interface OtpHandlerOptions {
  lockFlow?: boolean;
  allowedFlows?: OtpFlow[];
}

const VALID_FLOWS: OtpFlow[] = [
  "LOGIN",
  "SIGNUP",
  "PHONE_LINK",
  "CHECKOUT",
  "COD_RTO_VERIFICATION",
];

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function verifyOrderBelongsToPhone(
  orderId: string,
  cleanDigits: string,
  authUserId: string | null
): Promise<{ ok: boolean; order: any | null }> {
  const { data: order } = await supabase
    .from("orders")
    .select("id, user_id, phone, shipping_address, payment_status, payment_method, status")
    .eq("id", orderId)
    .maybeSingle();

  if (!order) return { ok: false, order: null };
  const orderPhone = String(order.phone || order.shipping_address?.phone || "")
    .replace(/\D/g, "")
    .slice(-10);
  const matchesPhone = orderPhone.length === 10 && orderPhone === cleanDigits;
  const matchesUser = Boolean(authUserId && order.user_id && order.user_id === authUserId);
  return { ok: matchesPhone || matchesUser, order };
}

export function resolveOtpFlow(rawFlow: unknown, fallback: OtpFlow = "LOGIN"): OtpFlow {
  if (!rawFlow) return fallback;
  const upper = String(rawFlow).trim().toUpperCase();
  if (VALID_FLOWS.includes(upper as OtpFlow)) {
    return upper as OtpFlow;
  }
  return fallback;
}

function isCheckoutLikeFlow(flow: OtpFlow): boolean {
  return flow === "CHECKOUT" || flow === "COD_RTO_VERIFICATION";
}

async function getAuthenticatedUserId(req: Request): Promise<string | null> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const jwt = authHeader.replace("Bearer ", "").trim();
  if (!jwt) return null;
  const { data, error } = await supabase.auth.getUser(jwt);
  if (error || !data?.user?.id) return null;
  return data.user.id;
}

function buildRateLimitResponse(rpcResult: any) {
  const retryAfter =
    Number(rpcResult?.retry_after_seconds) ||
    Number(rpcResult?.retry_after_minutes || 1) * 60;

  return jsonResponse(
    {
      success: false,
      rateLimited: true,
      errorCode: rpcResult?.error_code || "OTP_RATE_LIMIT_EXCEEDED",
      reason: rpcResult?.reason || "rate_limited",
      retryAfterSeconds: retryAfter,
      retry_after: retryAfter,
      dailyQuotaLimit: rpcResult?.daily_quota_limit ?? 5,
      dailyQuotaUsed: rpcResult?.daily_quota_used ?? 5,
      remainingDailyQuota: rpcResult?.remaining_daily_quota ?? 0,
      resetAt: rpcResult?.reset_at || null,
      message:
        rpcResult?.message ||
        "Daily limit of 5 OTP requests reached for this mobile number. Please try again later.",
    },
    429,
    { "Retry-After": String(retryAfter) }
  );
}

/**
 * Centralized OTP Dispatch Handler across LOGIN, SIGNUP, PHONE_LINK, CHECKOUT, and COD_RTO_VERIFICATION.
 */
export async function handleOtpDispatch(
  req: Request,
  defaultFlow: OtpFlow = "LOGIN",
  options: OtpHandlerOptions = {}
): Promise<Response> {
  const corsRes = handleCors(req);
  if (corsRes) return corsRes;

  if (req.method !== "POST") {
    return errorResponse("Method not allowed. Use POST.", 405);
  }

  try {
    const payload = await req.json().catch(() => ({}));
    const {
      flow: rawFlow,
      type,
      otpType,
      phone,
      orderId,
      method,
      action = "send",
      retryType = "text",
      turnstileToken,
    } = payload;

    const flow = options.lockFlow
      ? defaultFlow
      : resolveOtpFlow(rawFlow || type || otpType, defaultFlow);
    if (options.allowedFlows && !options.allowedFlows.includes(flow)) {
      return jsonResponse(
        {
          success: false,
          errorCode: "FLOW_NOT_ALLOWED",
          message: "Requested verification flow is not allowed on this endpoint.",
        },
        403
      );
    }
    const normalized = normalizeIndianPhone(phone);

    if (!normalized) {
      return jsonResponse(
        {
          success: false,
          errorCode: "INVALID_PHONE",
          message:
            "Please enter a valid 10-digit Indian mobile number (starting with 6, 7, 8, or 9).",
        },
        400
      );
    }

    const { cleanDigits, e164, msg91Mobile } = normalized;
    const { clientIp, userAgent } = extractRequestMeta(req);
    const authUserId = await getAuthenticatedUserId(req);

    if (flow === "PHONE_LINK" && !authUserId) {
      return jsonResponse(
        {
          success: false,
          errorCode: "UNAUTHORIZED",
          message: "Authentication session required to link a mobile number.",
        },
        401
      );
    }

    if (orderId) {
      const owned = await verifyOrderBelongsToPhone(String(orderId), cleanDigits, authUserId);
      if (!owned.ok) {
        return jsonResponse(
          {
            success: false,
            errorCode: "ORDER_PHONE_MISMATCH",
            message: "Order reference does not match the mobile number being verified.",
          },
          403
        );
      }
    }

    // 1. Optional Cloudflare Turnstile verification
    const turnstile = await verifyTurnstileToken(turnstileToken, clientIp);
    if (!turnstile.ok) {
      return jsonResponse(
        {
          success: false,
          errorCode: "SECURITY_CHECK_FAILED",
          message: turnstile.error || "Security verification failed.",
        },
        403
      );
    }

    const otpConfig = await getOtpWhatsappConfig();
    const isCheckout = isCheckoutLikeFlow(flow);
    const flowCfg = isCheckout ? otpConfig.checkout_otp : otpConfig.auth_otp;
    const cooldownSeconds = flowCfg.resend_cooldown_seconds || 60;
    const activeProvider = flowCfg.primary_provider || "msg91";

    // 2. Handle client-side Firebase send failure -> automatic server fallback
    if (action === "firebase_failed") {
      const { auditLogId, verificationId, firebaseErrorCode } = payload;

      if (!auditLogId) {
        return jsonResponse(
          {
            success: false,
            errorCode: "INVALID_FALLBACK_STATE",
            message: "Missing Firebase audit reference for fallback dispatch.",
          },
          400
        );
      }

      const recentWindowIso = new Date(Date.now() - 10 * 60 * 1000).toISOString();
      const { data: consumedAudit, error: auditUpdateErr } = await supabase
        .from("otp_audit_log")
        .update({ status: "failed", error_code: firebaseErrorCode || "FIREBASE_FAILED" })
        .eq("id", auditLogId)
        .eq("phone", e164)
        .eq("provider", "firebase")
        .eq("status", "sent")
        .gte("created_at", recentWindowIso)
        .select("id")
        .maybeSingle();

      if (auditUpdateErr || !consumedAudit?.id) {
        return jsonResponse(
          {
            success: false,
            errorCode: "INVALID_FALLBACK_STATE",
            message: "No active Firebase verification attempt found to fall back from.",
          },
          400
        );
      }

      const fallbackProvider = flowCfg.fallback_provider || "none";
      if (fallbackProvider !== "msg91" && fallbackProvider !== "2factor") {
        if (verificationId) {
          await supabase
            .from("rto_verifications")
            .update({
              status: "failed",
              response_data: { firebaseErrorCode: firebaseErrorCode || "unknown" },
            })
            .eq("id", verificationId)
            .eq("phone", cleanDigits);
        }
        return jsonResponse({
          success: false,
          fallbackUsed: false,
          firebaseErrorCode: firebaseErrorCode || "unknown",
          message: "Firebase OTP send failure recorded.",
        });
      }

      // Reserve quota slot for the fallback dispatch
      const { data: fbReserve, error: fbReserveErr } = await supabase.rpc("reserve_otp_dispatch", {
        p_phone: e164,
        p_flow: flow,
        p_user_id: authUserId,
        p_ip: clientIp,
        p_user_agent: userAgent,
        p_order_id: orderId || null,
        p_cooldown_seconds: 0, // verified one-time fallback after failed firebase send
        p_daily_limit: 5,
      });

      if (fbReserveErr) {
        return errorResponse("OTP service temporarily unavailable.", 503);
      }
      if (fbReserve && fbReserve.allowed === false) {
        if (fbReserve.status_code === 409) {
          return jsonResponse(
            {
              success: false,
              alreadyVerified: true,
              belongsToCaller: Boolean(fbReserve.belongs_to_caller),
              errorCode: fbReserve.error_code,
              message: fbReserve.message,
            },
            409
          );
        }
        return buildRateLimitResponse(fbReserve);
      }

      const otpLength: 4 | 6 = isCheckout ? (otpConfig.checkout_otp.otp_length === 6 ? 6 : 4) : 6;
      const otpCode = generateNumericOtp(otpLength);
      const otpHash = await hashOtp(e164, otpCode, flow);
      const expiryMinutes = isCheckout
        ? otpConfig.checkout_otp.expiry_minutes || 5
        : Math.max(1, Math.round((otpConfig.auth_otp.expiry_seconds || 300) / 60));
      const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000).toISOString();
      const maxAttempts = flowCfg.max_attempts || 3;

      await supabase
        .from("otp_challenges")
        .update({ consumed_at: new Date().toISOString() })
        .eq("phone", e164)
        .eq("otp_type", flow)
        .is("consumed_at", null);

      const { data: challengeRow, error: chErr } = await supabase
        .from("otp_challenges")
        .insert({
          phone: e164,
          otp_type: flow,
          otp_hash: otpHash,
          attempts: 0,
          max_attempts: maxAttempts,
          expires_at: expiresAt,
          provider: fallbackProvider,
          channel: flowCfg.channel_priority === "sms_only" ? "sms" : "whatsapp",
          ip_address: clientIp,
          user_agent: userAgent,
          user_id: authUserId,
          order_id: orderId || null,
        })
        .select("id")
        .single();

      if (chErr) {
        await supabase.rpc("finalize_otp_dispatch", {
          p_audit_log_id: fbReserve?.audit_log_id,
          p_status: "failed",
          p_provider: fallbackProvider,
          p_channel: "sms",
          p_error_code: "CHALLENGE_CREATE_FAILED",
        });
        return errorResponse("Failed to create fallback verification challenge.", 500);
      }

      if (isCheckout && verificationId) {
        await supabase
          .from("rto_verifications")
          .update({
            challenge_id: challengeRow.id,
            status: "sent",
            otp_hash: otpHash,
            attempt_count: 0,
            otp_expires_at: expiresAt,
            response_data: {
              provider: fallbackProvider,
              method: method || "whatsapp",
              expiryMinutes,
              otpLength,
              attempts: 0,
              fallbackFrom: "firebase",
              firebaseErrorCode: firebaseErrorCode || "unknown",
            },
          })
          .eq("id", verificationId)
          .eq("phone", cleanDigits);
      }

      const dispatchRes = await dispatchOtpViaProviders({
        flow: isCheckout ? "checkout" : "auth",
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
      let sendSuccess = dispatchRes.ok;
      let usedProvider = dispatchRes.providerUsed;
      const usedChannel: "whatsapp" | "sms" | "voice" =
        dispatchRes.channelUsed === "none" ? "sms" : dispatchRes.channelUsed;

      if (!sendSuccess && devBypass) {
        sendSuccess = true;
        usedProvider = "dev_mock";
      }

      await supabase.rpc("finalize_otp_dispatch", {
        p_audit_log_id: fbReserve?.audit_log_id,
        p_status: sendSuccess ? "sent" : "failed",
        p_provider: usedProvider === "none" ? fallbackProvider : usedProvider,
        p_channel: usedChannel,
        p_error_code: sendSuccess ? null : "PROVIDER_DISPATCH_FAILED",
      });

      if (!sendSuccess) {
        return jsonResponse(
          {
            success: false,
            errorCode: "PROVIDER_DISPATCH_FAILED",
            message: dispatchRes.error || "Failed to dispatch fallback OTP.",
          },
          502
        );
      }

      return jsonResponse({
        success: true,
        flow,
        clientDriven: false,
        fallbackUsed: true,
        provider: usedProvider,
        method: usedChannel,
        verificationId: verificationId || challengeRow.id,
        phone: isCheckout ? cleanDigits : e164,
        otpLength,
        expiresAt,
        expiryMinutes,
        cooldownSeconds,
        dailyQuotaLimit: fbReserve?.daily_quota_limit ?? 5,
        dailyQuotaUsed: fbReserve?.daily_quota_used ?? 1,
        remainingDailyQuota: fbReserve?.remaining_daily_quota ?? 4,
        message: `OTP sent via fallback (${usedProvider}) to +91 ${cleanDigits}.`,
        ...(devBypass ? { debugOtp: otpCode } : {}),
      });
    }

    // 3. Atomic Verified-Identity Guard + 5/24h Quota + Cooldown Reservation
    const { data: reserveRes, error: rpcErr } = await supabase.rpc("reserve_otp_dispatch", {
      p_phone: e164,
      p_flow: flow,
      p_user_id: authUserId,
      p_ip: clientIp,
      p_user_agent: userAgent,
      p_order_id: orderId || null,
      p_cooldown_seconds: cooldownSeconds,
      p_daily_limit: 5,
    });

    if (rpcErr) {
      console.error("[otpService] reserve_otp_dispatch RPC error:", {
        message: rpcErr.message,
        code: rpcErr.code,
        details: rpcErr.details,
        hint: rpcErr.hint,
      });
      return errorResponse(
        "OTP service temporarily unavailable. Please try again shortly.",
        503,
        { code: rpcErr.code, hint: rpcErr.hint || rpcErr.message }
      );
    }

    if (reserveRes && reserveRes.allowed === false) {
      if (reserveRes.status_code === 409) {
        return jsonResponse(
          {
            success: false,
            alreadyVerified: true,
            belongsToCaller: Boolean(reserveRes.belongs_to_caller),
            errorCode: reserveRes.error_code || "PHONE_ALREADY_VERIFIED",
            message: reserveRes.message || "This mobile number is already verified.",
          },
          409
        );
      }
      if (reserveRes.status_code === 400) {
        return jsonResponse(
          {
            success: false,
            errorCode: reserveRes.error_code || "INVALID_REQUEST",
            message: reserveRes.message || "Invalid OTP request.",
          },
          400
        );
      }
      return buildRateLimitResponse(reserveRes);
    }

    const auditLogId = reserveRes?.audit_log_id;
    const quotaMeta = {
      dailyQuotaLimit: reserveRes?.daily_quota_limit ?? 5,
      dailyQuotaUsed: reserveRes?.daily_quota_used ?? 1,
      remainingDailyQuota: reserveRes?.remaining_daily_quota ?? 4,
    };

    const expiryMinutes = isCheckout
      ? otpConfig.checkout_otp.expiry_minutes || 5
      : Math.max(1, Math.round((otpConfig.auth_otp.expiry_seconds || 300) / 60));
    const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000).toISOString();

    // 4. Firebase Client-Driven Branch
    if (activeProvider === "firebase") {
      let verificationId: string | null = null;
      if (isCheckout) {
        const { data: verRow, error: verErr } = await supabase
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
            response_data: { provider: "firebase", method: "sms", expiryMinutes, otpLength: 6, flow },
          })
          .select("id")
          .single();

        if (verErr) {
          await supabase.rpc("finalize_otp_dispatch", {
            p_audit_log_id: auditLogId,
            p_status: "failed",
            p_provider: "firebase",
            p_channel: "sms",
            p_error_code: "VERIFICATION_RECORD_FAILED",
          });
          return errorResponse("Failed to initialize verification challenge.", 500);
        }
        verificationId = verRow?.id || null;
      }

      await supabase.rpc("finalize_otp_dispatch", {
        p_audit_log_id: auditLogId,
        p_status: "sent",
        p_provider: "firebase",
        p_channel: "sms",
      });

      return jsonResponse({
        success: true,
        flow,
        clientDriven: true,
        provider: "firebase",
        fallbackProvider: flowCfg.fallback_provider || "none",
        auditLogId,
        verificationId,
        phone: isCheckout ? cleanDigits : e164,
        method: "sms",
        otpLength: 6,
        expiresAt,
        expiryMinutes,
        cooldownSeconds,
        ...quotaMeta,
        message: `Ready to dispatch Firebase SMS verification to +91 ${cleanDigits}.`,
      });
    }

    // 5. MSG91 Voice Retry shortcut on resend
    const msg91AuthKey = await getIntegrationSecret("msg91_auth_key", "MSG91_AUTH_KEY");
    if (
      action === "resend" &&
      retryType === "voice" &&
      activeProvider === "msg91" &&
      msg91AuthKey
    ) {
      const retryRes = await retryMsg91Otp(msg91Mobile, "voice", msg91AuthKey);
      await supabase.rpc("finalize_otp_dispatch", {
        p_audit_log_id: auditLogId,
        p_status: retryRes.ok ? "sent" : "failed",
        p_provider: "msg91",
        p_channel: "voice",
        p_error_code: retryRes.ok ? null : "VOICE_RETRY_FAILED",
      });

      if (!retryRes.ok) {
        return jsonResponse(
          {
            success: false,
            errorCode: "PROVIDER_DISPATCH_FAILED",
            message: retryRes.message || "Failed to initiate voice OTP call.",
          },
          502
        );
      }

      return jsonResponse({
        success: true,
        flow,
        provider: "msg91",
        phone: isCheckout ? cleanDigits : e164,
        method: "voice",
        cooldownSeconds,
        ...quotaMeta,
        message: "Voice OTP call initiated.",
      });
    }

    // 6. Server-Generated CSPRNG OTP + Hashed Challenge Storage
    const otpLength: 4 | 6 = isCheckout ? (otpConfig.checkout_otp.otp_length === 6 ? 6 : 4) : 6;
    const otpCode = generateNumericOtp(otpLength);
    const otpHash = await hashOtp(e164, otpCode, flow);
    const maxAttempts = flowCfg.max_attempts || 3;
    const requestedMethod = method || (isCheckout ? "whatsapp" : flowCfg.channel_priority === "sms_only" ? "sms" : "whatsapp");

    // Invalidate prior unconsumed challenges for this phone + flow
    await supabase
      .from("otp_challenges")
      .update({ consumed_at: new Date().toISOString() })
      .eq("phone", e164)
      .eq("otp_type", flow)
      .is("consumed_at", null);

    const { data: challengeRow, error: chErr } = await supabase
      .from("otp_challenges")
      .insert({
        phone: e164,
        otp_type: flow,
        otp_hash: otpHash,
        attempts: 0,
        max_attempts: maxAttempts,
        expires_at: expiresAt,
        provider: activeProvider,
        channel: requestedMethod === "sms" ? "sms" : "whatsapp",
        ip_address: clientIp,
        user_agent: userAgent,
        user_id: authUserId,
        order_id: orderId || null,
      })
      .select("id")
      .single();

    if (chErr) {
      console.error("[otpService] otp_challenges insert error:", chErr.message);
      await supabase.rpc("finalize_otp_dispatch", {
        p_audit_log_id: auditLogId,
        p_status: "failed",
        p_provider: activeProvider,
        p_channel: "sms",
        p_error_code: "CHALLENGE_CREATE_FAILED",
      });
      return errorResponse("Failed to create verification challenge.", 500);
    }

    let verificationId: string | null = challengeRow?.id || null;
    if (isCheckout) {
      const { data: verRow, error: verErr } = await supabase
        .from("rto_verifications")
        .insert({
          order_id: orderId || null,
          challenge_id: challengeRow.id,
          phone: cleanDigits,
          verification_type: requestedMethod === "sms" ? "otp_sms" : "otp_whatsapp",
          status: "sent",
          otp_code: null,
          otp_hash: otpHash,
          attempt_count: 0,
          otp_expires_at: expiresAt,
          response_data: {
            flow,
            provider: activeProvider,
            method: requestedMethod,
            expiryMinutes,
            otpLength,
            attempts: 0,
          },
        })
        .select("id")
        .single();

      if (verErr) {
        console.error("[otpService] rto_verifications insert error:", verErr.message);
      } else if (verRow?.id) {
        verificationId = verRow.id;
      }
    }

    // 7. Dispatch via Unified Provider Router
    const dispatchRes = await dispatchOtpViaProviders({
      flow: isCheckout ? "checkout" : "auth",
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

    const devBypass = isDevOtpBypassAllowed();
    let overallSuccess = dispatchRes.ok;
    let usedProvider = dispatchRes.providerUsed;
    const usedChannel: "whatsapp" | "sms" | "voice" =
      dispatchRes.channelUsed === "none" ? "sms" : dispatchRes.channelUsed;

    if (!overallSuccess && devBypass) {
      console.log(`[DEV MODE] Mock OTP (${flow}/${activeProvider}) for +${msg91Mobile}: ${otpCode}`);
      overallSuccess = true;
      usedProvider = "dev_mock";
    }

    if (overallSuccess && challengeRow?.id) {
      await supabase
        .from("otp_challenges")
        .update({ provider: usedProvider, channel: usedChannel })
        .eq("id", challengeRow.id);
    }

    await supabase.rpc("finalize_otp_dispatch", {
      p_audit_log_id: auditLogId,
      p_status: overallSuccess ? "sent" : "failed",
      p_provider: usedProvider === "none" ? activeProvider : usedProvider,
      p_channel: usedChannel,
      p_error_code: overallSuccess ? null : "PROVIDER_DISPATCH_FAILED",
    });

    if (!overallSuccess) {
      if (isCheckout && verificationId) {
        await supabase
          .from("rto_verifications")
          .update({ status: "failed" })
          .eq("id", verificationId);
      }
      return jsonResponse(
        {
          success: false,
          errorCode: "PROVIDER_DISPATCH_FAILED",
          message: dispatchRes.error || "Failed to send verification code. Please try again.",
        },
        502
      );
    }

    return jsonResponse({
      success: true,
      flow,
      clientDriven: false,
      provider: usedProvider,
      method: usedChannel,
      verificationId,
      challengeId: challengeRow.id,
      phone: isCheckout ? cleanDigits : e164,
      otpLength,
      expiresAt,
      expiryMinutes,
      cooldownSeconds,
      ...quotaMeta,
      message: `Verification code sent to +91 ${cleanDigits}.`,
      ...(devBypass ? { debugOtp: otpCode } : {}),
    });
  } catch (err: any) {
    console.error("[otpService] handleOtpDispatch error:", err);
    return errorResponse(err.message || "An unexpected error occurred while sending OTP.", 500);
  }
}

/**
 * Centralized OTP Verification Handler across all 5 flows.
 */
export async function handleOtpVerify(
  req: Request,
  defaultFlow: OtpFlow = "LOGIN",
  options: OtpHandlerOptions = {}
): Promise<Response> {
  const corsRes = handleCors(req);
  if (corsRes) return corsRes;

  if (req.method !== "POST") {
    return errorResponse("Method not allowed. Use POST.", 405);
  }

  try {
    const payload = await req.json().catch(() => ({}));
    const {
      flow: rawFlow,
      type,
      otpType,
      phone,
      token,
      otp_token,
      code,
      firebaseIdToken,
      orderId,
    } = payload;

    const flow = options.lockFlow
      ? defaultFlow
      : resolveOtpFlow(rawFlow || type || otpType, defaultFlow);
    if (options.allowedFlows && !options.allowedFlows.includes(flow)) {
      return jsonResponse(
        {
          success: false,
          errorCode: "FLOW_NOT_ALLOWED",
          message: "Requested verification flow is not allowed on this endpoint.",
        },
        403
      );
    }
    const isCheckout = isCheckoutLikeFlow(flow);
    const resolvedToken = String(token || otp_token || code || "").trim();

    const normalized = normalizeIndianPhone(phone);
    if (!normalized) {
      return jsonResponse(
        { success: false, errorCode: "INVALID_PHONE", message: "Valid 10-digit mobile number is required." },
        400
      );
    }

    const { cleanDigits, e164 } = normalized;
    const { clientIp, userAgent } = extractRequestMeta(req);
    const authUserId = await getAuthenticatedUserId(req);

    // Rate-limit OTP verification attempts across all providers (incl. Firebase replay probes)
    const { data: verifyRl } = await supabase.rpc("consume_rate_limit", {
      p_scope: "otp_verify",
      p_subject: `${e164}:${clientIp || "noip"}`,
      p_limit: 15,
      p_window_seconds: 300,
    });
    if (verifyRl && verifyRl.allowed === false) {
      return jsonResponse(
        {
          success: false,
          rateLimited: true,
          errorCode: "OTP_RATE_LIMIT_EXCEEDED",
          retryAfterSeconds: verifyRl.retry_after_seconds || 60,
          message: "Too many verification attempts. Please wait a few minutes.",
        },
        429,
        { "Retry-After": String(verifyRl.retry_after_seconds || 60) }
      );
    }

    if (flow === "PHONE_LINK" && !authUserId) {
      return jsonResponse(
        { success: false, errorCode: "UNAUTHORIZED", message: "Unauthorized. Missing or invalid authentication session." },
        401
      );
    }

    if (orderId) {
      const owned = await verifyOrderBelongsToPhone(String(orderId), cleanDigits, authUserId);
      if (!owned.ok) {
        return jsonResponse(
          {
            success: false,
            errorCode: "ORDER_PHONE_MISMATCH",
            message: "Order reference does not match the mobile number being verified.",
          },
          403
        );
      }
    }

    let verifySuccess = false;
    let verifiedProvider = "msg91";
    let matchedChallenge: any = null;
    const otpConfig = await getOtpWhatsappConfig();
    const flowCfg = isCheckout ? otpConfig.checkout_otp : otpConfig.auth_otp;

    // 1A. Firebase ID Token Verification Branch
    if (firebaseIdToken) {
      const firebaseEnabledForFlow =
        flowCfg?.primary_provider === "firebase" || flowCfg?.fallback_provider === "firebase";
      const projectId =
        otpConfig.firebase?.project_id || Deno.env.get("FIREBASE_PROJECT_ID") || "";

      if (!firebaseEnabledForFlow || !projectId) {
        return jsonResponse(
          {
            success: false,
            errorCode: "FIREBASE_DISABLED_FOR_FLOW",
            error: "Firebase verification is not enabled for this flow.",
          },
          403
        );
      }

      const fbResult = await verifyFirebasePhoneIdToken({
        idToken: String(firebaseIdToken),
        expectedProjectId: projectId,
        expectedE164Phone: e164,
      });

      if (!fbResult.ok) {
        await supabase.from("otp_audit_log").insert({
          phone: e164,
          otp_type: flow,
          status: "failed",
          provider: "firebase",
          channel: "sms",
          ip_address: clientIp,
          user_agent: userAgent,
          user_id: authUserId,
          order_id: orderId || null,
          error_code: "FIREBASE_VERIFY_FAILED",
        });
        return jsonResponse(
          { success: false, errorCode: "OTP_INVALID", error: fbResult.error || "Firebase verification failed." },
          401
        );
      }

      // Prevent Firebase ID token replay attacks (single-use assertion)
      const tokenHash = await sha256Hex(String(firebaseIdToken));
      const { error: replayErr } = await supabase
        .from("consumed_auth_tokens")
        .insert({
          token_hash: tokenHash,
          provider: "firebase",
          phone: e164,
          expires_at: new Date(Date.now() + 3600 * 1000).toISOString(),
        });

      if (replayErr) {
        return jsonResponse(
          {
            success: false,
            errorCode: "TOKEN_ALREADY_USED",
            error: "This Firebase verification token has already been used. Please request a fresh OTP.",
          },
          401
        );
      }

      verifySuccess = true;
      verifiedProvider = "firebase";
    } else {
      // 1B. Server Hashed Challenge Verification
      if (!/^\d{4}$|^\d{6}$/.test(resolvedToken)) {
        return jsonResponse(
          { success: false, errorCode: "OTP_INVALID", error: "Valid OTP code is required." },
          400
        );
      }

      const devBypass =
        isDevOtpBypassAllowed() &&
        (resolvedToken === "1234" || resolvedToken === "123456" || resolvedToken === "000000");

      if (devBypass) {
        verifySuccess = true;
        verifiedProvider = "dev_mock";
      } else {
        let chQuery = supabase
          .from("otp_challenges")
          .select("*")
          .eq("phone", e164)
          .eq("otp_type", flow)
          .is("consumed_at", null)
          .order("created_at", { ascending: false })
          .limit(1);

        // Backward compatibility: if checkout challenge was stored under CHECKOUT / COD_RTO_VERIFICATION
        const { data: challenge, error: fetchErr } = await chQuery.maybeSingle();

        if (fetchErr || !challenge) {
          return jsonResponse(
            {
              success: false,
              errorCode: "CHALLENGE_NOT_FOUND",
              error: "No active OTP request found. Please request a new code.",
              attempts_remaining: 0,
            },
            404
          );
        }

        matchedChallenge = challenge;
        verifiedProvider = challenge.provider || "msg91";

        if (new Date(challenge.expires_at) < new Date()) {
          await supabase
            .from("otp_challenges")
            .update({ consumed_at: new Date().toISOString() })
            .eq("id", challenge.id);

          await supabase.from("otp_audit_log").insert({
            phone: e164,
            otp_type: flow,
            status: "expired",
            provider: verifiedProvider,
            channel: challenge.channel || "sms",
            ip_address: clientIp,
            user_agent: userAgent,
            user_id: authUserId,
            order_id: orderId || null,
            error_code: "OTP_EXPIRED",
          });

          return jsonResponse(
            {
              success: false,
              errorCode: "OTP_EXPIRED",
              error: "OTP expired. Please request a new one.",
              expired: true,
            },
            400
          );
        }

        if (challenge.attempts >= challenge.max_attempts) {
          return jsonResponse(
            {
              success: false,
              errorCode: "OTP_MAX_ATTEMPTS_EXCEEDED",
              error: "Maximum verification attempts exceeded. Please request a new OTP.",
              attempts_remaining: 0,
            },
            429
          );
        }

        const submittedHash = await hashOtp(e164, resolvedToken, challenge.otp_type);
        const isMatch = constantTimeEqual(submittedHash, challenge.otp_hash);

        if (!isMatch) {
          const nextAttempts = challenge.attempts + 1;
          const attemptsRemaining = Math.max(0, challenge.max_attempts - nextAttempts);

          await supabase
            .from("otp_challenges")
            .update({
              attempts: nextAttempts,
              ...(nextAttempts >= challenge.max_attempts
                ? { consumed_at: new Date().toISOString() }
                : {}),
            })
            .eq("id", challenge.id);

          await supabase.from("otp_audit_log").insert({
            phone: e164,
            otp_type: flow,
            status: "failed",
            provider: verifiedProvider,
            channel: challenge.channel || "sms",
            ip_address: clientIp,
            user_agent: userAgent,
            user_id: authUserId,
            order_id: orderId || null,
            error_code: attemptsRemaining === 0 ? "OTP_MAX_ATTEMPTS_EXCEEDED" : "OTP_INVALID",
          });

          return jsonResponse(
            {
              success: false,
              errorCode: attemptsRemaining === 0 ? "OTP_MAX_ATTEMPTS_EXCEEDED" : "OTP_INVALID",
              error:
                attemptsRemaining === 0
                  ? "Too many wrong attempts. Please request a new OTP."
                  : `Invalid OTP. ${attemptsRemaining} ${attemptsRemaining === 1 ? "attempt" : "attempts"} remaining.`,
              attempts_remaining: attemptsRemaining,
              remainingAttempts: attemptsRemaining,
            },
            401
          );
        }

        await supabase
          .from("otp_challenges")
          .update({ consumed_at: new Date().toISOString() })
          .eq("id", challenge.id);

        verifySuccess = true;
      }
    }

    if (!verifySuccess) {
      return jsonResponse({ success: false, errorCode: "OTP_INVALID", error: "Invalid OTP" }, 401);
    }

    // 2. Audit log verified event
    await supabase.from("otp_audit_log").insert({
      phone: e164,
      otp_type: flow,
      status: "verified",
      provider: verifiedProvider,
      ip_address: clientIp,
      user_agent: userAgent,
      user_id: authUserId,
      order_id: orderId || null,
    });

    // 3. Flow-Specific Post-Verification Execution
    if (flow === "PHONE_LINK") {
      const { error: linkRpcErr } = await supabase.rpc("link_phone_to_account", {
        p_user_id: authUserId,
        p_phone: e164,
      });

      if (linkRpcErr) {
        if (linkRpcErr.message.toLowerCase().includes("already linked")) {
          return jsonResponse(
            {
              success: false,
              errorCode: "PHONE_ALREADY_VERIFIED",
              error: "This phone number is already linked to another account.",
            },
            409
          );
        }
        return errorResponse(linkRpcErr.message || "Failed to link phone number to account", 400);
      }

      const { data: updatedProfile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", authUserId)
        .single();

      return jsonResponse({
        success: true,
        verified: true,
        flow,
        provider: verifiedProvider,
        phone: e164,
        profile: updatedProfile,
        message: "Phone number verified and linked successfully!",
      });
    }

    if (isCheckout) {
      const nowIso = new Date().toISOString();

      let verQuery = supabase
        .from("rto_verifications")
        .select("*")
        .eq("phone", cleanDigits)
        .in("status", ["sent", "pending"])
        .order("created_at", { ascending: false })
        .limit(1);

      if (orderId) {
        verQuery = verQuery.eq("order_id", orderId);
      }

      const { data: verRows } = await verQuery;
      const verification = verRows?.[0] || null;
      const targetVerificationId = verification?.id || matchedChallenge?.id || crypto.randomUUID();

      const verificationProof = await signVerificationProof({
        verificationId: targetVerificationId,
        phone: cleanDigits,
        verifiedAt: nowIso,
      });

      if (verification?.id) {
        await supabase
          .from("rto_verifications")
          .update({
            status: "verified",
            verified_at: nowIso,
            verified_ip: clientIp,
            verification_token: verificationProof,
            attempt_count: (verification.attempt_count || 0) + 1,
            response_data: {
              ...(verification.response_data || {}),
              flow,
              provider: verifiedProvider,
              verifiedAt: nowIso,
            },
          })
          .eq("id", verification.id)
          .eq("phone", cleanDigits);
      }

      if (matchedChallenge?.id) {
        await supabase
          .from("otp_challenges")
          .update({ verification_token: verificationProof })
          .eq("id", matchedChallenge.id);
      }

      const targetOrderId = orderId || verification?.order_id || null;
      if (targetOrderId) {
        const owned = await verifyOrderBelongsToPhone(String(targetOrderId), cleanDigits, authUserId);
        if (
          owned.ok &&
          owned.order &&
          owned.order.status === "pending" &&
          (owned.order.payment_method === "cod" || owned.order.payment_status === "paid")
        ) {
          await supabase
            .from("orders")
            .update({ status: "confirmed", updated_at: nowIso })
            .eq("id", targetOrderId);
        }
      }

      try {
        await supabase
          .from("rto_risk_profiles")
          .update({ risk_tier: "low", updated_at: nowIso })
          .eq("phone", cleanDigits);
      } catch {
        // Non-critical
      }

      return jsonResponse({
        success: true,
        verified: true,
        flow,
        provider: verifiedProvider,
        verificationId: verification?.id || null,
        challengeId: matchedChallenge?.id || null,
        verificationProof,
        orderId: targetOrderId,
        phone: cleanDigits,
        message: "Mobile phone verified successfully!",
      });
    }

    // LOGIN / SIGNUP: Find or create user & mint Supabase session
    let userProfile: any = null;
    const { data: profileRow } = await supabase
      .from("profiles")
      .select("*")
      .eq("phone", e164)
      .order("phone_verified", { ascending: false })
      .limit(1)
      .maybeSingle();

    let authUser: any = null;
    if (profileRow?.id) {
      userProfile = profileRow;
      const { data: existingUserData } = await supabase.auth.admin.getUserById(profileRow.id);
      authUser = existingUserData?.user || null;
    }

    if (!authUser) {
      const syntheticEmail = `${cleanDigits}@phone.netrava.local`;
      const { data: createdData, error: createErr } = await supabase.auth.admin.createUser({
        phone: e164,
        phone_confirm: true,
        email: syntheticEmail,
        email_confirm: true,
        user_metadata: {
          phone: e164,
          auth_provider: "phone",
        },
      });

      if (createErr) {
        // Fallback: find matching synthetic profile or verified user cleanly
        const { data: emailProfile } = await supabase
          .from("profiles")
          .select("*")
          .eq("email", syntheticEmail)
          .maybeSingle();
        if (emailProfile?.id) {
          userProfile = emailProfile;
          const { data: existingUserData } = await supabase.auth.admin.getUserById(emailProfile.id);
          authUser = existingUserData?.user || null;
        }
      } else {
        authUser = createdData?.user || null;
      }
    }

    let authSession: any = null;
    if (authUser) {
      let sessionEmail = authUser.email;
      if (!sessionEmail) {
        sessionEmail = `${cleanDigits}@phone.netrava.local`;
        await supabase.auth.admin.updateUserById(authUser.id, {
          email: sessionEmail,
          email_confirm: true,
        });
      }

      const { data: linkData, error: linkErr } = await supabase.auth.admin.generateLink({
        type: "magiclink",
        email: sessionEmail,
      });

      const hashedToken = linkData?.properties?.hashed_token;
      if (!linkErr && hashedToken) {
        const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
        const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
        if (supabaseUrl && anonKey) {
          const ephemeralClient = createClient(supabaseUrl, anonKey, {
            auth: { persistSession: false, autoRefreshToken: false },
          });
          const { data: sessionData } = await ephemeralClient.auth.verifyOtp({
            token_hash: hashedToken,
            type: "magiclink",
          });
          authSession = sessionData?.session || null;
          authUser = sessionData?.user || authUser;
        }
      }
    }

    const isNewUser = !userProfile?.full_name || userProfile.full_name.trim() === "";

    return jsonResponse({
      success: true,
      verified: true,
      flow,
      provider: verifiedProvider,
      phone: e164,
      session: authSession
        ? {
            access_token: authSession.access_token,
            refresh_token: authSession.refresh_token,
            user: authUser || authSession.user,
          }
        : null,
      user: authUser || authSession?.user || null,
      profile: userProfile,
      isNewUser,
      message: "OTP verified successfully.",
    });
  } catch (err: any) {
    console.error("[otpService] handleOtpVerify error:", err);
    return errorResponse(err.message || "An unexpected error occurred while verifying OTP.", 500);
  }
}
