// @ts-nocheck
import {
  decodeProtectedHeader,
  importX509,
  jwtVerify,
} from "https://esm.sh/jose@5.9.6";

const GOOGLE_CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";

let cachedCerts: Record<string, string> | null = null;
let cachedCertsExpiresAt = 0;

async function getGooglePublicCerts(): Promise<Record<string, string>> {
  if (cachedCerts && Date.now() < cachedCertsExpiresAt) {
    return cachedCerts;
  }

  const res = await fetch(GOOGLE_CERTS_URL);
  if (!res.ok) {
    throw new Error(`Failed to fetch Google Firebase public keys (${res.status})`);
  }

  const cacheControl = res.headers.get("cache-control") || "";
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
  const ttlMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600 * 1000;

  const certs = (await res.json()) as Record<string, string>;
  cachedCerts = certs;
  cachedCertsExpiresAt = Date.now() + Math.max(60_000, ttlMs);
  return certs;
}

export interface VerifyFirebaseTokenParams {
  idToken: string;
  expectedProjectId: string;
  expectedE164Phone: string;
}

export interface VerifyFirebaseTokenResult {
  ok: boolean;
  uid?: string;
  phoneNumber?: string;
  error?: string;
}

/**
 * Cryptographically verifies a Google Firebase Auth ID Token (RS256)
 * against Google's official X.509 certificates and validates project & phone claims.
 */
export async function verifyFirebasePhoneIdToken(
  params: VerifyFirebaseTokenParams
): Promise<VerifyFirebaseTokenResult> {
  const { idToken, expectedProjectId, expectedE164Phone } = params;

  if (!idToken || !expectedProjectId) {
    return {
      ok: false,
      error: "Firebase ID token and project ID are required.",
    };
  }

  try {
    const header = decodeProtectedHeader(idToken);
    if (header.alg !== "RS256" || !header.kid) {
      return { ok: false, error: "Invalid Firebase token header." };
    }

    let certs = await getGooglePublicCerts();
    let pem = certs[header.kid];
    if (!pem) {
      // Force refresh once in case Google rotated keys
      cachedCerts = null;
      certs = await getGooglePublicCerts();
      pem = certs[header.kid];
    }

    if (!pem) {
      return { ok: false, error: "Matching Firebase public key not found." };
    }

    const publicKey = await importX509(pem, "RS256");
    const { payload } = await jwtVerify(idToken, publicKey, {
      audience: expectedProjectId,
      issuer: `https://securetoken.google.com/${expectedProjectId}`,
      maxTokenAge: "1h",
    });

    const uid = typeof payload.sub === "string" ? payload.sub : "";
    const tokenPhone = typeof payload.phone_number === "string" ? payload.phone_number.trim() : "";
    const signInProvider =
      typeof (payload as any)?.firebase?.sign_in_provider === "string"
        ? (payload as any).firebase.sign_in_provider
        : "";

    if (!uid) {
      return { ok: false, error: "Firebase token missing subject (uid)." };
    }

    if (signInProvider !== "phone") {
      return { ok: false, error: "Firebase token was not issued via Phone Authentication." };
    }

    if (!tokenPhone) {
      return { ok: false, error: "Firebase token does not contain a verified phone number." };
    }

    if (tokenPhone !== expectedE164Phone) {
      return {
        ok: false,
        error: "Firebase verified phone number does not match the submitted mobile number.",
      };
    }

    return {
      ok: true,
      uid,
      phoneNumber: tokenPhone,
    };
  } catch (err: any) {
    return {
      ok: false,
      error: err?.message || "Firebase token verification failed.",
    };
  }
}
