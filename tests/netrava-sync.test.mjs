import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";

import {
  buildDeterministicEventId,
  formatNetravaSignatureHeader,
  mapAbandonedCartPayload,
  mapCustomerCreatedPayload,
  mapOrderEventPayload,
  mapStoreStatusToEventType,
  normalizePhoneToE164,
  signRawBodyHmacSha256,
  toPaise,
} from "../supabase/functions/netrava-sync/mapper.ts";

test("normalizePhoneToE164 normalizes 10-digit Indian and preserves +E.164 international numbers", () => {
  assert.equal(normalizePhoneToE164("9876543210"), "+919876543210");
  assert.equal(normalizePhoneToE164("+91 98765-43210"), "+919876543210");
  assert.equal(normalizePhoneToE164("09876543210"), "+919876543210");
  assert.equal(normalizePhoneToE164("919876543210"), "+919876543210");
  assert.equal(normalizePhoneToE164("+9109876543210"), "+919876543210");

  // International +E.164 preserved
  assert.equal(normalizePhoneToE164("+14155552671"), "+14155552671");
  assert.equal(normalizePhoneToE164("+44 7911 123456"), "+447911123456");
  assert.equal(normalizePhoneToE164("+971501234567"), "+971501234567");

  // Invalid inputs return null (skip gracefully)
  assert.equal(normalizePhoneToE164(""), null);
  assert.equal(normalizePhoneToE164(null), null);
  assert.equal(normalizePhoneToE164("12345"), null);
  assert.equal(normalizePhoneToE164("5123456789"), null);
});

test("toPaise converts major decimals safely to integer minor units", () => {
  assert.equal(toPaise(1499), 149900);
  assert.equal(toPaise("1499.99"), 149999);
  assert.equal(toPaise("19.99"), 1999);
  assert.equal(toPaise(100, 12345), 12345);
  assert.equal(toPaise(-5), 0);
  assert.equal(toPaise(null), 0);
});

test("mapStoreStatusToEventType maps lifecycle statuses cleanly", () => {
  assert.equal(mapStoreStatusToEventType("confirmed", "pending"), "order.created");
  assert.equal(mapStoreStatusToEventType("pending", "paid"), "order.created");
  assert.equal(mapStoreStatusToEventType("paid"), "order.created");
  assert.equal(mapStoreStatusToEventType("shipped"), "order.shipped");
  assert.equal(mapStoreStatusToEventType("dispatched"), "order.shipped");
  assert.equal(mapStoreStatusToEventType("in_transit"), "order.shipped");
  assert.equal(mapStoreStatusToEventType("out_for_delivery"), "order.shipped");
  assert.equal(mapStoreStatusToEventType("delivered"), "order.delivered");
  assert.equal(mapStoreStatusToEventType("completed"), "order.delivered");
  assert.equal(mapStoreStatusToEventType("cancelled"), "order.cancelled");
  assert.equal(mapStoreStatusToEventType("refunded"), "order.cancelled");
  assert.equal(mapStoreStatusToEventType("confirmed", "refunded"), "order.cancelled");
  assert.equal(mapStoreStatusToEventType("pending", "pending"), null);
});

test("buildDeterministicEventId is stable for retries and distinct across transitions", () => {
  const orderId = "ord_123";
  const created1 = buildDeterministicEventId("order.created", orderId);
  const created2 = buildDeterministicEventId("order.created", orderId);
  const shipped1 = buildDeterministicEventId("order.shipped", orderId, "AWB123");
  const shipped2 = buildDeterministicEventId("order.shipped", orderId, "AWB999");
  const shippedNoAwb = buildDeterministicEventId("order.shipped", orderId, null);
  const delivered = buildDeterministicEventId("order.delivered", orderId);
  const cancelled = buildDeterministicEventId("order.cancelled", orderId);

  assert.equal(created1, "order.created:ord_123");
  assert.equal(created1, created2);
  assert.equal(shipped1, "order.shipped:ord_123:AWB123");
  assert.equal(shippedNoAwb, "order.shipped:ord_123:v1");
  assert.notEqual(shipped1, shipped2);
  assert.equal(delivered, "order.delivered:ord_123");
  assert.equal(cancelled, "order.cancelled:ord_123");
  assert.equal(new Set([created1, shipped1, delivered, cancelled]).size, 4);
  assert.equal(buildDeterministicEventId("customer.created", "usr_1"), "customer.created:usr_1");
  assert.equal(buildDeterministicEventId("cart.abandoned", "cart_1"), "cart.abandoned:cart_1");
});

