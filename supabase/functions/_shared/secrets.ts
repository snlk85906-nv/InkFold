// @ts-nocheck
import { supabase } from "./supabaseClient.ts";
import { constantTimeEqual } from "./crypto.ts";

/**
 * Reads a secret from `public.integration_secrets` (via service_role),
 * falling back to `Deno.env.get(envFallbackName)` for zero-downtime compatibility.
 */
export async function getIntegrationSecret(
  secretKey: string,
  envFallbackName?: string
): Promise<string> {
  try {
    const { data, error } = await supabase
      .from("integration_secrets")
      .select("secret_value")
      .eq("key", secretKey)
      .maybeSingle();

    if (!error && data?.secret_value) {
      return String(data.secret_value).trim();
    }
  } catch (err) {
    console.warn(`[secrets] DB lookup failed for ${secretKey}:`, err?.message);
  }

  if (envFallbackName) {
    return (Deno.env.get(envFallbackName) || "").trim();
  }
  return "";
}

/**
 * Fetches multiple secrets in one query, falling back to env vars where provided.
 */
export async function getIntegrationSecretsMap(
  keysWithEnvFallback: Record<string, string>
): Promise<Record<string, string>> {
  const keys = Object.keys(keysWithEnvFallback);
  const result: Record<string, string> = {};

  for (const k of keys) {
    result[k] = "";
  }

  try {
    const { data, error } = await supabase
      .from("integration_secrets")
      .select("key, secret_value")
      .in("key", keys);

    if (!error && Array.isArray(data)) {
      for (const row of data) {
        if (row?.key && row?.secret_value) {
          result[row.key] = String(row.secret_value).trim();
        }
      }
    }
  } catch (err) {
    console.warn("[secrets] Batch DB lookup failed:", err?.message);
  }

  for (const [key, envName] of Object.entries(keysWithEnvFallback)) {
    if (!result[key] && envName) {
      result[key] = (Deno.env.get(envName) || "").trim();
    }
  }

  return result;
}

export const DEFAULT_OTP_WHATSAPP_CONFIG = {
  auth_otp: {
    enabled: true,
    primary_provider: "msg91",
    fallback_provider: "none",
    channel_priority: "whatsapp_first",
    otp_length: 6,
    expiry_seconds: 300,
    resend_cooldown_seconds: 60,
    max_attempts: 3,
  },
  checkout_otp: {
    primary_provider: "msg91",
    fallback_provider: "none",
    channel_priority: "whatsapp_first",
    otp_length: 4,
    expiry_minutes: 5,
    resend_cooldown_seconds: 60,
    max_attempts: 3,
  },
  msg91: {
    enabled: true,
    whatsapp_number: "",
    whatsapp_namespace: "",
    whatsapp_language: "en",
    sms_auth_template_id: "",
    sms_rto_template_id: "",
    sms_ndr_template_id: "",
    wa_auth_template_name: "",
    wa_rto_template_name: "",
    wa_order_confirm_template: "",
    wa_ndr_template: "",
  },
  twofactor: {
    enabled: false,
    sms_auth_template_name: "",
    sms_rto_template_name: "",
    enable_voice_fallback: false,
  },
  firebase: {
    enabled: false,
    api_key: "",
    auth_domain: "",
    project_id: "",
    app_id: "",
  },
  whatsapp_marketing: {
    enabled: true,
    provider: "msg91",
    batch_size: 50,
    respect_opt_out: true,
    auto_confirm_cod: true,
    auto_ndr_outreach: true,
  },
};

function mergeSection(base: Record<string, any>, override: Record<string, any> | undefined) {
  return { ...base, ...(override || {}) };
}

/**
 * Loads public OTP & WhatsApp routing config from `store_settings` (`otp_whatsapp_config`),
 * merged safely with defaults.
 */
export async function getOtpWhatsappConfig() {
  try {
    const { data } = await supabase
      .from("store_settings")
      .select("value")
      .eq("key", "otp_whatsapp_config")
      .maybeSingle();

    let rawVal = data?.value;
    if (typeof rawVal === "string") {
      try {
        rawVal = JSON.parse(rawVal);
      } catch {
        rawVal = {};
      }
    }
    const raw = (rawVal || {}) as Record<string, any>;
    return {
      auth_otp: mergeSection(DEFAULT_OTP_WHATSAPP_CONFIG.auth_otp, raw.auth_otp),
      checkout_otp: mergeSection(DEFAULT_OTP_WHATSAPP_CONFIG.checkout_otp, raw.checkout_otp),
      msg91: mergeSection(DEFAULT_OTP_WHATSAPP_CONFIG.msg91, raw.msg91),
      twofactor: mergeSection(DEFAULT_OTP_WHATSAPP_CONFIG.twofactor, raw.twofactor),
      firebase: mergeSection(DEFAULT_OTP_WHATSAPP_CONFIG.firebase, raw.firebase),
      whatsapp_marketing: mergeSection(
        DEFAULT_OTP_WHATSAPP_CONFIG.whatsapp_marketing,
        raw.whatsapp_marketing
      ),
    };
  } catch {
    return DEFAULT_OTP_WHATSAPP_CONFIG;
  }
}

/**
 * Verifies the request's Bearer JWT belongs to an admin user (`profiles.role === 'admin'`).
 */
export async function requireAdminUser(req: Request): Promise<{
  ok: boolean;
  userId?: string;
  error?: string;
  status?: number;
}> {
  const authHeader = req.headers.get("Authorization") || "";
  if (!authHeader.startsWith("Bearer ")) {
    return { ok: false, error: "Missing Authorization Bearer token.", status: 401 };
  }

  const jwt = authHeader.replace("Bearer ", "").trim();
  const { data: userData, error: userErr } = await supabase.auth.getUser(jwt);
  if (userErr || !userData?.user?.id) {
    return { ok: false, error: "Invalid or expired session token.", status: 401 };
  }

  const { data: profile, error: profErr } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userData.user.id)
    .maybeSingle();

  if (profErr || !profile || !["admin", "manager", "super_admin"].includes(String(profile.role || "").toLowerCase())) {
    return { ok: false, error: "Forbidden: Admin privileges required.", status: 403 };
  }

  return { ok: true, userId: userData.user.id };
}

/**
 * Verifies the request either carries the server's `SUPABASE_SERVICE_ROLE_KEY`
 * (for trusted internal Edge-Function-to-Edge-Function calls) OR belongs to an
 * authenticated admin/manager user.
 */
export async function requireAdminOrService(req: Request): Promise<{
  ok: boolean;
  isService?: boolean;
  userId?: string;
  error?: string;
  status?: number;
}> {
  const authHeader = req.headers.get("Authorization") || "";
  if (!authHeader.startsWith("Bearer ")) {
    return { ok: false, error: "Missing Authorization Bearer token.", status: 401 };
  }

  const jwt = authHeader.replace("Bearer ", "").trim();
  const serviceKey = (Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "").trim();
  if (serviceKey && constantTimeEqual(jwt, serviceKey)) {
    return { ok: true, isService: true };
  }

  const adminRes = await requireAdminUser(req);
  if (!adminRes.ok) {
    return adminRes;
  }
  return { ok: true, isService: false, userId: adminRes.userId };
}
