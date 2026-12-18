// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { verifyShiprocketToken } from "../_shared/verifyWebhook.ts";
import { getIntegrationSecretsMap } from "../_shared/secrets.ts";

/**
 * Handle Non-Delivery Report (NDR) Webhook Edge Function
 * PRD v2.0 Section 18.8 & Prompt 33.5
 * Ingests carrier failed delivery attempts (Shiprocket / Delhivery / Bluedart)
 * and orchestrates automated customer re-engagement or returns.
 */

serve(async (req: Request) => {
  const corsRes = handleCors(req);
  if (corsRes) return corsRes;

  if (req.method !== "POST") {
    return errorResponse("Method not allowed. Use POST.", 405);
  }

  try {
    const body = await req.json().catch(() => ({}));
    console.log("[handle-ndr-webhook] Received NDR payload:", JSON.stringify(body));

    const incomingToken =
      req.headers.get("x-webhook-token") ||
      req.headers.get("x-api-key") ||
      "";

    // 1. Verify Logistics Webhook Authentication (from integration_secrets / env)
    const secretsMap = await getIntegrationSecretsMap({
      shiprocket_webhook_token: "SHIPROCKET_WEBHOOK_TOKEN",
    });

    let shiprocketConfig: any = null;
    let rtoConfig: any = null;
    try {
      const { data: settingsRows } = await supabase
        .from("store_settings")
        .select("key, value")
        .in("key", ["integrations", "rto_config"]);

      settingsRows?.forEach((row: any) => {
        if (row.key === "integrations") shiprocketConfig = row.value?.logistics?.shiprocket;
        if (row.key === "rto_config") rtoConfig = row.value;
      });
    } catch (err) {
      console.warn("Store settings lookup warning:", err);
    }

    const expectedToken =
      secretsMap.shiprocket_webhook_token ||
      shiprocketConfig?.webhook_token ||
      Deno.env.get("SHIPROCKET_WEBHOOK_TOKEN") ||
      "";

    if (!expectedToken) {
      console.error("NDR webhook token is not configured.");
      return errorResponse("Logistics webhook configuration missing.", 500);
    }

    if (!incomingToken || !verifyShiprocketToken(incomingToken, expectedToken)) {
      console.error("NDR webhook token verification failed.");
      return errorResponse("Unauthorized webhook token", 401);
    }

    // 2. Parse NDR event data
    const awb = body.awb || body.awb_code || body.tracking_number || body.waybill || "";
    const carrier = (body.courier_name || body.carrier || "Shiprocket").toLowerCase();
    const ndrReason =
      body.ndr_reason ||
      body.reason ||
      body.failure_reason ||
      body.activity ||
      "Customer not available at delivery address";
    const ndrCode = body.ndr_code || body.reason_code || "NDR_01";
    const attemptNumber = parseInt(body.attempt || body.attempt_count || body.delivery_attempts || "1", 10);

    // 3. Locate Order by AWB / Order ID
    let orderId = body.order_id || body.channel_order_id;
    let orderData: any = null;

    if (orderId) {
      const { data } = await supabase
        .from("orders")
        .select("*, shipping_address")
        .eq("id", orderId)
        .maybeSingle();
      orderData = data;
    }

    if (!orderData && awb) {
      const { data } = await supabase
        .from("orders")
        .select("*, shipping_address")
        .eq("tracking_number", awb)
        .maybeSingle();
      orderData = data;
      if (orderData) orderId = orderData.id;
    }

    if (!orderId) {
      console.warn("[handle-ndr-webhook] Could not match order for AWB:", awb);
      orderId = "00000000-0000-0000-0000-000000000000";
    }

    const customerPhone = orderData?.phone || orderData?.shipping_address?.phone || body.customer_phone || "";
    const customerName = orderData?.shipping_address?.full_name || body.customer_name || "Customer";
    const orderNumber = orderData?.order_number || (orderId ? `CP-${orderId.slice(0, 8)}` : "CP-ORDER");

    // 4. Determine Action from rto_config.ndr_automation
    const ndrAutomation = rtoConfig?.ndr_automation || {
      enabled: true,
      first_attempt_action: "wa_reschedule",
      second_attempt_action: "sms_and_admin_alert",
      third_attempt_action: "auto_rto",
    };

    let actionTaken = "logged";

    if (attemptNumber === 1) {
      actionTaken = ndrAutomation.first_attempt_action || "wa_reschedule";
      // Trigger automated NDR outreach edge function
      try {
        const outreachUrl = `${Deno.env.get("SUPABASE_URL")}/functions/v1/ndr-auto-outreach`;
        await fetch(outreachUrl, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            orderId,
            awb,
            attemptNumber: 1,
            customerPhone,
            customerName,
            orderNumber,
          }),
        });
      } catch (outreachErr) {
        console.error("Auto outreach trigger failed:", outreachErr);
      }
    } else if (attemptNumber === 2) {
      actionTaken = ndrAutomation.second_attempt_action || "sms_and_admin_alert";
      if (orderId && orderId !== "00000000-0000-0000-0000-000000000000") {
        await supabase
          .from("orders")
          .update({
            notes: `⚠️ 2nd Delivery Attempt Failed: ${ndrReason}. Requires customer agent outreach.`,
            updated_at: new Date().toISOString(),
          })
          .eq("id", orderId);
      }
    } else if (attemptNumber >= 3) {
      actionTaken = ndrAutomation.third_attempt_action || "auto_rto";
      if (orderId && orderId !== "00000000-0000-0000-0000-000000000000") {
        await supabase
          .from("orders")
          .update({
            status: "rto",
            notes: `🔴 Auto-RTO Initiated after 3 failed delivery attempts (${ndrReason})`,
            updated_at: new Date().toISOString(),
          })
          .eq("id", orderId);
      }
    }

    // 5. Insert record into `ndr_events`
    const { data: ndrRecord, error: ndrErr } = await supabase
      .from("ndr_events")
      .insert({
        order_id: orderId,
        awb,
        carrier,
        attempt_number: attemptNumber,
        ndr_reason: ndrReason,
        ndr_code: ndrCode,
        action_taken: actionTaken,
      })
      .select("id")
      .single();

    if (ndrErr) {
      console.warn("Could not insert ndr_events row:", ndrErr);
    }

    return jsonResponse({
      success: true,
      ndrEventId: ndrRecord?.id,
      awb,
      attemptNumber,
      actionTaken,
      orderId,
      message: `NDR event for attempt #${attemptNumber} processed with action '${actionTaken}'.`,
    });
  } catch (err: any) {
    console.error("[handle-ndr-webhook] error:", err);
    return errorResponse(err.message || "Failed to process carrier NDR webhook", 500);
  }
});
