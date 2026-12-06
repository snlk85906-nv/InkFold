// @ts-nocheck
import { supabase } from "./supabaseClient.ts";
import { getIntegrationSecretsMap, getOtpWhatsappConfig } from "./secrets.ts";
import { sendMsg91Otp, sendMsg91WhatsAppOtp } from "./msg91.ts";
import { sendTwoFactorSmsOtp, sendTwoFactorVoiceOtp } from "./twofactor.ts";

export interface DispatchOtpRequest {
  flow: "auth" | "checkout";
  e164Phone: string;     // +919876543210
  msg91Mobile: string;   // 919876543210
  cleanDigits: string;   // 9876543210
  otpCode: string;
  otpLength: 4 | 6;
  expiryMinutes: number;
  methodOverride?: "whatsapp" | "sms" | "both" | null;
  providerOverride?: "msg91" | "2factor" | null;
  retryType?: "text" | "voice";
  orderId?: string | null;
  isTest?: boolean;
}

export interface DispatchOtpResult {
  ok: boolean;
  providerUsed: "msg91" | "2factor" | "dev_mock" | "none";
  channelUsed: "whatsapp" | "sms" | "voice" | "none";
  requestId?: string;
  error?: string;
  attemptsLog: Array<{ provider: string; channel: string; ok: boolean; message?: string }>;
}

async function logWhatsAppOtp(params: {
  phone: string;
  purpose: "auth_otp" | "rto_otp" | "test";
  orderId?: string | null;
  templateName: string;
  provider: "msg91" | "meta";
  ok: boolean;
  requestId?: string;
  errorMessage?: string;
  raw?: unknown;
}) {
  try {
    await supabase.from("wa_message_logs").insert({
      order_id: params.orderId || null,
      phone: params.phone,
      provider: params.provider,
      purpose: params.purpose,
      template_name: params.templateName,
      provider_request_id: params.requestId || null,
      status: params.ok ? "sent" : "failed",
      error_message: params.ok ? null : params.errorMessage || "Send failed",
      raw_payload: params.raw || {},
    });
  } catch (err) {
    console.warn("[otpProviders] Failed to insert wa_message_logs:", err?.message);
  }
}

async function tryMsg91WhatsApp(params: {
  authKey: string;
  integratedNumber: string;
  templateName: string;
  languageCode: string;
  namespace?: string;
  req: DispatchOtpRequest;
}) {
  const { authKey, integratedNumber, templateName, languageCode, namespace, req } = params;
  if (!authKey || !integratedNumber || !templateName) {
    return { ok: false, message: "MSG91 WhatsApp credentials or template not configured." };
  }

  const res = await sendMsg91WhatsAppOtp({
    authKey,
    integratedNumber,
    mobile: req.msg91Mobile,
    templateName,
    otp: req.otpCode,
    languageCode,
    namespace: namespace || undefined,
    includeCopyButton: true,
  });

  await logWhatsAppOtp({
    phone: req.e164Phone,
    purpose: req.isTest ? "test" : req.flow === "auth" ? "auth_otp" : "rto_otp",
    orderId: req.orderId,
    templateName,
    provider: "msg91",
    ok: res.ok,
    requestId: res.requestId,
    errorMessage: res.message,
    raw: res.raw,
  });

  return res;
}

async function tryMsg91Sms(params: {
  authKey: string;
  templateId: string;
  req: DispatchOtpRequest;
}) {
  const { authKey, templateId, req } = params;
  if (!authKey || !templateId) {
    return { ok: false, message: "MSG91 SMS authKey or DLT template ID not configured." };
  }
  return await sendMsg91Otp({
    authKey,
    mobile: req.msg91Mobile,
    templateId,
    otp: req.otpCode,
    otpLength: req.otpLength,
    otpExpiryMinutes: req.expiryMinutes,
  });
}

async function tryMetaWhatsAppFallback(params: {
  accessToken: string;
  phoneNumberId: string;
  templateName: string;
  req: DispatchOtpRequest;
}) {
  const { accessToken, phoneNumberId, templateName, req } = params;
  if (!accessToken || !phoneNumberId) {
    return { ok: false, message: "Meta WhatsApp credentials not configured." };
  }
  try {
    const waUrl = `https://graph.facebook.com/v19.0/${phoneNumberId}/messages`;
    const res = await fetch(waUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: req.msg91Mobile,
        type: "template",
        template: {
          name: templateName || "netrava_order_otp",
          language: { code: "en" },
          components: [
            { type: "body", parameters: [{ type: "text", text: req.otpCode }] },
            {
              type: "button",
              sub_type: "url",
              index: 0,
              parameters: [{ type: "text", text: req.otpCode }],
            },
          ],
        },
      }),
    });
    const raw = await res.json().catch(() => ({}));
    const ok = res.ok;
    const requestId = raw?.messages?.[0]?.id;
    await logWhatsAppOtp({
      phone: req.e164Phone,
      purpose: req.isTest ? "test" : req.flow === "auth" ? "auth_otp" : "rto_otp",
      orderId: req.orderId,
      templateName: templateName || "netrava_order_otp",
      provider: "meta",
      ok,
      requestId,
      errorMessage: raw?.error?.message,
      raw,
    });
    return { ok, requestId, message: ok ? "Meta WA sent" : raw?.error?.message || "Meta WA failed" };
  } catch (err: any) {
    return { ok: false, message: err?.message || "Meta WA error" };
  }
}

