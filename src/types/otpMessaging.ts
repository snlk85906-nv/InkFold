/**
 * Multi-Provider OTP (MSG91, 2Factor.in, Google Firebase) & MSG91 WhatsApp Types
 * Note: Secret API keys are NEVER stored in `store_settings` (public read).
 * Secrets live in `integration_secrets` and are managed via `manage-integration-secrets`.
 */

export type OtpProviderId = "msg91" | "2factor" | "firebase";
export type OtpFallbackProviderId = "none" | "msg91" | "2factor";
export type OtpChannelPriority = "whatsapp_first" | "sms_first" | "whatsapp_only" | "sms_only";

export interface OtpFlowRoutingConfig {
  enabled?: boolean;
  primary_provider: OtpProviderId;
  fallback_provider: OtpFallbackProviderId;
  channel_priority: OtpChannelPriority;
  otp_length: 4 | 6;
  expiry_seconds?: number;
  expiry_minutes?: number;
  resend_cooldown_seconds: number;
  max_attempts: number;
}

export interface Msg91PublicConfig {
  enabled: boolean;
  whatsapp_number: string;
  whatsapp_namespace: string;
  whatsapp_language: string;
  sms_auth_template_id: string;
  sms_rto_template_id: string;
  sms_ndr_template_id: string;
  wa_auth_template_name: string;
  wa_rto_template_name: string;
  wa_order_confirm_template: string;
  wa_ndr_template: string;
}

export interface TwoFactorPublicConfig {
  enabled: boolean;
  sms_auth_template_name: string;
  sms_rto_template_name: string;
  enable_voice_fallback: boolean;
}

export interface FirebasePublicConfig {
  enabled: boolean;
  api_key: string;
  auth_domain: string;
  project_id: string;
  app_id: string;
  app_check_site_key?: string;
}

export interface WhatsAppMarketingConfig {
  enabled: boolean;
  provider: "msg91" | "meta";
  batch_size: number;
  respect_opt_out: boolean;
  auto_confirm_cod: boolean;
  auto_ndr_outreach: boolean;
}

export interface OtpWhatsappConfig {
  auth_otp: OtpFlowRoutingConfig;
  checkout_otp: OtpFlowRoutingConfig;
  msg91: Msg91PublicConfig;
  twofactor: TwoFactorPublicConfig;
  firebase: FirebasePublicConfig;
  whatsapp_marketing: WhatsAppMarketingConfig;
}

export const DEFAULT_OTP_WHATSAPP_CONFIG: OtpWhatsappConfig = {
  auth_otp: {
    enabled: true,
    primary_provider: "msg91",
    fallback_provider: "none",
    channel_priority: "whatsapp_first",
    otp_length: 6,
    expiry_seconds: 300,
    resend_cooldown_seconds: 60,
    max_attempts: 3,
  },
  checkout_otp: {
    primary_provider: "msg91",
    fallback_provider: "none",
    channel_priority: "whatsapp_first",
    otp_length: 4,
    expiry_minutes: 5,
    resend_cooldown_seconds: 60,
    max_attempts: 3,
  },
  msg91: {
    enabled: true,
    whatsapp_number: "",
    whatsapp_namespace: "",
    whatsapp_language: "en",
    sms_auth_template_id: "",
    sms_rto_template_id: "",
    sms_ndr_template_id: "",
    wa_auth_template_name: "",
    wa_rto_template_name: "",
    wa_order_confirm_template: "",
    wa_ndr_template: "",
  },
  twofactor: {
    enabled: false,
    sms_auth_template_name: "",
    sms_rto_template_name: "",
    enable_voice_fallback: false,
  },
  firebase: {
    enabled: false,
    api_key: "",
    auth_domain: "",
    project_id: "",
    app_id: "",
    app_check_site_key: "",
  },
  whatsapp_marketing: {
    enabled: true,
    provider: "msg91",
    batch_size: 50,
    respect_opt_out: true,
    auto_confirm_cod: true,
    auto_ndr_outreach: true,
  },
};

export interface AuthConfig {
  primary_method: "phone_otp" | "google" | "email";
  google_oauth_enabled: boolean;
  guest_checkout_enabled: boolean;
  otp_provider: OtpProviderId;
  otp_length: number;
  otp_expiry_seconds: number;
  otp_max_attempts: number;
  otp_resend_cooldown_seconds: number;
  otp_hourly_limit: number;
  otp_daily_limit: number;
  otp_ip_hourly_limit: number;
  country_code_default: string;
  country_codes_allowed: string[];
  dlt_template_id?: string;
  session_duration_days?: number;
  max_concurrent_sessions?: number;
  phone_linking_required_for_google: boolean;
  profile_completion_required: boolean;
  checkout_auth_required: boolean;
}

export type IntegrationSecretKey =
  | "msg91_auth_key"
  | "twofactor_api_key"
  | "meta_whatsapp_access_token"
  | "msg91_webhook_secret";

export interface SecretStatusItem {
  isSet: boolean;
  masked: string;
  source: "database" | "env" | "none";
  updatedAt?: string | null;
}

export type IntegrationSecretStatusMap = Record<IntegrationSecretKey, SecretStatusItem>;

export type WaTemplateCategory = "AUTHENTICATION" | "UTILITY" | "MARKETING";
export type WaTemplateStatus = "approved" | "pending" | "rejected";

export interface WaTemplateVariable {
  key: string;
  label: string;
  sample: string;
}

export interface WaTemplate {
  id: string;
  name: string;
  provider: "msg91" | "meta";
  category: WaTemplateCategory;
  language: string;
  namespace?: string | null;
  header_type: "none" | "text" | "image" | "document" | "video";
  body_preview: string;
  variables_schema: WaTemplateVariable[];
  has_copy_otp_button: boolean;
  status: WaTemplateStatus;
  created_at: string;
  updated_at: string;
}

export type WaAudienceSegment =
  | "all_opted_in"
  | "repeat_buyers"
  | "cod_customers"
  | "high_ltv"
  | "custom_phones";

export type WaCampaignStatus =
  | "draft"
  | "scheduled"
  | "sending"
  | "completed"
  | "failed"
  | "cancelled";

export interface WaCampaign {
  id: string;
  name: string;
  template_id: string;
  template?: WaTemplate | null;
  audience_segment: WaAudienceSegment;
  audience_filter: Record<string, unknown>;
  variable_mapping: Record<string, string>;
  status: WaCampaignStatus;
  scheduled_at?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  total_recipients: number;
  sent_count: number;
  delivered_count: number;
  read_count: number;
  failed_count: number;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface WaMessageLog {
  id: string;
  campaign_id?: string | null;
  order_id?: string | null;
  phone: string;
  provider: "msg91" | "meta";
  purpose: "auth_otp" | "rto_otp" | "order_confirm" | "ndr" | "marketing" | "test";
  template_name?: string | null;
  provider_request_id?: string | null;
  status: "queued" | "sent" | "delivered" | "read" | "failed";
  error_message?: string | null;
  raw_payload: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}
