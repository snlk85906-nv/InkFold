// @ts-nocheck
/**
 * 2Factor.in OTP SMS & Voice Client for Supabase Edge Functions.
 * Uses server-generated OTPs so SHA-256 challenge verification & cross-provider
 * fallback work identically across MSG91 and 2Factor.in.
 */

const TWOFACTOR_BASE_URL = "https://2factor.in/API/V1";

export interface TwoFactorResult {
  ok: boolean;
  status: number;
  requestId?: string;
  message?: string;
  raw?: Record<string, unknown>;
}

export interface TwoFactorSmsParams {
  apiKey: string;
  e164Phone: string; // e.g. +919876543210
  otp: string;
  templateName?: string;
}

/**
 * Dispatches a custom OTP SMS via 2Factor.in API.
 * Endpoint: GET /API/V1/{api_key}/SMS/{phone}/{otp}[/{template_name}]
 */
export async function sendTwoFactorSmsOtp(params: TwoFactorSmsParams): Promise<TwoFactorResult> {
  if (!params.apiKey) {
    return {
      ok: false,
      status: 500,
      message: "2Factor.in API key is not configured.",
    };
  }

  const cleanPhone = params.e164Phone.startsWith("+")
    ? params.e164Phone
    : `+91${params.e164Phone.replace(/\D/g, "").slice(-10)}`;

  const basePath = `${TWOFACTOR_BASE_URL}/${encodeURIComponent(params.apiKey)}/SMS/${encodeURIComponent(cleanPhone)}/${encodeURIComponent(params.otp)}`;
  const url = params.templateName
    ? `${basePath}/${encodeURIComponent(params.templateName)}`
    : basePath;

  try {
    const res = await fetch(url, { method: "GET" });
    const data = await res.json().catch(() => ({}));
    const ok = res.ok && String(data?.Status || "").toLowerCase() === "success";

    return {
      ok,
      status: res.status,
      requestId: data?.Details ? String(data.Details) : undefined,
      message: ok ? "2Factor SMS OTP sent" : String(data?.Details || "2Factor SMS request failed"),
      raw: data,
    };
  } catch (err: any) {
    return {
      ok: false,
      status: 502,
      message: err?.message || "2Factor.in network request failed",
    };
  }
}

/**
 * Dispatches a Voice OTP call via 2Factor.in API.
 * Endpoint: GET /API/V1/{api_key}/VOICE/{phone}/{otp}
 */
export async function sendTwoFactorVoiceOtp(params: {
  apiKey: string;
  e164Phone: string;
  otp: string;
}): Promise<TwoFactorResult> {
  if (!params.apiKey) {
    return {
      ok: false,
      status: 500,
      message: "2Factor.in API key is not configured.",
    };
  }

  const cleanPhone = params.e164Phone.startsWith("+")
    ? params.e164Phone
    : `+91${params.e164Phone.replace(/\D/g, "").slice(-10)}`;

  const url = `${TWOFACTOR_BASE_URL}/${encodeURIComponent(params.apiKey)}/VOICE/${encodeURIComponent(cleanPhone)}/${encodeURIComponent(params.otp)}`;

  try {
    const res = await fetch(url, { method: "GET" });
    const data = await res.json().catch(() => ({}));
    const ok = res.ok && String(data?.Status || "").toLowerCase() === "success";

    return {
      ok,
      status: res.status,
      requestId: data?.Details ? String(data.Details) : undefined,
      message: ok ? "2Factor Voice OTP initiated" : String(data?.Details || "2Factor Voice request failed"),
      raw: data,
    };
  } catch (err: any) {
    return {
      ok: false,
      status: 502,
      message: err?.message || "2Factor.in voice request failed",
    };
  }
}
