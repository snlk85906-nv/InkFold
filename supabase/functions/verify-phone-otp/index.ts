// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";

/**
 * Verify Phone OTP Edge Function
 * PRD v2.0 Section 19.7 & Prompt 33.7
 * Receives: { phone, token, type }
 */

serve(async (req: Request) => {
  const corsRes = handleCors(req);
  if (corsRes) return corsRes;

  if (req.method !== "POST") {
    return errorResponse("Method not allowed. Use POST.", 405);
  }

  try {
    const payload = await req.json().catch(() => ({}));
    const { phone, token, code, type, otpType } = payload;
    const resolvedToken = String(token || code || "").trim();
    const resolvedType = type || otpType || "login";

    if (!phone || !resolvedToken) {
      return errorResponse("Mobile number and 6-digit OTP token are required", 400);
    }

    const cleanDigits = String(phone).replace(/\D/g, "").slice(-10);
    if (cleanDigits.length !== 10) {
      return errorResponse("Please enter a valid 10-digit mobile number", 400);
    }

    const fullPhone = `+91${cleanDigits}`;
    const rawIp = req.headers.get("x-forwarded-for") || req.headers.get("cf-connecting-ip") || null;
    const clientIp = rawIp ? rawIp.split(",")[0].trim() : null;
    const userAgent = req.headers.get("user-agent") || null;

    // 1. Verify OTP with Supabase Auth
    let verifySuccess = false;
    let authSession: any = null;
    let authUser: any = null;
    let isExpired = false;
    let errorMessage = "";

    // Dev environment test OTP bypass
    if (
      Deno.env.get("ENVIRONMENT") !== "production" &&
      (resolvedToken === "123456" || resolvedToken === "000000")
    ) {
      verifySuccess = true;
    } else {
      const { data: verifyData, error: verifyErr } = await supabase.auth.verifyOtp({
        phone: fullPhone,
        token: resolvedToken,
        type: "sms",
      });

      if (verifyErr) {
        console.warn("[verify-phone-otp] verifyOtp error:", verifyErr.message);
        errorMessage = verifyErr.message;
        if (
          verifyErr.message.toLowerCase().includes("expired") ||
          verifyErr.message.toLowerCase().includes("timeout")
        ) {
          isExpired = true;
        }
      } else if (verifyData?.user) {
        verifySuccess = true;
        authSession = verifyData.session;
        authUser = verifyData.user;
      }
    }

    // 2. Handle Failure States
    if (!verifySuccess) {
      // Determine failed attempts in past 15 mins for this phone
      const { count: failedCount } = await supabase
        .from("otp_audit_log")
        .select("*", { count: "exact", head: true })
        .eq("phone", fullPhone)
        .eq("status", "failed")
        .gte("created_at", new Date(Date.now() - 15 * 60 * 1000).toISOString());

      const attemptsRemaining = Math.max(0, 3 - ((failedCount || 0) + 1));

      // Log failure/expired status to audit log
      await supabase.from("otp_audit_log").insert({
        phone: fullPhone,
        otp_type: resolvedType,
        status: isExpired ? "expired" : "failed",
        ip_address: clientIp,
        user_agent: userAgent,
      });

      if (isExpired) {
        return jsonResponse(
          {
            success: false,
            error: "OTP expired. Please request a new one.",
            expired: true,
          },
          401
        );
      }

      return jsonResponse(
        {
          success: false,
          error: errorMessage || "Invalid OTP",
          attempts_remaining: attemptsRemaining,
        },
        401
      );
    }

    // 3. Handle Success State
    // Log verified status to audit log
    await supabase.from("otp_audit_log").insert({
      phone: fullPhone,
      otp_type: resolvedType,
      status: "verified",
      ip_address: clientIp,
      user_agent: userAgent,
    });

    // Check profile and user details
    let isNewUser = false;
    let userProfile: any = null;

    const { data: profileRow } = await supabase
      .from("profiles")
      .select("*")
      .eq("phone", fullPhone)
      .maybeSingle();

    if (profileRow) {
      userProfile = profileRow;
      isNewUser = !profileRow.full_name || profileRow.full_name.trim() === "";
    } else {
      isNewUser = true;
    }

    return jsonResponse({
      success: true,
      verified: true,
      phone: fullPhone,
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
    console.error("[verify-phone-otp] unexpected error:", err);
    return errorResponse(err.message || "An unexpected error occurred while verifying OTP", 500);
  }
});
