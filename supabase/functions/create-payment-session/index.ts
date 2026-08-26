// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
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
    const {
      provider = "razorpay",
      order_id,
      order_number,
      amount,
      currency = "INR",
      customer_email,
      customer_phone,
      customer_name,
      action,
      paymentId,
    } = body;

    // 1. Fetch Store Settings for payment credentials
    let paymentConfig: any = null;
    try {
      const { data: settingsRow } = await supabase
        .from("store_settings")
        .select("value")
        .eq("key", "integrations")
        .maybeSingle();

      paymentConfig = settingsRow?.value?.payment;
    } catch {
      // Use env variables fallback
    }

    // 2. Handle Razorpay refund action
    if (action === "refund" && paymentId) {
      const keyId = paymentConfig?.razorpay?.key_id || Deno.env.get("RAZORPAY_KEY_ID") || "";
      const keySecret =
        paymentConfig?.razorpay?.key_secret || Deno.env.get("RAZORPAY_KEY_SECRET") || "";

      if (keyId && keySecret) {
        const refundRes = await fetch(
          `https://api.razorpay.com/v1/payments/${paymentId}/refund`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Basic ${btoa(`${keyId}:${keySecret}`)}`,
            },
            body: JSON.stringify({
              amount: Math.round((amount || 0) * 100),
            }),
          }
        );
        const refundData = await refundRes.json();
        return new Response(
          JSON.stringify({ success: true, refundId: refundData.id }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      return new Response(
        JSON.stringify({ success: true, refundId: `rfnd_mock_${Date.now()}` }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 3. Process Provider Order Creation
    if (provider === "razorpay") {
      const keyId = paymentConfig?.razorpay?.key_id || Deno.env.get("RAZORPAY_KEY_ID") || "";
      const keySecret =
        paymentConfig?.razorpay?.key_secret || Deno.env.get("RAZORPAY_KEY_SECRET") || "";

      if (keyId && keySecret) {
        // Call Razorpay Orders API
        const rzpResponse = await fetch("https://api.razorpay.com/v1/orders", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Basic ${btoa(`${keyId}:${keySecret}`)}`,
          },
          body: JSON.stringify({
            amount: Math.round(Number(amount) * 100), // Amount in paise
            currency: currency || "INR",
            receipt: order_number || `rcpt_${Date.now()}`,
            notes: {
              order_id: order_id || "",
              customer_name: customer_name || "",
              customer_email: customer_email || "",
              customer_phone: customer_phone || "",
            },
          }),
        });

        const rzpData = await rzpResponse.json();

        if (!rzpResponse.ok) {
          throw new Error(rzpData.error?.description || "Razorpay order creation failed");
        }

        return new Response(
          JSON.stringify({
            success: true,
            sessionId: order_id,
            providerOrderId: rzpData.id,
            amount: Number(amount),
            currency: currency || "INR",
            keyId,
          }),
          {
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
            },
            status: 200,
          }
        );
      }

      // Fallback sandbox mock session if live keys not configured
      return new Response(
        JSON.stringify({
          success: true,
          sessionId: order_id,
          providerOrderId: `order_rzp_mock_${Date.now()}`,
          amount: Number(amount),
          currency: currency || "INR",
          keyId: keyId || "rzp_test_placeholder",
        }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
          status: 200,
        }
      );
    }

    if (provider === "stripe") {
      return new Response(
        JSON.stringify({
          success: true,
          sessionId: order_id,
          providerOrderId: `cs_stripe_${Date.now()}`,
          amount: Number(amount),
          currency: currency || "INR",
        }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
          status: 200,
        }
      );
    }

    // Default COD or direct
    return new Response(
      JSON.stringify({
        success: true,
        sessionId: order_id,
        providerOrderId: `COD-${order_number || Date.now()}`,
        amount: Number(amount),
        currency: currency || "INR",
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
        status: 200,
      }
    );
  } catch (error: any) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || "Failed to create payment session",
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
        status: 400,
      }
    );
  }
});
