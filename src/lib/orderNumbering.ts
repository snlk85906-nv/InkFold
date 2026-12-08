import type {
  OrderChannelKey,
  OrderNumberSettings,
  OrderNumberResetCadence,
} from "@/types/orderNumbering";

export const DEFAULT_ORDER_NUMBER_SETTINGS: OrderNumberSettings = {
  id: "00000000-0000-0000-0000-000000000001",
  mode: "sequential",
  template: "{PREFIX}{SEP}{FY}{SEP}{SEQ}",
  prefix: "INK",
  suffix: "",
  separator: "-",
  padding_length: 5,
  start_number: 1,
  increment_step: 1,
  reset_cadence: "financial_year",
  casing: "uppercase",
  random_length: 4,
  random_charset: "alphanumeric",
  show_hash_prefix: false,
  allow_admin_override: true,
  channel_overrides: {
    checkout: { enabled: false, prefix: "INK", suffix: "", separate_sequence: false },
    admin: { enabled: false, prefix: "ADM", suffix: "", separate_sequence: false },
    abandoned_cart: { enabled: false, prefix: "INK", suffix: "", separate_sequence: false },
    deposit: { enabled: true, prefix: "DEP", suffix: "", separate_sequence: false },
  },
  updated_at: new Date().toISOString(),
  updated_by: null,
};

export interface OrderNumberTokenMeta {
  token: string;
  label: string;
  example: string;
  description: string;
}

export const ORDER_NUMBER_TOKENS: OrderNumberTokenMeta[] = [
  { token: "{PREFIX}", label: "Prefix", example: "INK", description: "Custom static store/brand prefix" },
  { token: "{SUFFIX}", label: "Suffix", example: "IN", description: "Custom static trailing suffix" },
  { token: "{SEP}", label: "Separator", example: "-", description: "Configured separator (-, /, _)" },
  { token: "{SEQ}", label: "Sequence", example: "00001", description: "Zero-padded atomic counter" },
  { token: "{FY}", label: "Financial Year", example: "2627", description: "Indian FY (Apr–Mar), e.g. 2627" },
  { token: "{YYYY}", label: "Year (4-digit)", example: "2026", description: "Calendar year (IST)" },
  { token: "{YY}", label: "Year (2-digit)", example: "26", description: "Short calendar year (IST)" },
  { token: "{MM}", label: "Month", example: "12", description: "Zero-padded month (01–12)" },
  { token: "{DD}", label: "Day", example: "08", description: "Zero-padded day (01–31)" },
  { token: "{YYMM}", label: "YYMM", example: "2612", description: "Compact year + month" },
  { token: "{YYYYMMDD}", label: "YYYYMMDD", example: "20261208", description: "Full ISO date" },
  { token: "{RAND:4}", label: "Random (4)", example: "7K4P", description: "4-char anti-enumeration salt" },
  { token: "{RAND:6}", label: "Random (6)", example: "928410", description: "6-char random token" },
  { token: "{CHANNEL}", label: "Channel", example: "WEB", description: "WEB, ADM, REC, or DEP" },
  { token: "{PAY}", label: "Payment", example: "PRE", description: "COD or PRE (Prepaid)" },
];

export interface OrderNumberPreset {
  id: string;
  name: string;
  description: string;
  patch: Partial<OrderNumberSettings>;
}

export const ORDER_NUMBER_PRESETS: OrderNumberPreset[] = [
  {
    id: "ink-fy-seq",
    name: "InkFold Financial Year (Default)",
    description: "Clean FY-scoped sequential orders (INK-2627-00001)",
    patch: {
      mode: "sequential",
      template: "{PREFIX}{SEP}{FY}{SEP}{SEQ}",
      prefix: "INK",
      suffix: "",
      separator: "-",
      padding_length: 5,
      reset_cadence: "financial_year",
    },
  },
  {
    id: "ink-classic",
    name: "InkFold Classic Sequential",
    description: "Continuous sequential counter (INK-10001)",
    patch: {
      mode: "sequential",
      template: "{PREFIX}{SEP}{SEQ}",
      prefix: "INK",
      suffix: "",
      separator: "-",
      padding_length: 5,
      start_number: 10001,
      reset_cadence: "never",
    },
  },
  {
    id: "ink-hybrid-antienum",
    name: "Anti-Enumeration Hybrid",
    description: "FY + sequence + random suffix prevents volume guessing",
    patch: {
      mode: "hybrid",
      template: "{PREFIX}{SEP}{FY}{SEP}{SEQ}{SEP}{RAND:3}",
      prefix: "INK",
      suffix: "",
      separator: "-",
      padding_length: 5,
      random_length: 3,
      random_charset: "alphanumeric",
      reset_cadence: "financial_year",
    },
  },
  {
    id: "ink-prefix-suffix",
    name: "Prefix + Monthly + Suffix",
    description: "Monthly resetting with store/country suffix (INK-2612-0001-IN)",
    patch: {
      mode: "sequential",
      template: "{PREFIX}{SEP}{YYMM}{SEP}{SEQ}{SEP}{SUFFIX}",
      prefix: "INK",
      suffix: "IN",
      separator: "-",
      padding_length: 4,
      reset_cadence: "monthly",
    },
  },
  {
    id: "ink-random",
    name: "Randomized D2C",
    description: "Non-sequential random order numbers (INK-849201)",
    patch: {
      mode: "random",
      template: "{PREFIX}{SEP}{RAND:6}",
      prefix: "INK",
      suffix: "",
      separator: "-",
      random_length: 6,
      random_charset: "numeric",
      reset_cadence: "never",
    },
  },
];

