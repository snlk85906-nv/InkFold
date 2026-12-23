import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Combines multiple class names and resolves Tailwind CSS class conflicts.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export interface FormatPriceOptions {
  showCurrency?: boolean;
  showDecimals?: boolean;
  currencySymbol?: string;
}

/**
 * Formats a numerical amount into Indian Rupee (INR) currency format.
 * Example: 1499 -> "₹1,499", 149999.5 -> "₹1,49,999.50"
 */
export function formatPrice(
  amount: number | null | undefined,
  options: FormatPriceOptions = {}
): string {
  if (amount === null || amount === undefined || isNaN(amount)) {
    return options.showCurrency !== false ? "₹0" : "0";
  }

  const { showCurrency = true, showDecimals = false, currencySymbol = "₹" } = options;

  const formattedNumber = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(amount);

  return showCurrency ? `${currencySymbol}${formattedNumber}` : formattedNumber;
}

/**
 * Converts a text string into an SEO-friendly URL slug.
 * Example: "Cervical Traction Device (Pro Max)!" -> "cervical-traction-device-pro-max"
 */
export function slugify(text: string): string {
  if (!text) return "";

  return text
    .toString()
    .normalize("NFD") // Normalize accented characters
    .replace(/[\u0300-\u036f]/g, "") // Remove diacritics
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "") // Remove invalid chars
    .replace(/[\s_]+/g, "-") // Replace whitespace and underscores with -
    .replace(/-+/g, "-") // Replace multiple - with single -
    .replace(/^-+|-+$/g, ""); // Remove leading/trailing dashes
}

/**
 * Calculates the percentage discount between original price and sale price.
 * Example: (2999, 1499) -> 50
 */
export function calculateDiscount(originalPrice: number, salePrice: number): number {
  if (!originalPrice || originalPrice <= 0 || salePrice >= originalPrice) return 0;
  return Math.round(((originalPrice - salePrice) / originalPrice) * 100);
}

/**
 * Formats a Date object or ISO string into a human-readable date.
 */
export function formatDate(
  date: string | number | Date,
  style: "short" | "medium" | "long" = "medium"
): string {
  try {
    const d = new Date(date);
    if (isNaN(d.getTime())) return "";

    const options: Intl.DateTimeFormatOptions =
      style === "short"
        ? { day: "numeric", month: "short" }
        : style === "long"
        ? { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }
        : { day: "numeric", month: "short", year: "numeric" };

    return new Intl.DateTimeFormat("en-IN", options).format(d);
  } catch {
    return "";
  }
}

/**
 * Truncates text to a maximum length with ellipsis.
 */
export function truncateText(text: string, maxLength: number): string {
  if (!text || text.length <= maxLength) return text || "";
  return `${text.slice(0, maxLength).trim()}...`;
}

/**
 * Checks whether a given string is a valid UUID format (standard 8-4-4-4-12 hex).
 */
export function isUUID(str?: string | null): boolean {
  if (!str || typeof str !== "string") return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str.trim());
}

/**
 * Generates a unique client-side ID.
 */
export function generateId(prefix = "id"): string {
  return `${prefix}_${Math.random().toString(36).substring(2, 9)}_${Date.now()}`;
}

/**
 * Sanitizes an Indian mobile number input / saved phone value:
 * - Strips explicit +91 / 91 country code prefix when followed by a 10+ digit number
 * - Trims any leading '0'-'5' digits (only 6, 7, 8, or 9 are allowed as the first digit)
 * - Strips non-digit characters and caps at 10 digits
 */
export function sanitizeMobileNumber(raw?: string | null): string {
  if (!raw) return "";
  let trimmed = String(raw).trim();

  // Strip explicit +91 prefix (e.g. "+91 9876543210", "+91-09876543210")
  if (trimmed.startsWith("+91")) {
    trimmed = trimmed.slice(3);
  }

  let digits = trimmed.replace(/\D/g, "");

  // Only allow 6, 7, 8, or 9 as the first digit (trim leading 0-5)
  digits = digits.replace(/^[0-5]+/, "");

  // If country code 91 is still prefixed (12+ digits like "919876543210" or "9109876543210"), strip it and any leading 0-5
  if (digits.length >= 12 && digits.startsWith("91")) {
    digits = digits.slice(2).replace(/^[0-5]+/, "");
  }

  return digits.slice(0, 10);
}

/**
 * Sanitizes checkout phone input while allowing BOTH:
 * - 10-digit Indian mobile numbers (starting with 6-9)
 * - International +E.164 phone numbers (e.g. +14155552671, +447911123456)
 */
export function sanitizeCheckoutPhoneInput(raw?: string | null): string {
  if (!raw) return "";
  const trimmed = String(raw).trim();
  if (!trimmed) return "";

  if (trimmed.startsWith("+")) {
    let digits = trimmed.slice(1).replace(/\D/g, "");
    if (digits.startsWith("91") && digits.length > 2) {
      const rest = digits.slice(2).replace(/^[0-5]+/, "").slice(0, 10);
      return `+91${rest}`;
    }
    digits = digits.replace(/^0+/, "").slice(0, 15);
    return `+${digits}`;
  }

  return sanitizeMobileNumber(trimmed);
}

/**
 * Returns true if the input represents an Indian mobile number (10 digits starting with 6-9, or +91...).
 */
export function isIndianPhoneInput(raw?: string | null): boolean {
  if (!raw) return false;
  const compact = String(raw).trim().replace(/[\s().-]+/g, "");
  if (compact.startsWith("+")) {
    return /^\+91[6-9]\d{9}$/.test(compact);
  }
  return /^[6-9]\d{9}$/.test(sanitizeMobileNumber(compact));
}

/**
 * Validates whether a phone number is a valid 10-digit Indian mobile number
 * OR a valid international +E.164 WhatsApp number.
 */
export function isValidWhatsAppPhone(raw?: string | null): boolean {
  if (!raw) return false;
  const compact = String(raw).trim().replace(/[\s().-]+/g, "");
  if (!compact) return false;

  if (compact.startsWith("+")) {
    if (compact.startsWith("+91")) {
      return /^\+91[6-9]\d{9}$/.test(compact);
    }
    return /^\+[1-9]\d{6,14}$/.test(compact);
  }

  return /^[6-9]\d{9}$/.test(compact);
}

/**
 * Normalizes a valid Indian 10-digit or +E.164 international phone number to +E.164.
 */
export function normalizeWhatsAppPhoneE164(raw?: string | null): string | null {
  if (!raw) return null;
  const compact = String(raw).trim().replace(/[\s().-]+/g, "");
  if (!isValidWhatsAppPhone(compact)) return null;
  if (compact.startsWith("+")) return compact;
  return `+91${compact}`;
}

/**
 * Returns true only for genuine orders (paid/refunded online orders, COD orders, or admin manual orders).
 * Excludes unpaid/cancelled online checkout attempts so they never appear in Orders views or revenue stats.
 */
export function isConfirmedOrCodOrder(order: {
  payment_method?: string | null;
  payment_status?: string | null;
  order_source?: string | null;
}): boolean {
  if (order.order_source === "admin") return true;
  if (order.payment_method === "cod") return true;
  return ["paid", "partial", "refunded", "partially_refunded"].includes(
    order.payment_status || ""
  );
}

