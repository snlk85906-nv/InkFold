// @ts-nocheck
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";
import {
  type CanonicalEventType,
  type CanonicalWebhookPayload,
  buildDeterministicEventId,
  constantTimeEqual,
  extractLast10Digits,
  formatNetravaSignatureHeader,
  mapAbandonedCartPayload,
  mapCustomerCreatedPayload,
  mapOrderEventPayload,
  mapStoreStatusToEventType,
  signRawBodyHmacSha256,
} from "./mapper.ts";

interface CallerContext {
  kind: "bridge" | "service" | "admin" | "user";
  userId?: string;
}

interface NetravaConfig {
  webhookUrl: string;
  apiKey: string;
  webhookSecret: string;
  storePublicUrl: string;
}

const TRANSIENT_STATUS_CODES = new Set([408, 429, 500, 502, 503, 504]);
const RETRY_DELAYS_MS = [400, 1200];

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getNetravaConfig(): { ok: true; config: NetravaConfig } | { ok: false; error: string } {
  const webhookUrl = (Deno.env.get("NETRAVA_WEBHOOK_URL") || "").trim();
  const apiKey = (Deno.env.get("NETRAVA_API_KEY") || "").trim();
  const webhookSecret = (Deno.env.get("NETRAVA_WEBHOOK_SECRET") || "").trim();
  const storePublicUrl = (
    Deno.env.get("STORE_PUBLIC_URL") ||
    Deno.env.get("VITE_APP_URL") ||
    "https://netrava.com"
  ).trim();

  const missing: string[] = [];
  if (!webhookUrl) missing.push("NETRAVA_WEBHOOK_URL");
  if (!apiKey) missing.push("NETRAVA_API_KEY");
  if (!webhookSecret) missing.push("NETRAVA_WEBHOOK_SECRET");

  if (missing.length > 0) {
    return {
      ok: false,
      error: `Missing required NETRAVA Edge Function secrets: ${missing.join(", ")}`,
    };
  }

  return {
    ok: true,
    config: { webhookUrl, apiKey, webhookSecret, storePublicUrl },
  };
}

async function authenticateCaller(req: Request): Promise<{ ok: true; caller: CallerContext } | { ok: false; error: string; status: number }> {
  const bridgeHeader = (req.headers.get("x-bridge-secret") || "").trim();
  const expectedBridgeSecret = (Deno.env.get("NETRAVA_BRIDGE_SECRET") || "").trim();

  if (bridgeHeader) {
    if (!expectedBridgeSecret || !constantTimeEqual(bridgeHeader, expectedBridgeSecret)) {
      return { ok: false, error: "Unauthorized: Invalid bridge secret.", status: 401 };
    }
    return { ok: true, caller: { kind: "bridge" } };
  }

  const authHeader = (req.headers.get("authorization") || "").trim();
  if (!authHeader.startsWith("Bearer ")) {
    return { ok: false, error: "Unauthorized: Missing authentication credentials.", status: 401 };
  }

  const token = authHeader.slice(7).trim();
  const anonKey = (Deno.env.get("SUPABASE_ANON_KEY") || "").trim();
  const serviceRoleKey = (Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "").trim();

  if (!token || (anonKey && constantTimeEqual(token, anonKey))) {
    return { ok: false, error: "Unauthorized: Valid user JWT or bridge secret required.", status: 401 };
  }

  if (serviceRoleKey && constantTimeEqual(token, serviceRoleKey)) {
    return { ok: true, caller: { kind: "service" } };
  }

  const { data: userData, error: authErr } = await supabase.auth.getUser(token);
  if (authErr || !userData?.user?.id) {
    return { ok: false, error: "Unauthorized: Invalid or expired JWT.", status: 401 };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userData.user.id)
    .maybeSingle();

  const role = String(profile?.role || "").toLowerCase();
  if (["admin", "manager", "super_admin"].includes(role)) {
    return { ok: true, caller: { kind: "admin", userId: userData.user.id } };
  }

  return { ok: true, caller: { kind: "user", userId: userData.user.id } };
}

async function getDeliveryRow(eventId: string) {
  const { data } = await supabase
    .from("netrava_webhook_deliveries")
    .select("id, status, attempts, http_status, response_json")
    .eq("event_id", eventId)
    .maybeSingle();
  return data;
}

