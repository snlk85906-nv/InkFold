// @ts-nocheck
/**
 * MSG91 v5 OTP API & Cloudflare Turnstile client for Supabase Edge Functions.
 * Uses `https://control.msg91.com/api/v5/otp*` with `authkey` in HTTP headers.
 */

const MSG91_BASE_URL = "https://control.msg91.com/api/v5";

export interface Msg91SendParams {
  mobile: string; // e.g. 919876543210 (no +)
  templateId: string;
  otp?: string;
  otpLength?: number;
  otpExpiryMinutes?: number;
  extraParams?: Record<string, string | number>;
}

export interface Msg91ApiResult {
  ok: boolean;
  status: number;
  requestId?: string;
  message?: string;
  raw?: Record<string, unknown>;
}

function getMsg91AuthKey(): string {
  return Deno.env.get("MSG91_AUTH_KEY") || "";
}

/**
 * Dispatches an OTP via MSG91 v5 Send OTP API.
 */
export async function sendMsg91Otp(params: Msg91SendParams): Promise<Msg91ApiResult> {
  const authKey = getMsg91AuthKey();
  if (!authKey || !params.templateId) {
    return {
      ok: false,
      status: 500,
      message: "MSG91 credentials (MSG91_AUTH_KEY / template ID) are not configured.",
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
 * Note: MSG91 returns HTTP 200 even on invalid/expired OTPs, so `data.type === "success"` is required.
 */
export async function verifyMsg91Otp(mobile: string, otp: string): Promise<Msg91ApiResult> {
  const authKey = getMsg91AuthKey();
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
  retryType: "text" | "voice" = "text"
): Promise<Msg91ApiResult> {
  const authKey = getMsg91AuthKey();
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
}

/**
 * Dispatches an Authentication/OTP template message via MSG91 WhatsApp Outbound API.
 */
export async function sendMsg91WhatsAppOtp(
  params: Msg91WhatsAppOtpParams
): Promise<Msg91ApiResult> {
  const authKey = getMsg91AuthKey();
  const integratedNumber = Deno.env.get("MSG91_WHATSAPP_NUMBER") || "";

  if (!authKey || !integratedNumber || !params.templateName) {
    return {
      ok: false,
      status: 500,
      message:
        "MSG91 WhatsApp credentials (MSG91_AUTH_KEY / MSG91_WHATSAPP_NUMBER / template name) are not configured.",
    };
  }

  const languageCode = params.languageCode || Deno.env.get("MSG91_WHATSAPP_LANGUAGE") || "en";
  const namespace = params.namespace || Deno.env.get("MSG91_WHATSAPP_NAMESPACE") || undefined;
  const includeCopyButton = params.includeCopyButton ?? true;

  const components: Record<string, unknown> = {
    body_1: {
      type: "text",
      value: params.otp,
    },
  };

  if (includeCopyButton) {
    components.button_1 = {
      subtype: "url",
      type: "text",
      value: params.otp,
    };
  }

  const body = {
    integrated_number: integratedNumber.replace(/\D/g, ""),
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
        to_and_components: [
          {
            to: [params.mobile],
            components,
          },
        ],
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

    return {
      ok,
      status: res.status,
      requestId: data?.request_id || data?.data?.id,
      message: data?.message || data?.errors?.[0]?.message,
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
 * Verifies a Cloudflare Turnstile token if TURNSTILE_SECRET_KEY is configured.
 * Passes through if TURNSTILE_SECRET_KEY is unset.
 */
export async function verifyTurnstileToken(
  token: string | null | undefined,
  remoteIp: string | null
): Promise<{ ok: boolean; error?: string }> {
  const secret = Deno.env.get("TURNSTILE_SECRET_KEY");
  if (!secret) {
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
