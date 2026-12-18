// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { generateNumericOtp, normalizeIndianPhone } from "../_shared/crypto.ts";
import { getIntegrationSecretsMap, requireAdminUser } from "../_shared/secrets.ts";
import { dispatchOtpViaProviders } from "../_shared/otpProviders.ts";

const SECRET_DEFS: Array<{
  key: string;
  provider:
    | "msg91"
    | "2factor"
    | "meta"
    | "razorpay"
    | "stripe"
    | "cashfree"
    | "shiprocket"
    | "delhivery"
    | "resend"
    | "shopify";
  envFallback: string;
  description: string;
}> = [
  {
    key: "msg91_auth_key",
    provider: "msg91",
    envFallback: "MSG91_AUTH_KEY",
    description: "MSG91 API Auth Key",
  },
  {
    key: "twofactor_api_key",
    provider: "2factor",
    envFallback: "TWOFACTOR_API_KEY",
    description: "2Factor.in API Key",
  },
  {
    key: "meta_whatsapp_access_token",
    provider: "meta",
    envFallback: "WHATSAPP_ACCESS_TOKEN",
    description: "Meta WhatsApp Cloud API Access Token (optional fallback)",
  },
  {
    key: "msg91_webhook_secret",
    provider: "msg91",
    envFallback: "MSG91_WEBHOOK_SECRET",
    description: "Shared secret token for MSG91 WhatsApp webhook callbacks",
  },
  {
    key: "razorpay_key_secret",
    provider: "razorpay",
    envFallback: "RAZORPAY_KEY_SECRET",
    description: "Razorpay Key Secret (server-only)",
  },
  {
    key: "razorpay_webhook_secret",
    provider: "razorpay",
    envFallback: "RAZORPAY_WEBHOOK_SECRET",
    description: "Razorpay Webhook HMAC Secret",
  },
  {
    key: "stripe_secret_key",
    provider: "stripe",
    envFallback: "STRIPE_SECRET_KEY",
    description: "Stripe Secret API Key",
  },
  {
    key: "stripe_webhook_secret",
    provider: "stripe",
    envFallback: "STRIPE_WEBHOOK_SECRET",
    description: "Stripe Webhook Signing Secret",
  },
  {
    key: "cashfree_secret_key",
    provider: "cashfree",
    envFallback: "CASHFREE_SECRET_KEY",
    description: "Cashfree Secret Key",
  },
  {
    key: "shiprocket_password",
    provider: "shiprocket",
    envFallback: "SHIPROCKET_PASSWORD",
    description: "Shiprocket API Account Password",
  },
  {
    key: "shiprocket_webhook_token",
    provider: "shiprocket",
    envFallback: "SHIPROCKET_WEBHOOK_TOKEN",
    description: "Shiprocket Webhook Verification Token",
  },
  {
    key: "delhivery_api_key",
    provider: "delhivery",
    envFallback: "DELHIVERY_API_KEY",
    description: "Delhivery API Key",
  },
  {
    key: "resend_api_key",
    provider: "resend",
    envFallback: "RESEND_API_KEY",
    description: "Resend Transactional Email API Key",
  },
  {
    key: "shopify_admin_access_token",
    provider: "shopify",
    envFallback: "SHOPIFY_ADMIN_ACCESS_TOKEN",
    description: "Shopify Admin API Access Token",
  },
  {
    key: "shopify_webhook_secret",
    provider: "shopify",
    envFallback: "SHOPIFY_WEBHOOK_SECRET",
    description: "Shopify Webhook HMAC Secret",
  },
];

function maskSecret(val: string): string {
  if (!val) return "";
  if (val.length <= 8) return "••••••••";
  return `${"•".repeat(Math.min(10, val.length - 4))}${val.slice(-4)}`;
}

/**
 * Admin-Only Integration Secrets & Live OTP Test Edge Function
 * Actions:
 *   - get_status: returns masked status of all secrets (never returns plaintext)
 *   - save_secrets: upserts non-empty secrets into `integration_secrets`
 *   - test_otp: dispatches a live test OTP via MSG91 or 2Factor.in
 */
