// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { requireAdminOrService } from "../_shared/secrets.ts";

/**
 * Compute Risk Score Edge Function
 * PRD v2.0 Section 18.4 & 18.8
 * Evaluates real-time checkout signals and assigns risk score (0-100) + action mapping
 */

// Mapping of initial 2 digits of Indian mobile numbers or circle heuristics
const PHONE_PREFIX_REGIONS: Record<string, string[]> = {
  "98": ["Delhi", "Maharashtra", "Karnataka", "Tamil Nadu", "West Bengal", "Uttar Pradesh", "Bihar"],
  "99": ["Delhi", "Maharashtra", "Karnataka", "Tamil Nadu", "Gujarat", "Andhra Pradesh"],
  "97": ["Maharashtra", "Tamil Nadu", "Karnataka", "Kerala", "Rajasthan"],
  "96": ["Uttar Pradesh", "Bihar", "Rajasthan", "Madhya Pradesh", "Haryana"],
  "95": ["Uttar Pradesh", "Bihar", "West Bengal", "Odisha", "Assam"],
  "94": ["National BSNL", "All Circles"],
  "93": ["Reliance", "All Circles"],
  "91": ["National", "All Circles"],
};

// Pincode initial digit state mappings in India
const PINCODE_PREFIX_STATES: Record<string, string> = {
  "11": "Delhi",
  "12": "Haryana",
  "13": "Haryana",
  "14": "Punjab",
  "15": "Punjab",
  "16": "Chandigarh",
  "17": "Himachal Pradesh",
  "18": "Jammu and Kashmir",
  "19": "Jammu and Kashmir",
  "20": "Uttar Pradesh",
  "21": "Uttar Pradesh",
  "22": "Uttar Pradesh",
  "23": "Uttar Pradesh",
  "24": "Uttar Pradesh",
  "25": "Uttar Pradesh",
  "26": "Uttar Pradesh",
  "27": "Uttar Pradesh",
  "28": "Uttar Pradesh",
  "30": "Rajasthan",
  "31": "Rajasthan",
  "32": "Rajasthan",
  "33": "Rajasthan",
  "34": "Rajasthan",
  "36": "Gujarat",
  "37": "Gujarat",
  "38": "Gujarat",
  "39": "Gujarat",
  "40": "Maharashtra",
  "41": "Maharashtra",
  "42": "Maharashtra",
  "43": "Maharashtra",
  "44": "Maharashtra",
  "45": "Madhya Pradesh",
  "46": "Madhya Pradesh",
  "47": "Madhya Pradesh",
  "48": "Madhya Pradesh",
  "49": "Chhattisgarh",
  "50": "Telangana",
  "51": "Andhra Pradesh",
  "52": "Andhra Pradesh",
  "53": "Andhra Pradesh",
  "56": "Karnataka",
  "57": "Karnataka",
  "58": "Karnataka",
  "59": "Karnataka",
  "60": "Tamil Nadu",
  "61": "Tamil Nadu",
  "62": "Tamil Nadu",
  "63": "Tamil Nadu",
  "64": "Tamil Nadu",
  "67": "Kerala",
  "68": "Kerala",
  "69": "Kerala",
  "70": "West Bengal",
  "71": "West Bengal",
  "72": "West Bengal",
  "73": "West Bengal",
  "74": "West Bengal",
  "75": "Odisha",
  "76": "Odisha",
  "77": "Odisha",
  "78": "Assam",
  "79": "Northeast",
  "80": "Bihar",
  "81": "Bihar",
  "82": "Jharkhand",
  "83": "Jharkhand",
  "84": "Bihar",
  "85": "Bihar",
};

