// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";
import {
  normalizeIndianPhone,
  extractRequestMeta,
  hashOtp,
  constantTimeEqual,
  isDevOtpBypassAllowed,
} from "../_shared/crypto.ts";

/**
 * Verify Phone OTP Edge Function (Production MSG91 + Hashed Challenge + Supabase Session Mint)
 * Receives: { phone, token?, code?, type?, otpType? }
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
    const resolvedType = ["signup", "login", "phone_link", "checkout"].includes(type || otpType)
      ? (type || otpType)
      : "login";

    const normalized = normalizeIndianPhone(phone);
    if (!normalized || !/^\d{6}$/.test(resolvedToken)) {
      return errorResponse("Valid 10-digit mobile number and 6-digit OTP code are required.", 400);
    }

    const { cleanDigits, e164 } = normalized;
    const { clientIp, userAgent } = extractRequestMeta(req);

    // 1. Verify against hashed challenge in otp_challenges (or strict dev bypass)
    const devBypass =
      isDevOtpBypassAllowed() && (resolvedToken === "123456" || resolvedToken === "000000");

    let verifySuccess = devBypass;
    let isExpired = false;
    let attemptsRemaining = 3;

    if (!devBypass) {
      const { data: challenge, error: fetchErr } = await supabase
        .from("otp_challenges")
        .select("*")
        .eq("phone", e164)
        .eq("otp_type", resolvedType)
        .is("consumed_at", null)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (fetchErr || !challenge) {
        return jsonResponse(
          {
            success: false,
            error: "No active OTP request found. Please request a new code.",
            attempts_remaining: 0,
          },
          401
        );
      }

      if (new Date(challenge.expires_at) < new Date()) {
        isExpired = true;
        await supabase
          .from("otp_challenges")
          .update({ consumed_at: new Date().toISOString() })
          .eq("id", challenge.id);

        await supabase.from("otp_audit_log").insert({
          phone: e164,
          otp_type: resolvedType,
          status: "expired",
          ip_address: clientIp,
          user_agent: userAgent,
        });

        return jsonResponse(
          {
            success: false,
            error: "OTP expired. Please request a new one.",
            expired: true,
          },
          401
        );
      }

      if (challenge.attempts >= challenge.max_attempts) {
        return jsonResponse(
          {
            success: false,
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
        attemptsRemaining = Math.max(0, challenge.max_attempts - nextAttempts);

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
          otp_type: resolvedType,
          status: "failed",
          ip_address: clientIp,
          user_agent: userAgent,
        });

        return jsonResponse(
          {
            success: false,
            error:
              attemptsRemaining === 0
                ? "Too many wrong attempts. Please request a new OTP."
                : `Invalid OTP. ${attemptsRemaining} ${attemptsRemaining === 1 ? "attempt" : "attempts"} remaining.`,
            attempts_remaining: attemptsRemaining,
          },
          401
        );
      }

      // Mark challenge consumed (single-use)
      await supabase
        .from("otp_challenges")
        .update({ consumed_at: new Date().toISOString() })
        .eq("id", challenge.id);

      verifySuccess = true;
    }

    if (!verifySuccess) {
      return errorResponse("Invalid OTP", 401);
    }

    // 2. Audit log success
    await supabase.from("otp_audit_log").insert({
      phone: e164,
      otp_type: resolvedType,
      status: "verified",
      ip_address: clientIp,
      user_agent: userAgent,
    });

    // 3. Find or create Supabase Auth user & mint real session
    let userProfile: any = null;
    const { data: profileRow } = await supabase
      .from("profiles")
      .select("*")
      .eq("phone", e164)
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
        // User may already exist in auth.users without profile.phone synced
        const { data: listData } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
        authUser =
          listData?.users?.find(
            (u: any) => u.phone === e164 || u.email === syntheticEmail
          ) || null;
      } else {
        authUser = createdData?.user || null;
      }
    }

    let authSession: any = null;
    if (authUser) {
      // Ensure authUser has an email for magiclink session generation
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
    console.error("[verify-phone-otp] unexpected error:", err);
    return errorResponse(err.message || "An unexpected error occurred while verifying OTP.", 500);
  }
});