test("canonical payload mappers produce NETRAVA WA CRM V2 contract format", () => {
  const custPayload = mapCustomerCreatedPayload({
    id: "usr_abc",
    full_name: "Aarav Sharma",
    email: "aarav@example.com",
    phone: "9876543210",
    whatsapp_opt_in: true,
    created_at: "2026-12-23T00:00:00.000Z",
  });

  assert.ok(custPayload);
  assert.equal(custPayload.eventId, "customer.created:usr_abc");
  assert.equal(custPayload.eventType, "customer.created");
  assert.equal(custPayload.customer.phone, "+919876543210");
  assert.ok(custPayload.customer.tags.includes("whatsapp-opt-in"));

  // Missing/invalid phone skips gracefully
  assert.equal(mapCustomerCreatedPayload({ id: "usr_no_phone", full_name: "No Phone", phone: "" }), null);

  const order = {
    id: "ord_123",
    user_id: "usr_abc",
    order_number: "INK-2627-00001",
    email: "aarav@example.com",
    phone: "9876543210",
    status: "shipped",
    payment_status: "paid",
    payment_method: "razorpay",
    total: 1499,
    currency: "INR",
    tracking_number: "AWB123456",
    tracking_url: "https://track.example.com/AWB123456",
    carrier: "Delhivery",
    whatsapp_opt_in: true,
    shipping_address: { full_name: "Aarav Sharma", phone: "9876543210" },
    updated_at: "2026-12-23T00:10:00.000Z",
  };

  const items = [
    {
      sku: "SKU-01",
      product_name: "160 GSM Dotted Journal",
      quantity: 2,
      unit_price: 749.5,
    },
  ];

  const shippedPayload = mapOrderEventPayload("order.shipped", order, items);
  assert.ok(shippedPayload);
  assert.equal(shippedPayload.eventId, "order.shipped:ord_123:AWB123456");
  assert.equal(shippedPayload.order?.totalPaise, 149900);
  assert.equal(shippedPayload.order?.paymentMethod, "prepaid");
  assert.equal(shippedPayload.order?.courier, "Delhivery");
  assert.equal(shippedPayload.order?.trackingNumber, "AWB123456");
  assert.equal(shippedPayload.order?.items[0].unitPricePaise, 74950);
  assert.equal(shippedPayload.order?.items[0].qty, 2);

  const cartPayload = mapAbandonedCartPayload(
    {
      id: "cart_99",
      session_token: "chk_abc123",
      email: "aarav@example.com",
      phone: "+14155552671",
      customer_name: "Aarav Global",
      payment_method: "razorpay",
      total: 999,
      currency: "INR",
      whatsapp_opt_in: false,
      items: [{ product_id: "p1", product_name: "Fountain Pen", quantity: 1, unit_price: 999 }],
      abandoned_at: "2026-12-23T00:05:00.000Z",
    },
    "https://inkfold.example.com/"
  );

  assert.ok(cartPayload);
  assert.equal(cartPayload.eventId, "cart.abandoned:cart_99");
  assert.equal(cartPayload.customer.phone, "+14155552671");
  assert.ok(cartPayload.customer.tags.includes("whatsapp-opt-out"));
  assert.equal(cartPayload.order?.checkoutUrl, "https://inkfold.example.com/checkout?cart=cart_99");
});

