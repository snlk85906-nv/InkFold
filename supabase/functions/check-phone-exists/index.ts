// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";

/**
 * Check Phone Exists Edge Function
 * PRD v2.0 Section 19.7 & Prompt 33.7
 * Receives: { phone }
 * Rate limit: max 20 checks per IP per hour (anti-enumeration)
 * Security: Zero PII returned (no email, name, addresses, etc.)
 */

serve(async (req: Request) => {
  const corsRes = handleCors(req);
  if (corsRes) return corsRes;

  if (req.method !== "POST") {
    return errorResponse("Method not allowed. Use POST.", 405);
  }

  try {
    const payload = await req.json().catch(() => ({}));
    const { phone } = payload;

    if (!phone) {
      return errorResponse("Mobile number is required", 400);
    }

    const cleanDigits = String(phone).replace(/\D/g, "").slice(-10);
    if (cleanDigits.length !== 10) {
      return errorResponse("Please enter a valid 10-digit mobile number", 400);
    }

    const fullPhone = `+91${cleanDigits}`;
    const rawIp = req.headers.get("x-forwarded-for") || req.headers.get("cf-connecting-ip") || null;
    const clientIp = rawIp ? rawIp.split(",")[0].trim() : null;
    const userAgent = req.headers.get("user-agent") || null;

    // 1. Rate Limiting: Max 20 checks per IP per hour (anti-enumeration protection)
    if (clientIp) {
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      const { count: ipCheckCount, error: countErr } = await supabase
        .from("otp_audit_log")
        .select("*", { count: "exact", head: true })
        .eq("ip_address", clientIp)
        .eq("otp_type", "phone_check")
        .gte("created_at", oneHourAgo);

      if (!countErr && typeof ipCheckCount === "number" && ipCheckCount >= 20) {
        return jsonResponse(
          {
            success: false,
            error: "Too many requests from this network. Please try again later.",
            rateLimited: true,
            retry_after: 60,
          },
          429
        );
      }

      // Record check to audit log for tracking
      await supabase.from("otp_audit_log").insert({
        phone: fullPhone,
        otp_type: "phone_check",
        status: "sent",
        ip_address: clientIp,
        user_agent: userAgent,
      });
    }

    // 2. Query profiles table for matching phone (ONLY phone, auth_provider, phone_verified)
    const { data: profileRow, error: queryErr } = await supabase
      .from("profiles")
      .select("phone, auth_provider, phone_verified")
      .eq("phone", fullPhone)
      .maybeSingle();

    if (queryErr) {
      console.warn("[check-phone-exists] query error:", queryErr.message);
    }

    const exists = Boolean(profileRow?.phone);
    const authProvider = profileRow?.auth_provider || (exists ? "phone" : null);
    const phoneVerified = Boolean(profileRow?.phone_verified);

    // 3. Return strictly sanitized response (ZERO PII)
    return jsonResponse({
      success: true,
      exists,
      provider: authProvider,
      phoneVerified,
    });
  } catch (err: any) {
    console.error("[check-phone-exists] unexpected error:", err);
    return errorResponse(err.message || "An unexpected error occurred while checking mobile number", 500);
  }
});
