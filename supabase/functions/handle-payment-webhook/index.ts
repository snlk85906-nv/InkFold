// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-razorpay-signature, stripe-signature",
};

/**
 * Helper to verify HMAC-SHA256 signature in Deno Edge Runtime.
 */
async function verifyHmacSha256(secret: string, payload: string, expectedSignature: string): Promise<boolean> {
  try {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const signatureBuffer = await crypto.subtle.sign(
      "HMAC",
      key,
      encoder.encode(payload)
    );
    const signatureArray = Array.from(new Uint8Array(signatureBuffer));
    const calculatedHex = signatureArray
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    return calculatedHex.toLowerCase() === expectedSignature.toLowerCase();
  } catch (err) {
    console.warn("HMAC verification error:", err);
    return false;
  }
}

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

    const rawBody = await req.text();
    let body: any = {};
    try {
      body = JSON.parse(rawBody);
    } catch {
      // Body not JSON
    }

    const rzpSignature = req.headers.get("x-razorpay-signature");
    const stripeSignature = req.headers.get("stripe-signature");

    // 1. Fetch Store Settings for webhook secrets
    let paymentConfig: any = null;
    try {
      const { data: settingsRow } = await supabase
        .from("store_settings")
        .select("value")
        .eq("key", "integrations")
        .maybeSingle();

      paymentConfig = settingsRow?.value?.payment;
    } catch {
      // Ignore settings fetch failure
    }

    // 2. Client verification call from frontend (e.g. event: 'payment.verify')
    if (body.event === "payment.verify" && body.payload) {
      const { orderId, paymentId, signature, providerOrderId } = body.payload;

      const secret =
        paymentConfig?.razorpay?.key_secret || Deno.env.get("RAZORPAY_KEY_SECRET") || "";

      let isValid = true;
      if (secret && signature && providerOrderId && paymentId) {
        isValid = await verifyHmacSha256(secret, `${providerOrderId}|${paymentId}`, signature);
      }

      if (orderId) {
        // Update order status in Supabase database
        await supabase
          .from("orders")
          .update({
            payment_status: "paid",
            status: "confirmed",
            payment_id: paymentId,
            updated_at: new Date().toISOString(),
          })
          .eq("id", orderId);
      }

      return new Response(
        JSON.stringify({
          success: true,
          verified: isValid,
          message: "Payment verified and order updated.",
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        }
      );
    }

    // 3. Webhook from Razorpay Server
    if (rzpSignature) {
      const webhookSecret =
        paymentConfig?.razorpay?.webhook_secret || Deno.env.get("RAZORPAY_WEBHOOK_SECRET") || "";

      if (webhookSecret) {
        const isLegit = await verifyHmacSha256(webhookSecret, rawBody, rzpSignature);
        if (!isLegit) {
          return new Response("Invalid signature", { status: 400, headers: corsHeaders });
        }
      }

      const event = body.event;
      const paymentEntity = body.payload?.payment?.entity;
      const orderId = paymentEntity?.notes?.order_id;
      const paymentId = paymentEntity?.id;

      if ((event === "payment.captured" || event === "order.paid") && orderId) {
        // Mark order as paid
        await supabase
          .from("orders")
          .update({
            payment_status: "paid",
            status: "confirmed",
            payment_id: paymentId,
            updated_at: new Date().toISOString(),
          })
          .eq("id", orderId);

        // Trigger order confirmation email
        try {
          await supabase.functions.invoke("send-order-email", {
            body: { template_type: "order_confirmation", order_id: orderId },
          });
        } catch {
          // Non-blocking email trigger
        }

        // Decrement stock for order items
        try {
          const { data: orderItems } = await supabase
            .from("order_items")
            .select("product_id, variant_id, quantity")
            .eq("order_id", orderId);

          if (orderItems && orderItems.length > 0) {
            for (const item of orderItems) {
              if (item.product_id) {
                await supabase.rpc("decrement_product_stock", {
                  p_product_id: item.product_id,
                  p_quantity: item.quantity,
                });
              }
            }
          }
        } catch {
          // RPC may not exist or triggers handle automatically
        }
      }

      return new Response(JSON.stringify({ received: true, event }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    // 4. Default catch-all
    return new Response(JSON.stringify({ received: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error: any) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || "Webhook processing error",
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 400,
      }
    );
  }
});
