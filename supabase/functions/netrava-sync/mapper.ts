// Pure canonical payload mapper and Web Crypto HMAC-SHA256 signer for NETRAVA WA CRM V2.
// Kept dependency-free (Web Standard APIs only) so it runs in Supabase Deno Edge Runtime and Node tests.

export type CanonicalEventType =
  | "customer.created"
  | "cart.abandoned"
  | "order.created"
  | "order.shipped"
  | "order.delivered"
  | "order.cancelled";

export interface CanonicalCustomer {
  externalId: string;
  name: string;
  email?: string;
  phone: string;
  tags: string[];
}

export interface CanonicalOrderItem {
  sku: string;
  title: string;
  qty: number;
  unitPricePaise: number;
}

export interface CanonicalOrder {
  externalOrderId: string;
  orderNumber: string;
  status: string;
  currency: string;
  totalPaise: number;
  paymentMethod: "prepaid" | "cod";
  items: CanonicalOrderItem[];
  trackingNumber?: string;
  trackingUrl?: string;
  courier?: string;
  checkoutUrl?: string;
}

export interface CanonicalWebhookPayload {
  eventId: string;
  eventType: CanonicalEventType;
  occurredAt: string;
  customer: CanonicalCustomer;
  order?: CanonicalOrder;
}

const textEncoder = new TextEncoder();

/**
 * Normalizes Indian 10-digit numbers to +91XXXXXXXXXX while preserving valid +E.164 international numbers.
 * Returns null if the input does not represent a valid phone number.
 */
export function normalizePhoneToE164(raw: unknown): string | null {
  if (raw === null || raw === undefined) return null;
  let cleaned = String(raw).trim();
  if (!cleaned) return null;

  // Remove common formatting characters while preserving leading '+'
  cleaned = cleaned.replace(/[\s().-]+/g, "");

  if (cleaned.startsWith("00")) {
    cleaned = `+${cleaned.slice(2)}`;
  }

  if (cleaned.startsWith("+")) {
    const digits = cleaned.slice(1).replace(/\D/g, "");
    if (!digits) return null;

    // Handle +91 numbers including accidental leading 0 (e.g. +9109876543210)
    if (digits.startsWith("91")) {
      let local = digits.slice(2).replace(/^0+/, "");
      if (local.length === 10 && /^[6-9]\d{9}$/.test(local)) {
        return `+91${local}`;
      }
      return null;
    }

    // Preserve valid international +E.164 numbers (7 to 15 digits, cannot start with 0)
    if (/^[1-9]\d{6,14}$/.test(digits)) {
      return `+${digits}`;
    }
    return null;
  }

  const digitsOnly = cleaned.replace(/\D/g, "");
  if (!digitsOnly) return null;

  // 10-digit Indian mobile number (starts with 6-9)
  if (digitsOnly.length === 10 && /^[6-9]\d{9}$/.test(digitsOnly)) {
    return `+91${digitsOnly}`;
  }

  // 11-digit Indian mobile with leading 0 (e.g. 09876543210)
  if (digitsOnly.length === 11 && digitsOnly.startsWith("0") && /^0[6-9]\d{9}$/.test(digitsOnly)) {
    return `+91${digitsOnly.slice(1)}`;
  }

  // 12-digit Indian mobile with 91 prefix (e.g. 919876543210)
  if (digitsOnly.length === 12 && digitsOnly.startsWith("91") && /^91[6-9]\d{9}$/.test(digitsOnly)) {
    return `+${digitsOnly}`;
  }

  return null;
}

/**
 * Extracts trailing 10 digits for loose local Indian phone matching in DB deduplication.
 */
export function extractLast10Digits(raw: unknown): string | null {
  const e164 = normalizePhoneToE164(raw);
  if (!e164) return null;
  const digits = e164.replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

/**
 * Converts major currency amount (e.g. 1499.00 INR) to integer minor units (paise),
 * preferring an explicit integer minor-unit value when already stored.
 */
export function toPaise(amountMajor: unknown, explicitPaise?: unknown): number {
  if (
    explicitPaise !== null &&
    explicitPaise !== undefined &&
    explicitPaise !== "" &&
    Number.isFinite(Number(explicitPaise))
  ) {
    return Math.max(0, Math.round(Number(explicitPaise)));
  }

  const num = Number(amountMajor);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.round((num + Number.EPSILON) * 100));
}

/**
 * Maps store order status / payment status into canonical NETRAVA WA CRM V2 lifecycle events.
 */
export function mapStoreStatusToEventType(
  status: unknown,
  paymentStatus?: unknown
): CanonicalEventType | null {
  const s = String(status || "").trim().toLowerCase();
  const p = String(paymentStatus || "").trim().toLowerCase();

  if (s === "delivered" || s === "completed") {
    return "order.delivered";
  }
  if (s === "cancelled" || s === "refunded" || p === "refunded") {
    return "order.cancelled";
  }
  if (s === "shipped" || s === "dispatched" || s === "in_transit" || s === "out_for_delivery") {
    return "order.shipped";
  }
  if (s === "paid" || s === "confirmed" || s === "processing" || p === "paid" || p === "partial") {
    return "order.created";
  }
  return null;
}

