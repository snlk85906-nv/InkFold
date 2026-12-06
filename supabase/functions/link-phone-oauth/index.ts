// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";
import {
  normalizeIndianPhone,
  extractRequestMeta,
  hashOtp,
  constantTimeEqual,
  isDevOtpBypassAllowed,
} from "../_shared/crypto.ts";
import { getOtpWhatsappConfig } from "../_shared/secrets.ts";
import { verifyFirebasePhoneIdToken } from "../_shared/firebaseAuth.ts";

/**
 * Link Phone to Google OAuth Account Edge Function
 * Supports MSG91 / 2Factor hashed challenges AND Firebase ID Token verification.
 * Receives: { phone, otp_token?, code?, firebaseIdToken? }
 */
serve(async (req: Request) => {
  const corsRes = handleCors(req);
  if (corsRes) return corsRes;

  if (req.method !== "POST") {
    return errorResponse("Method not allowed. Use POST.", 405);
  }

  try {
    const payload = await req.json().catch(() => ({}));
    const { phone, otp_token, code, firebaseIdToken } = payload;
    const resolvedToken = String(otp_token || code || "").trim();

    // 1. Verify User Authentication strictly from Authorization Bearer JWT
    let authenticatedUserId: string | null = null;
    const authHeader = req.headers.get("Authorization");

    if (authHeader && authHeader.startsWith("Bearer ")) {
      const jwt = authHeader.replace("Bearer ", "").trim();
      const { data: userData, error: userErr } = await supabase.auth.getUser(jwt);
      if (!userErr && userData?.user?.id) {
        authenticatedUserId = userData.user.id;
      }
    }

    if (!authenticatedUserId) {
      return errorResponse("Unauthorized. Missing or invalid authentication session.", 401);
    }

    const normalized = normalizeIndianPhone(phone);
    if (!normalized) {
      return errorResponse("Please enter a valid 10-digit Indian mobile number.", 400);
    }

    const { e164 } = normalized;
    const { clientIp, userAgent } = extractRequestMeta(req);
    let verifiedProvider = "msg91";

    if (firebaseIdToken) {
      const otpConfig = await getOtpWhatsappConfig();
      const projectId =
        otpConfig.firebase?.project_id || Deno.env.get("FIREBASE_PROJECT_ID") || "";
      const fbResult = await verifyFirebasePhoneIdToken({
        idToken: String(firebaseIdToken),
        expectedProjectId: projectId,
        expectedE164Phone: e164,
      });

      if (!fbResult.ok) {
        return errorResponse(fbResult.error || "Firebase verification failed.", 401);
      }
      verifiedProvider = "firebase";
    } else {
      if (!/^\d{6}$/.test(resolvedToken)) {
        return errorResponse("A valid 6-digit OTP code is required to link your phone number.", 400);
      }

      const devBypass =
        isDevOtpBypassAllowed() && (resolvedToken === "123456" || resolvedToken === "000000");

      if (!devBypass) {
        const { data: challenge, error: fetchErr } = await supabase
          .from("otp_challenges")
          .select("*")
          .eq("phone", e164)
          .eq("otp_type", "phone_link")
          .is("consumed_at", null)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (fetchErr || !challenge) {
          return errorResponse("No active OTP request found. Please request a new code.", 400);
        }

        verifiedProvider = challenge.provider || "msg91";

        if (new Date(challenge.expires_at) < new Date()) {
          await supabase
            .from("otp_challenges")
            .update({ consumed_at: new Date().toISOString() })
            .eq("id", challenge.id);
          return errorResponse("OTP code has expired. Please request a new one.", 400);
        }

        if (challenge.attempts >= challenge.max_attempts) {
          return errorResponse("Maximum verification attempts exceeded. Please request a new OTP.", 429);
        }

        const submittedHash = await hashOtp(e164, resolvedToken, "phone_link");
        if (!constantTimeEqual(submittedHash, challenge.otp_hash)) {
          const nextAttempts = challenge.attempts + 1;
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
            otp_type: "phone_link",
            status: "failed",
            provider: verifiedProvider,
            ip_address: clientIp,
            user_agent: userAgent,
          });

          return errorResponse("Invalid OTP code. Please enter the correct verification code.", 400);
        }

        await supabase
          .from("otp_challenges")
          .update({ consumed_at: new Date().toISOString() })
          .eq("id", challenge.id);
      }
    }

    // 3. Call link_phone_to_account() RPC with user_id and phone
    const { error: rpcErr } = await supabase.rpc("link_phone_to_account", {
      p_user_id: authenticatedUserId,
      p_phone: e164,
    });

    if (rpcErr) {
      console.warn("[link-phone-oauth] link_phone_to_account RPC error:", rpcErr.message);
      if (rpcErr.message.toLowerCase().includes("already linked")) {
        return errorResponse("This phone number is already linked to another account.", 400);
      }
      return errorResponse(rpcErr.message || "Failed to link phone number to account", 400);
    }

    // 4. Log to otp_audit_log
    await supabase.from("otp_audit_log").insert({
      phone: e164,
      otp_type: "phone_link",
      status: "verified",
      provider: verifiedProvider,
      ip_address: clientIp,
      user_agent: userAgent,
    });

    // 5. Fetch updated profile
    const { data: updatedProfile, error: profileErr } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", authenticatedUserId)
      .single();

    if (profileErr) {
      console.warn("[link-phone-oauth] fetch profile note:", profileErr.message);
    }

    return jsonResponse({
      success: true,
      provider: verifiedProvider,
      phone: e164,
      profile: updatedProfile,
      message: "Phone number verified and linked successfully!",
    });
  } catch (err: any) {
    console.error("[link-phone-oauth] unexpected error:", err);
    return errorResponse(err.message || "An unexpected error occurred while linking phone.", 500);
  }
});
