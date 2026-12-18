// @ts-nocheck
import { supabase } from "./supabaseClient.ts";

export interface CheckoutItemInput {
  productId?: string | null;
  product_id?: string | null;
  variantId?: string | null;
  variant_id?: string | null;
  bundleId?: string | null;
  bundle_id?: string | null;
  quantity: number;
}

export interface AuthoritativeItem {
  product_id: string;
  variant_id: string | null;
  bundle_id: string | null;
  product_name: string;
  variant_name: string | null;
  sku: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
  image_url: string | null;
  category_id: string | null;
}

export interface AuthoritativeOrderPricing {
  items: AuthoritativeItem[];
  subtotal: number;
  couponCode: string | null;
  couponDiscount: number;
  prepaidDiscount: number;
  discountAmount: number;
  shippingAmount: number;
  taxAmount: number;
  total: number;
  depositAmount: number;
  requiresDeposit: boolean;
  requiresOtp: boolean;
  codAllowed: boolean;
  codBlockReason: string | null;
  riskScore: number;
  riskTier: "low" | "medium" | "high" | "critical";
}

function round2(n: number): number {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

export async function computeAuthoritativePricing(params: {
  rawItems: CheckoutItemInput[];
  paymentMethod: "cod" | "razorpay" | "stripe" | "cashfree";
  couponCode?: string | null;
  applyPrepaidDiscount?: boolean;
  cleanPhone?: string;
  pinCode?: string;
}): Promise<{ ok: true; data: AuthoritativeOrderPricing } | { ok: false; error: string; status: number }> {
  const { rawItems, paymentMethod, couponCode, applyPrepaidDiscount, cleanPhone = "", pinCode = "" } = params;

  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return { ok: false, error: "Your cart is empty.", status: 400 };
  }
  if (rawItems.length > 50) {
    return { ok: false, error: "Too many distinct line items in checkout.", status: 400 };
  }

  // Load settings in parallel
  const { data: settingsRows } = await supabase
    .from("store_settings")
    .select("key, value")
    .in("key", ["checkout_config", "shipping_config", "cro_config", "rto_config"]);

  const settingsMap: Record<string, any> = {};
  for (const row of settingsRows || []) {
    let val = row.value;
    if (typeof val === "string") {
      try {
        val = JSON.parse(val);
      } catch {
        // ignore
      }
    }
    settingsMap[row.key] = val || {};
  }

  const checkoutCfg = settingsMap.checkout_config || {};
  const shippingCfg = settingsMap.shipping_config || {};
  const croCfg = settingsMap.cro_config || {};
  const rtoCfg = settingsMap.rto_config || {};

  const authoritativeItems: AuthoritativeItem[] = [];
  let subtotal = 0;

  for (const raw of rawItems) {
    const prodId = String(raw.productId || raw.product_id || "").trim();
    const varId = raw.variantId || raw.variant_id ? String(raw.variantId || raw.variant_id).trim() : null;
    const bundleId = raw.bundleId || raw.bundle_id ? String(raw.bundleId || raw.bundle_id).trim() : null;
    const qty = Number(raw.quantity);

    if (!prodId || !/^[0-9a-fA-F-]{36}$/.test(prodId)) {
      return { ok: false, error: "Invalid product identifier in cart.", status: 400 };
    }
    if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
      return { ok: false, error: "Item quantity must be a whole number between 1 and 50.", status: 400 };
    }

    const { data: prod, error: prodErr } = await supabase
      .from("products")
      .select("id, name, base_price, sku, stock_quantity, is_active, category_id")
      .eq("id", prodId)
      .maybeSingle();

    if (prodErr || !prod || !prod.is_active) {
      return { ok: false, error: "One or more products in your cart are no longer available.", status: 400 };
    }

    let unitPrice = Number(prod.base_price);
    let variantName: string | null = null;
    let sku: string | null = prod.sku || null;
    let availableStock = Number(prod.stock_quantity ?? 0);

    if (varId) {
      if (!/^[0-9a-fA-F-]{36}$/.test(varId)) {
        return { ok: false, error: "Invalid product variant identifier.", status: 400 };
      }
      const { data: variant, error: varErr } = await supabase
        .from("product_variants")
        .select("id, name, price, sku, stock_quantity, is_active, product_id")
        .eq("id", varId)
        .eq("product_id", prodId)
        .maybeSingle();

      if (varErr || !variant || !variant.is_active) {
        return { ok: false, error: `Selected variant for "${prod.name}" is unavailable.`, status: 400 };
      }
      unitPrice = Number(variant.price);
      variantName = variant.name;
      sku = variant.sku || sku;
      if (typeof variant.stock_quantity === "number") {
        availableStock = variant.stock_quantity;
      }
    }

    if (bundleId) {
      if (!/^[0-9a-fA-F-]{36}$/.test(bundleId)) {
        return { ok: false, error: "Invalid bundle identifier.", status: 400 };
      }
      const { data: bundle, error: bErr } = await supabase
        .from("bundle_configs")
        .select("id, name, price, quantity, is_active, product_id")
        .eq("id", bundleId)
        .eq("product_id", prodId)
        .maybeSingle();

      if (bErr || !bundle || !bundle.is_active) {
        return { ok: false, error: `Selected bundle for "${prod.name}" is unavailable.`, status: 400 };
      }
      const bundleQty = Math.max(1, Number(bundle.quantity) || 1);
      unitPrice = round2(Number(bundle.price) / bundleQty);
      variantName = variantName || bundle.name;
    }

    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      return { ok: false, error: `Invalid catalog pricing for "${prod.name}".`, status: 400 };
    }

    if (availableStock > 0 && qty > availableStock) {
      return {
        ok: false,
        error: `Only ${availableStock} unit(s) of "${prod.name}" are currently in stock.`,
        status: 400,
      };
    }

    // Fetch primary image URL safely from DB
    const { data: imgRow } = await supabase
      .from("product_images")
      .select("url")
      .eq("product_id", prodId)
      .order("is_primary", { ascending: false })
      .order("sort_order", { ascending: true })
      .limit(1)
      .maybeSingle();

    const lineTotal = round2(unitPrice * qty);
    subtotal = round2(subtotal + lineTotal);

    authoritativeItems.push({
      product_id: prodId,
      variant_id: varId,
      bundle_id: bundleId,
      product_name: prod.name,
      variant_name: variantName,
      sku,
      quantity: qty,
      unit_price: unitPrice,
      total_price: lineTotal,
      image_url: imgRow?.url || null,
      category_id: prod.category_id || null,
    });
  }

  // Shipping (matches CartContext.tsx)
  const freeShippingThreshold = Number(
    shippingCfg?.free_shipping_threshold ?? croCfg?.free_shipping_threshold ?? 499
  );
  const standardShippingFee = Number(shippingCfg?.standard_shipping_rate ?? 99);
  const shippingAmount = subtotal >= freeShippingThreshold || subtotal === 0 ? 0 : Math.max(0, standardShippingFee);

  // Coupon validation
  let resolvedCouponCode: string | null = null;
  let couponDiscount = 0;
  const trimmedCode = String(couponCode || "").trim().toUpperCase();
  if (trimmedCode && trimmedCode !== "PREPAID50") {
    const { data: cRes, error: cErr } = await supabase.rpc("validate_coupon_code", {
      p_code: trimmedCode,
      p_items: authoritativeItems.map((i) => ({
        productId: i.product_id,
        variantId: i.variant_id,
        bundleId: i.bundle_id,
        quantity: i.quantity,
      })),
    });
    if (cErr || !cRes?.valid) {
      return {
        ok: false,
        error: cRes?.message || "Invalid or expired coupon code.",
        status: 400,
      };
    }
    resolvedCouponCode = cRes.code;
    couponDiscount = Math.max(0, Math.min(subtotal, Number(cRes.discount_amount) || 0));
  }

  // Prepaid discount (NEVER allowed for COD)
  let prepaidDiscount = 0;
  const isCod = paymentMethod === "cod";
  if (!isCod) {
    const onlineDiscountEnabled = Boolean(checkoutCfg?.online_discount_enabled);
    const rtoPrepaidEnabled = Boolean(rtoCfg?.prepaid_incentive?.enabled);
    if (onlineDiscountEnabled) {
      prepaidDiscount = Math.max(0, Number(checkoutCfg.online_discount_amount ?? 49));
    } else if (applyPrepaidDiscount && rtoPrepaidEnabled) {
      prepaidDiscount = Math.max(0, Number(rtoCfg.prepaid_incentive.discount_value ?? 50));
    }
    prepaidDiscount = Math.min(prepaidDiscount, Math.max(0, subtotal - couponDiscount + shippingAmount));
    if (prepaidDiscount > 0 && !resolvedCouponCode) {
      resolvedCouponCode = "PREPAID50";
    }
  }

  const discountAmount = round2(couponDiscount + prepaidDiscount);
  const taxAmount = 0; // Tax-inclusive pricing
  const total = Math.max(0, round2(subtotal - discountAmount + shippingAmount + taxAmount));

  // Enforce min / max order amount
  const minOrderAmount = Number(checkoutCfg?.min_order_amount ?? 0);
  const maxOrderAmount = Number(checkoutCfg?.max_order_amount ?? 100000);
  if (minOrderAmount > 0 && total < minOrderAmount) {
    return { ok: false, error: `Minimum order amount is ₹${minOrderAmount}.`, status: 400 };
  }
  if (maxOrderAmount > 0 && total > maxOrderAmount) {
    return { ok: false, error: `Maximum allowed order amount is ₹${maxOrderAmount}.`, status: 400 };
  }

  // Server-side RTO & COD validation
  let codAllowed = true;
  let codBlockReason: string | null = null;
  let requiresOtp = Boolean(checkoutCfg?.security?.require_otp_for_cod ?? true);
  let requiresDeposit = false;
  let depositAmount = 0;
  let riskScore = 0;
  let riskTier: "low" | "medium" | "high" | "critical" = "low";

  if (isCod) {
    const globalCodEnabled =
      checkoutCfg?.cod_enabled !== false && rtoCfg?.global_cod_enabled !== false;
    if (!globalCodEnabled) {
      return { ok: false, error: "Cash on Delivery is currently disabled.", status: 400 };
    }

    const maxCodLimit = Number(checkoutCfg?.security?.max_cod_order_limit ?? 10000);
    if (total > maxCodLimit) {
      return {
        ok: false,
        error: `Cash on Delivery is unavailable for orders above ₹${maxCodLimit}.`,
        status: 400,
      };
    }

    const codMinCart = Number(rtoCfg?.cod_min_cart_value ?? 0);
    const codMaxCart = Number(rtoCfg?.cod_max_cart_value ?? 100000);
    if (codMinCart > 0 && total < codMinCart) {
      return { ok: false, error: `COD requires a minimum order value of ₹${codMinCart}.`, status: 400 };
    }
    if (codMaxCart > 0 && total > codMaxCart) {
      return { ok: false, error: `COD is limited to orders up to ₹${codMaxCart}.`, status: 400 };
    }

    const prodIds = authoritativeItems.map((i) => i.product_id);
    const { data: prodRtoRows } = await supabase
      .from("product_rto_settings")
      .select("*")
      .in("product_id", prodIds);

    const defaultDeposit = Number(rtoCfg?.partial_deposit?.default_amount ?? 99);
    for (const item of authoritativeItems) {
      const setting = (prodRtoRows || []).find((s: any) => s.product_id === item.product_id);
      if (setting) {
        if (setting.cod_enabled === false) {
          return {
            ok: false,
            error: setting.prepaid_only_message || `"${item.product_name}" requires online payment.`,
            status: 400,
          };
        }
        if (setting.max_cod_quantity && item.quantity > setting.max_cod_quantity) {
          return {
            ok: false,
            error: `Maximum COD quantity for "${item.product_name}" is ${setting.max_cod_quantity}.`,
            status: 400,
          };
        }
        if (setting.require_partial_deposit) {
          requiresDeposit = true;
          const perUnit = Number(setting.partial_deposit_amount) || defaultDeposit;
          depositAmount += perUnit * item.quantity;
        }
        if (setting.require_otp) {
          requiresOtp = true;
        }
      }
    }

    if (pinCode) {
      const { data: pinData } = await supabase
        .from("pincode_rto_data")
        .select("*")
        .eq("pincode", pinCode)
        .maybeSingle();

      if (pinData) {
        if (!pinData.is_cod_enabled || !pinData.is_serviceable || pinData.risk_level === "blocked") {
          return {
            ok: false,
            error: `Cash on Delivery is unavailable for PIN code ${pinCode}.`,
            status: 400,
          };
        }
        if (Number(pinData.rto_percentage) > 35) {
          riskScore += 15;
          requiresDeposit = true;
          depositAmount = Math.max(depositAmount, defaultDeposit);
        } else if (Number(pinData.rto_percentage) > 30) {
          riskScore += 15;
        } else if (Number(pinData.rto_percentage) >= 15) {
          riskScore += 8;
        }
      }
    }

    if (cleanPhone) {
      const { data: riskProfile } = await supabase
        .from("rto_risk_profiles")
        .select("*")
        .eq("phone", cleanPhone)
        .maybeSingle();

      if (riskProfile) {
        const custPct = Number(riskProfile.rto_percentage) || 0;
        riskScore += Math.min(30, Math.round((custPct / 100) * 30));
        if (custPct > 35) {
          requiresDeposit = true;
          depositAmount = Math.max(depositAmount, defaultDeposit);
        }
        if (riskProfile.phone_age_days < 7) riskScore += 10;
        else if (riskProfile.phone_age_days < 30) riskScore += 5;
        if (riskProfile.is_burner_phone) riskScore += 15;
      } else {
        riskScore += 10;
      }
    }

    if (total > 2500) riskScore += 7;
    if (authoritativeItems.some((i) => i.quantity >= 3)) riskScore += 5;

    riskScore = Math.min(100, Math.max(0, riskScore));
    const lowMax = Number(rtoCfg?.risk_score_thresholds?.low_max ?? 25);
    const medMax = Number(rtoCfg?.risk_score_thresholds?.medium_max ?? 50);
    const highMax = Number(rtoCfg?.risk_score_thresholds?.high_max ?? 70);
    const critMax = Number(rtoCfg?.risk_score_thresholds?.critical_max ?? 85);

    if (riskScore <= lowMax) riskTier = "low";
    else if (riskScore <= medMax) {
      riskTier = "medium";
      requiresOtp = true;
    } else if (riskScore <= highMax) {
      riskTier = "high";
      requiresOtp = true;
      requiresDeposit = true;
      depositAmount = Math.max(depositAmount, defaultDeposit);
    } else if (riskScore <= critMax) {
      riskTier = "critical";
      requiresDeposit = true;
      depositAmount = Math.max(depositAmount, defaultDeposit);
    } else {
      codAllowed = false;
      codBlockReason = "Cash on Delivery is unavailable for this order due to elevated delivery risk.";
      return { ok: false, error: codBlockReason, status: 400 };
    }

    if (riskScore > 35) {
      requiresDeposit = true;
      depositAmount = Math.max(depositAmount, defaultDeposit);
    }
    if (requiresDeposit) {
      depositAmount = Math.max(1, Math.min(total, depositAmount || defaultDeposit));
    }
  }

  return {
    ok: true,
    data: {
      items: authoritativeItems,
      subtotal,
      couponCode: resolvedCouponCode,
      couponDiscount,
      prepaidDiscount,
      discountAmount,
      shippingAmount,
      taxAmount,
      total,
      depositAmount: requiresDeposit ? depositAmount : 0,
      requiresDeposit,
      requiresOtp,
      codAllowed,
      codBlockReason,
      riskScore,
      riskTier,
    },
  };
}