serve(async (req: Request) => {
  const corsRes = handleCors(req);
  if (corsRes) return corsRes;

  if (req.method !== "POST") {
    return errorResponse("Method not allowed. Use POST.", 405);
  }

  try {
    const adminCheck = await requireAdminUser(req);
    if (!adminCheck.ok) {
      return errorResponse(adminCheck.error || "Unauthorized", adminCheck.status || 403);
    }

    const payload = await req.json().catch(() => ({}));
    const action = String(payload.action || "get_status");

    if (action === "get_status") {
      const { data: rows } = await supabase
        .from("integration_secrets")
        .select("key, secret_value, updated_at")
        .in(
          "key",
          SECRET_DEFS.map((d) => d.key)
        );

      const dbMap = new Map<string, { secret_value: string; updated_at: string }>();
      for (const r of rows || []) {
        if (r?.key) dbMap.set(r.key, r);
      }

      const status: Record<string, unknown> = {};
      for (const def of SECRET_DEFS) {
        const dbRow = dbMap.get(def.key);
        const envVal = (Deno.env.get(def.envFallback) || "").trim();
        if (dbRow?.secret_value) {
          status[def.key] = {
            isSet: true,
            masked: maskSecret(dbRow.secret_value),
            source: "database",
            updatedAt: dbRow.updated_at,
          };
        } else if (envVal) {
          status[def.key] = {
            isSet: true,
            masked: maskSecret(envVal),
            source: "env",
            updatedAt: null,
          };
        } else {
          status[def.key] = {
            isSet: false,
            masked: "",
            source: "none",
            updatedAt: null,
          };
        }
      }

      return jsonResponse({ success: true, status });
    }

    if (action === "save_secrets") {
      const secretsInput = (payload.secrets || {}) as Record<string, string>;
      const toUpsert: Array<Record<string, unknown>> = [];
      const toClear: string[] = [];

      for (const def of SECRET_DEFS) {
        if (!(def.key in secretsInput)) continue;
        const val = String(secretsInput[def.key] ?? "").trim();

        // Ignore masked placeholder values if user didn't edit them
        if (val.includes("••••")) continue;

        if (val === "__CLEAR__") {
          toClear.push(def.key);
        } else if (val.length > 0) {
          toUpsert.push({
            key: def.key,
            secret_value: val,
            provider: def.provider,
            description: def.description,
            updated_by: adminCheck.userId,
            updated_at: new Date().toISOString(),
          });
        }
      }

      if (toClear.length > 0) {
        await supabase.from("integration_secrets").delete().in("key", toClear);
      }

      if (toUpsert.length > 0) {
        const { error: upsertErr } = await supabase
          .from("integration_secrets")
          .upsert(toUpsert, { onConflict: "key" });

        if (upsertErr) {
          return errorResponse(`Failed to save secrets: ${upsertErr.message}`, 500);
        }
      }

      return jsonResponse({
        success: true,
        updatedKeys: toUpsert.map((u) => u.key),
        clearedKeys: toClear,
        message: "Integration secrets updated securely.",
      });
    }

    if (action === "test_otp") {
      const normalized = normalizeIndianPhone(payload.phone);
      if (!normalized) {
        return errorResponse("Please provide a valid 10-digit Indian mobile number.", 400);
      }

      const provider = payload.provider === "2factor" ? "2factor" : "msg91";
      const channel = payload.channel === "sms" ? "sms" : "whatsapp";
      const flow = payload.flow === "checkout" ? "checkout" : "auth";
      const otpLength = flow === "checkout" ? 4 : 6;
      const otpCode = generateNumericOtp(otpLength);

      const started = Date.now();
      const dispatchRes = await dispatchOtpViaProviders({
        flow,
        e164Phone: normalized.e164,
        msg91Mobile: normalized.msg91Mobile,
        cleanDigits: normalized.cleanDigits,
        otpCode,
        otpLength,
        expiryMinutes: 5,
        providerOverride: provider,
        methodOverride: channel,
        isTest: true,
      });
      const latencyMs = Date.now() - started;

      // Return current env/db readiness info as well for debugging
      const secretMap = await getIntegrationSecretsMap({
        msg91_auth_key: "MSG91_AUTH_KEY",
        twofactor_api_key: "TWOFACTOR_API_KEY",
      });

      return jsonResponse({
        success: dispatchRes.ok,
        providerUsed: dispatchRes.providerUsed,
        channelUsed: dispatchRes.channelUsed,
        requestId: dispatchRes.requestId,
        latencyMs,
        attemptsLog: dispatchRes.attemptsLog,
        error: dispatchRes.error,
        hasKey:
          provider === "msg91"
            ? Boolean(secretMap.msg91_auth_key)
            : Boolean(secretMap.twofactor_api_key),
      });
    }

    return errorResponse(`Unsupported action: ${action}`, 400);
  } catch (err: any) {
    console.error("[manage-integration-secrets] error:", err);
    return errorResponse(err?.message || "Internal server error", 500);
  }
});
