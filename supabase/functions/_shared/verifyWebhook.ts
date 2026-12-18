// @ts-nocheck
/**
 * Shared Webhook Signature Verification Utility for Payment, Shipping, and E-commerce providers.
 * Utilizes standard Web Crypto APIs supported in Deno / Supabase Edge Runtime
 * and constant-time string equality to prevent timing side-channels.
 */
import { constantTimeEqual } from "./crypto.ts";

/**
 * Verifies Razorpay Webhook HMAC-SHA256 signature (Hex encoded).
 * @param body Raw string payload received in request
 * @param signature Hex signature from 'x-razorpay-signature' header
 * @param secret Webhook Secret or Key Secret configured in Razorpay Dashboard
 */
export async function verifyRazorpaySignature(
  body: string,
  signature: string,
  secret: string
): Promise<boolean> {
  if (!body || !signature || !secret) return false;

  try {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );

    const signatureBuffer = await crypto.subtle.sign(
      "HMAC",
      key,
      encoder.encode(body)
    );

    const calculatedHex = Array.from(new Uint8Array(signatureBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    return constantTimeEqual(calculatedHex.toLowerCase(), signature.toLowerCase());
  } catch (err) {
    console.error("Razorpay signature verification error:", err);
    return false;
  }
}

/**
 * Verifies Stripe Webhook signature (t=timestamp,v1=signature).
 * @param body Raw string payload received in request
 * @param signatureHeader Value of 'stripe-signature' header
 * @param secret Stripe Webhook Secret (whsec_...)
 * @param toleranceSeconds Maximum age allowed for the webhook timestamp (default: 300s = 5m)
 */
export async function verifyStripeSignature(
  body: string,
  signatureHeader: string,
  secret: string,
  toleranceSeconds = 300
): Promise<boolean> {
  if (!body || !signatureHeader || !secret) return false;

  try {
    const parts = signatureHeader.split(",").reduce((acc, part) => {
      const [k, v] = part.split("=");
      if (k && v) {
        if (k === "t") acc.timestamp = v;
        if (k === "v1") acc.v1 = v;
      }
      return acc;
    }, {} as { timestamp?: string; v1?: string });

    if (!parts.timestamp || !parts.v1) return false;

    // Check timestamp freshness if tolerance is positive
    if (toleranceSeconds > 0) {
      const timestamp = parseInt(parts.timestamp, 10);
      const now = Math.floor(Date.now() / 1000);
      if (isNaN(timestamp) || Math.abs(now - timestamp) > toleranceSeconds) {
        console.warn("Stripe webhook timestamp out of tolerance window");
        return false;
      }
    }

    const payloadToSign = `${parts.timestamp}.${body}`;
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );

    const signatureBuffer = await crypto.subtle.sign(
      "HMAC",
      key,
      encoder.encode(payloadToSign)
    );

    const calculatedHex = Array.from(new Uint8Array(signatureBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    return constantTimeEqual(calculatedHex.toLowerCase(), parts.v1.toLowerCase());
  } catch (err) {
    console.error("Stripe signature verification error:", err);
    return false;
  }
}

/**
 * Verifies Shopify Webhook HMAC-SHA256 signature (Base64 encoded).
 * @param body Raw string payload received in request
 * @param hmacHeader Base64 signature from 'x-shopify-hmac-sha256' header
 * @param secret Shopify Webhook Secret / App API Secret Key
 */
export async function verifyShopifyHmac(
  body: string,
  hmacHeader: string,
  secret: string
): Promise<boolean> {
  if (!body || !hmacHeader || !secret) return false;

  try {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );

    const signatureBuffer = await crypto.subtle.sign(
      "HMAC",
      key,
      encoder.encode(body)
    );

    const calculatedBase64 = btoa(
      String.fromCharCode(...new Uint8Array(signatureBuffer))
    );

    return constantTimeEqual(calculatedBase64, hmacHeader);
  } catch (err) {
    console.error("Shopify HMAC verification error:", err);
    return false;
  }
}

/**
 * Verifies Shiprocket Webhook Authorization Token.
 * @param token Incoming token from 'x-webhook-token' header or query string
 * @param expected Secret token configured in Shiprocket Webhooks Settings
 */
export function verifyShiprocketToken(
  token: string,
  expected: string
): boolean {
  if (!expected || !token) return false;

  // Length check and character comparison
  if (token.length !== expected.length) return false;

  let mismatch = 0;
  for (let i = 0; i < token.length; i++) {
    mismatch |= token.charCodeAt(i) ^ expected.charCodeAt(i);
  }

  return mismatch === 0;
}

/**
 * Verifies Meta WhatsApp Cloud API Webhook HMAC-SHA256 signature (sha256=<hex>).
 * @param rawBody Raw string payload received in request
 * @param signatureHeader Value of 'x-hub-signature-256' header
 * @param appSecret Meta App Secret configured for WhatsApp Cloud API
 */
export async function verifyMetaSignature(
  rawBody: string,
  signatureHeader: string,
  appSecret: string
): Promise<boolean> {
  if (!rawBody || !signatureHeader || !appSecret) return false;

  try {
    const signature = signatureHeader.startsWith("sha256=")
      ? signatureHeader.slice(7)
      : signatureHeader;

    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(appSecret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );

    const signatureBuffer = await crypto.subtle.sign(
      "HMAC",
      key,
      encoder.encode(rawBody)
    );

    const calculatedHex = Array.from(new Uint8Array(signatureBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    return constantTimeEqual(calculatedHex.toLowerCase(), signature.toLowerCase());
  } catch (err) {
    console.error("Meta signature verification error:", err);
    return false;
  }
}
