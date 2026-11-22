// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";

serve(async (req: Request) => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    const body = await req.json().catch(() => ({}));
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
    let razorpayDirect: any = null;
    try {
      const { data: settingsRow } = await supabase
        .from("store_settings")
        .select("value")
        .eq("key", "integrations")
        .maybeSingle();

      paymentConfig = settingsRow?.value?.payment;
      razorpayDirect = settingsRow?.value?.razorpay;
    } catch (err) {
      console.warn("Store settings fetch notice:", err);
    }

    const rzpSettings = razorpayDirect || paymentConfig?.razorpay;

    // 2. Handle Razorpay refund action
    if (action === "refund" && paymentId) {
      const keyId = rzpSettings?.key_id || Deno.env.get("RAZORPAY_KEY_ID") || "";
      const keySecret =
        rzpSettings?.key_secret ||
        rzpSettings?.key_secret_ref ||
        Deno.env.get("RAZORPAY_KEY_SECRET") ||
        "";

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
        return jsonResponse({ success: true, refundId: refundData.id });
      }

      return jsonResponse({
        success: true,
        refundId: `rfnd_mock_${Date.now()}`,
      });
    }

    // 3. Process Provider Order Creation
    if (provider === "razorpay") {
      const keyId = rzpSettings?.key_id || Deno.env.get("RAZORPAY_KEY_ID") || "";
      const keySecret =
        rzpSettings?.key_secret ||
        rzpSettings?.key_secret_ref ||
        Deno.env.get("RAZORPAY_KEY_SECRET") ||
        "";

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

        return jsonResponse({
          success: true,
          sessionId: order_id,
          providerOrderId: rzpData.id,
          amount: Number(amount),
          currency: currency || "INR",
          keyId,
        });
      }

      // Fallback sandbox mock session if live keys not configured
      return jsonResponse({
        success: true,
        sessionId: order_id,
        providerOrderId: `order_rzp_mock_${Date.now()}`,
        amount: Number(amount),
        currency: currency || "INR",
        keyId: keyId || "rzp_test_placeholder",
      });
    }

    if (provider === "stripe") {
      return jsonResponse({
        success: true,
        sessionId: order_id,
        providerOrderId: `cs_stripe_${Date.now()}`,
        amount: Number(amount),
        currency: currency || "INR",
      });
    }

    // Default COD or direct
    return jsonResponse({
      success: true,
      sessionId: order_id,
      providerOrderId: `COD-${order_number || Date.now()}`,
      amount: Number(amount),
      currency: currency || "INR",
    });
  } catch (error: any) {
    console.error("Payment session error:", error);
    return errorResponse(error.message || "Failed to create payment session", 400);
  }
});
