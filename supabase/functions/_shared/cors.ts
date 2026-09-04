// @ts-nocheck
/**
 * Shared CORS configuration and HTTP response helpers for Supabase Edge Functions.
 */

export const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS, PATCH",
  "Access-Control-Allow-Headers": [
    "authorization",
    "x-client-info",
    "apikey",
    "content-type",
    "x-razorpay-signature",
    "stripe-signature",
    "x-shopify-hmac-sha256",
    "x-shopify-topic",
    "x-shopify-shop-domain",
    "x-webhook-token",
  ].join(", "),
  "Access-Control-Max-Age": "86400",
};

/**
 * Handles HTTP OPTIONS preflight requests for CORS.
 * Returns a 200/204 Response if method is OPTIONS, otherwise returns null.
 */
export function handleCors(req: Request): Response | null {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      status: 200,
      headers: corsHeaders,
    });
  }
  return null;
}

/**
 * Returns a standardized JSON Response with CORS headers attached.
 */
export function jsonResponse(
  data: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
      ...extraHeaders,
    },
  });
}

/**
 * Returns a standardized error Response with CORS headers attached.
 */
export function errorResponse(
  error: string | Error,
  status = 400,
  details: unknown = null
): Response {
  const message = typeof error === "string" ? error : error?.message || "An unexpected error occurred.";
  return new Response(
    JSON.stringify({
      success: false,
      error: message,
      ...(details ? { details } : {}),
    }),
    {
      status,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
    }
  );
}
