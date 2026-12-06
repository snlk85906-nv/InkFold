/**
 * Cervical Pro v2.0 - Return to Origin (RTO) Control System Types
 * Corresponds to PRD v2.0 Section 18 (RTO Control System).
 */

export type RtoRiskTier = "low" | "medium" | "high" | "critical" | "blocked";
export type RiskTier = RtoRiskTier;

export type RtoAction =
  | "auto_approve"
  | "require_otp"
  | "require_deposit"
  | "block_cod";

export type PincodeZone = "metro" | "tier2" | "tier3" | "rural";

export type PincodeRiskLevel = "low" | "medium" | "high" | "blocked";

export type RtoVerificationType =
  | "otp_sms"
  | "otp_whatsapp"
  | "wa_interactive"
  | "manual_call"
  | "admin_override";

export type VerificationType = RtoVerificationType;

export type RtoVerificationStatus =
  | "pending"
  | "sent"
  | "verified"
  | "failed"
  | "expired"
  | "cancelled_by_customer";

export type VerificationStatus = RtoVerificationStatus;

export type RtoRiskProfile = {
  id: string;
  phone: string;
  email: string | null;
  risk_score: number; // 0 - 100
  total_orders: number;
  successful_deliveries: number;
  rto_count: number;
  rto_percentage: number;
  last_rto_date: string | null;
  phone_age_days: number;
  is_burner_phone: boolean;
  risk_tier: RtoRiskTier;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type PincodeRtoData = {
  id: string;
  pincode: string;
  state: string | null;
  city: string | null;
  zone: PincodeZone;
  is_cod_enabled: boolean;
  is_serviceable: boolean;
  total_deliveries: number;
  rto_count: number;
  rto_percentage: number;
  avg_delivery_days: number | null;
  carrier_performance: Record<string, number>; // { "delhivery": 85, "shiprocket": 72 }
  risk_level: PincodeRiskLevel;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type ProductRtoSettings = {
  id: string;
  product_id: string;
  cod_enabled: boolean;
  require_partial_deposit: boolean;
  partial_deposit_amount: number;
  max_cod_quantity: number;
  risk_tier: "low" | "medium" | "high";
  require_otp: boolean;
  require_manual_approval: boolean;
  prepaid_only_message: string | null;
  created_at: string;
  updated_at: string;
};

export type RtoVerification = {
  id: string;
  order_id: string | null;
  phone: string;
  verification_type: RtoVerificationType;
  status: RtoVerificationStatus;
  otp_code?: string | null;
  otp_expires_at?: string | null;
  response_data: Record<string, unknown>;
  verified_at: string | null;
  created_at: string;
};

export type NdrEvent = {
  id: string;
  order_id: string;
  shipment_id: string | null;
  awb: string | null;
  carrier: string | null;
  attempt_number: number;
  ndr_reason: string | null;
  ndr_code: string | null;
  action_taken: string | null;
  customer_response: string | null;
  rescheduled_date: string | null;
  created_at: string;
};

export type RtoAnalyticsDaily = {
  id: string;
  date: string;
  carrier: string | null;
  product_id: string | null;
  state: string | null;
  payment_method: string | null;
  risk_tier: RtoRiskTier | null;
  total_shipments: number;
  total_delivered: number;
  total_rto: number;
  rto_percentage: number;
  rto_cost_estimated: number;
  created_at: string;
  updated_at: string;
};

export interface RtoConfig {
  global_cod_enabled: boolean;
  cod_min_cart_value: number;
  cod_max_cart_value: number;
  risk_score_thresholds: {
    low_max: number; // e.g. 30
    medium_max: number; // e.g. 50
    high_max: number; // e.g. 70
    critical_max: number; // e.g. 85
  };
  otp_verification: {
    enabled: boolean;
    method: "whatsapp" | "sms" | "both";
    expiry_minutes: number;
    provider: "msg91" | "2factor" | "firebase" | "custom";
  };
  wa_interactive_confirmation: {
    enabled: boolean;
    template_name: string;
    timeout_hours: number;
  };
  prepaid_incentive: {
    enabled: boolean;
    discount_type: "fixed" | "percentage";
    discount_value: number;
    min_risk_score: number;
    message: string;
  };
  partial_deposit: {
    enabled: boolean;
    default_amount: number;
    message: string;
  };
  ndr_automation: {
    enabled: boolean;
    first_attempt_action: string;
    second_attempt_action: string;
    third_attempt_action: string;
    reschedule_window_hours: number;
  };
  high_risk_time_windows: Array<{
    start: string;
    end: string;
    action: string;
  }>;
  auto_rto_cost_per_shipment: number;
}

export const DEFAULT_RTO_CONFIG: RtoConfig = {
  global_cod_enabled: true,
  cod_min_cart_value: 299,
  cod_max_cart_value: 3000,
  risk_score_thresholds: {
    low_max: 30,
    medium_max: 50,
    high_max: 70,
    critical_max: 85,
  },
  otp_verification: {
    enabled: true,
    method: "whatsapp",
    expiry_minutes: 5,
    provider: "msg91",
  },
  wa_interactive_confirmation: {
    enabled: true,
    template_name: "order_confirm_interactive",
    timeout_hours: 6,
  },
  prepaid_incentive: {
    enabled: true,
    discount_type: "fixed",
    discount_value: 50,
    min_risk_score: 31,
    message: "Pay online now and save ₹50!",
  },
  partial_deposit: {
    enabled: true,
    default_amount: 99,
    message: "Pay ₹99 shipping advance to confirm your order. Balance on delivery.",
  },
  ndr_automation: {
    enabled: true,
    first_attempt_action: "wa_reschedule",
    second_attempt_action: "sms_and_admin_alert",
    third_attempt_action: "auto_rto",
    reschedule_window_hours: 48,
  },
  high_risk_time_windows: [
    { start: "23:00", end: "05:00", action: "require_otp" },
  ],
  auto_rto_cost_per_shipment: 120,
};

export interface RtoValidationResult {
  allowed: boolean;
  riskScore: number;
  riskTier: RtoRiskTier;
  requiresOtp: boolean;
  requiresDeposit: boolean;
  depositAmount: number;
  blockReason: string | null;
  signals: string[];
  prepaidIncentive: {
    eligible: boolean;
    discountAmount: number;
    message: string;
  } | null;
  isLoading: boolean;
}
