// @ts-nocheck
/**
 * MSG91 v5 OTP, WhatsApp Outbound & SMS Flow client + Cloudflare Turnstile helper
 * for Supabase Edge Functions.
 */

const MSG91_BASE_URL = "https://control.msg91.com/api/v5";

export interface Msg91SendParams {
  mobile: string; // e.g. 919876543210 (no +)
  templateId: string;
  otp?: string;
  otpLength?: number;
  otpExpiryMinutes?: number;
  extraParams?: Record<string, string | number>;
  authKey?: string;
}

export interface Msg91ApiResult {
  ok: boolean;
  status: number;
  requestId?: string;
  message?: string;
  raw?: Record<string, unknown>;
}

function resolveAuthKey(overrideKey?: string): string {
  return (overrideKey || Deno.env.get("MSG91_AUTH_KEY") || "").trim();
}

/**
 * Dispatches an OTP via MSG91 v5 Send OTP API.
 */
export async function sendMsg91Otp(params: Msg91SendParams): Promise<Msg91ApiResult> {
  const authKey = resolveAuthKey(params.authKey);
  if (!authKey || !params.templateId) {
    return {
      ok: false,
      status: 500,
      message: "MSG91 credentials (authKey / templateId) are not configured.",
    };
  }

  const query = new URLSearchParams({
    template_id: params.templateId,
    mobile: params.mobile,
  });

  if (params.otp) query.set("otp", params.otp);
  if (params.otpLength) query.set("otp_length", String(params.otpLength));
  if (params.otpExpiryMinutes) query.set("otp_expiry", String(params.otpExpiryMinutes));

  try {
    const res = await fetch(`${MSG91_BASE_URL}/otp?${query.toString()}`, {
      method: "POST",
      headers: {
        authkey: authKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(params.extraParams || {}),
    });

    const data = await res.json().catch(() => ({}));
    const ok = res.ok && data?.type !== "error";

    return {
      ok,
      status: res.status,
      requestId: data?.request_id || data?.message,
      message: data?.message,
      raw: data,
    };
  } catch (err: any) {
    return {
      ok: false,
      status: 502,
      message: err?.message || "MSG91 network request failed",
    };
  }
}

/**
 * Verifies an OTP via MSG91 v5 Verify OTP API.
 */
export async function verifyMsg91Otp(
  mobile: string,
  otp: string,
  authKeyOverride?: string
): Promise<Msg91ApiResult> {
  const authKey = resolveAuthKey(authKeyOverride);
  if (!authKey) {
    return { ok: false, status: 500, message: "MSG91_AUTH_KEY is not configured." };
  }

  const query = new URLSearchParams({ mobile, otp });

  try {
    const res = await fetch(`${MSG91_BASE_URL}/otp/verify?${query.toString()}`, {
      method: "GET",
      headers: {
        authkey: authKey,
      },
    });

    const data = await res.json().catch(() => ({}));
    const ok = res.ok && data?.type === "success";

    return {
      ok,
      status: res.status,
      message: data?.message,
      raw: data,
    };
  } catch (err: any) {
    return {
      ok: false,
      status: 502,
      message: err?.message || "MSG91 verify request failed",
    };
  }
}

/**
 * Retries/resends an OTP via MSG91 v5 Retry OTP API (`text` or `voice`).
 */
export async function retryMsg91Otp(
  mobile: string,
  retryType: "text" | "voice" = "text",
  authKeyOverride?: string
): Promise<Msg91ApiResult> {
  const authKey = resolveAuthKey(authKeyOverride);
  if (!authKey) {
    return { ok: false, status: 500, message: "MSG91_AUTH_KEY is not configured." };
  }

  const query = new URLSearchParams({
    mobile,
    retrytype: retryType === "voice" ? "Voice" : "text",
  });

  try {
    const res = await fetch(`${MSG91_BASE_URL}/otp/retry?${query.toString()}`, {
      method: "GET",
      headers: {
        authkey: authKey,
      },
    });

    const data = await res.json().catch(() => ({}));
    const ok = res.ok && data?.type !== "error";

    return {
      ok,
      status: res.status,
      message: data?.message,
      raw: data,
    };
  } catch (err: any) {
    return {
      ok: false,
      status: 502,
      message: err?.message || "MSG91 retry request failed",
    };
  }
}

export interface Msg91WhatsAppOtpParams {
  mobile: string; // e.g. 919876543210 (no +)
  templateName: string;
  otp: string;
  languageCode?: string;
  namespace?: string;
  includeCopyButton?: boolean;
  authKey?: string;
  integratedNumber?: string;
}

/**
 * Dispatches an Authentication/OTP template message via MSG91 WhatsApp Outbound API.
 */
export async function sendMsg91WhatsAppOtp(
  params: Msg91WhatsAppOtpParams
): Promise<Msg91ApiResult> {
  const components: Record<string, unknown> = {
    body_1: {
      type: "text",
      value: params.otp,
    },
  };

  if (params.includeCopyButton ?? true) {
    components.button_1 = {
      subtype: "url",
      type: "text",
      value: params.otp,
    };
  }

  return await sendMsg91WhatsAppBulk({
    authKey: params.authKey,
    integratedNumber: params.integratedNumber,
    templateName: params.templateName,
    languageCode: params.languageCode,
    namespace: params.namespace,
    recipients: [
      {
        to: [params.mobile],
        components,
      },
    ],
  });
}

export interface Msg91WhatsAppRecipient {
  to: string[];
  components: Record<string, unknown>;
}

export interface Msg91WhatsAppBulkParams {
  templateName: string;
  recipients: Msg91WhatsAppRecipient[];
  languageCode?: string;
  namespace?: string;
  authKey?: string;
  integratedNumber?: string;
}

/**
 * Generic MSG91 WhatsApp Bulk Outbound API client (Authentication, Utility & Marketing templates).
 */
export async function sendMsg91WhatsAppBulk(
  params: Msg91WhatsAppBulkParams
): Promise<Msg91ApiResult> {
  const authKey = resolveAuthKey(params.authKey);
  const integratedNumber = (
    params.integratedNumber ||
    Deno.env.get("MSG91_WHATSAPP_NUMBER") ||
    ""
  ).replace(/\D/g, "");

  if (!authKey || !integratedNumber || !params.templateName) {
    return {
      ok: false,
      status: 500,
      message:
        "MSG91 WhatsApp credentials (authKey / integratedNumber / templateName) are not configured.",
    };
  }

  const languageCode = params.languageCode || Deno.env.get("MSG91_WHATSAPP_LANGUAGE") || "en";
  const namespace = params.namespace || Deno.env.get("MSG91_WHATSAPP_NAMESPACE") || undefined;

  const body = {
    integrated_number: integratedNumber,
    content_type: "template",
    payload: {
      messaging_product: "whatsapp",
      type: "template",
      template: {
        name: params.templateName,
        language: {
          code: languageCode,
          policy: "deterministic",
        },
        ...(namespace ? { namespace } : {}),
        to_and_components: params.recipients,
      },
    },
  };

  try {
    const res = await fetch(`${MSG91_BASE_URL}/whatsapp/whatsapp-outbound-message/bulk`, {
      method: "POST",
      headers: {
        authkey: authKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const data = await res.json().catch(() => ({}));
    const ok =
      res.ok &&
      data?.type !== "error" &&
      data?.status !== "fail" &&
      data?.hasError !== true;

    const errDetail =
      data?.message ||
      data?.errors?.[0]?.message ||
      (typeof data?.errors === "string" ? data.errors : undefined) ||
      (typeof data?.data === "string" ? data.data : undefined) ||
      (!ok ? JSON.stringify(data) : undefined);

    return {
      ok,
      status: res.status,
      requestId: data?.request_id || data?.data?.id || data?.message_id,
      message: errDetail,
      raw: data,
    };
  } catch (err: any) {
    return {
      ok: false,
      status: 502,
      message: err?.message || "MSG91 WhatsApp network request failed",
    };
  }
}

/**
 * Dispatches a transactional SMS via MSG91 v5 Flow API (e.g. NDR / Order updates).
 */
export async function sendMsg91SmsFlow(params: {
  templateId: string;
  recipients: Array<Record<string, string | number>>;
  authKey?: string;
  shortUrl?: "0" | "1";
}): Promise<Msg91ApiResult> {
  const authKey = resolveAuthKey(params.authKey);
  if (!authKey || !params.templateId) {
    return {
      ok: false,
      status: 500,
      message: "MSG91 Flow credentials (authKey / templateId) are not configured.",
    };
  }

  try {
    const res = await fetch(`${MSG91_BASE_URL}/flow/`, {
      method: "POST",
      headers: {
        authkey: authKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        template_id: params.templateId,
        short_url: params.shortUrl || "1",
        recipients: params.recipients,
      }),
    });

    const data = await res.json().catch(() => ({}));
    const ok = res.ok && data?.type !== "error";
    return {
      ok,
      status: res.status,
      requestId: data?.request_id || data?.message,
      message: data?.message,
      raw: data,
    };
  } catch (err: any) {
    return {
      ok: false,
      status: 502,
      message: err?.message || "MSG91 Flow request failed",
    };
  }
}

/**
 * Verifies a Cloudflare Turnstile token if TURNSTILE_SECRET_KEY is configured.
 * Passes through if TURNSTILE_SECRET_KEY is unset.
 */
export async function verifyTurnstileToken(
  token: string | null | undefined,
  remoteIp: string | null
): Promise<{ ok: boolean; error?: string }> {
  const secret = Deno.env.get("TURNSTILE_SECRET_KEY");
  const requireTurnstile = Deno.env.get("REQUIRE_TURNSTILE") === "true";
  if (!secret) {
    if (requireTurnstile) {
      return { ok: false, error: "Security verification service is not configured." };
    }
    return { ok: true };
  }

  if (!token) {
    return { ok: false, error: "Security verification (CAPTCHA) is required." };
  }

  try {
    const formData = new URLSearchParams({
      secret,
      response: token,
    });
    if (remoteIp) formData.set("remoteip", remoteIp);

    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: formData,
    });
    const data = await res.json().catch(() => ({}));
    if (data?.success) {
      return { ok: true };
    }
    return { ok: false, error: "Security verification failed. Please refresh and try again." };
  } catch {
    return { ok: false, error: "Unable to verify security challenge." };
  }
}
