export type OrderNumberMode = "sequential" | "random" | "hybrid";

export type OrderNumberResetCadence =
  | "never"
  | "daily"
  | "monthly"
  | "yearly"
  | "financial_year";

export type OrderNumberCasing = "uppercase" | "lowercase" | "preserve";

export type OrderNumberSeparator = "-" | "/" | "_" | "";

export type OrderNumberRandomCharset = "numeric" | "alphanumeric";

export type OrderChannelKey = "checkout" | "admin" | "abandoned_cart" | "deposit";

export interface ChannelOrderNumberOverride {
  enabled: boolean;
  prefix: string;
  suffix: string;
  template?: string;
  separate_sequence?: boolean;
}

export interface OrderNumberSettings {
  id: string;
  mode: OrderNumberMode;
  template: string;
  prefix: string;
  suffix: string;
  separator: OrderNumberSeparator;
  padding_length: number;
  start_number: number;
  increment_step: number;
  reset_cadence: OrderNumberResetCadence;
  casing: OrderNumberCasing;
  random_length: number;
  random_charset: OrderNumberRandomCharset;
  show_hash_prefix: boolean;
  allow_admin_override: boolean;
  channel_overrides: Record<OrderChannelKey, ChannelOrderNumberOverride>;
  updated_at: string;
  updated_by?: string | null;
}

export interface OrderNumberCounter {
  scope_key: string;
  last_value: number;
  updated_at: string;
}

export interface OrderNumberAuditEntry {
  id: string;
  action: "settings_updated" | "counter_reset";
  actor_id?: string | null;
  actor_email?: string | null;
  before_config?: Record<string, any> | null;
  after_config?: Record<string, any> | null;
  reason?: string | null;
  created_at: string;
}
