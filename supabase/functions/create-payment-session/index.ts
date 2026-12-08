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
      abandoned_cart_id,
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

      if (!keyId || !keySecret) {
        return errorResponse("Razorpay credentials are not configured for refunds.", 500);
      }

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
      if (!refundRes.ok) {
        return errorResponse(refundData.error?.description || "Razorpay refund failed.", 400);
      }
      return jsonResponse({ success: true, refundId: refundData.id });
    }

    // 3. Process Provider Order Creation
    if (provider === "razorpay") {
      const keyId = rzpSettings?.key_id || Deno.env.get("RAZORPAY_KEY_ID") || "";
      const keySecret =
        rzpSettings?.key_secret ||
        rzpSettings?.key_secret_ref ||
        Deno.env.get("RAZORPAY_KEY_SECRET") ||
        "";

      if (!keyId || !keySecret) {
        return errorResponse("Razorpay credentials are not configured on the server.", 500);
      }

      // Resolve authoritative amount server-side for persisted orders or abandoned carts
      let authoritativeAmount = Number(amount);
      let resolvedOrderNumber = order_number || "";
      const isDepositSession = typeof order_id === "string" && order_id.startsWith("dep_");

      if (abandoned_cart_id) {
        const { data: cartRow, error: cartLookupError } = await supabase
          .from("abandoned_carts")
          .select("id, total, currency, reserved_order_number")
          .eq("id", abandoned_cart_id)
          .maybeSingle();

        if (!cartLookupError && cartRow && Number(cartRow.total) > 0) {
          authoritativeAmount = Number(cartRow.total);
        }

        if (cartRow?.reserved_order_number) {
          resolvedOrderNumber = cartRow.reserved_order_number;
        } else {
          try {
            const { data: reservedNum } = await supabase.rpc(
              "reserve_abandoned_cart_order_number",
              { p_abandoned_cart_id: abandoned_cart_id }
            );
            if (typeof reservedNum === "string" && reservedNum.trim()) {
              resolvedOrderNumber = reservedNum.trim();
            }
          } catch (reserveErr) {
            console.warn("Order number reservation notice:", reserveErr);
          }
        }
      } else if (order_id && !isDepositSession) {
        const { data: orderRow, error: orderLookupError } = await supabase
          .from("orders")
          .select("id, total, currency, order_number")
          .eq("id", order_id)
          .maybeSingle();

        if (!orderLookupError && orderRow && Number(orderRow.total) > 0) {
          authoritativeAmount = Number(orderRow.total);
        }
        if (orderRow?.order_number) {
          resolvedOrderNumber = orderRow.order_number;
        }
      }

      if (!Number.isFinite(authoritativeAmount) || authoritativeAmount <= 0) {
        return errorResponse("Invalid payment amount.", 400);
      }

      // Razorpay enforces a 40-char limit on receipt
      const rzpReceipt = (resolvedOrderNumber || `rcpt_${Date.now()}`).slice(0, 40);

      // Call Razorpay Orders API
      const rzpResponse = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Basic ${btoa(`${keyId}:${keySecret}`)}`,
        },
        body: JSON.stringify({
          amount: Math.round(authoritativeAmount * 100), // Amount in paise
          currency: currency || "INR",
          receipt: rzpReceipt,
          notes: {
            order_id: order_id || "",
            abandoned_cart_id: abandoned_cart_id || "",
            order_number: resolvedOrderNumber || "",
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

      if (abandoned_cart_id && rzpData.id) {
        await supabase
          .from("abandoned_carts")
          .update({
            provider_order_id: rzpData.id,
            status: "payment_initiated",
            updated_at: new Date().toISOString(),
          })
          .eq("id", abandoned_cart_id)
          .neq("status", "recovered");
      }

      return jsonResponse({
        success: true,
        sessionId: order_id || abandoned_cart_id,
        abandonedCartId: abandoned_cart_id || null,
        orderNumber: resolvedOrderNumber || null,
        providerOrderId: rzpData.id,
        amount: authoritativeAmount,
        currency: currency || "INR",
        keyId,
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
