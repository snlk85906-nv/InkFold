// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { verifyShiprocketToken } from "../_shared/verifyWebhook.ts";

serve(async (req: Request) => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    const body = await req.json().catch(() => ({}));

    const incomingToken =
      req.headers.get("x-webhook-token") ||
      new URL(req.url).searchParams.get("token") ||
      "";

    // 1. Fetch Store Settings for verification token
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
      shiprocketConfig?.webhook_token || Deno.env.get("SHIPROCKET_WEBHOOK_TOKEN") || "";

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

    if (rawStatus.includes("DELIVERED")) {
      mappedStatus = "delivered";
    } else if (
      rawStatus.includes("OUT FOR DELIVERY") ||
      rawStatus.includes("IN TRANSIT") ||
      rawStatus.includes("SHIPPED") ||
      rawStatus.includes("PICKED UP")
    ) {
      mappedStatus = "shipped";
    } else if (rawStatus.includes("CANCEL") || rawStatus.includes("RTO")) {
      mappedStatus = "cancelled";
    }

    // 3. Update order in Supabase & trigger email notifications
    if (mappedStatus) {
      let matchingOrder: any = null;
      if (awb) {
        const { data: updatedRows } = await supabase
          .from("orders")
          .update({
            status: mappedStatus,
            updated_at: new Date().toISOString(),
          })
          .eq("tracking_number", awb)
          .select()
          .maybeSingle();

        matchingOrder = updatedRows;
      } else if (orderId) {
        const { data: updatedRows } = await supabase
          .from("orders")
          .update({
            status: mappedStatus,
            updated_at: new Date().toISOString(),
          })
          .eq("order_number", String(orderId))
          .select()
          .maybeSingle();

        matchingOrder = updatedRows;
      }

      // Trigger automatic milestone transactional emails
      if (matchingOrder) {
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
