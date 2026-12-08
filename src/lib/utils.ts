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