/**
 * Produces deterministic X-Netrava-Event-Id values that deduplicate retries
 * while keeping distinct lifecycle transitions and re-shipments separate.
 */
export function buildDeterministicEventId(
  eventType: CanonicalEventType,
  entityId: string,
  trackingNumber?: string | null
): string {
  const cleanEntityId = String(entityId || "").trim();
  switch (eventType) {
    case "customer.created":
      return `customer.created:${cleanEntityId}`;
    case "cart.abandoned":
      return `cart.abandoned:${cleanEntityId}`;
    case "order.created":
      return `order.created:${cleanEntityId}`;
    case "order.shipped": {
      const cleanTracking = String(trackingNumber || "").trim();
      return `order.shipped:${cleanEntityId}:${cleanTracking || "v1"}`;
    }
    case "order.delivered":
      return `order.delivered:${cleanEntityId}`;
    case "order.cancelled":
      return `order.cancelled:${cleanEntityId}`;
  }
}

function buildCustomerTags(whatsappOptIn: boolean | null | undefined): string[] {
  const tags = ["supabase-store", "inkfold"];
  tags.push(whatsappOptIn === false ? "whatsapp-opt-out" : "whatsapp-opt-in");
  return tags;
}

function mapCanonicalItems(rawItems: any[]): CanonicalOrderItem[] {
  if (!Array.isArray(rawItems)) return [];
  return rawItems.map((item) => {
    const qty = Math.max(1, Math.round(Number(item?.quantity ?? item?.qty ?? 1) || 1));
    const unitPricePaise =
      item?.unitPricePaise !== undefined && item?.unitPricePaise !== null
        ? toPaise(0, item.unitPricePaise)
        : toPaise(item?.unit_price ?? item?.unitPrice ?? item?.price ?? 0);

    const sku = String(
      item?.sku || item?.variant_id || item?.variantId || item?.product_id || item?.productId || "SKU"
    ).trim();

    const title = String(
      item?.product_name || item?.productName || item?.title || item?.name || "Stationery Item"
    ).trim();

    return {
      sku: sku || "SKU",
      title: title || "Stationery Item",
      qty,
      unitPricePaise,
    };
  });
}

export function mapCustomerCreatedPayload(profile: Record<string, any>): CanonicalWebhookPayload | null {
  const phone = normalizePhoneToE164(profile?.phone);
  if (!phone) return null;

  const customerId = String(profile.id || "").trim();
  if (!customerId) return null;

  const eventType: CanonicalEventType = "customer.created";
  const email = String(profile.email || profile.google_email || "").trim();

  return {
    eventId: buildDeterministicEventId(eventType, customerId),
    eventType,
    occurredAt: new Date(profile.updated_at || profile.created_at || Date.now()).toISOString(),
    customer: {
      externalId: customerId,
      name: String(profile.full_name || "Customer").trim() || "Customer",
      ...(email && !email.endsWith("@phone.netrava.local") ? { email } : {}),
      phone,
      tags: buildCustomerTags(profile.whatsapp_opt_in),
    },
  };
}

