// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { verifyShiprocketToken } from "../_shared/verifyWebhook.ts";
import { getIntegrationSecretsMap } from "../_shared/secrets.ts";

serve(async (req: Request) => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    const body = await req.json().catch(() => ({}));

    const incomingToken =
      req.headers.get("x-webhook-token") ||
      req.headers.get("x-api-key") ||
      "";

    // 1. Fetch Shiprocket verification token from integration_secrets / env
    const secretsMap = await getIntegrationSecretsMap({
      shiprocket_webhook_token: "SHIPROCKET_WEBHOOK_TOKEN",
    });

    let shiprocketConfig: any = null;
    try {
      const { data: settingsRow } = await supabase
        .from("store_settings")
        .select("value")
        .eq("key", "integrations")
        .maybeSingle();

      shiprocketConfig = settingsRow?.value?.logistics?.shiprocket;
    } catch (err) {
      console.warn("Store settings fetch notice:", err);
    }

    const expectedToken =
      secretsMap.shiprocket_webhook_token ||
      shiprocketConfig?.webhook_token ||
      Deno.env.get("SHIPROCKET_WEBHOOK_TOKEN") ||
      "";

    if (!expectedToken) {
      console.error("Shiprocket webhook token is not configured.");
      return errorResponse("Logistics webhook configuration missing.", 500);
    }

    if (!incomingToken || !verifyShiprocketToken(incomingToken, expectedToken)) {
      console.error("Shiprocket webhook token mismatch or missing.");
      return errorResponse("Unauthorized webhook token", 401);
    }

    // 2. Extract shipment tracking payload
    const awb = body.awb || body.awb_code || body.tracking_number;
    const orderId = body.order_id || body.channel_order_id;
    const rawStatus = (body.current_status || body.status || "").toUpperCase();

    let mappedStatus: string | null = null;

    if (rawStatus.includes("DELIVERED") && !rawStatus.includes("UNDELIVERED")) {
      mappedStatus = "delivered";
    } else if (rawStatus.includes("RTO")) {
      mappedStatus = "rto";
    } else if (rawStatus.includes("CANCEL")) {
      mappedStatus = "cancelled";
    } else if (
      rawStatus.includes("OUT FOR DELIVERY") ||
      rawStatus.includes("IN TRANSIT") ||
      rawStatus.includes("SHIPPED") ||
      rawStatus.includes("PICKED UP")
    ) {
      mappedStatus = "shipped";
    }

    const isNdrEvent =
      rawStatus.includes("NDR") ||
      rawStatus.includes("UNDELIVERED") ||
      rawStatus.includes("FAILED DELIVERY") ||
      Boolean(body.ndr_reason || body.ndr_code);

    // 3. Find matching order & update status in Supabase
    let matchingOrder: any = null;
    if (awb) {
      const { data: orderByAwb } = await supabase
        .from("orders")
        .select("*")
        .eq("tracking_number", awb)
        .maybeSingle();
      matchingOrder = orderByAwb;
    }
    if (!matchingOrder && orderId) {
      const { data: orderByNumber } = await supabase
        .from("orders")
        .select("*")
        .eq("order_number", String(orderId))
        .maybeSingle();
      matchingOrder = orderByNumber;
    }

    if (matchingOrder && mappedStatus) {
      const { data: updatedOrder } = await supabase
        .from("orders")
        .update({
          status: mappedStatus,
          updated_at: new Date().toISOString(),
        })
        .eq("id", matchingOrder.id)
        .select()
        .maybeSingle();

      if (updatedOrder) {
        matchingOrder = updatedOrder;
      }
    }

    // 4. Log NDR event if delivery attempt failed / NDR reported
    if (matchingOrder && isNdrEvent) {
      try {
        await supabase.from("ndr_events").insert({
          order_id: matchingOrder.id,
          shipment_id: body.shipment_id ? String(body.shipment_id) : null,
          awb: awb || matchingOrder.tracking_number || null,
          carrier: body.courier_name || body.carrier || matchingOrder.carrier || null,
          attempt_number: Number(body.attempt_number || body.attempts || 1),
          ndr_reason: body.ndr_reason || body.current_status || rawStatus || "Undelivered",
          ndr_code: body.ndr_code || null,
          action_taken: body.action_taken || null,
          customer_response: body.customer_response || null,
          rescheduled_date: body.rescheduled_date || null,
        });
      } catch (ndrErr) {
        console.warn("NDR event insert notice:", ndrErr);
      }
    }

    // 5. Update customer RTO risk profile on terminal delivery outcomes
    if (matchingOrder && (mappedStatus === "delivered" || mappedStatus === "rto") && matchingOrder.phone) {
      try {
        const cleanPhone = String(matchingOrder.phone).replace(/\D/g, "").slice(-10);
        if (cleanPhone.length === 10) {
          const { data: existingProfile } = await supabase
            .from("rto_risk_profiles")
            .select("*")
            .eq("phone", cleanPhone)
            .maybeSingle();

          const prevTotal = existingProfile?.total_orders || 0;
          const prevDelivered = existingProfile?.successful_deliveries || 0;
          const prevRto = existingProfile?.rto_count || 0;

          const nextTotal = prevTotal + 1;
          const nextDelivered = prevDelivered + (mappedStatus === "delivered" ? 1 : 0);
          const nextRto = prevRto + (mappedStatus === "rto" ? 1 : 0);
          const nextRtoPct = nextTotal > 0 ? Number(((nextRto / nextTotal) * 100).toFixed(2)) : 0;
          const nextRiskTier =
            nextRtoPct >= 50 ? "critical" : nextRtoPct >= 30 ? "high" : nextRtoPct >= 15 ? "medium" : "low";

          await supabase.from("rto_risk_profiles").upsert(
            {
              phone: cleanPhone,
              email: existingProfile?.email || matchingOrder.email || null,
              total_orders: nextTotal,
              successful_deliveries: nextDelivered,
              rto_count: nextRto,
              rto_percentage: nextRtoPct,
              last_rto_date: mappedStatus === "rto" ? new Date().toISOString() : existingProfile?.last_rto_date || null,
              risk_tier: nextRiskTier,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "phone" }
          );
        }
      } catch (profileErr) {
        console.warn("RTO risk profile update notice:", profileErr);
      }
    }

    // 6. Trigger automatic milestone transactional emails
    if (matchingOrder && mappedStatus) {
      try {
        if (mappedStatus === "delivered") {
          await supabase.functions.invoke("send-order-email", {
            body: {
              template_type: "delivery_confirmation",
              order_id: matchingOrder.id,
              to: matchingOrder.email,
              data: {
                order_number: matchingOrder.order_number,
                name: matchingOrder.shipping_address?.full_name,
              },
            },
          });
        } else if (mappedStatus === "shipped") {
          await supabase.functions.invoke("send-order-email", {
            body: {
              template_type: "shipping_update",
              order_id: matchingOrder.id,
              to: matchingOrder.email,
              data: {
                awb: matchingOrder.tracking_number || awb,
                courier: matchingOrder.carrier,
                trackingUrl: matchingOrder.tracking_url,
                order_number: matchingOrder.order_number,
              },
            },
          });
        }
      } catch (emailErr) {
        console.warn("Shipping notification email notice:", emailErr);
      }
    }

    return jsonResponse({
      success: true,
      received: true,
      mappedStatus,
      awb,
    });
  } catch (error: any) {
    console.error("Shipping webhook error:", error);
    return errorResponse(error.message || "Webhook handling error", 400);
  }
});
