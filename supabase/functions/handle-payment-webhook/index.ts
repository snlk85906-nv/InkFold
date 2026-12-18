// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { verifyRazorpaySignature, verifyStripeSignature } from "../_shared/verifyWebhook.ts";
import { getIntegrationSecretsMap, requireAdminOrService } from "../_shared/secrets.ts";
import { extractRequestMeta } from "../_shared/crypto.ts";

async function verifyRazorpayPaymentDetails(params: {
  keyId: string;
  keySecret: string;
  paymentId: string;
  expectedProviderOrderId: string;
  expectedAmountPaise: number;
  expectedCurrency: string;
}): Promise<{ ok: boolean; error?: string; payment?: any }> {
  const { keyId, keySecret, paymentId, expectedProviderOrderId, expectedAmountPaise, expectedCurrency } = params;
  if (!keyId || !keySecret) {
    return { ok: false, error: "Razorpay API credentials are not configured for payment amount verification." };
  }

  const rzpRes = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, {
    method: "GET",
    headers: {
      Authorization: `Basic ${btoa(`${keyId}:${keySecret}`)}`,
    },
  });

  const payment = await rzpRes.json().catch(() => null);
  if (!rzpRes.ok || !payment?.id) {
    return { ok: false, error: "Unable to verify payment status with Razorpay." };
  }

  if (payment.order_id !== expectedProviderOrderId) {
    return { ok: false, error: "Payment order mismatch detected." };
  }

  if (!["captured", "authorized"].includes(String(payment.status || "").toLowerCase())) {
    return { ok: false, error: `Payment status is '${payment.status}', expected captured/authorized.` };
  }

  if (String(payment.currency || "").toUpperCase() !== expectedCurrency.toUpperCase()) {
    return { ok: false, error: "Payment currency mismatch." };
  }

  if (Number(payment.amount) !== expectedAmountPaise) {
    return {
      ok: false,
      error: `Payment amount mismatch: paid ${Number(payment.amount) / 100}, expected ${expectedAmountPaise / 100}.`,
    };
  }

  return { ok: true, payment };
}