/**
 * Dispatches an OTP across configured providers (MSG91 / 2Factor.in) with
 * channel priority (WhatsApp <-> SMS) and automatic fallback.
 */
export async function dispatchOtpViaProviders(
  req: DispatchOtpRequest
): Promise<DispatchOtpResult> {
  const config = await getOtpWhatsappConfig();
  const secrets = await getIntegrationSecretsMap({
    msg91_auth_key: "MSG91_AUTH_KEY",
    twofactor_api_key: "TWOFACTOR_API_KEY",
    meta_whatsapp_access_token: "WHATSAPP_ACCESS_TOKEN",
  });

  const flowConfig = req.flow === "auth" ? config.auth_otp : config.checkout_otp;
  const primaryProvider = req.providerOverride || flowConfig.primary_provider;
  const fallbackProvider = req.providerOverride ? "none" : flowConfig.fallback_provider;

  const msg91AuthKey = secrets.msg91_auth_key;
  const msg91WaNumber =
    config.msg91.whatsapp_number || (Deno.env.get("MSG91_WHATSAPP_NUMBER") || "").trim();
  const msg91Language =
    config.msg91.whatsapp_language || (Deno.env.get("MSG91_WHATSAPP_LANGUAGE") || "en").trim();
  const msg91Namespace =
    config.msg91.whatsapp_namespace || (Deno.env.get("MSG91_WHATSAPP_NAMESPACE") || "").trim();

  const msg91WaTemplate =
    req.flow === "auth"
      ? config.msg91.wa_auth_template_name ||
        Deno.env.get("MSG91_WA_AUTH_TEMPLATE_NAME") ||
        Deno.env.get("MSG91_WA_TEMPLATE_NAME") ||
        ""
      : config.msg91.wa_rto_template_name ||
        Deno.env.get("MSG91_WA_RTO_TEMPLATE_NAME") ||
        Deno.env.get("MSG91_WA_TEMPLATE_NAME") ||
        "";

  const msg91SmsTemplate =
    req.flow === "auth"
      ? config.msg91.sms_auth_template_id ||
        Deno.env.get("MSG91_AUTH_TEMPLATE_ID") ||
        Deno.env.get("MSG91_OTP_TEMPLATE_ID") ||
        ""
      : config.msg91.sms_rto_template_id ||
        Deno.env.get("MSG91_RTO_TEMPLATE_ID") ||
        Deno.env.get("MSG91_OTP_TEMPLATE_ID") ||
        "";

  const twoFactorKey = secrets.twofactor_api_key;
  const twoFactorTemplate =
    req.flow === "auth"
      ? config.twofactor.sms_auth_template_name || Deno.env.get("TWOFACTOR_AUTH_TEMPLATE") || ""
      : config.twofactor.sms_rto_template_name || Deno.env.get("TWOFACTOR_RTO_TEMPLATE") || "";

  const metaWaPhoneId = (Deno.env.get("WHATSAPP_PHONE_NUMBER_ID") || "").trim();
  const metaWaTemplate = (Deno.env.get("WHATSAPP_OTP_TEMPLATE_NAME") || "netrava_order_otp").trim();

  const attemptsLog: DispatchOtpResult["attemptsLog"] = [];

  // Determine effective channel priority
  let priority = flowConfig.channel_priority || "whatsapp_first";
  if (req.methodOverride === "sms") priority = "sms_only";
  if (req.methodOverride === "whatsapp") priority = "whatsapp_first";

  const runMsg91 = async (): Promise<{ ok: boolean; channel: "whatsapp" | "sms" | "none"; requestId?: string; message?: string }> => {
    const tryWa = async () => {
      const r = await tryMsg91WhatsApp({
        authKey: msg91AuthKey,
        integratedNumber: msg91WaNumber,
        templateName: msg91WaTemplate,
        languageCode: msg91Language,
        namespace: msg91Namespace,
        req,
      });
      attemptsLog.push({ provider: "msg91", channel: "whatsapp", ok: r.ok, message: r.message });
      if (r.ok) return { ok: true, channel: "whatsapp" as const, requestId: r.requestId };

      if (secrets.meta_whatsapp_access_token && metaWaPhoneId) {
        const metaRes = await tryMetaWhatsAppFallback({
          accessToken: secrets.meta_whatsapp_access_token,
          phoneNumberId: metaWaPhoneId,
          templateName: metaWaTemplate,
          req,
        });
        attemptsLog.push({ provider: "meta", channel: "whatsapp", ok: metaRes.ok, message: metaRes.message });
        if (metaRes.ok) return { ok: true, channel: "whatsapp" as const, requestId: metaRes.requestId };
      }

      return { ok: false, channel: "none" as const, message: r.message };
    };

    const trySms = async () => {
      const r = await tryMsg91Sms({
        authKey: msg91AuthKey,
        templateId: msg91SmsTemplate,
        req,
      });
      attemptsLog.push({ provider: "msg91", channel: "sms", ok: r.ok, message: r.message });
      return r.ok
        ? { ok: true, channel: "sms" as const, requestId: r.requestId }
        : { ok: false, channel: "none" as const, message: r.message };
    };

    if (priority === "whatsapp_only") {
      return await tryWa();
    }
    if (priority === "sms_only") {
      return await trySms();
    }
    if (priority === "sms_first") {
      const s = await trySms();
      if (s.ok) return s;
      return await tryWa();
    }
    // default: whatsapp_first
    const w = await tryWa();
    if (w.ok) return w;
    return await trySms();
  };

  const runTwoFactor = async (): Promise<{ ok: boolean; channel: "sms" | "voice" | "none"; requestId?: string; message?: string }> => {
    if (req.retryType === "voice" && config.twofactor.enable_voice_fallback) {
      const v = await sendTwoFactorVoiceOtp({
        apiKey: twoFactorKey,
        e164Phone: req.e164Phone,
        otp: req.otpCode,
      });
      attemptsLog.push({ provider: "2factor", channel: "voice", ok: v.ok, message: v.message });
      if (v.ok) return { ok: true, channel: "voice", requestId: v.requestId };
    }

    const r = await sendTwoFactorSmsOtp({
      apiKey: twoFactorKey,
      e164Phone: req.e164Phone,
      otp: req.otpCode,
      templateName: twoFactorTemplate || undefined,
    });
    attemptsLog.push({ provider: "2factor", channel: "sms", ok: r.ok, message: r.message });
    if (r.ok) return { ok: true, channel: "sms", requestId: r.requestId };

    if (config.twofactor.enable_voice_fallback && req.retryType !== "voice") {
      const v = await sendTwoFactorVoiceOtp({
        apiKey: twoFactorKey,
        e164Phone: req.e164Phone,
        otp: req.otpCode,
      });
      attemptsLog.push({ provider: "2factor", channel: "voice", ok: v.ok, message: v.message });
      if (v.ok) return { ok: true, channel: "voice", requestId: v.requestId };
    }

    return { ok: false, channel: "none", message: r.message };
  };

  // 1. Try Primary Provider
  if (primaryProvider === "2factor") {
    const res = await runTwoFactor();
    if (res.ok) {
      return {
        ok: true,
        providerUsed: "2factor",
        channelUsed: res.channel,
        requestId: res.requestId,
        attemptsLog,
      };
    }
  } else {
    const res = await runMsg91();
    if (res.ok) {
      return {
        ok: true,
        providerUsed: "msg91",
        channelUsed: res.channel,
        requestId: res.requestId,
        attemptsLog,
      };
    }
  }

  // 2. Try Fallback Provider if different from primary
  if (fallbackProvider === "2factor" && primaryProvider !== "2factor") {
    const fb = await runTwoFactor();
    if (fb.ok) {
      return {
        ok: true,
        providerUsed: "2factor",
        channelUsed: fb.channel,
        requestId: fb.requestId,
        attemptsLog,
      };
    }
  } else if (fallbackProvider === "msg91" && primaryProvider !== "msg91") {
    const fb = await runMsg91();
    if (fb.ok) {
      return {
        ok: true,
        providerUsed: "msg91",
        channelUsed: fb.channel,
        requestId: fb.requestId,
        attemptsLog,
      };
    }
  }

  const lastError =
    attemptsLog.map((a) => `${a.provider}/${a.channel}: ${a.message || "failed"}`).join(" | ") ||
    "No OTP provider configured.";

  return {
    ok: false,
    providerUsed: "none",
    channelUsed: "none",
    error: lastError,
    attemptsLog,
  };
}
