import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/lib/supabase";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import type { CartItem } from "@/types/cart";
import {
  DEFAULT_RTO_CONFIG,
  type RtoConfig,
  type RtoValidationResult,
  type RtoRiskTier,
  type ProductRtoSettings,
  type PincodeRtoData,
  type RtoRiskProfile,
} from "@/types/rto";

interface UseCartRtoValidationProps {
  items: CartItem[];
  cartTotal: number;
  phone?: string;
  pinCode?: string;
  state?: string;
  paymentMethod: string;
}

/**
 * Real-time RTO Validation & Risk Scoring Hook for Checkout
 * PRD Section 18.4 & 18.5
 */
export function useCartRtoValidation({
  items,
  cartTotal,
  phone = "",
  pinCode = "",
  state = "",
  paymentMethod,
}: UseCartRtoValidationProps): RtoValidationResult {
  const { data: remoteRtoConfig, isLoading: isConfigLoading } =
    useStoreSettings<RtoConfig>("rto_config");

  const config: RtoConfig = useMemo(() => {
    return {
      ...DEFAULT_RTO_CONFIG,
      ...(remoteRtoConfig || {}),
      risk_score_thresholds: {
        ...DEFAULT_RTO_CONFIG.risk_score_thresholds,
        ...(remoteRtoConfig?.risk_score_thresholds || {}),
      },
      prepaid_incentive: {
        ...DEFAULT_RTO_CONFIG.prepaid_incentive,
        ...(remoteRtoConfig?.prepaid_incentive || {}),
      },
      partial_deposit: {
        ...DEFAULT_RTO_CONFIG.partial_deposit,
        ...(remoteRtoConfig?.partial_deposit || {}),
      },
    };
  }, [remoteRtoConfig]);

  const [dbProductSettings, setDbProductSettings] = useState<ProductRtoSettings[]>([]);
  const [dbPincodeData, setDbPincodeData] = useState<PincodeRtoData | null>(null);
  const [dbRiskProfile, setDbRiskProfile] = useState<RtoRiskProfile | null>(null);
  const [isQuerying, setIsQuerying] = useState(false);

  const cleanPhone = useMemo(() => phone.replace(/\D/g, "").slice(-10), [phone]);
  const cleanPinCode = useMemo(() => pinCode.trim().slice(0, 6), [pinCode]);
  const isCod = paymentMethod === "cod";

  // 1. Fetch Product RTO settings for cart items
  useEffect(() => {
    if (!isCod || items.length === 0) return;

    const productIds = items
      .map((i) => i.productId)
      .filter((id): id is string => Boolean(id && id.length === 36));

    if (productIds.length === 0) return;

    let isMounted = true;
    async function loadProductSettings() {
      try {
        const { data, error } = await supabase
          .from("product_rto_settings")
          .select("*")
          .in("product_id", productIds);

        if (!error && data && isMounted) {
          setDbProductSettings(data as unknown as ProductRtoSettings[]);
        }
      } catch {
        // Fail gracefully
      }
    }

    loadProductSettings();
    return () => {
      isMounted = false;
    };
  }, [items, isCod]);

  // 2. Fetch Pincode RTO data
  useEffect(() => {
    if (!isCod || cleanPinCode.length !== 6) {
      setDbPincodeData(null);
      return;
    }

    let isMounted = true;
    async function loadPincodeData() {
      try {
        const { data, error } = await supabase
          .from("pincode_rto_data")
          .select("*")
          .eq("pincode", cleanPinCode)
          .maybeSingle();

        if (!error && isMounted) {
          setDbPincodeData((data as unknown as PincodeRtoData) || null);
        }
      } catch {
        // Fail gracefully
      }
    }

    loadPincodeData();
    return () => {
      isMounted = false;
    };
  }, [cleanPinCode, isCod]);

  // 3. Fetch Customer Risk Profile
  useEffect(() => {
    if (!isCod || cleanPhone.length !== 10) {
      setDbRiskProfile(null);
      return;
    }

    let isMounted = true;
    async function loadRiskProfile() {
      setIsQuerying(true);
      try {
        const { data, error } = await supabase
          .from("rto_risk_profiles")
          .select("*")
          .eq("phone", cleanPhone)
          .maybeSingle();

        if (!error && isMounted) {
          setDbRiskProfile((data as unknown as RtoRiskProfile) || null);
        }
      } catch {
        // Fail gracefully
      } finally {
        if (isMounted) setIsQuerying(false);
      }
    }

    loadRiskProfile();
    return () => {
      isMounted = false;
    };
  }, [cleanPhone, isCod]);

  // Compute final RTO validation result
  const validationResult: RtoValidationResult = useMemo(() => {
    // If not COD, bypass all RTO rules
    if (!isCod) {
      return {
        allowed: true,
        riskScore: 0,
        riskTier: "low",
        requiresOtp: false,
        requiresDeposit: false,
        depositAmount: 0,
        blockReason: null,
        signals: [],
        prepaidIncentive: null,
        isLoading: false,
      };
    }

    const signals: string[] = [];
    let score = 0;
    let blockReason: string | null = null;
    let requiresDeposit = false;
    let depositAmount = 0;
    let requiresOtp = false;

    // CHECK 1: Global COD Toggle
    if (!config.global_cod_enabled) {
      return {
        allowed: false,
        riskScore: 100,
        riskTier: "blocked",
        requiresOtp: false,
        requiresDeposit: false,
        depositAmount: 0,
        blockReason: "Cash on Delivery is temporarily disabled storewide. Please choose an online payment method.",
        signals: ["Global COD Disabled"],
        prepaidIncentive: null,
        isLoading: isConfigLoading,
      };
    }

    // CHECK 2: Cart Value Thresholds
    if (cartTotal < config.cod_min_cart_value) {
      return {
        allowed: false,
        riskScore: 60,
        riskTier: "medium",
        requiresOtp: false,
        requiresDeposit: false,
        depositAmount: 0,
        blockReason: `Cash on Delivery requires a minimum cart value of ₹${config.cod_min_cart_value}. Please add more items or pay online.`,
        signals: ["Below Minimum Cart Value"],
        prepaidIncentive: null,
        isLoading: isConfigLoading,
      };
    }

    if (cartTotal > config.cod_max_cart_value) {
      return {
        allowed: false,
        riskScore: 80,
        riskTier: "high",
        requiresOtp: false,
        requiresDeposit: false,
        depositAmount: 0,
        blockReason: `Cash on Delivery is limited to orders up to ₹${config.cod_max_cart_value}. For higher value orders, please choose online payment.`,
        signals: ["Above Maximum Cart Value"],
        prepaidIncentive: null,
        isLoading: isConfigLoading,
      };
    }

    // CHECK 3: Product-Level Rules & SKU Deposits
    for (const item of items) {
      const setting = dbProductSettings.find((s) => s.product_id === item.productId);
      if (setting) {
        if (!setting.cod_enabled) {
          blockReason =
            setting.prepaid_only_message ||
            `"${item.productName}" requires prepaid online payment.`;
          signals.push(`Product "${item.productName}" COD Disabled`);
          break;
        }

        if (item.quantity > (setting.max_cod_quantity || 10)) {
          blockReason = `Maximum COD quantity for "${item.productName}" is ${setting.max_cod_quantity}. Please reduce quantity or pay online.`;
          signals.push(`Quantity Cap Exceeded for "${item.productName}"`);
          break;
        }

        if (setting.require_partial_deposit) {
          requiresDeposit = true;
          const amt = Number(setting.partial_deposit_amount) || config.partial_deposit.default_amount || 99;
          depositAmount += amt * item.quantity;
          signals.push(`Deposit Required for "${item.productName}" (₹${amt}/unit)`);
        }

        if (setting.require_otp) {
          requiresOtp = true;
          signals.push(`OTP Mandated for "${item.productName}"`);
        }
      }
    }

    if (blockReason) {
      return {
        allowed: false,
        riskScore: 90,
        riskTier: "blocked",
        requiresOtp: false,
        requiresDeposit: false,
        depositAmount: 0,
        blockReason,
        signals,
        prepaidIncentive: null,
        isLoading: isConfigLoading,
      };
    }

    // CHECK 4: Pincode Intelligence
    if (dbPincodeData) {
      if (!dbPincodeData.is_cod_enabled || !dbPincodeData.is_serviceable || dbPincodeData.risk_level === "blocked") {
        return {
          allowed: false,
          riskScore: 95,
          riskTier: "blocked",
          requiresOtp: false,
          requiresDeposit: false,
          depositAmount: 0,
          blockReason: `Cash on Delivery is not available for PIN code ${cleanPinCode}. Please choose an online payment method.`,
          signals: [`Blocked PIN Code (${cleanPinCode})`],
          prepaidIncentive: null,
          isLoading: isConfigLoading,
        };
      }

      if (Number(dbPincodeData.rto_percentage) > 35) {
        score += 15;
        requiresDeposit = true;
        depositAmount = Math.max(depositAmount, config.partial_deposit.default_amount || 99);
        signals.push(`High RTO PIN Code (${dbPincodeData.rto_percentage}% RTO > 35% — Partial Payment Required)`);
      } else if (dbPincodeData.rto_percentage > 30) {
        score += 15;
        signals.push(`High RTO PIN Code (${dbPincodeData.rto_percentage}% RTO)`);
      } else if (dbPincodeData.rto_percentage >= 15) {
        score += 8;
        signals.push(`Moderate RTO PIN Code (${dbPincodeData.rto_percentage}% RTO)`);
      }
    }

    // CHECK 5: Customer Profile Risk Signals
    if (dbRiskProfile) {
      // Past RTO history (0 - 30 pts)
      const customerRtoPct = Number(dbRiskProfile.rto_percentage) || 0;
      const historyScore = Math.min(30, Math.round((customerRtoPct / 100) * 30));
      if (historyScore > 0) {
        score += historyScore;
        signals.push(`Customer Past RTO Rate (${customerRtoPct}%)`);
      }
      if (customerRtoPct > 35) {
        requiresDeposit = true;
        depositAmount = Math.max(depositAmount, config.partial_deposit.default_amount || 99);
        signals.push(`Customer RTO Rate > 35% (${customerRtoPct}% — Partial Payment Required)`);
      }

      // Phone age (0 - 10 pts)
      if (dbRiskProfile.phone_age_days < 7) {
        score += 10;
        signals.push("New Mobile Number (<7 days)");
      } else if (dbRiskProfile.phone_age_days < 30) {
        score += 5;
        signals.push("Recent Mobile Number (<30 days)");
      }

      // Burner phone detection (15 pts)
      if (dbRiskProfile.is_burner_phone) {
        score += 15;
        signals.push("Suspected Disposable/VoIP Number");
      }
    } else if (cleanPhone.length === 10) {
      // First-time guest customer: moderate baseline
      score += 10;
      signals.push("First-Time Customer");
    }

    // Cart Value Anomaly (0 - 10 pts)
    if (cartTotal > 2500) {
      score += 7;
      signals.push("High Value COD Order (>₹2,500)");
    }

    // Time of Order Risk Window (11:00 PM - 5:00 AM) (5 pts)
    const currentHour = new Date().getHours();
    if (currentHour >= 23 || currentHour < 5) {
      score += 5;
      signals.push("Late Night Order Window (11 PM - 5 AM)");
    }

    // Bulk Quantity Check (5 pts)
    const hasBulkQty = items.some((i) => i.quantity >= 3);
    if (hasBulkQty) {
      score += 5;
      signals.push("Bulk Item Quantity (≥3 units)");
    }

    // Clamp score between 0 and 100
    const finalScore = Math.min(100, Math.max(0, score));

    // Determine Risk Tier from thresholds
    let riskTier: RtoRiskTier = "low";
    if (finalScore <= config.risk_score_thresholds.low_max) {
      riskTier = "low";
    } else if (finalScore <= config.risk_score_thresholds.medium_max) {
      riskTier = "medium";
      requiresOtp = true;
    } else if (finalScore <= config.risk_score_thresholds.high_max) {
      riskTier = "high";
      requiresOtp = true;
      requiresDeposit = true;
      depositAmount = Math.max(depositAmount, config.partial_deposit.default_amount || 99);
    } else if (finalScore <= config.risk_score_thresholds.critical_max) {
      riskTier = "critical";
      requiresDeposit = true;
      depositAmount = Math.max(depositAmount, config.partial_deposit.default_amount || 99);
    } else {
      riskTier = "blocked";
    }

    // Require partial payment whenever overall RTO risk score > 35% (unless COD is blocked)
    if (finalScore > 35 && riskTier !== "blocked") {
      requiresDeposit = true;
      depositAmount = Math.max(depositAmount, config.partial_deposit.default_amount || 99);
    }

    // Block COD if Critical/Blocked score
    let allowed = true;
    if (riskTier === "blocked") {
      allowed = false;
      requiresDeposit = false;
      blockReason = "Cash on Delivery is not available for this order due to elevated delivery risk. Please complete checkout with online payment.";
    }

    // Prepaid Incentive eligibility
    const prepaidIncentive = config.prepaid_incentive.enabled
      ? {
          eligible: true,
          discountAmount: config.prepaid_incentive.discount_value || 50,
          message: config.prepaid_incentive.message || "Pay online now and save ₹50!",
        }
      : null;

    return {
      allowed,
      riskScore: finalScore,
      riskTier,
      requiresOtp,
      requiresDeposit,
      depositAmount: requiresDeposit ? (depositAmount || config.partial_deposit.default_amount || 99) : 0,
      blockReason,
      signals,
      prepaidIncentive,
      isLoading: isConfigLoading || isQuerying,
    };
  }, [
    isCod,
    config,
    cartTotal,
    items,
    dbProductSettings,
    dbPincodeData,
    dbRiskProfile,
    cleanPhone,
    cleanPinCode,
    isConfigLoading,
    isQuerying,
  ]);

  return validationResult;
}