async function recordDelivery(params: {
  eventId: string;
  eventType: CanonicalEventType;
  entityType: string;
  entityId: string;
  status: "pending" | "sent" | "deduplicated" | "failed" | "skipped";
  httpStatus?: number | null;
  attempts: number;
  lastError?: string | null;
  responseJson?: unknown;
}) {
  const nowIso = new Date().toISOString();
  await supabase.from("netrava_webhook_deliveries").upsert(
    {
      event_id: params.eventId,
      event_type: params.eventType,
      entity_type: params.entityType,
      entity_id: params.entityId,
      status: params.status,
      http_status: params.httpStatus ?? null,
      attempts: params.attempts,
      last_error: params.lastError ?? null,
      response_json: params.responseJson ?? null,
      updated_at: nowIso,
    },
    { onConflict: "event_id" }
  );
}

async function dispatchSignedEvent(params: {
  payload: CanonicalWebhookPayload;
  entityType: string;
  entityId: string;
}): Promise<{
  ok: boolean;
  status: "sent" | "deduplicated" | "failed";
  httpStatus: number | null;
  attempts: number;
  error?: string;
  responseJson?: unknown;
}> {
  const { payload, entityType, entityId } = params;

  // Deduplicate cleanly if already sent or deduplicated
  const existing = await getDeliveryRow(payload.eventId);
  if (existing && (existing.status === "sent" || existing.status === "deduplicated")) {
    return {
      ok: true,
      status: "deduplicated",
      httpStatus: existing.http_status ?? 200,
      attempts: existing.attempts ?? 1,
      responseJson: existing.response_json,
    };
  }

  const cfgRes = getNetravaConfig();
  if (!cfgRes.ok) {
    await recordDelivery({
      eventId: payload.eventId,
      eventType: payload.eventType,
      entityType,
      entityId,
      status: "failed",
      httpStatus: null,
      attempts: existing?.attempts ?? 0,
      lastError: cfgRes.error,
    });
    return {
      ok: false,
      status: "failed",
      httpStatus: null,
      attempts: existing?.attempts ?? 0,
      error: cfgRes.error,
    };
  }

  const { webhookUrl, apiKey, webhookSecret } = cfgRes.config;
  const priorAttempts = Number(existing?.attempts || 0);

  await recordDelivery({
    eventId: payload.eventId,
    eventType: payload.eventType,
    entityType,
    entityId,
    status: "pending",
    httpStatus: null,
    attempts: priorAttempts,
  });

  // Serialize ONCE and sign exact UTF-8 JSON bytes
  const rawBody = JSON.stringify(payload);
  const signatureHex = await signRawBodyHmacSha256(webhookSecret, rawBody);
  const signatureHeader = formatNetravaSignatureHeader(signatureHex);

  const maxAttempts = 1 + RETRY_DELAYS_MS.length; // 3 total attempts (initial + 400ms + 1200ms)
  let lastHttpStatus: number | null = null;
  let lastError: string | null = null;
  let lastResponseJson: unknown = null;
  let attemptsThisRun = 0;

  for (let i = 0; i < maxAttempts; i++) {
    attemptsThisRun = i + 1;
    const timestampMs = String(Date.now());

    try {
      const res = await fetch(webhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-API-Key": apiKey,
          "X-Netrava-Signature": signatureHeader,
          "X-Netrava-Timestamp": timestampMs,
          "X-Netrava-Event-Id": payload.eventId,
        },
        body: rawBody,
        signal: AbortSignal.timeout(8000),
      });

      lastHttpStatus = res.status;
      const responseText = await res.text();
      try {
        lastResponseJson = responseText ? JSON.parse(responseText) : null;
      } catch {
        lastResponseJson = { raw: responseText.slice(0, 1000) };
      }

      if (res.ok) {
        const isDeduplicated = Boolean(
          lastResponseJson &&
            typeof lastResponseJson === "object" &&
            ((lastResponseJson as any).deduplicated === true ||
              (lastResponseJson as any).duplicate === true ||
              (lastResponseJson as any).status === "deduplicated")
        );
        const finalStatus = isDeduplicated ? "deduplicated" : "sent";

        await recordDelivery({
          eventId: payload.eventId,
          eventType: payload.eventType,
          entityType,
          entityId,
          status: finalStatus,
          httpStatus: res.status,
          attempts: priorAttempts + attemptsThisRun,
          lastError: null,
          responseJson: lastResponseJson,
        });

        return {
          ok: true,
          status: finalStatus,
          httpStatus: res.status,
          attempts: priorAttempts + attemptsThisRun,
          responseJson: lastResponseJson,
        };
      }

      lastError =
        (lastResponseJson &&
          typeof lastResponseJson === "object" &&
          ((lastResponseJson as any).error || (lastResponseJson as any).message)) ||
        `HTTP ${res.status}`;

      if (!TRANSIENT_STATUS_CODES.has(res.status) || i === maxAttempts - 1) {
        break;
      }
    } catch (err: any) {
      lastHttpStatus = null;
      lastError = err?.name === "TimeoutError" ? "Request timed out after 8000ms" : err?.message || "Network error";
      if (i === maxAttempts - 1) {
        break;
      }
    }

    await sleep(RETRY_DELAYS_MS[i]);
  }

  await recordDelivery({
    eventId: payload.eventId,
    eventType: payload.eventType,
    entityType,
    entityId,
    status: "failed",
    httpStatus: lastHttpStatus,
    attempts: priorAttempts + attemptsThisRun,
    lastError: lastError || "Webhook delivery failed",
    responseJson: lastResponseJson,
  });

  return {
    ok: false,
    status: "failed",
    httpStatus: lastHttpStatus,
    attempts: priorAttempts + attemptsThisRun,
    error: lastError || "Webhook delivery failed",
    responseJson: lastResponseJson,
  };
}

