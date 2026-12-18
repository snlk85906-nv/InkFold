// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { getIntegrationSecret } from "../_shared/secrets.ts";
import { constantTimeEqual } from "../_shared/crypto.ts";

/**
 * MSG91 WhatsApp Webhook Handler Edge Function
 * Handles:
 *   1. Delivery receipts (`sent`, `delivered`, `read`, `failed`) -> updates `wa_message_logs` & `wa_campaigns`
 *   2. Inbound `STOP` / `UNSUBSCRIBE` -> sets `profiles.whatsapp_opt_in = false`
 *   3. Inbound order Confirm / Cancel replies -> updates `rto_verifications` & `orders`
 */
serve(async (req: Request) => {
  const corsRes = handleCors(req);
  if (corsRes) return corsRes;

  if (req.method === "GET") {
    return jsonResponse({ ok: true, service: "msg91-whatsapp-webhook" });
  }

  if (req.method !== "POST") {
    return errorResponse("Method not allowed. Use GET or POST.", 405);
  }

  try {
    // Fail-closed shared secret verification via HTTP headers only
    const webhookSecret = await getIntegrationSecret("msg91_webhook_secret", "MSG91_WEBHOOK_SECRET");
    if (!webhookSecret) {
      console.error("[handle-msg91-wa-webhook] msg91_webhook_secret is not configured.");
      return errorResponse("MSG91 webhook secret configuration missing.", 500);
    }

    const headerToken =
      req.headers.get("x-webhook-token") ||
      req.headers.get("x-msg91-secret") ||
      "";
    if (!headerToken || !constantTimeEqual(headerToken, webhookSecret)) {
      return errorResponse("Invalid or missing webhook secret token.", 401);
    }

    const body = await req.json().catch(() => ({}));
    const events = Array.isArray(body) ? body : [body];
    const nowIso = new Date().toISOString();

    for (const evt of events) {
      const rawPhone =
        evt?.customerNumber ||
        evt?.mobile ||
        evt?.to ||
        evt?.from ||
        evt?.recipient ||
        "";
      const clean10 = String(rawPhone).replace(/\D/g, "").slice(-10);
      const e164 = clean10.length === 10 ? `+91${clean10}` : "";

      const requestId =
        evt?.requestId ||
        evt?.request_id ||
        evt?.messageId ||
        evt?.message_id ||
        evt?.uuid ||
        null;

      const rawStatus = String(evt?.status || evt?.event || evt?.eventName || "").toLowerCase();
      const normalizedStatus =
        rawStatus.includes("read")
          ? "read"
          : rawStatus.includes("deliver")
            ? "delivered"
            : rawStatus.includes("fail") || rawStatus.includes("reject") || rawStatus.includes("undeliver")
              ? "failed"
              : rawStatus.includes("sent") || rawStatus.includes("submit")
                ? "sent"
                : null;

      // 1. Update wa_message_logs + campaign stats for delivery statuses
      if (normalizedStatus && (requestId || e164)) {
        let logQuery = supabase
          .from("wa_message_logs")
          .select("id, campaign_id, status")
          .order("created_at", { ascending: false })
          .limit(1);

        if (requestId) {
          logQuery = logQuery.eq("provider_request_id", String(requestId));
        } else {
          logQuery = logQuery.eq("phone", e164);
        }

        const { data: logRow } = await logQuery.maybeSingle();

        if (logRow && logRow.status !== normalizedStatus) {
          await supabase
            .from("wa_message_logs")
            .update({
              status: normalizedStatus,
              error_message:
                normalizedStatus === "failed"
                  ? evt?.reason || evt?.error || evt?.description || "Delivery failed"
                  : null,
              raw_payload: evt,
              updated_at: nowIso,
            })
            .eq("id", logRow.id);

          if (logRow.campaign_id && ["delivered", "read", "failed"].includes(normalizedStatus)) {
            await supabase.rpc("increment_wa_campaign_counter", {
              p_campaign_id: logRow.campaign_id,
              p_field: normalizedStatus,
            });
          }
        }
      }

      // 2. Handle Inbound Customer Messages (Opt-out or Order Confirm/Cancel)
      const inboundText = String(
        evt?.text || evt?.message || evt?.body || evt?.buttonReply?.title || ""
      )
        .trim()
        .toLowerCase();

      if (inboundText && clean10.length === 10) {
        if (["stop", "unsubscribe", "opt out", "optout"].includes(inboundText)) {
          await supabase
            .from("profiles")
            .update({
              whatsapp_opt_in: false,
              whatsapp_opted_out_at: nowIso,
            })
            .eq("phone", e164);
        } else if (inboundText === "start" || inboundText === "subscribe") {
          await supabase
            .from("profiles")
            .update({
              whatsapp_opt_in: true,
              whatsapp_opted_out_at: null,
            })
            .eq("phone", e164);
        } else if (inboundText.includes("confirm") || inboundText === "yes") {
          await supabase
            .from("rto_verifications")
            .update({
              status: "verified",
              verified_at: nowIso,
              response_data: { response: "confirmed", source: "msg91_webhook", receivedAt: nowIso },
            })
            .eq("phone", clean10)
            .eq("status", "sent");
        } else if (inboundText.includes("cancel") || inboundText === "no") {
          await supabase
            .from("rto_verifications")
            .update({
              status: "cancelled_by_customer",
              response_data: {
                response: "cancelled_by_customer",
                source: "msg91_webhook",
                receivedAt: nowIso,
              },
            })
            .eq("phone", clean10)
            .eq("status", "sent");
        }
      }
    }

    return jsonResponse({ success: true, processed: events.length });
  } catch (err: any) {
    console.error("[handle-msg91-wa-webhook] error:", err);
    return errorResponse(err?.message || "Webhook processing failed", 500);
  }
});
