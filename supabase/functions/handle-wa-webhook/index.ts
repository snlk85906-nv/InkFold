// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { verifyMetaSignature } from "../_shared/verifyWebhook.ts";
import { constantTimeEqual } from "../_shared/crypto.ts";
import { getIntegrationSecret } from "../_shared/secrets.ts";

/**
 * Handle WhatsApp Webhook Edge Function
 * PRD v2.0 Section 18.8 & Prompt 33.5
 * Receives incoming WhatsApp button clicks (Confirm / Cancel) and updates order lifecycle
 */

serve(async (req: Request) => {
  const corsRes = handleCors(req);
  if (corsRes) return corsRes;

  const url = new URL(req.url);

  // 1. Handle Meta Webhook Verification (GET request)
  if (req.method === "GET") {
    const mode = url.searchParams.get("hub.mode");
    const token = url.searchParams.get("hub.verify_token") || "";
    const challenge = url.searchParams.get("hub.challenge") || "";

    const expectedVerifyToken = await getIntegrationSecret(
      "whatsapp_verify_token",
      "WHATSAPP_VERIFY_TOKEN"
    );

    if (!expectedVerifyToken) {
      console.error("[handle-wa-webhook] WHATSAPP_VERIFY_TOKEN is not configured.");
      return new Response("Webhook verify token not configured", {
        status: 503,
        headers: { "Content-Type": "text/plain" },
      });
    }

    if (mode === "subscribe" && token && constantTimeEqual(token, expectedVerifyToken)) {
      console.log("[handle-wa-webhook] Meta Webhook verified successfully.");
      return new Response(challenge, {
        status: 200,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    } else {
      console.error("[handle-wa-webhook] Meta Webhook verification token mismatch.");
      return new Response("Forbidden", {
        status: 403,
        headers: { "Content-Type": "text/plain" },
      });
    }
  }

  if (req.method !== "POST") {
    return errorResponse("Method not allowed. Use GET or POST.", 405);
  }

  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-hub-signature-256") || "";
    const appSecret =
      (await getIntegrationSecret("whatsapp_app_secret", "WHATSAPP_APP_SECRET")) ||
      Deno.env.get("META_APP_SECRET") ||
      "";

    if (!appSecret) {
      console.error("[handle-wa-webhook] WHATSAPP_APP_SECRET / META_APP_SECRET not configured.");
      return errorResponse("WhatsApp webhook secret configuration missing.", 500);
    }

    if (!signature) {
      console.error("[handle-wa-webhook] Missing x-hub-signature-256 header.");
      return errorResponse("Missing webhook signature", 401);
    }

    const isValid = await verifyMetaSignature(rawBody, signature, appSecret);
    if (!isValid) {
      console.error("[handle-wa-webhook] Invalid Meta X-Hub-Signature-256.");
      return errorResponse("Invalid webhook signature", 401);
    }

    let body: any = {};
    try {
      body = JSON.parse(rawBody);
    } catch {
      return errorResponse("Invalid JSON body", 400);
    }

    console.log("[handle-wa-webhook] Received incoming WhatsApp payload:", JSON.stringify(body));

    const entry = body.entry?.[0];
    const changes = entry?.changes?.[0];
    const value = changes?.value;
    const message = value?.messages?.[0];

    if (!message) {
      // Status update or non-message event (e.g. read/delivered receipt)
      return jsonResponse({ success: true, message: "Receipt or status update acknowledged" });
    }

    const fromPhone = message.from ? String(message.from).replace(/\D/g, "").slice(-10) : "";
    const interactiveReply = message.interactive?.button_reply;
    const buttonId = interactiveReply?.id || "";
    const buttonTitle = (interactiveReply?.title || "").toLowerCase();

    // Check if interactive button was clicked
    const isConfirm =
      buttonId.startsWith("confirm_") ||
      buttonTitle.includes("confirm") ||
      buttonTitle.includes("yes") ||
      message.text?.body?.toLowerCase().includes("confirm");

    const isCancel =
      buttonId.startsWith("cancel_") ||
      buttonTitle.includes("cancel") ||
      buttonTitle.includes("no") ||
      message.text?.body?.toLowerCase().includes("cancel");

    // Extract order ID or verification ID from buttonId
    let targetOrderId = "";
    if (buttonId.includes("_")) {
      targetOrderId = buttonId.split("_")[1];
    }

    const nowIso = new Date().toISOString();

    if (isConfirm) {
      console.log(`[handle-wa-webhook] Customer ${fromPhone} confirmed order (ID: ${targetOrderId})`);

      // 1. Update verification record
      if (fromPhone) {
        await supabase
          .from("rto_verifications")
          .update({
            status: "verified",
            verified_at: nowIso,
            response_data: { response: "confirmed", buttonId, receivedAt: nowIso },
          })
          .eq("phone", fromPhone)
          .eq("status", "sent");
      }

      // 2. Update order status to confirmed ONLY if order belongs to sender's phone
      if (targetOrderId && fromPhone) {
        const { data: orderRow } = await supabase
          .from("orders")
          .select("id, phone, shipping_address, status")
          .eq("id", targetOrderId)
          .maybeSingle();
        const orderPhone = String(orderRow?.phone || orderRow?.shipping_address?.phone || "")
          .replace(/\D/g, "")
          .slice(-10);
        if (orderRow && orderPhone === fromPhone && orderRow.status === "pending") {
          await supabase
            .from("orders")
            .update({
              status: "confirmed",
              updated_at: nowIso,
            })
            .eq("id", targetOrderId);
        }
      }

      // Send polite confirmation reply
      return jsonResponse({
        success: true,
        action: "order_confirmed",
        phone: fromPhone,
        orderId: targetOrderId,
      });
    } else if (isCancel) {
      console.log(`[handle-wa-webhook] Customer ${fromPhone} cancelled order (ID: ${targetOrderId})`);

      // 1. Update verification record
      if (fromPhone) {
        await supabase
          .from("rto_verifications")
          .update({
            status: "cancelled_by_customer",
            response_data: { response: "cancelled_by_customer", buttonId, receivedAt: nowIso },
          })
          .eq("phone", fromPhone)
          .eq("status", "sent");
      }

      // 2. Update order status to cancelled ONLY if order belongs to sender's phone
      if (targetOrderId && fromPhone) {
        const { data: orderRow } = await supabase
          .from("orders")
          .select("id, phone, shipping_address, status")
          .eq("id", targetOrderId)
          .maybeSingle();
        const orderPhone = String(orderRow?.phone || orderRow?.shipping_address?.phone || "")
          .replace(/\D/g, "")
          .slice(-10);
        if (
          orderRow &&
          orderPhone === fromPhone &&
          ["pending", "confirmed"].includes(orderRow.status)
        ) {
          await supabase
            .from("orders")
            .update({
              status: "cancelled",
              notes: "Cancelled by customer via WhatsApp interactive confirmation button",
              updated_at: nowIso,
            })
            .eq("id", targetOrderId);
        }
      }

      return jsonResponse({
        success: true,
        action: "order_cancelled",
        phone: fromPhone,
        orderId: targetOrderId,
      });
    }

    return jsonResponse({
      success: true,
      message: "WhatsApp message processed without state change",
    });
  } catch (err: any) {
    console.error("[handle-wa-webhook] error:", err);
    return errorResponse(err.message || "Failed to process WhatsApp webhook", 500);
  }
});
