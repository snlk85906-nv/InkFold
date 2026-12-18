// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { getIntegrationSecretsMap, requireAdminOrService } from "../_shared/secrets.ts";
import { extractRequestMeta } from "../_shared/crypto.ts";

serve(async (req: Request) => {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  if (req.method !== "POST") {
    return errorResponse("Method not allowed. Use POST.", 405);
  }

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

    // 1. Fetch secrets from secure vault / env (with legacy store_settings fallback)
    const secrets = await getIntegrationSecretsMap({
      razorpay_key_secret: "RAZORPAY_KEY_SECRET",
      stripe_secret_key: "STRIPE_SECRET_KEY",
    });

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

    const rzpSettings = razorpayDirect || paymentConfig?.razorpay || {};
    const keyId = String(rzpSettings?.key_id || Deno.env.get("RAZORPAY_KEY_ID") || "").trim();
    const keySecret = String(
      secrets.razorpay_key_secret ||
        rzpSettings?.key_secret ||
        rzpSettings?.key_secret_ref ||
        ""
    ).trim();

    // 2. Admin-Only Razorpay Refund Action
    if (action === "refund" && paymentId) {
      const authCheck = await requireAdminOrService(req);
      if (!authCheck.ok) {
        return errorResponse(authCheck.error || "Forbidden: Admin privileges required for refunds.", authCheck.status || 403);
      }

      if (!keyId || !keySecret) {
        return errorResponse("Razorpay credentials are not configured for refunds.", 500);
      }

      const refundAmount = Number(amount);
      if (!Number.isFinite(refundAmount) || refundAmount <= 0) {
        return errorResponse("Valid positive refund amount is required.", 400);
      }

      const refundRes = await fetch(
        `https://api.razorpay.com/v1/payments/${encodeURIComponent(String(paymentId))}/refund`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Basic ${btoa(`${keyId}:${keySecret}`)}`,
          },
          body: JSON.stringify({
            amount: Math.round(refundAmount * 100),
          }),
        }
      );
      const refundData = await refundRes.json();
      if (!refundRes.ok) {
        return errorResponse(refundData.error?.description || "Razorpay refund failed.", 400);
      }
      return jsonResponse({ success: true, refundId: refundData.id });
    }

    // 3. Rate-limit payment session creation
    const { clientIp } = extractRequestMeta(req);
    const { data: rl } = await supabase.rpc("consume_rate_limit", {
      p_scope: "create_payment_session",
      p_subject: clientIp || "unknown",
      p_limit: 25,
      p_window_seconds: 600,
    });
    if (rl && rl.allowed === false) {
      return errorResponse("Too many payment session requests. Please try again shortly.", 429);
    }

    // 4. Authoritative amount resolution — NEVER trust arbitrary client `amount`
    let authoritativeAmount = 0;
    let resolvedOrderNumber = order_number || "";
    let resolvedCurrency = String(currency || "INR");

    if (abandoned_cart_id) {
      const { data: cartRow, error: cartLookupError } = await supabase
        .from("abandoned_carts")
        .select("id, total, currency, reserved_order_number, notes, status")
        .eq("id", abandoned_cart_id)
        .maybeSingle();

      if (cartLookupError || !cartRow) {
        return errorResponse("Checkout session not found.", 404);
      }
      if (cartRow.status === "recovered") {
        return errorResponse("This checkout session has already been completed.", 409);
      }

      let partialDepositAmount = 0;
      if (typeof cartRow.notes === "string") {
        try {
          const parsedNotes = JSON.parse(cartRow.notes);
          if (parsedNotes?.checkout_mode === "partial_deposit") {
            partialDepositAmount = Number(parsedNotes.deposit_amount) || 0;
          }
        } catch {
          // ignore non-JSON notes
        }
      }

      authoritativeAmount = partialDepositAmount > 0 ? partialDepositAmount : Number(cartRow.total);
      resolvedCurrency = cartRow.currency || resolvedCurrency;

      if (cartRow.reserved_order_number) {
        resolvedOrderNumber = cartRow.reserved_order_number;
      } else {
        const { data: reservedNum } = await supabase.rpc("reserve_abandoned_cart_order_number", {
          p_abandoned_cart_id: abandoned_cart_id,
        });
        if (typeof reservedNum === "string" && reservedNum.trim()) {
          resolvedOrderNumber = reservedNum.trim();
        }
      }
    } else if (order_id) {
      if (typeof order_id === "string" && order_id.startsWith("dep_")) {
        return errorResponse("Use create-checkout-order for advance deposit sessions.", 400);
      }

      const { data: orderRow, error: orderLookupError } = await supabase
        .from("orders")
        .select("id, total, currency, order_number, payment_status")
        .eq("id", order_id)
        .maybeSingle();

      if (orderLookupError || !orderRow) {
        return errorResponse("Order not found.", 404);
      }
      if (orderRow.payment_status === "paid") {
        return errorResponse("Order is already paid.", 409);
      }

      authoritativeAmount = Number(orderRow.total);
      resolvedCurrency = orderRow.currency || resolvedCurrency;
      resolvedOrderNumber = orderRow.order_number || resolvedOrderNumber;
    } else {
      return errorResponse("order_id or abandoned_cart_id is required.", 400);
    }

    if (!Number.isFinite(authoritativeAmount) || authoritativeAmount <= 0) {
      return errorResponse("Invalid authoritative payment amount.", 400);
    }

    if (provider === "razorpay") {
      if (!keyId || !keySecret) {
        return errorResponse("Razorpay credentials are not configured on the server.", 500);
      }

      const rzpReceipt = (resolvedOrderNumber || `rcpt_${Date.now()}`).slice(0, 40);
      const rzpResponse = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Basic ${btoa(`${keyId}:${keySecret}`)}`,
        },
        body: JSON.stringify({
          amount: Math.round(authoritativeAmount * 100),
          currency: resolvedCurrency,
          receipt: rzpReceipt,
          notes: {
            order_id: order_id || "",
            abandoned_cart_id: abandoned_cart_id || "",
            order_number: resolvedOrderNumber || "",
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
        currency: resolvedCurrency,
        keyId,
      });
    }

    if (provider === "stripe") {
      return errorResponse("Stripe checkout session creation requires a configured server-side Stripe secret.", 501);
    }

    return jsonResponse({
      success: true,
      sessionId: order_id || abandoned_cart_id,
      providerOrderId: `COD-${resolvedOrderNumber || Date.now()}`,
      amount: authoritativeAmount,
      currency: resolvedCurrency,
    });
  } catch (error: any) {
    console.error("Payment session error:", error);
    return errorResponse(error.message || "Failed to create payment session", 400);
  }
});