serve(async (req: Request) => {
  const corsRes = handleCors(req);
  if (corsRes) return corsRes;

  if (req.method !== "POST") {
    return errorResponse("Method not allowed. Use POST.", 405);
  }

  const authCheck = await requireAdminOrService(req);
  if (!authCheck.ok) {
    return errorResponse(authCheck.error || "Forbidden", authCheck.status || 403);
  }

  try {
    const payload = await req.json().catch(() => ({}));
    const {
      phone,
      email,
      pincode,
      cartItems = [],
      cartTotal = 0,
      orderTime = new Date().toISOString(),
      shippingState,
    } = payload;

    if (!phone) {
      return errorResponse("Phone number is required for RTO risk evaluation", 400);
    }

    const cleanPhone = String(phone).replace(/\D/g, "").slice(-10);
    const cleanPincode = String(pincode || "").trim().slice(0, 6);

    // 1. Fetch Global RTO config
    let rtoConfig: any = null;
    try {
      const { data: configRow } = await supabase
        .from("store_settings")
        .select("value")
        .eq("key", "rto_config")
        .maybeSingle();
      rtoConfig = configRow?.value;
    } catch (e) {
      console.warn("Could not fetch rto_config:", e);
    }

    const thresholds = rtoConfig?.risk_score_thresholds || {
      low_max: 30,
      medium_max: 50,
      high_max: 70,
      critical_max: 85,
    };

    let score = 0;
    const signals: string[] = [];

    // a. Check/Fetch Customer Risk Profile from `rto_risk_profiles`
    let riskProfile: any = null;
    try {
      const { data: profileData, error: profileErr } = await supabase
        .from("rto_risk_profiles")
        .select("*")
        .eq("phone", cleanPhone)
        .maybeSingle();

      if (!profileErr && profileData) {
        riskProfile = profileData;
      } else {
        // Create initial guest profile if not existing
        const { data: newProfile } = await supabase
          .from("rto_risk_profiles")
          .insert({
            phone: cleanPhone,
            email: email || null,
            risk_score: 10,
            total_orders: 0,
            successful_deliveries: 0,
            rto_count: 0,
            rto_percentage: 0,
            phone_age_days: 1,
            is_burner_phone: false,
            risk_tier: "low",
          })
          .select("*")
          .maybeSingle();

        riskProfile = newProfile;
      }
    } catch (err) {
      console.warn("Error querying rto_risk_profiles:", err);
    }

    // Customer History Weights (0 - 30 pts)
    if (riskProfile) {
      const rtoPct = Number(riskProfile.rto_percentage) || 0;
      if (rtoPct > 0) {
        const historyPts = Math.min(30, Math.round((rtoPct / 100) * 30));
        score += historyPts;
        signals.push(`Customer Past RTO Rate: ${rtoPct}% (+${historyPts} pts)`);
      }

      // Phone Age (0 - 10 pts)
      const phoneAge = riskProfile.phone_age_days || 0;
      if (phoneAge < 7) {
        score += 10;
        signals.push("New Customer Phone (<7 days, +10 pts)");
      } else if (phoneAge < 30) {
        score += 5;
        signals.push("Recent Customer Phone (<30 days, +5 pts)");
      }

      // Burner Phone Flag (15 pts)
      if (riskProfile.is_burner_phone) {
        score += 15;
        signals.push("Burner/VoIP Number Detected (+15 pts)");
      }
    } else {
      score += 10;
      signals.push("First-Time Guest Customer (+10 pts)");
    }

    // b. Pincode Intelligence (0 - 15 pts)
    if (cleanPincode && cleanPincode.length === 6) {
      try {
        const { data: pinData } = await supabase
          .from("pincode_rto_data")
          .select("*")
          .eq("pincode", cleanPincode)
          .maybeSingle();

        if (pinData) {
          const pinRto = Number(pinData.rto_percentage) || 0;
          if (pinData.risk_level === "blocked" || !pinData.is_cod_enabled) {
            score += 30;
            signals.push(`Pincode ${cleanPincode} is Blocked for COD (+30 pts)`);
          } else if (pinRto > 30) {
            score += 15;
            signals.push(`High RTO Pincode: ${pinRto}% RTO (+15 pts)`);
          } else if (pinRto >= 15) {
            score += 8;
            signals.push(`Moderate RTO Pincode: ${pinRto}% RTO (+8 pts)`);
          }
        }
      } catch (err) {
        console.warn("Pincode query error:", err);
      }
    }

    // c. PIN-State Mismatch (10 pts)
    if (cleanPincode.length >= 2 && shippingState) {
      const pinPrefix = cleanPincode.slice(0, 2);
      const expectedState = PINCODE_PREFIX_STATES[pinPrefix];
      if (expectedState && !shippingState.toLowerCase().includes(expectedState.toLowerCase()) && expectedState !== "National") {
        score += 10;
        signals.push(`PIN-State Mismatch: PIN indicates ${expectedState}, given ${shippingState} (+10 pts)`);
      }
    }

    // d. Cart Value vs Historical Average (0 - 10 pts)
    const numTotal = Number(cartTotal) || 0;
    if (numTotal > 3000) {
      score += 10;
      signals.push(`High Cart Value: ₹${numTotal} (>₹3,000, +10 pts)`);
    } else if (numTotal > 2000) {
      score += 6;
      signals.push(`Moderate-High Cart Value: ₹${numTotal} (+6 pts)`);
    }

    // e. Order Time Risk Window (5 pts)
    const parsedDate = new Date(orderTime);
    const hour = parsedDate.getHours();
    const isNightOrder = hour >= 23 || hour < 5;
    if (isNightOrder) {
      score += 5;
      signals.push(`Late Night Order Window: ${hour}:00 hrs (+5 pts)`);
    }

    // f. Bulk Quantity (5 pts)
    const hasBulk = Array.isArray(cartItems) && cartItems.some((i: any) => (i.quantity || 1) > 3);
    if (hasBulk) {
      score += 5;
      signals.push("Bulk Item Quantity (>3 items per SKU, +5 pts)");
    }

    // Final score clamped 0 - 100
    const finalScore = Math.min(100, Math.max(0, score));

    // Determine Risk Tier & Action
    let tier = "low";
    let action = "auto_approve";

    if (finalScore <= thresholds.low_max) {
      tier = "low";
      action = "auto_approve";
    } else if (finalScore <= thresholds.medium_max) {
      tier = "medium";
      action = "require_otp";
    } else if (finalScore <= thresholds.high_max) {
      tier = "high";
      action = "require_otp";
    } else if (finalScore <= thresholds.critical_max) {
      tier = "critical";
      action = "require_deposit";
    } else {
      tier = "critical";
      action = "block_cod";
    }

    return jsonResponse({
      success: true,
      phone: cleanPhone,
      pincode: cleanPincode,
      score: finalScore,
      tier,
      action,
      signals,
      recommendation:
        action === "auto_approve"
          ? "Proceed with automatic order confirmation."
          : action === "require_otp"
          ? "Trigger automated SMS/WhatsApp OTP verification."
          : action === "require_deposit"
          ? "Request ₹99 partial shipping advance deposit link."
          : "Block COD payment method and require 100% online prepayment.",
    });
  } catch (err: any) {
    console.error("[compute-risk-score] error:", err);
    return errorResponse(err.message || "Failed to compute RTO risk score", 500);
  }
});