test("Web Crypto HMAC-SHA256 matches Node crypto.createHmac over exact rawBody via HTTP verifier", async () => {
  const secret = "whsec_test_netrava_hmac_secret_2026";
  const apiKey = "ntv_ecom_test_api_key_123";

  const payload = mapOrderEventPayload(
    "order.created",
    {
      id: "ord_hmac_1",
      user_id: "usr_1",
      order_number: "INK-2627-00042",
      email: "aarav@example.com",
      phone: "9876543210",
      status: "confirmed",
      payment_status: "paid",
      payment_method: "razorpay",
      total: 1499,
      currency: "INR",
      shipping_address: { full_name: "Aarav Sharma", phone: "9876543210" },
    },
    [{ sku: "INK-NB-01", product_name: "Inkfold Notebook", quantity: 1, unit_price: 1499 }]
  );

  assert.ok(payload);
  const rawBody = JSON.stringify(payload);
  const webCryptoHex = await signRawBodyHmacSha256(secret, rawBody);
  const headerSig = formatNetravaSignatureHeader(webCryptoHex);

  const expectedNodeHex = crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  assert.equal(webCryptoHex, expectedNodeHex);
  assert.equal(headerSig, `sha256=${expectedNodeHex}`);

  // Simulate the full HTTP Request -> NETRAVA WA CRM V2 receiver verification pipeline over exact raw UTF-8 bytes
  function verifyIncomingNetravaRequest(reqHeaders, bodyBuffer) {
    const receivedRaw = bodyBuffer.toString("utf8");
    const serverHex = crypto
      .createHmac("sha256", secret)
      .update(receivedRaw, "utf8")
      .digest("hex");
    const expectedHeader = `sha256=${serverHex}`;
    const ts = Number(reqHeaders.get("x-netrava-timestamp"));
    const withinReplayWindow = Number.isFinite(ts) && Math.abs(Date.now() - ts) < 5 * 60 * 1000;

    return {
      receivedRaw,
      serverHeader: expectedHeader,
      ok:
        reqHeaders.get("x-api-key") === apiKey &&
        reqHeaders.get("x-netrava-signature") === expectedHeader &&
        reqHeaders.get("x-netrava-event-id") === payload.eventId &&
        withinReplayWindow,
    };
  }

  const outboundReq = new Request("https://crm.example.com/api/webhooks/ecom/org_1/conn_1", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-Key": apiKey,
      "X-Netrava-Signature": headerSig,
      "X-Netrava-Timestamp": String(Date.now()),
      "X-Netrava-Event-Id": payload.eventId,
    },
    body: rawBody,
  });

  const wireBuffer = Buffer.from(await outboundReq.arrayBuffer());
  const verified = verifyIncomingNetravaRequest(outboundReq.headers, wireBuffer);

  assert.equal(verified.ok, true);
  assert.equal(verified.receivedRaw, rawBody);
  assert.equal(verified.serverHeader, headerSig);
  assert.equal(outboundReq.headers.get("x-netrava-event-id"), "order.created:ord_hmac_1");

  // Confirm tampering with even 1 character fails signature check
  const tamperedBuffer = Buffer.from(rawBody.replace("149900", "149901"), "utf8");
  assert.equal(verifyIncomingNetravaRequest(outboundReq.headers, tamperedBuffer).ok, false);
});

test("abandoned-cart double-send prevention respects abandoned_notified_at", () => {
  const notifiedCart = {
    id: "cart_already_sent",
    abandoned_notified_at: "2026-12-23T00:00:00.000Z",
    recovered_order_id: null,
    phone: "9876543210",
  };
  const eligibleCart = {
    id: "cart_eligible",
    abandoned_notified_at: null,
    recovered_order_id: null,
    phone: "9876543210",
  };

  const shouldSend = (c) => !c.abandoned_notified_at && !c.recovered_order_id && Boolean(normalizePhoneToE164(c.phone));
  assert.equal(shouldSend(notifiedCart), false);
  assert.equal(shouldSend(eligibleCart), true);
});
