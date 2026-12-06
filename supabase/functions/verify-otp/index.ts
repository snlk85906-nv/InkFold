// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";
import {
  normalizeIndianPhone,
  extractRequestMeta,
  hashOtp,
  constantTimeEqual,
  signVerificationProof,
  isDevOtpBypassAllowed,
} from "../_shared/crypto.ts";
import { getOtpWhatsappConfig } from "../_shared/secrets.ts";
import { verifyFirebasePhoneIdToken } from "../_shared/firebaseAuth.ts";

/**
 * Verify Checkout / RTO OTP Edge Function
 * Supports MSG91 / 2Factor hashed verification (4 or 6 digits) AND Firebase ID Token verification.
 * Receives: { orderId?, phone, code?, firebaseIdToken? }
 */
serve(async (req: Request) => {
  const corsRes = handleCors(req);
  if (corsRes) return corsRes;

  if (req.method !== "POST") {
    return errorResponse("Method not allowed. Use POST.", 405);
  }

  try {
    const payload = await req.json().catch(() => ({}));
    const { orderId, phone, code, firebaseIdToken } = payload;

    const normalized = normalizeIndianPhone(phone);
    const cleanCode = String(code || "").trim();

    if (!normalized) {
      return errorResponse("Valid 10-digit mobile number is required.", 400);
    }

    if (!firebaseIdToken && !/^\d{4}$|^\d{6}$/.test(cleanCode)) {
      return errorResponse("Valid 10-digit mobile number and OTP code are required.", 400);
    }

    const { cleanDigits, e164 } = normalized;
    const { clientIp, userAgent } = extractRequestMeta(req);

    // 1. Fetch latest active verification record
    let query = supabase
      .from("rto_verifications")
      .select("*")
      .eq("phone", cleanDigits)
      .in("status", ["sent", "pending"])
      .order("created_at", { ascending: false })
      .limit(1);

    if (orderId) {
      query = query.eq("order_id", orderId);
    }

    const { data: verifications, error: dbErr } = await query;

    if (dbErr || !verifications || verifications.length === 0) {
      return errorResponse(
        "No active OTP request found for this phone number. Please request a new OTP.",
        404
      );
    }

    const verification = verifications[0];
    const responseData = verification.response_data || {};
    const currentAttempts = verification.attempt_count ?? responseData.attempts ?? 0;
    const otpConfig = await getOtpWhatsappConfig();
    const maxAttempts = otpConfig.checkout_otp?.max_attempts || 3;

    // 2. Check Expiry
    if (verification.otp_expires_at && new Date(verification.otp_expires_at) < new Date()) {
      await supabase
        .from("rto_verifications")
        .update({ status: "expired" })
        .eq("id", verification.id);

      await supabase.from("otp_audit_log").insert({
        phone: e164,
        otp_type: "checkout",
        status: "expired",
        provider: responseData.provider || "msg91",
        ip_address: clientIp,
        user_agent: userAgent,
      });

      return errorResponse("OTP has expired. Please request a new verification code.", 400, {
        expired: true,
      });
    }

    if (currentAttempts >= maxAttempts) {
      return errorResponse(
        "Maximum verification attempts exceeded. Please request a new OTP or pay online.",
        429,
        { remainingAttempts: 0, status: "failed" }
      );
    }

    let isCodeMatch = false;
    let verifiedProvider = responseData.provider || "msg91";

    // 3A. Firebase ID Token Verification
    if (firebaseIdToken) {
      const projectId =
        otpConfig.firebase?.project_id || Deno.env.get("FIREBASE_PROJECT_ID") || "";

      const fbRes = await verifyFirebasePhoneIdToken({
        idToken: String(firebaseIdToken),
        expectedProjectId: projectId,
        expectedE164Phone: e164,
      });

      if (!fbRes.ok) {
        await supabase.from("otp_audit_log").insert({
          phone: e164,
          otp_type: "checkout",
          status: "failed",
          provider: "firebase",
          ip_address: clientIp,
          user_agent: userAgent,
        });
        return errorResponse(fbRes.error || "Firebase verification failed.", 401);
      }

      isCodeMatch = true;
      verifiedProvider = "firebase";
    } else {
      // 3B. Constant-time SHA-256 hash comparison (with strict dev bypass only)
      const devBypass =
        isDevOtpBypassAllowed() && (cleanCode === "1234" || cleanCode === "123456");
      const submittedHash = await hashOtp(cleanDigits, cleanCode, "checkout");
      isCodeMatch =
        devBypass ||
        (verification.otp_hash ? constantTimeEqual(submittedHash, verification.otp_hash) : false);
    }

    if (!isCodeMatch) {
      const nextAttempts = currentAttempts + 1;
      const remainingAttempts = Math.max(0, maxAttempts - nextAttempts);

      await supabase
        .from("rto_verifications")
        .update({
          attempt_count: nextAttempts,
          ...(nextAttempts >= maxAttempts ? { status: "failed" } : {}),
          response_data: {
            ...responseData,
            attempts: nextAttempts,
            ...(nextAttempts >= maxAttempts ? { failedReason: "Max attempts reached" } : {}),
          },
        })
        .eq("id", verification.id);

      await supabase.from("otp_audit_log").insert({
        phone: e164,
        otp_type: "checkout",
        status: "failed",
        provider: verifiedProvider,
        ip_address: clientIp,
        user_agent: userAgent,
      });

      if (nextAttempts >= maxAttempts) {
        return errorResponse(
          "Maximum verification attempts exceeded. Your order has been routed to admin review.",
          400,
          { remainingAttempts: 0, status: "failed" }
        );
      }

      return errorResponse(
        `Invalid OTP code entered. ${remainingAttempts} ${remainingAttempts === 1 ? "attempt" : "attempts"} remaining.`,
        400,
        { remainingAttempts }
      );
    }

    // 4. Verification Successful: Store proof & update status
    const nowIso = new Date().toISOString();
    const verificationProof = await signVerificationProof({
      verificationId: verification.id,
      phone: cleanDigits,
      verifiedAt: nowIso,
    });

    await supabase
      .from("rto_verifications")
      .update({
        status: "verified",
        verified_at: nowIso,
        verified_ip: clientIp,
        verification_token: verificationProof,
        attempt_count: currentAttempts + 1,
        response_data: {
          ...responseData,
          provider: verifiedProvider,
          attempts: currentAttempts + 1,
          verifiedAt: nowIso,
        },
      })
      .eq("id", verification.id);

    await supabase.from("otp_audit_log").insert({
      phone: e164,
      otp_type: "checkout",
      status: "verified",
      provider: verifiedProvider,
      ip_address: clientIp,
      user_agent: userAgent,
    });

    const targetOrderId = orderId || verification.order_id;
    if (targetOrderId) {
      await supabase
        .from("orders")
        .update({
          status: "confirmed",
          updated_at: nowIso,
        })
        .eq("id", targetOrderId);
    }

    try {
      await supabase
        .from("rto_risk_profiles")
        .update({
          risk_tier: "low",
          updated_at: nowIso,
        })
        .eq("phone", cleanDigits);
    } catch {
      // Non-critical
    }

    return jsonResponse({
      success: true,
      verified: true,
      provider: verifiedProvider,
      verificationId: verification.id,
      verificationProof,
      orderId: targetOrderId,
      phone: cleanDigits,
      message: "Mobile phone verified successfully! Your order is now confirmed for dispatch.",
    });
  } catch (err: any) {
    console.error("[verify-otp] error:", err);
    return errorResponse(err.message || "Failed to verify OTP.", 500);
  }
});
