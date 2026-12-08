// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { verifyRazorpaySignature, verifyStripeSignature } from "../_shared/verifyWebhook.ts";

serve(async (req: Request) => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    const rawBody = await req.text();
    let body: any = {};
    try {
      body = JSON.parse(rawBody);
    } catch {
      // Non-JSON payload
    }

    const rzpSignature = req.headers.get("x-razorpay-signature");
    const stripeSignature = req.headers.get("stripe-signature");

    // 1. Fetch Store Settings for webhook secrets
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

    // 2. Client verification call from frontend (e.g. event: 'payment.verify')
    if (body.event === "payment.verify" && body.payload) {
      const { orderId, abandonedCartId, paymentId, signature, providerOrderId } = body.payload;

      if ((!orderId && !abandonedCartId) || !paymentId || !signature || !providerOrderId) {
        return errorResponse("Missing required payment verification parameters (orderId/abandonedCartId, paymentId, signature, providerOrderId).", 400);
      }

      const secret =
        rzpSettings?.key_secret ||
        rzpSettings?.key_secret_ref ||
        Deno.env.get("RAZORPAY_KEY_SECRET") ||
        "";

      if (!secret) {
        console.error("Razorpay key_secret not configured for payment verification.");
        return errorResponse("Payment gateway credentials are not configured.", 500);
      }

      const isValid = await verifyRazorpaySignature(
        `${providerOrderId}|${paymentId}`,
        signature,
        secret
      );

      if (!isValid) {
        console.error(`Razorpay signature verification failed for order/cart: ${orderId || abandonedCartId}`);
        return errorResponse("Payment verification failed: Invalid cryptographic signature.", 401);
      }

      // Partial COD deposit sessions use a temporary `dep_...` ID before order creation
      const isDepositSession = typeof orderId === "string" && orderId.startsWith("dep_");

      if (abandonedCartId && !isDepositSession) {
        const { data: promoData, error: promoErr } = await supabase.rpc("promote_abandoned_cart_to_order", {
          p_abandoned_cart_id: abandonedCartId,
          p_payment_id: paymentId,
          p_provider_order_id: providerOrderId,
        });

        if (promoErr || !promoData?.success) {
          console.error("Failed to promote abandoned cart to order:", promoErr || promoData);
          return errorResponse(promoData?.error || "Failed to finalize order after payment verification.", 500);
        }

        if (!promoData.already_recovered && promoData.order_id) {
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

      if (orderId && !isDepositSession) {
        // Legacy path: update existing order status in Supabase database only after verified signature
        const { error: updateErr } = await supabase
          .from("orders")
          .update({
            payment_status: "paid",
            status: "confirmed",
            payment_id: paymentId,
            updated_at: new Date().toISOString(),
          })
          .eq("id", orderId);

        if (updateErr) {
          console.error("Failed to update order after payment verification:", updateErr);
          return errorResponse("Failed to update order status.", 500);
        }
      }

      return jsonResponse({
        success: true,
        verified: true,
        orderId: orderId || null,
        message: "Payment verified successfully and order confirmed.",
      });
    }

    // 3. Webhook from Razorpay Server
    if (rzpSignature) {
      const webhookSecret =
        rzpSettings?.webhook_secret ||
        rzpSettings?.webhook_secret_ref ||
        paymentConfig?.razorpay?.webhook_secret ||
        paymentConfig?.razorpay?.webhook_secret_ref ||
        Deno.env.get("RAZORPAY_WEBHOOK_SECRET") ||
        "";

      if (!webhookSecret) {
        console.error("Razorpay webhook secret is not configured.");
        return errorResponse("Webhook secret is not configured.", 500);
      }

      const isLegit = await verifyRazorpaySignature(rawBody, rzpSignature, webhookSecret);
      if (!isLegit) {
        console.error("Razorpay webhook signature verification failed.");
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
        const { data: promoData, error: promoErr } = await supabase.rpc("promote_abandoned_cart_to_order", {
          p_abandoned_cart_id: abandonedCartId,
          p_payment_id: paymentId,
          p_provider_order_id: providerOrderId || null,
        });

        if (!promoErr && promoData?.success && !promoData.already_recovered && promoData.order_id) {
          try {
            await supabase.functions.invoke("send-order-email", {
              body: { template_type: "order_confirmation", order_id: promoData.order_id },
            });
          } catch (emailErr) {
            console.warn("Order email trigger notice:", emailErr);
          }
        }
      } else if ((event === "payment.captured" || event === "order.paid") && orderId && !isDepositSession) {
        const { data: existingOrder } = await supabase
          .from("orders")
          .select("id, payment_status")
          .eq("id", orderId)
          .maybeSingle();

        const alreadyPaid = existingOrder?.payment_status === "paid";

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

        // Idempotency guard: only send email and decrement stock once per order
        if (!alreadyPaid) {
          // Trigger order confirmation email
          try {
            await supabase.functions.invoke("send-order-email", {
              body: { template_type: "order_confirmation", order_id: orderId },
            });
          } catch (emailErr) {
            console.warn("Order email trigger notice:", emailErr);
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
          } catch (rpcErr) {
            console.warn("Stock decrement RPC notice:", rpcErr);
          }
        }
      }

      return jsonResponse({ received: true, event });
    }

    // 4. Webhook from Stripe Server
    if (stripeSignature) {
      const webhookSecret =
        paymentConfig?.stripe?.webhook_secret || Deno.env.get("STRIPE_WEBHOOK_SECRET") || "";

      if (webhookSecret) {
        const isLegit = await verifyStripeSignature(rawBody, stripeSignature, webhookSecret);
        if (!isLegit) {
          console.error("Stripe webhook signature verification failed.");
          return errorResponse("Invalid Stripe signature", 401);
        }
      }

      const eventType = body.type;
      const session = body.data?.object;
      const orderId = session?.client_reference_id || session?.metadata?.order_id;
      const paymentId = session?.payment_intent || session?.id;

      if (eventType === "checkout.session.completed" && orderId) {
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
        } catch (emailErr) {
          console.warn("Order email trigger notice:", emailErr);
        }
      }

      return jsonResponse({ received: true, event: eventType });
    }

    // 5. Default catch-all
    return jsonResponse({ received: true });
  } catch (error: any) {
    console.error("Payment webhook error:", error);
    return errorResponse(error.message || "Webhook processing error", 400);
  }
});
