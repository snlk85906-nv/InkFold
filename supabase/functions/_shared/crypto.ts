// @ts-nocheck
/**
 * Cryptographic & validation helpers for production OTP Edge Functions.
 */

const textEncoder = new TextEncoder();

export interface NormalizedIndianPhone {
  cleanDigits: string; // 10-digit: 9876543210
  e164: string;        // +919876543210
  msg91Mobile: string; // 919876543210
}

/**
 * Validates and normalizes an Indian 10-digit mobile number (starts with 6-9).
 * Strips +91 / 91 country code prefixes and any leading 0-5 digits.
 */
export function normalizeIndianPhone(raw: unknown): NormalizedIndianPhone | null {
  if (!raw) return null;
  let trimmed = String(raw).trim();
  if (trimmed.startsWith("+91")) {
    trimmed = trimmed.slice(3);
  }
  let digits = trimmed.replace(/\D/g, "").replace(/^[0-5]+/, "");
  if (digits.length >= 12 && digits.startsWith("91")) {
    digits = digits.slice(2).replace(/^[0-5]+/, "");
  }
  if (digits.length !== 10 || !/^[6-9]\d{9}$/.test(digits)) {
    return null;
  }
  return {
    cleanDigits: digits,
    e164: `+91${digits}`,
    msg91Mobile: `91${digits}`,
  };
}

export interface NormalizedCustomerPhone {
  storagePhone: string;
  e164: string;
  cleanDigits: string;
  isIndian: boolean;
}

/**
 * Normalizes either a 10-digit Indian mobile number or an international +E.164 phone number.
 */
export function normalizeCustomerPhone(raw: unknown): NormalizedCustomerPhone | null {
  const indian = normalizeIndianPhone(raw);
  if (indian) {
    return {
      storagePhone: indian.cleanDigits,
      e164: indian.e164,
      cleanDigits: indian.cleanDigits,
      isIndian: true,
    };
  }

  if (!raw) return null;
  const compact = String(raw).trim().replace(/[\s().-]+/g, "");
  if (/^\+(?!91)[1-9]\d{6,14}$/.test(compact)) {
    return {
      storagePhone: compact,
      e164: compact,
      cleanDigits: "",
      isIndian: false,
    };
  }

  return null;
}

/**
 * Extracts client IP and User-Agent from standard proxy headers.
 */
export function extractRequestMeta(req: Request): { clientIp: string | null; userAgent: string | null } {
  const rawIp = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for") || null;
  const clientIp = rawIp ? rawIp.split(",")[0].trim() : null;
  const userAgent = req.headers.get("user-agent") || null;
  return { clientIp, userAgent };
}

/**
 * Generates a cryptographically secure numeric OTP of `length` digits (4 or 6)
 * using rejection sampling to avoid modulo bias.
 */
export function generateNumericOtp(length: 4 | 6 = 6): string {
  const digits: string[] = [];
  const buf = new Uint8Array(1);
  while (digits.length < length) {
    crypto.getRandomValues(buf);
    // Reject values >= 250 so 0..249 maps uniformly to 0..9
    if (buf[0] < 250) {
      digits.push(String(buf[0] % 10));
    }
  }
  return digits.join("");
}

function getOtpPepper(): string {
  return (
    Deno.env.get("OTP_HASH_PEPPER") ||
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ||
    "netrava-dev-pepper"
  );
}

/**
 * Computes a salted/peppered SHA-256 hex digest for an OTP challenge.
 */
export async function hashOtp(phone: string, otp: string, purpose: string): Promise<string> {
  const payload = `${getOtpPepper()}:${purpose}:${phone}:${otp}`;
  const digest = await crypto.subtle.digest("SHA-256", textEncoder.encode(payload));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Constant-time string comparison to prevent timing side-channels.
 */
export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Signs a short-lived HMAC-SHA256 verification proof for checkout order creation.
 */
export async function signVerificationProof(payload: {
  verificationId: string;
  phone: string;
  verifiedAt: string;
}): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    textEncoder.encode(getOtpPepper()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const message = `${payload.verificationId}.${payload.phone}.${payload.verifiedAt}`;
  const sig = await crypto.subtle.sign("HMAC", key, textEncoder.encode(message));
  const sigHex = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `${message}.${sigHex}`;
}

/**
 * Verifies an HMAC-SHA256 verification proof signed by `signVerificationProof`.
 */
export async function verifyVerificationProof(
  proof: string,
  expectedVerificationId: string,
  expectedPhone: string,
  maxAgeMs = 60 * 60 * 1000
): Promise<boolean> {
  if (!proof || !expectedVerificationId || !expectedPhone) return false;
  const raw = String(proof);
  const firstDot = raw.indexOf(".");
  const secondDot = firstDot === -1 ? -1 : raw.indexOf(".", firstDot + 1);
  const lastDot = raw.lastIndexOf(".");
  if (firstDot <= 0 || secondDot <= firstDot + 1 || lastDot <= secondDot + 1 || lastDot >= raw.length - 1) {
    return false;
  }

  const verId = raw.slice(0, firstDot);
  const phone = raw.slice(firstDot + 1, secondDot);
  const verifiedAt = raw.slice(secondDot + 1, lastDot);
  if (verId !== expectedVerificationId) return false;

  // Compare last 10 digits or exact match
  const normExpected = String(expectedPhone).replace(/\D/g, "").slice(-10);
  const normProofPhone = String(phone).replace(/\D/g, "").slice(-10);
  if (!normExpected || normExpected !== normProofPhone) return false;

  const ts = Date.parse(verifiedAt);
  if (!Number.isFinite(ts) || Date.now() - ts > maxAgeMs || ts - Date.now() > 60_000) {
    return false;
  }

  const expected = await signVerificationProof({
    verificationId: verId,
    phone,
    verifiedAt,
  });
  return constantTimeEqual(expected, String(proof));
}

/**
 * Strict opt-in check for dev test OTPs.
 * Never active when ENVIRONMENT is unset or "production".
 */
export function isDevOtpBypassAllowed(): boolean {
  return (
    Deno.env.get("ENVIRONMENT") === "development" &&
    Deno.env.get("ALLOW_DEV_OTP_BYPASS") === "true"
  );
}