async function handleCustomerCreated(customerId: string, caller: CallerContext) {
  if (caller.kind === "user" && caller.userId !== customerId) {
    return errorResponse("Forbidden: Cannot sync another customer's profile.", 403);
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", customerId)
    .maybeSingle();

  if (error || !profile) {
    return errorResponse(`Customer profile ${customerId} not found.`, 404);
  }

  const payload = mapCustomerCreatedPayload(profile);
  if (!payload) {
    const eventId = buildDeterministicEventId("customer.created", customerId);
    await recordDelivery({
      eventId,
      eventType: "customer.created",
      entityType: "customer",
      entityId: customerId,
      status: "skipped",
      attempts: 0,
      lastError: "Skipped: missing or invalid customer phone number",
    });
    return jsonResponse({ success: true, skipped: true, eventId, reason: "missing_valid_phone" });
  }

  const result = await dispatchSignedEvent({
    payload,
    entityType: "customer",
    entityId: customerId,
  });

  return jsonResponse(
    { success: result.ok, eventId: payload.eventId, ...result },
    result.ok ? 200 : 502
  );
}

async function handleOrderEvent(
  orderId: string,
  requestedEventType: CanonicalEventType | null,
  caller: CallerContext
) {
  const { data: order, error } = await supabase
    .from("orders")
    .select("*, order_items(*)")
    .eq("id", orderId)
    .maybeSingle();

  if (error || !order) {
    return errorResponse(`Order ${orderId} not found.`, 404);
  }

  if (caller.kind === "user" && order.user_id !== caller.userId) {
    return errorResponse("Forbidden: Cannot sync another customer's order.", 403);
  }

  const resolvedEventType =
    requestedEventType &&
    ["order.created", "order.shipped", "order.delivered", "order.cancelled"].includes(requestedEventType)
      ? (requestedEventType as Exclude<CanonicalEventType, "customer.created" | "cart.abandoned">)
      : (mapStoreStatusToEventType(order.status, order.payment_status) as Exclude<
          CanonicalEventType,
          "customer.created" | "cart.abandoned"
        > | null);

  if (!resolvedEventType) {
    return jsonResponse({
      success: true,
      skipped: true,
      orderId,
      reason: `Order status '${order.status}' does not map to a CRM lifecycle event`,
    });
  }

  let profile: Record<string, any> | null = null;
  if (order.user_id) {
    const { data: prof } = await supabase
      .from("profiles")
      .select("id, full_name, email, phone, whatsapp_opt_in")
      .eq("id", order.user_id)
      .maybeSingle();
    profile = prof;
  }

  const payload = mapOrderEventPayload(resolvedEventType, order, order.order_items || [], profile);
  if (!payload) {
    const eventId = buildDeterministicEventId(resolvedEventType, orderId, order.tracking_number);
    await recordDelivery({
      eventId,
      eventType: resolvedEventType,
      entityType: "order",
      entityId: orderId,
      status: "skipped",
      attempts: 0,
      lastError: "Skipped: missing or invalid customer phone number",
    });
    return jsonResponse({ success: true, skipped: true, eventId, reason: "missing_valid_phone" });
  }

  const result = await dispatchSignedEvent({
    payload,
    entityType: "order",
    entityId: orderId,
  });

  return jsonResponse(
    { success: result.ok, eventId: payload.eventId, eventType: payload.eventType, ...result },
    result.ok ? 200 : 502
  );
}

async function findMatchingCompletedOrderForCart(cart: Record<string, any>): Promise<string | null> {
  if (cart.recovered_order_id) return String(cart.recovered_order_id);

  const windowStart = new Date(
    new Date(cart.created_at || Date.now()).getTime() - 5 * 60 * 1000
  ).toISOString();

  if (cart.user_id) {
    const { data: userOrders } = await supabase
      .from("orders")
      .select("id, status, payment_status, payment_method")
      .eq("user_id", cart.user_id)
      .gte("created_at", windowStart)
      .limit(10);

    const match = (userOrders || []).find(
      (o: any) =>
        ["confirmed", "processing", "shipped", "out_for_delivery", "delivered"].includes(
          String(o.status || "").toLowerCase()
        ) || ["paid", "partial"].includes(String(o.payment_status || "").toLowerCase())
    );
    if (match?.id) return String(match.id);
  }

  const cartPhone10 = extractLast10Digits(cart.phone || cart.shipping_address?.phone);
  if (cartPhone10) {
    const { data: phoneOrders } = await supabase
      .from("orders")
      .select("id, phone, status, payment_status")
      .ilike("phone", `%${cartPhone10}`)
      .gte("created_at", windowStart)
      .limit(10);

    const match = (phoneOrders || []).find(
      (o: any) =>
        extractLast10Digits(o.phone) === cartPhone10 &&
        (["confirmed", "processing", "shipped", "out_for_delivery", "delivered"].includes(
          String(o.status || "").toLowerCase()
        ) ||
          ["paid", "partial"].includes(String(o.payment_status || "").toLowerCase()))
    );
    if (match?.id) return String(match.id);
  }

  return null;
}

async function processSingleAbandonedCart(
  cart: Record<string, any>,
  storePublicUrl: string
): Promise<{
  cartId: string;
  outcome: "sent" | "deduplicated" | "skipped" | "failed";
  eventId: string;
  error?: string;
}> {
  const eventId = buildDeterministicEventId("cart.abandoned", String(cart.id));

  // Double-send protection if already notified
  if (cart.abandoned_notified_at) {
    return { cartId: cart.id, outcome: "skipped", eventId };
  }

  // Check if shopper subsequently completed an order
  const matchingOrderId = await findMatchingCompletedOrderForCart(cart);
  if (matchingOrderId) {
    await supabase
      .from("abandoned_carts")
      .update({
        status: "recovered",
        recovered_order_id: matchingOrderId,
        abandoned_notified_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", cart.id);

    await recordDelivery({
      eventId,
      eventType: "cart.abandoned",
      entityType: "cart",
      entityId: String(cart.id),
      status: "skipped",
      attempts: 0,
      lastError: `Skipped: matching completed order ${matchingOrderId} already exists`,
    });

    return { cartId: cart.id, outcome: "skipped", eventId };
  }

  let profile: Record<string, any> | null = null;
  if (cart.user_id) {
    const { data: prof } = await supabase
      .from("profiles")
      .select("id, full_name, email, phone, whatsapp_opt_in")
      .eq("id", cart.user_id)
      .maybeSingle();
    profile = prof;
  }

  const payload = mapAbandonedCartPayload(cart, storePublicUrl, profile);
  if (!payload) {
    await recordDelivery({
      eventId,
      eventType: "cart.abandoned",
      entityType: "cart",
      entityId: String(cart.id),
      status: "skipped",
      attempts: 0,
      lastError: "Skipped: missing or invalid customer phone number",
    });
    return { cartId: cart.id, outcome: "skipped", eventId };
  }

  const res = await dispatchSignedEvent({
    payload,
    entityType: "cart",
    entityId: String(cart.id),
  });

  if (res.ok) {
    const nowIso = new Date().toISOString();
    await supabase
      .from("abandoned_carts")
      .update({
        abandoned_notified_at: nowIso,
        recovery_whatsapp_sent_at: nowIso,
        recovery_attempts: Number(cart.recovery_attempts || 0) + 1,
        updated_at: nowIso,
      })
      .eq("id", cart.id)
      .is("abandoned_notified_at", null);
  }

  return {
    cartId: String(cart.id),
    outcome: res.status,
    eventId,
    ...(res.error ? { error: res.error } : {}),
  };
}

async function handleSweepAbandonedCarts(caller: CallerContext) {
  if (!["bridge", "service", "admin"].includes(caller.kind)) {
    return errorResponse("Forbidden: Admin or bridge privileges required to sweep abandoned carts.", 403);
  }

  const cutoffIso = new Date(Date.now() - 20 * 60 * 1000).toISOString();
  const storePublicUrl = (
    Deno.env.get("STORE_PUBLIC_URL") ||
    Deno.env.get("VITE_APP_URL") ||
    "https://netrava.com"
  ).trim();

  const { data: carts, error } = await supabase
    .from("abandoned_carts")
    .select("*")
    .in("status", ["checkout_started", "payment_initiated", "payment_cancelled", "payment_failed"])
    .is("abandoned_notified_at", null)
    .is("recovered_order_id", null)
    .neq("phone", "")
    .lte("abandoned_at", cutoffIso)
    .order("abandoned_at", { ascending: true })
    .limit(50);

  if (error) {
    return errorResponse(`Failed to query abandoned carts: ${error.message}`, 500);
  }

  const results = [];
  for (const cart of carts || []) {
    results.push(await processSingleAbandonedCart(cart, storePublicUrl));
  }

  return jsonResponse({
    success: true,
    mode: "sweep_abandoned_carts",
    scanned: (carts || []).length,
    sent: results.filter((r) => r.outcome === "sent").length,
    deduplicated: results.filter((r) => r.outcome === "deduplicated").length,
    skipped: results.filter((r) => r.outcome === "skipped").length,
    failed: results.filter((r) => r.outcome === "failed").length,
    results,
  });
}

async function handleSingleCartAbandoned(cartId: string, caller: CallerContext) {
  const { data: cart, error } = await supabase
    .from("abandoned_carts")
    .select("*")
    .eq("id", cartId)
    .maybeSingle();

  if (error || !cart) {
    return errorResponse(`Abandoned cart ${cartId} not found.`, 404);
  }

  if (caller.kind === "user" && cart.user_id !== caller.userId) {
    return errorResponse("Forbidden: Cannot sync another user's cart.", 403);
  }

  const storePublicUrl = (
    Deno.env.get("STORE_PUBLIC_URL") ||
    Deno.env.get("VITE_APP_URL") ||
    "https://netrava.com"
  ).trim();

  const res = await processSingleAbandonedCart(cart, storePublicUrl);
  return jsonResponse(
    { success: res.outcome !== "failed", ...res },
    res.outcome === "failed" ? 502 : 200
  );
}

Deno.serve(async (req: Request) => {
  const corsRes = handleCors(req);
  if (corsRes) return corsRes;

  if (req.method !== "POST") {
    return errorResponse("Method not allowed. Use POST.", 405);
  }

  const auth = await authenticateCaller(req);
  if (!auth.ok) {
    return errorResponse(auth.error, auth.status);
  }

  try {
    const body = await req.json().catch(() => ({}));
    const mode = String(body.mode || "").trim();
    const eventType = (body.eventType ? String(body.eventType).trim() : null) as CanonicalEventType | null;

    if (mode === "sweep_abandoned_carts") {
      return await handleSweepAbandonedCarts(auth.caller);
    }

    if (eventType === "customer.created" || (body.entityType === "customer" && body.entityId)) {
      const customerId = String(body.customerId || body.entityId || "").trim();
      if (!customerId) return errorResponse("customerId or entityId is required.", 400);
      return await handleCustomerCreated(customerId, auth.caller);
    }

    if (eventType === "cart.abandoned" || (body.entityType === "cart" && body.entityId)) {
      const cartId = String(body.cartId || body.entityId || "").trim();
      if (!cartId) return errorResponse("cartId or entityId is required.", 400);
      return await handleSingleCartAbandoned(cartId, auth.caller);
    }

    const orderId = String(body.orderId || (body.entityType === "order" ? body.entityId : "") || "").trim();
    if (orderId) {
      return await handleOrderEvent(orderId, eventType, auth.caller);
    }

    return errorResponse(
      "Unsupported payload. Provide mode: 'sweep_abandoned_carts' or eventType with entityId.",
      400
    );
  } catch (err: any) {
    console.error("[netrava-sync] unhandled error:", err);
    return errorResponse(err?.message || "Internal server error", 500);
  }
});
