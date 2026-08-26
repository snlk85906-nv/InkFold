// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-webhook-token",
};

serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const supabaseServiceKey =
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("SUPABASE_ANON_KEY") || "";

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const body = await req.json();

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
    } catch {
      // Ignore settings fetch failure
    }

    const expectedToken =
      shiprocketConfig?.webhook_token || Deno.env.get("SHIPROCKET_WEBHOOK_TOKEN") || "";

    if (expectedToken && incomingToken && incomingToken !== expectedToken) {
      return new Response("Unauthorized webhook token", { status: 401, headers: corsHeaders });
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
        } catch {
          // Non-blocking email trigger
        }
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        received: true,
        mappedStatus,
        awb,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (error: any) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || "Webhook handling error",
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 400,
      }
    );
  }
});