function getIstDateParts(date: Date = new Date()) {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = formatter.formatToParts(date);
  const map: Record<string, string> = {};
  for (const p of parts) {
    map[p.type] = p.value;
  }
  const yyyy = map.year || String(date.getFullYear());
  const mm = map.month || String(date.getMonth() + 1).padStart(2, "0");
  const dd = map.day || String(date.getDate()).padStart(2, "0");
  const yy = yyyy.slice(-2);

  const monthNum = parseInt(mm, 10);
  const yearNum = parseInt(yyyy, 10);
  const fyStart = monthNum < 4 ? yearNum - 1 : yearNum;
  const fyEnd = fyStart + 1;
  const fy = `${String(fyStart % 100).padStart(2, "0")}${String(fyEnd % 100).padStart(2, "0")}`;

  return { yyyy, yy, mm, dd, yymm: `${yy}${mm}`, yyyymmdd: `${yyyy}${mm}${dd}`, fy };
}

function deterministicSampleToken(len: number, charset: "numeric" | "alphanumeric", seedIndex = 0): string {
  const chars =
    charset === "numeric"
      ? "0123456789"
      : "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
  let out = "";
  for (let i = 0; i < len; i++) {
    const idx = (i * 7 + seedIndex * 13 + 5) % chars.length;
    out += chars[idx];
  }
  return out;
}

export function getScopeKeyForCadence(
  cadence: OrderNumberResetCadence,
  channel?: OrderChannelKey,
  separateSequence?: boolean,
  date: Date = new Date()
): string {
  const d = getIstDateParts(date);
  const base =
    cadence === "daily"
      ? `day:${d.yyyymmdd}`
      : cadence === "monthly"
      ? `month:${d.yyyy}${d.mm}`
      : cadence === "yearly"
      ? `year:${d.yyyy}`
      : cadence === "financial_year"
      ? `fy:${d.fy}`
      : "global";

  if (separateSequence && channel) {
    return `channel:${channel}:${base}`;
  }
  return base;
}

