// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";
import {
  extractRequestMeta,
  normalizeCustomerPhone,
  normalizeIndianPhone,
  verifyVerificationProof,
} from "../_shared/crypto.ts";
import { getIntegrationSecretsMap } from "../_shared/secrets.ts";
import { computeAuthoritativePricing } from "../_shared/pricing.ts";

async function resolveAuthenticatedUserId(req: Request): Promise<string | null> {
  const authHeader = req.headers.get("Authorization") || "";
  if (!authHeader.startsWith("Bearer ")) return null;
  const jwt = authHeader.replace("Bearer ", "").trim();
  const anonKey = (Deno.env.get("SUPABASE_ANON_KEY") || "").trim();
  if (!jwt || (anonKey && jwt === anonKey)) return null;

  const { data, error } = await supabase.auth.getUser(jwt);
  if (error || !data?.user?.id) return null;
  return data.user.id;
}

serve(async (req: Request) => {
  const corsRes = handleCors(req);
  if (corsRes) return corsRes;

  if (req.method !== "POST") {
    return errorResponse("Method not allowed. Use POST.", 405);
  }

  try {
    const { clientIp } = extractRequestMeta(req);
    const { data: rl } = await supabase.rpc("consume_rate_limit", {
      p_scope: "create_checkout_order",
      p_subject: clientIp || "unknown",
      p_limit: 20,
      p_window_seconds: 600,
    });
    if (rl && rl.allowed === false) {
      return errorResponse("Too many checkout attempts. Please wait a few minutes and try again.", 429);
    }

    const body = await req.json().catch(() => ({}));
    const mode = String(body.mode || (body.paymentMethod === "cod" ? "cod" : "online"));
    const paymentMethod = mode === "online" ? "razorpay" : "cod";
    const whatsappOptIn = body.whatsappOptIn !== false;

    const customerPhone = normalizeCustomerPhone(body.phone);
    if (!customerPhone) {
      return errorResponse(
        "Please provide a valid 10-digit Indian mobile number or +E.164 international phone number.",
        400
      );
    }

    if (!customerPhone.isIndian && paymentMethod === "cod") {
      return errorResponse(
        "Cash on Delivery is available for 10-digit Indian mobile numbers only. Please choose online payment.",
        400
      );
    }

    const email = String(body.email || "").trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return errorResponse("Please provide a valid email address.", 400);
    }

    const shipping = body.shippingAddress || {};
    const fullName = String(shipping.full_name || body.fullName || "").trim();
    const addr1 = String(shipping.address_line_1 || "").trim();
    const city = String(shipping.city || "").trim();
    const state = String(shipping.state || "").trim();
    const pinCode = String(shipping.pin_code || "").trim();
    if (fullName.length < 2 || addr1.length < 5 || city.length < 2 || !state || !/^\d{6}$/.test(pinCode)) {
      return errorResponse("Complete shipping address with valid 6-digit PIN code is required.", 400);
    }

    const safeShippingAddress = {
      full_name: fullName,
      phone: customerPhone.storagePhone,
      email,
      address_line_1: addr1,
      address_line_2: shipping.address_line_2 ? String(shipping.address_line_2).trim() : null,
      city,
      state,
      pin_code: pinCode,
      country: "India",
    };

    const userId = await resolveAuthenticatedUserId(req);

    // Check guest_checkout_enabled setting
    const { data: chkRow } = await supabase
      .from("store_settings")
      .select("value")
      .eq("key", "checkout_config")
      .maybeSingle();
    if (chkRow?.value?.guest_checkout_enabled === false && !userId) {
      return errorResponse("Please sign in to complete your order.", 401);
    }

    // Recompute all prices, shipping, coupons & RTO rules authoritatively server-side
    const pricingRes = await computeAuthoritativePricing({
      rawItems: body.items,
      paymentMethod,
      couponCode: body.couponCode || null,
      applyPrepaidDiscount: Boolean(body.applyPrepaidDiscount),
      cleanPhone: customerPhone.cleanDigits,
      pinCode,
    });

    if (!pricingRes.ok) {
      return errorResponse(pricingRes.error, pricingRes.status);
    }
    const pricing = pricingRes.data;

    // Verify phone OTP proof server-side (Indian numbers enforce verified profile or OTP proof)
    let isOwnVerifiedProfilePhone = false;
    if (userId && customerPhone.isIndian) {
      const { data: prof } = await supabase
        .from("profiles")
        .select("phone, phone_verified")
        .eq("id", userId)
        .maybeSingle();
      if (prof?.phone_verified) {
        const profPhone = normalizeIndianPhone(prof.phone);
        if (profPhone && profPhone.cleanDigits === customerPhone.cleanDigits) {
          isOwnVerifiedProfilePhone = true;
        }
      }
    }

    const verificationId = body.verificationId ? String(body.verificationId).trim() : "";
    const verificationProof = body.verificationProof ? String(body.verificationProof).trim() : "";
    let hasValidOtpProof = false;

    if (customerPhone.isIndian && verificationId && verificationProof) {
      const sigOk = await verifyVerificationProof(
        verificationProof,
        verificationId,
        customerPhone.cleanDigits
      );
      if (sigOk) {
        // Confirm verified, unattached record in rto_verifications or otp_challenges
        const { data: rtoVer } = await supabase
          .from("rto_verifications")
          .select("id, phone, status, order_id")
          .eq("id", verificationId)
          .maybeSingle();

        if (rtoVer && rtoVer.status === "verified" && !rtoVer.order_id) {
          const verPhone = normalizeIndianPhone(rtoVer.phone);
          if (verPhone && verPhone.cleanDigits === customerPhone.cleanDigits) {
            hasValidOtpProof = true;
          }
        }

        if (!hasValidOtpProof) {
          const { data: chal } = await supabase
            .from("otp_challenges")
            .select("id, phone, consumed_at, order_id")
            .eq("id", verificationId)
            .maybeSingle();
          if (chal && chal.consumed_at && !chal.order_id) {
            const chalPhone = normalizeIndianPhone(chal.phone);
            if (chalPhone && chalPhone.cleanDigits === customerPhone.cleanDigits) {
              hasValidOtpProof = true;
            }
          }
        }
      }
    }

    // COD always requires fresh OTP verification; prepaid Indian allows verified profile OR OTP proof;
    // international +E.164 prepaid orders proceed directly to online payment gateway verification.
    if (paymentMethod === "cod" && !hasValidOtpProof) {
      return errorResponse("Mobile OTP verification is required for Cash on Delivery orders.", 403);
    }
    if (
      paymentMethod !== "cod" &&
      customerPhone.isIndian &&
      !isOwnVerifiedProfilePhone &&
      !hasValidOtpProof
    ) {
      return errorResponse("Please verify your mobile number via OTP before proceeding to payment.", 403);
    }

    const sessionToken = String(body.sessionToken || "").trim() || `chk_${crypto.randomUUID()}`;

    // Persist WhatsApp updates opt-in preference on authenticated customer profile
    if (userId && typeof body.whatsappOptIn === "boolean") {
      await supabase
        .from("profiles")
        .update({
          whatsapp_opt_in: whatsappOptIn,
          whatsapp_opted_out_at: whatsappOptIn ? null : new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId);
    }

    // Save address book entry ONLY for authenticated caller
    if (body.saveToAddressBook && userId) {
      await supabase.from("addresses").insert({
        user_id: userId,
        label: "Home",
        full_name: safeShippingAddress.full_name,
        phone: safeShippingAddress.phone,
        address_line_1: safeShippingAddress.address_line_1,
        address_line_2: safeShippingAddress.address_line_2,
        city: safeShippingAddress.city,
        state: safeShippingAddress.state,
        pin_code: safeShippingAddress.pin_code,
        country: "India",
        is_default: false,
      });
    }

    // ─── PATH A: Standard COD Order (No Deposit Required) ────────────────────
    if (mode === "cod") {
      if (pricing.requiresDeposit) {
        return errorResponse("Advance shipping deposit is required for Cash on Delivery on this order.", 400);
      }

      const { data: newOrder, error: orderErr } = await supabase
        .from("orders")
        .insert({
          user_id: userId,
          email,
          customer_email: email,
          customer_name: fullName,
          phone: customerPhone.storagePhone,
          whatsapp_opt_in: whatsappOptIn,
          status: "pending",
          payment_status: "pending",
          payment_method: "cod",
          payment_id: null,
          subtotal: pricing.subtotal,
          discount_amount: pricing.discountAmount,
          shipping_amount: pricing.shippingAmount,
          tax_amount: pricing.taxAmount,
          total: pricing.total,
          currency: "INR",
          coupon_code: pricing.couponCode,
          shipping_address: safeShippingAddress,
          billing_address: safeShippingAddress,
          risk_score: pricing.riskScore,
          risk_tier: pricing.riskTier,
          order_source: "checkout",
        })
        .select("id, order_number")
        .single();

      if (orderErr || !newOrder?.id) {
        throw new Error(orderErr?.message || "Failed to create order.");
      }

      const itemsToInsert = pricing.items.map((item) => ({
        order_id: newOrder.id,
        product_id: item.product_id,
        variant_id: item.variant_id,
        product_name: item.product_name,
        variant_name: item.variant_name,
        sku: item.sku,
        quantity: item.quantity,
        unit_price: item.unit_price,
        total_price: item.total_price,
        image_url: item.image_url,
      }));

      const { error: itemsErr } = await supabase.from("order_items").insert(itemsToInsert);
      if (itemsErr) {
        await supabase.from("orders").delete().eq("id", newOrder.id);
        throw new Error("Failed to persist order items.");
      }

      // Redeem coupon atomically if applicable (excluding PREPAID50)
      if (pricing.couponCode && pricing.couponCode !== "PREPAID50") {
        const { data: redeemRes, error: redeemErr } = await supabase.rpc("redeem_coupon_for_order", {
          p_coupon_code: pricing.couponCode,
          p_order_id: newOrder.id,
          p_user_id: userId,
          p_phone: customerPhone.storagePhone,
          p_email: email,
          p_discount_amount: pricing.couponDiscount,
        });
        if (redeemErr || !redeemRes?.success) {
          await supabase.from("orders").delete().eq("id", newOrder.id);
          return errorResponse(redeemRes?.error || "Coupon is no longer available.", 409);
        }
      }

      // Confirm order AFTER order_items exist so stock decrement & GST invoice triggers see items
      await supabase
        .from("orders")
        .update({ status: "confirmed", updated_at: new Date().toISOString() })
        .eq("id", newOrder.id);

      // Link OTP verification to order
      if (verificationId && verificationProof) {
        await supabase.rpc("attach_rto_verification_order", {
          p_verification_id: verificationId,
          p_order_id: newOrder.id,
          p_verification_token: verificationProof,
        });
      }

      await supabase.rpc("mark_abandoned_cart_recovered", {
        p_session_token: sessionToken,
        p_order_id: newOrder.id,
      });

      // Trigger transactional email internally
      try {
        await supabase.functions.invoke("send-order-email", {
          body: { template_type: "order_confirmation", order_id: newOrder.id },
        });
      } catch {
        // Non-blocking
      }

      return jsonResponse({
        success: true,
        mode: "cod",
        orderId: newOrder.id,
        orderNumber: newOrder.order_number,
        summary: {
          subtotal: pricing.subtotal,
          discount: pricing.discountAmount,
          shipping: pricing.shippingAmount,
          tax: pricing.taxAmount,
          total: pricing.total,
        },
        items: pricing.items,
      });
    }

    // ─── PATH B: Online Payment OR COD Partial Deposit ───────────────────────
    const isPartialDeposit = mode === "partial_deposit";
    if (isPartialDeposit && !pricing.requiresDeposit) {
      return errorResponse("Partial deposit is not required for this order.", 400);
    }

    const chargeAmount = isPartialDeposit ? pricing.depositAmount : pricing.total;
    if (!Number.isFinite(chargeAmount) || chargeAmount <= 0) {
      return errorResponse("Invalid payable amount.", 400);
    }

    const cartNotes = isPartialDeposit
      ? JSON.stringify({
          checkout_mode: "partial_deposit",
          deposit_amount: pricing.depositAmount,
          total_order_amount: pricing.total,
          verification_id: verificationId || null,
          risk_score: pricing.riskScore,
          risk_tier: pricing.riskTier,
        })
      : null;

    const checkoutUrl = body.checkoutUrl ? String(body.checkoutUrl).trim() : null;

    const { data: cartId, error: cartErr } = await supabase.rpc("upsert_abandoned_cart", {
      p_session_token: sessionToken,
      p_user_id: userId,
      p_email: email,
      p_phone: customerPhone.storagePhone,
      p_customer_name: fullName,
      p_phone_verified: customerPhone.isIndian ? (isOwnVerifiedProfilePhone || hasValidOtpProof) : false,
      p_payment_method: isPartialDeposit ? "cod" : "razorpay",
      p_status: "payment_initiated",
      p_items: pricing.items,
      p_subtotal: pricing.subtotal,
      p_discount_amount: pricing.discountAmount,
      p_shipping_amount: pricing.shippingAmount,
      p_tax_amount: pricing.taxAmount,
      p_total: pricing.total,
      p_currency: "INR",
      p_coupon_code: pricing.couponCode,
      p_shipping_address: safeShippingAddress,
      p_billing_address: safeShippingAddress,
      p_notes: cartNotes,
      p_whatsapp_opt_in: whatsappOptIn,
      p_checkout_url: checkoutUrl,
    });

    if (cartErr || !cartId) {
      throw new Error(cartErr?.message || "Failed to initialize checkout session.");
    }

    // Reserve order number
    let reservedOrderNumber = "";
    const { data: reservedNum } = await supabase.rpc("reserve_abandoned_cart_order_number", {
      p_abandoned_cart_id: cartId,
    });
    if (typeof reservedNum === "string" && reservedNum.trim()) {
      reservedOrderNumber = reservedNum.trim();
    }

    // Fetch Razorpay credentials from integration_secrets / env
    const secrets = await getIntegrationSecretsMap({
      razorpay_key_secret: "RAZORPAY_KEY_SECRET",
    });
    const { data: intRow } = await supabase
      .from("store_settings")
      .select("value")
      .eq("key", "integrations")
      .maybeSingle();

    const rzpCfg = intRow?.value?.razorpay || intRow?.value?.payment?.razorpay || {};
    const keyId = String(rzpCfg?.key_id || Deno.env.get("RAZORPAY_KEY_ID") || "").trim();
    const keySecret = String(
      secrets.razorpay_key_secret ||
        rzpCfg?.key_secret ||
        rzpCfg?.key_secret_ref ||
        ""
    ).trim();

    if (!keyId || !keySecret) {
      return errorResponse("Razorpay credentials are not configured on the server.", 500);
    }

    const rzpReceipt = (reservedOrderNumber || `rcpt_${Date.now()}`).slice(0, 40);
    const rzpResponse = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${btoa(`${keyId}:${keySecret}`)}`,
      },
      body: JSON.stringify({
        amount: Math.round(chargeAmount * 100),
        currency: "INR",
        receipt: rzpReceipt,
        notes: {
          abandoned_cart_id: cartId,
          order_number: reservedOrderNumber,
          checkout_mode: isPartialDeposit ? "partial_deposit" : "online",
          expected_amount_paise: String(Math.round(chargeAmount * 100)),
        },
      }),
    });

    const rzpData = await rzpResponse.json();
    if (!rzpResponse.ok || !rzpData?.id) {
      throw new Error(rzpData?.error?.description || "Failed to create Razorpay order.");
    }

    await supabase
      .from("abandoned_carts")
      .update({
        provider_order_id: rzpData.id,
        status: "payment_initiated",
        updated_at: new Date().toISOString(),
      })
      .eq("id", cartId)
      .neq("status", "recovered");

    return jsonResponse({
      success: true,
      mode: isPartialDeposit ? "partial_deposit" : "online",
      abandonedCartId: cartId,
      sessionId: cartId,
      orderNumber: reservedOrderNumber,
      providerOrderId: rzpData.id,
      amount: chargeAmount,
      totalOrderAmount: pricing.total,
      depositAmount: isPartialDeposit ? pricing.depositAmount : 0,
      currency: "INR",
      keyId,
      summary: {
        subtotal: pricing.subtotal,
        discount: pricing.discountAmount,
        shipping: pricing.shippingAmount,
        tax: pricing.taxAmount,
        total: pricing.total,
      },
      items: pricing.items,
    });
  } catch (err: any) {
    console.error("[create-checkout-order] error:", err);
    return errorResponse(err?.message || "Failed to process checkout order.", 400);
  }
});
