// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { extractRequestMeta, normalizeIndianPhone } from "../_shared/crypto.ts";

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

    const normalized = normalizeIndianPhone(phone);
    if (!normalized) {
      return errorResponse("Please enter a valid 10-digit mobile number", 400);
    }

    const { cleanDigits, e164: fullPhone } = normalized;
    const { clientIp, userAgent } = extractRequestMeta(req);

    // 1. Atomic Rate Limiting (always enforced, even when proxy IP is absent)
    const { data: ipRl } = await supabase.rpc("consume_rate_limit", {
      p_scope: "phone_check_ip",
      p_subject: clientIp || "anonymous_ip",
      p_limit: 20,
      p_window_seconds: 3600,
    });
    if (ipRl && ipRl.allowed === false) {
      return jsonResponse(
        {
          success: false,
          error: "Too many requests from this network. Please try again later.",
          rateLimited: true,
          retry_after: ipRl.retry_after_seconds || 60,
        },
        429,
        { "Retry-After": String(ipRl.retry_after_seconds || 60) }
      );
    }

    const { data: phoneRl } = await supabase.rpc("consume_rate_limit", {
      p_scope: "phone_check_target",
      p_subject: cleanDigits,
      p_limit: 15,
      p_window_seconds: 3600,
    });
    if (phoneRl && phoneRl.allowed === false) {
      return jsonResponse(
        {
          success: false,
          error: "Too many checks for this mobile number. Please try again later.",
          rateLimited: true,
          retry_after: phoneRl.retry_after_seconds || 60,
        },
        429,
        { "Retry-After": String(phoneRl.retry_after_seconds || 60) }
      );
    }

    // Record check to audit log for telemetry
    await supabase.from("otp_audit_log").insert({
      phone: fullPhone,
      otp_type: "PHONE_CHECK",
      status: "sent",
      ip_address: clientIp,
      user_agent: userAgent,
    });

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