export function previewOrderNumber(
  settings: OrderNumberSettings,
  options: {
    seqValue?: number;
    channel?: OrderChannelKey;
    paymentMethod?: "cod" | "razorpay" | "stripe" | "cashfree";
    date?: Date;
    seedIndex?: number;
    includeHashIfConfigured?: boolean;
  } = {}
): string {
  const {
    seqValue = settings.start_number || 1,
    channel = "checkout",
    paymentMethod = "razorpay",
    date = new Date(),
    seedIndex = 0,
    includeHashIfConfigured = false,
  } = options;

  const d = getIstDateParts(date);
  const chOverride = settings.channel_overrides?.[channel];
  const prefix =
    chOverride?.enabled && chOverride.prefix !== undefined
      ? chOverride.prefix
      : settings.prefix;
  const suffix =
    chOverride?.enabled && chOverride.suffix !== undefined
      ? chOverride.suffix
      : settings.suffix;
  const template =
    chOverride?.enabled && chOverride.template?.trim()
      ? chOverride.template
      : settings.template || "{PREFIX}{SEP}{SEQ}";

  const sep = settings.separator ?? "";
  const seqStr = String(Math.max(1, seqValue)).padStart(
    Math.max(1, settings.padding_length || 5),
    "0"
  );

  const channelCode =
    channel === "admin"
      ? "ADM"
      : channel === "abandoned_cart"
      ? "REC"
      : channel === "deposit"
      ? "DEP"
      : "WEB";

  const payCode = paymentMethod === "cod" ? "COD" : "PRE";

  let out = template
    .replaceAll("{PREFIX}", prefix || "")
    .replaceAll("{SUFFIX}", suffix || "")
    .replaceAll("{SEP}", sep)
    .replaceAll("{SEQ}", seqStr)
    .replaceAll("{FY}", d.fy)
    .replaceAll("{YYYY}", d.yyyy)
    .replaceAll("{YY}", d.yy)
    .replaceAll("{MM}", d.mm)
    .replaceAll("{DD}", d.dd)
    .replaceAll("{YYMM}", d.yymm)
    .replaceAll("{YYYYMMDD}", d.yyyymmdd)
    .replaceAll("{CHANNEL}", channelCode)
    .replaceAll("{PAY}", payCode);

  out = out.replace(/\{RAND:(\d{1,2})\}/g, (_, lenStr) => {
    const len = Math.max(1, Math.min(12, parseInt(lenStr, 10) || 4));
    return deterministicSampleToken(len, settings.random_charset, seedIndex);
  });

  out = out.replace(/\{RAND\}/g, () =>
    deterministicSampleToken(settings.random_length || 4, settings.random_charset, seedIndex)
  );

  if (sep) {
    const escapedSep = sep.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(`${escapedSep}{2,}`, "g"), sep);
    out = out.replace(new RegExp(`^${escapedSep}+|${escapedSep}+$`, "g"), "");
  }

  out = out.replace(/#/g, "").trim();
  if (!out) {
    out = `INK-${seqStr}`;
  }
  if (out.length > 32) {
    out = out.slice(0, 32);
  }

  if (settings.casing === "lowercase") out = out.toLowerCase();
  else if (settings.casing === "uppercase") out = out.toUpperCase();

  return includeHashIfConfigured && settings.show_hash_prefix ? `#${out}` : out;
}

export interface OrderNumberValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  estimatedLength: number;
}

export function validateOrderNumberSettings(
  settings: OrderNumberSettings
): OrderNumberValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const safeAffixRe = /^[A-Za-z0-9/_-]{0,16}$/;
  if (!safeAffixRe.test(settings.prefix || "")) {
    errors.push("Prefix may only contain letters, numbers, '-', '_', or '/' (max 16 chars).");
  }
  if (!safeAffixRe.test(settings.suffix || "")) {
    errors.push("Suffix may only contain letters, numbers, '-', '_', or '/' (max 16 chars).");
  }

  if (!settings.template || !settings.template.trim()) {
    errors.push("Format template cannot be empty.");
  }

  const hasSeq = settings.template.includes("{SEQ}");
  const hasRand = /\{RAND(:\d{1,2})?\}/.test(settings.template);
  if (!hasSeq && !hasRand) {
    errors.push("Template must include either {SEQ} or {RAND:N} so every order receives a unique ID.");
  }

  if (settings.mode === "sequential" && !hasSeq) {
    warnings.push("Mode is Sequential, but {SEQ} is not present in the template.");
  }
  if (settings.mode === "random" && !hasRand) {
    warnings.push("Mode is Random, but no {RAND} token is present in the template.");
  }

  if (settings.padding_length < 3 || settings.padding_length > 10) {
    errors.push("Sequence padding length must be between 3 and 10 digits.");
  }
  if (settings.start_number < 1) {
    errors.push("Start number must be at least 1.");
  }
  if (settings.increment_step < 1 || settings.increment_step > 100) {
    errors.push("Increment step must be between 1 and 100.");
  }

  const sample = previewOrderNumber(settings, {
    seqValue: Math.max(settings.start_number, 99999),
  });
  const estimatedLength = sample.length;

  if (estimatedLength > 32) {
    errors.push(
      `Generated Order ID length (${estimatedLength} chars) exceeds the 32-character safety limit required for Razorpay receipts and shipping barcodes.`
    );
  } else if (estimatedLength > 24) {
    warnings.push(
      `Generated ID is ${estimatedLength} characters long — compact IDs (under 20 chars) scan fastest on thermal shipping labels.`
    );
  }

  if (settings.template.includes("/") && settings.separator === "/") {
    // fine, just note URL encoding
    warnings.push("Slashes ('/') are valid, though hyphens ('-') are cleaner in customer URLs.");
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    estimatedLength,
  };
}

/**
 * Formats an existing stored order_number for UI display according to settings.
 */
export function formatDisplayOrderNumber(
  orderNumber: string | undefined | null,
  showHashPrefix = false
): string {
  const clean = (orderNumber || "").trim().replace(/^#/, "");
  if (!clean) return "";
  return showHashPrefix ? `#${clean}` : clean;
}