function parseCartMeta(notes: any): Record<string, any> | null {
  if (!notes || typeof notes !== "string") return null;
  try {
    const parsed = JSON.parse(notes);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

serve(async (req: Request) => {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    const rawBody = await req.text();
    let body: any = {};
    try {
      body = JSON.parse(rawBody);
    } catch {
      return errorResponse("Invalid JSON payload.", 400);
    }

    const rzpSignature = req.headers.get("x-razorpay-signature");
    const stripeSignature = req.headers.get("stripe-signature");

    // 1. Load secrets from vault / env (with legacy store_settings fallback)
    const secrets = await getIntegrationSecretsMap({
      razorpay_key_secret: "RAZORPAY_KEY_SECRET",
      razorpay_webhook_secret: "RAZORPAY_WEBHOOK_SECRET",
      stripe_webhook_secret: "STRIPE_WEBHOOK_SECRET",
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
    const rzpKeyId = String(rzpSettings?.key_id || Deno.env.get("RAZORPAY_KEY_ID") || "").trim();
    const rzpKeySecret = String(
      secrets.razorpay_key_secret ||
        rzpSettings?.key_secret ||
        rzpSettings?.key_secret_ref ||
        ""
    ).trim();

    // 2. Client payment verification call (event: 'payment.verify')
    if (body.event === "payment.verify" && body.payload) {
      const { clientIp } = extractRequestMeta(req);
      const { data: rl } = await supabase.rpc("consume_rate_limit", {
        p_scope: "payment_verify",
        p_subject: clientIp || "unknown",
        p_limit: 30,
        p_window_seconds: 600,
      });
      if (rl && rl.allowed === false) {
        return errorResponse("Too many verification attempts. Please wait a few minutes.", 429);
      }

      const { orderId, abandonedCartId, paymentId, signature, providerOrderId } = body.payload;

      if ((!orderId && !abandonedCartId) || !paymentId || !signature || !providerOrderId) {
        return errorResponse(
          "Missing required payment verification parameters (orderId/abandonedCartId, paymentId, signature, providerOrderId).",
          400
        );
      }

      if (!rzpKeySecret) {
        return errorResponse("Payment gateway credentials are not configured.", 500);
      }

      // 2a. Verify Razorpay cryptographic signature
      const isValidSig = await verifyRazorpaySignature(
        `${providerOrderId}|${paymentId}`,
        String(signature),
        rzpKeySecret
      );
      if (!isValidSig) {
        return errorResponse("Payment verification failed: Invalid cryptographic signature.", 401);
      }

      // 2b. Prevent payment replay across different orders
      const { data: existingPaidOrder } = await supabase
        .from("orders")
        .select("id, order_number")
        .eq("payment_id", String(paymentId))
        .in("payment_status", ["paid", "partial"])
        .maybeSingle();

      // 2c. Abandoned Cart Promotion Path (covers both Online & Partial Deposit COD)
      if (abandonedCartId) {
        const { data: cartRow, error: cartErr } = await supabase
          .from("abandoned_carts")
          .select("*")
          .eq("id", abandonedCartId)
          .maybeSingle();

        if (cartErr || !cartRow) {
          return errorResponse("Checkout session not found.", 404);
        }

        if (cartRow.recovered_order_id) {
          const { data: recOrder } = await supabase
            .from("orders")
            .select("id, order_number")
            .eq("id", cartRow.recovered_order_id)
            .maybeSingle();
          if (recOrder) {
            return jsonResponse({
              success: true,
              verified: true,
              orderId: recOrder.id,
              orderNumber: recOrder.order_number,
              message: "Payment already verified and order confirmed.",
            });
          }
        }

        if (existingPaidOrder && existingPaidOrder.id !== cartRow.recovered_order_id) {
          return errorResponse("This payment reference has already been applied to another order.", 409);
        }

        // Strict binding: providerOrderId must match the order created for THIS cart!
        if (!cartRow.provider_order_id || cartRow.provider_order_id !== providerOrderId) {
          return errorResponse("Payment session does not match this checkout order.", 403);
        }

        const cartMeta = parseCartMeta(cartRow.notes);
        const isPartialDeposit = cartMeta?.checkout_mode === "partial_deposit";
        const expectedAmountRupees = isPartialDeposit
          ? Number(cartMeta.deposit_amount)
          : Number(cartRow.total);
        const expectedAmountPaise = Math.round(expectedAmountRupees * 100);
        const expectedCurrency = String(cartRow.currency || "INR");

        if (!Number.isFinite(expectedAmountPaise) || expectedAmountPaise <= 0) {
          return errorResponse("Invalid order total on checkout session.", 400);
        }

        // Verify live payment status, order binding & exact amount against Razorpay API
        const rzpCheck = await verifyRazorpayPaymentDetails({
          keyId: rzpKeyId,
          keySecret: rzpKeySecret,
          paymentId: String(paymentId),
          expectedProviderOrderId: String(providerOrderId),
          expectedAmountPaise,
          expectedCurrency,
        });

        if (!rzpCheck.ok) {
          return errorResponse(rzpCheck.error || "Payment verification failed.", 402);
        }

        const { data: promoData, error: promoErr } = await supabase.rpc(
          "promote_abandoned_cart_to_order",
          {
            p_abandoned_cart_id: abandonedCartId,
            p_payment_id: String(paymentId),
            p_provider_order_id: String(providerOrderId),
          }
        );

        if (promoErr || !promoData?.success) {
          return errorResponse(promoData?.error || "Failed to finalize order after payment verification.", 500);
        }

        if (!promoData.already_recovered && promoData.order_id) {
          // Redeem coupon atomically if used
          if (cartRow.coupon_code && cartRow.coupon_code !== "PREPAID50") {
            await supabase.rpc("redeem_coupon_for_order", {
              p_coupon_code: cartRow.coupon_code,
              p_order_id: promoData.order_id,
              p_user_id: cartRow.user_id || null,
              p_phone: cartRow.phone || null,
              p_email: cartRow.email || null,
              p_discount_amount: Number(cartRow.discount_amount) || 0,
            });
          }

          // If partial deposit COD, update payment_status to 'partial' and link RTO verification
          if (isPartialDeposit) {
            const totalOrder = Number(cartMeta.total_order_amount ?? cartRow.total);
            const depPaid = Number(cartMeta.deposit_amount ?? 99);
            const balanceDue = Math.max(0, totalOrder - depPaid);

            await supabase
              .from("orders")
              .update({
                payment_status: "partial",
                payment_method: "cod",
                risk_score: Number(cartMeta.risk_score) || 0,
                risk_tier: cartMeta.risk_tier || "medium",
                notes: `Partial deposit of ₹${depPaid} paid via Razorpay (${paymentId}). Balance ₹${balanceDue} due on delivery.`,
                updated_at: new Date().toISOString(),
              })
              .eq("id", promoData.order_id);

            if (cartMeta.verification_id) {
              await supabase
                .from("rto_verifications")
                .update({ order_id: promoData.order_id })
                .eq("id", cartMeta.verification_id)
                .is("order_id", null);
            }
          }

          try {
            await supabase.functions.invoke("send-order-email", {
              body: { template_type: "order_confirmation", order_id: promoData.order_id },
            });
          } catch (emailErr) {
            console.warn("Order email trigger notice:", emailErr);
          }
        }

        return jsonResponse({
          success: true,
          verified: true,
          orderId: promoData.order_id,
          orderNumber: promoData.order_number,
          message: "Payment verified successfully and order confirmed.",
        });
      }

      // 2d. Existing Order Path (rejects arbitrary dep_* fake IDs)
      if (!orderId || typeof orderId !== "string" || orderId.startsWith("dep_")) {
        return errorResponse("Invalid checkout order reference.", 400);
      }

      const { data: orderRow, error: orderFetchErr } = await supabase
        .from("orders")
        .select("id, order_number, total, currency, payment_status, payment_id")
        .eq("id", orderId)
        .maybeSingle();

      if (orderFetchErr || !orderRow) {
        return errorResponse("Order not found.", 404);
      }

      if (orderRow.payment_status === "paid" && orderRow.payment_id === String(paymentId)) {
        return jsonResponse({
          success: true,
          verified: true,
          orderId: orderRow.id,
          orderNumber: orderRow.order_number,
          message: "Order payment already verified.",
        });
      }

      if (existingPaidOrder && existingPaidOrder.id !== orderRow.id) {
        return errorResponse("This payment reference has already been used for another order.", 409);
      }

      const expectedPaise = Math.round(Number(orderRow.total) * 100);
      const rzpCheck = await verifyRazorpayPaymentDetails({
        keyId: rzpKeyId,
        keySecret: rzpKeySecret,
        paymentId: String(paymentId),
        expectedProviderOrderId: String(providerOrderId),
        expectedAmountPaise: expectedPaise,
        expectedCurrency: String(orderRow.currency || "INR"),
      });

      if (!rzpCheck.ok) {
        return errorResponse(rzpCheck.error || "Payment verification failed.", 402);
      }

      // Ensure Razorpay payment notes bind to this order if present
      const noteOrderId = rzpCheck.payment?.notes?.order_id;
      if (noteOrderId && noteOrderId !== orderRow.id) {
        return errorResponse("Payment belongs to a different order.", 403);
      }

      const { error: updateErr } = await supabase
        .from("orders")
        .update({
          payment_status: "paid",
          status: "confirmed",
          payment_id: String(paymentId),
          updated_at: new Date().toISOString(),
        })
        .eq("id", orderId);

      if (updateErr) {
        return errorResponse("Failed to update order status.", 500);
      }

      return jsonResponse({
        success: true,
        verified: true,
        orderId: orderRow.id,
        orderNumber: orderRow.order_number,
        message: "Payment verified successfully and order confirmed.",
      });
    }

    // 3. Server-to-Server Webhook from Razorpay
    if (rzpSignature) {
      const webhookSecret = String(
        secrets.razorpay_webhook_secret ||
          rzpSettings?.webhook_secret ||
          rzpSettings?.webhook_secret_ref ||
          paymentConfig?.razorpay?.webhook_secret ||
          paymentConfig?.razorpay?.webhook_secret_ref ||
          ""
      ).trim();

      if (!webhookSecret) {
        return errorResponse("Razorpay webhook secret is not configured.", 500);
      }

      const isLegit = await verifyRazorpaySignature(rawBody, rzpSignature, webhookSecret);
      if (!isLegit) {
        return errorResponse("Invalid Razorpay signature", 401);
      }

      const event = body.event;
      const paymentEntity = body.payload?.payment?.entity;
      const orderId = paymentEntity?.notes?.order_id;
      const abandonedCartId = paymentEntity?.notes?.abandoned_cart_id;
      const providerOrderId = paymentEntity?.order_id;
      const paymentId = paymentEntity?.id;
      const isDepositSession = typeof orderId === "string" && orderId.startsWith("dep_");

      if ((event === "payment.captured" || event === "order.paid") && abandonedCartId && !isDepositSession) {
        const { data: cartRow } = await supabase
          .from("abandoned_carts")
          .select("*")
          .eq("id", abandonedCartId)
          .maybeSingle();

        if (cartRow && (!cartRow.provider_order_id || cartRow.provider_order_id === providerOrderId)) {
          const cartMeta = parseCartMeta(cartRow.notes);
          const isPartialDeposit = cartMeta?.checkout_mode === "partial_deposit";
          const expectedPaise = Math.round(
            (isPartialDeposit ? Number(cartMeta.deposit_amount) : Number(cartRow.total)) * 100
          );

          if (
            Number(paymentEntity?.amount) === expectedPaise &&
            String(paymentEntity?.currency || "INR").toUpperCase() === String(cartRow.currency || "INR").toUpperCase()
          ) {
            const { data: promoData, error: promoErr } = await supabase.rpc(
              "promote_abandoned_cart_to_order",
              {
                p_abandoned_cart_id: abandonedCartId,
                p_payment_id: paymentId,
                p_provider_order_id: providerOrderId || null,
              }
            );

            if (!promoErr && promoData?.success && !promoData.already_recovered && promoData.order_id) {
              if (cartRow.coupon_code && cartRow.coupon_code !== "PREPAID50") {
                await supabase.rpc("redeem_coupon_for_order", {
                  p_coupon_code: cartRow.coupon_code,
                  p_order_id: promoData.order_id,
                  p_user_id: cartRow.user_id || null,
                  p_phone: cartRow.phone || null,
                  p_email: cartRow.email || null,
                  p_discount_amount: Number(cartRow.discount_amount) || 0,
                });
              }

              if (isPartialDeposit) {
                const totalOrder = Number(cartMeta.total_order_amount ?? cartRow.total);
                const depPaid = Number(cartMeta.deposit_amount ?? 99);
                await supabase
                  .from("orders")
                  .update({
                    payment_status: "partial",
                    payment_method: "cod",
                    notes: `Partial deposit of ₹${depPaid} paid via Razorpay (${paymentId}). Balance ₹${Math.max(0, totalOrder - depPaid)} due on delivery.`,
                    updated_at: new Date().toISOString(),
                  })
                  .eq("id", promoData.order_id);
              }

              try {
                await supabase.functions.invoke("send-order-email", {
                  body: { template_type: "order_confirmation", order_id: promoData.order_id },
                });
              } catch {
                // Non-blocking
              }
            }
          }
        }
      } else if ((event === "payment.captured" || event === "order.paid") && orderId && !isDepositSession) {
        const { data: existingOrder } = await supabase
          .from("orders")
          .select("id, payment_status, total, currency")
          .eq("id", orderId)
          .maybeSingle();

        if (
          existingOrder &&
          Number(paymentEntity?.amount) === Math.round(Number(existingOrder.total) * 100) &&
          String(paymentEntity?.currency || "INR").toUpperCase() === String(existingOrder.currency || "INR").toUpperCase()
        ) {
          const alreadyPaid = existingOrder.payment_status === "paid";

          await supabase
            .from("orders")
            .update({
              payment_status: "paid",
              status: "confirmed",
              payment_id: paymentId,
              updated_at: new Date().toISOString(),
            })
            .eq("id", orderId);

          if (!alreadyPaid) {
            try {
              await supabase.functions.invoke("send-order-email", {
                body: { template_type: "order_confirmation", order_id: orderId },
              });
            } catch {
              // Non-blocking
            }
          }
        }
      }

      return jsonResponse({ received: true, event });
    }

    // 4. Server-to-Server Webhook from Stripe (FAIL-CLOSED)
    if (stripeSignature) {
      const webhookSecret = String(
        secrets.stripe_webhook_secret || paymentConfig?.stripe?.webhook_secret || ""
      ).trim();

      if (!webhookSecret) {
        return errorResponse("Stripe webhook secret is not configured.", 500);
      }

      const isLegit = await verifyStripeSignature(rawBody, stripeSignature, webhookSecret);
      if (!isLegit) {
        return errorResponse("Invalid Stripe signature", 401);
      }

      const eventType = body.type;
      const session = body.data?.object;
      const orderId = session?.client_reference_id || session?.metadata?.order_id;
      const paymentId = session?.payment_intent || session?.id;

      if (eventType === "checkout.session.completed" && orderId) {
        const { data: existingOrder } = await supabase
          .from("orders")
          .select("id, total, currency, payment_status")
          .eq("id", orderId)
          .maybeSingle();

        if (
          existingOrder &&
          existingOrder.payment_status !== "paid" &&
          session?.payment_status === "paid" &&
          Number(session?.amount_total) === Math.round(Number(existingOrder.total) * 100) &&
          String(session?.currency || "").toUpperCase() === String(existingOrder.currency || "INR").toUpperCase()
        ) {
          await supabase
            .from("orders")
            .update({
              payment_status: "paid",
              status: "confirmed",
              payment_id: paymentId,
              updated_at: new Date().toISOString(),
            })
            .eq("id", orderId);

          try {
            await supabase.functions.invoke("send-order-email", {
              body: { template_type: "order_confirmation", order_id: orderId },
            });
          } catch {
            // Non-blocking
          }
        }
      }

      return jsonResponse({ received: true, event: eventType });
    }

    return errorResponse("Missing valid webhook signature or verification event.", 400);
  } catch (error: any) {
    console.error("Payment webhook error:", error);
    return errorResponse(error.message || "Webhook processing error", 400);
  }
});