export function mapOrderEventPayload(
  eventType: Exclude<CanonicalEventType, "customer.created" | "cart.abandoned">,
  order: Record<string, any>,
  orderItems: any[],
  profile?: Record<string, any> | null
): CanonicalWebhookPayload | null {
  const shippingAddress = (order?.shipping_address || {}) as Record<string, any>;
  const phone = normalizePhoneToE164(
    order?.phone || shippingAddress?.phone || profile?.phone
  );
  if (!phone) return null;

  const orderId = String(order?.id || "").trim();
  if (!orderId) return null;

  const trackingNumber = String(order?.tracking_number || "").trim() || undefined;
  const trackingUrl = String(order?.tracking_url || "").trim() || undefined;
  const courier = String(order?.courier || order?.carrier || "").trim() || undefined;

  const email = String(
    order?.customer_email || order?.email || shippingAddress?.email || profile?.email || ""
  ).trim();
  const name =
    String(
      order?.customer_name || shippingAddress?.full_name || profile?.full_name || "Customer"
    ).trim() || "Customer";

  const whatsappOptIn =
    order?.whatsapp_opt_in !== undefined && order?.whatsapp_opt_in !== null
      ? Boolean(order.whatsapp_opt_in)
      : profile?.whatsapp_opt_in !== undefined
      ? Boolean(profile.whatsapp_opt_in)
      : true;

  const paymentMethodRaw = String(order?.payment_method || "").trim().toLowerCase();
  const paymentMethod: "prepaid" | "cod" = paymentMethodRaw === "cod" ? "cod" : "prepaid";

  const paymentStatusRaw = String(order?.payment_status || "").trim().toLowerCase();
  const orderStatusRaw = String(order?.status || "").trim().toLowerCase();

  let canonicalStatus = orderStatusRaw || "confirmed";
  if (eventType === "order.created") {
    canonicalStatus = paymentStatusRaw === "paid" ? "paid" : orderStatusRaw || "confirmed";
  } else if (eventType === "order.shipped") {
    canonicalStatus = "shipped";
  } else if (eventType === "order.delivered") {
    canonicalStatus = "delivered";
  } else if (eventType === "order.cancelled") {
    canonicalStatus =
      orderStatusRaw === "refunded" || paymentStatusRaw === "refunded" ? "refunded" : "cancelled";
  }

  return {
    eventId: buildDeterministicEventId(eventType, orderId, trackingNumber),
    eventType,
    occurredAt: new Date(order?.updated_at || order?.created_at || Date.now()).toISOString(),
    customer: {
      externalId: String(order?.user_id || profile?.id || phone),
      name,
      ...(email && email !== "guest@checkout.in" ? { email } : {}),
      phone,
      tags: buildCustomerTags(whatsappOptIn),
    },
    order: {
      externalOrderId: orderId,
      orderNumber: String(order?.order_number || `#${orderId.slice(0, 8)}`).trim(),
      status: canonicalStatus,
      currency: String(order?.currency || "INR").trim().toUpperCase(),
      totalPaise: toPaise(order?.total, order?.total_paise),
      paymentMethod,
      items: mapCanonicalItems(orderItems),
      ...(trackingNumber ? { trackingNumber } : {}),
      ...(trackingUrl ? { trackingUrl } : {}),
      ...(courier ? { courier } : {}),
    },
  };
}

export function mapAbandonedCartPayload(
  cart: Record<string, any>,
  storePublicUrl: string,
  profile?: Record<string, any> | null
): CanonicalWebhookPayload | null {
  const shippingAddress = (cart?.shipping_address || {}) as Record<string, any>;
  const phone = normalizePhoneToE164(
    cart?.phone || shippingAddress?.phone || profile?.phone
  );
  if (!phone) return null;

  const cartId = String(cart?.id || "").trim();
  if (!cartId) return null;

  const email = String(
    cart?.customer_email || cart?.email || shippingAddress?.email || profile?.email || ""
  ).trim();
  const name =
    String(
      cart?.customer_name || shippingAddress?.full_name || profile?.full_name || "Customer"
    ).trim() || "Customer";

  const whatsappOptIn =
    cart?.whatsapp_opt_in !== undefined && cart?.whatsapp_opt_in !== null
      ? Boolean(cart.whatsapp_opt_in)
      : profile?.whatsapp_opt_in !== undefined
      ? Boolean(profile.whatsapp_opt_in)
      : true;

  const cleanBaseUrl = String(storePublicUrl || "https://netrava.com").replace(/\/+$/, "");
  const checkoutUrl =
    String(cart?.checkout_url || "").trim() ||
    `${cleanBaseUrl}/checkout?cart=${encodeURIComponent(cartId)}`;

  const paymentMethodRaw = String(cart?.payment_method || "").trim().toLowerCase();
  const paymentMethod: "prepaid" | "cod" = paymentMethodRaw === "cod" ? "cod" : "prepaid";

  const eventType: CanonicalEventType = "cart.abandoned";

  return {
    eventId: buildDeterministicEventId(eventType, cartId),
    eventType,
    occurredAt: new Date(cart?.abandoned_at || cart?.updated_at || cart?.created_at || Date.now()).toISOString(),
    customer: {
      externalId: String(cart?.user_id || profile?.id || phone),
      name,
      ...(email && email !== "guest@checkout.in" ? { email } : {}),
      phone,
      tags: buildCustomerTags(whatsappOptIn),
    },
    order: {
      externalOrderId: cartId,
      orderNumber: String(cart?.reserved_order_number || cart?.session_token || cartId).trim(),
      status: "abandoned",
      currency: String(cart?.currency || "INR").trim().toUpperCase(),
      totalPaise: toPaise(cart?.total, cart?.total_paise),
      paymentMethod,
      items: mapCanonicalItems(Array.isArray(cart?.items) ? cart.items : []),
      checkoutUrl,
    },
  };
}

/**
 * Computes lowercase hex HMAC-SHA256 over the exact raw UTF-8 payload string.
 */
export async function signRawBodyHmacSha256(secret: string, rawBody: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    textEncoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signatureBuffer = await crypto.subtle.sign("HMAC", key, textEncoder.encode(rawBody));
  return Array.from(new Uint8Array(signatureBuffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export function formatNetravaSignatureHeader(hexDigest: string): string {
  return `sha256=${hexDigest.toLowerCase()}`;
}

export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}
