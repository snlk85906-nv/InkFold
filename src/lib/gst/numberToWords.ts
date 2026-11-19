/**
 * Number to Indian Currency Words Converter
 * Conforms to Indian banking and statutory GST invoicing norms.
 * Example:
 *   12400.50 -> "Rupees Twelve Thousand Four Hundred and Fifty Paise Only"
 *   10500000 -> "Rupees One Crore Five Lakh Only"
 *   18.00    -> "Rupees Eighteen Only"
 */

const ONES = [
  "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
  "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
  "Seventeen", "Eighteen", "Nineteen"
];

const TENS = [
  "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"
];

function convertBelowThousand(n: number): string {
  let str = "";
  if (n >= 100) {
    str += ONES[Math.floor(n / 100)] + " Hundred ";
    n %= 100;
  }
  if (n >= 20) {
    str += TENS[Math.floor(n / 10)] + " ";
    n %= 10;
  }
  if (n > 0) {
    str += ONES[n] + " ";
  }
  return str.trim();
}

/**
 * Converts a numeric amount to Indian English words.
 *
 * @param amount Number to convert (e.g. 14250.75)
 * @param prefix Currency prefix (defaults to "Rupees")
 * @param suffix Currency suffix (defaults to "Only")
 * @returns Formatted Indian currency words
 */
export function numberToIndianWords(
  amount: number | string | null | undefined,
  prefix: string = "Rupees",
  suffix: string = "Only"
): string {
  if (amount === null || amount === undefined || isNaN(Number(amount))) {
    return `${prefix} Zero ${suffix}`.trim();
  }

  const num = Math.abs(Number(amount));
  const integerPart = Math.floor(num);
  const decimalPart = Math.round((num - integerPart) * 100);

  if (integerPart === 0 && decimalPart === 0) {
    return `${prefix} Zero ${suffix}`.trim();
  }

  // Indian Place Values:
  // Crores: 10,000,000 (10^7)
  // Lakhs:  100,000    (10^5)
  // Thousands: 1,000   (10^3)
  // Hundreds:  100     (10^2)

  let remaining = integerPart;
  let words = "";

  const crore = Math.floor(remaining / 10000000);
  remaining %= 10000000;

  const lakh = Math.floor(remaining / 100000);
  remaining %= 100000;

  const thousand = Math.floor(remaining / 1000);
  remaining %= 1000;

  const hundred = remaining;

  if (crore > 0) {
    words += convertBelowThousand(crore) + " Crore ";
  }
  if (lakh > 0) {
    words += convertBelowThousand(lakh) + " Lakh ";
  }
  if (thousand > 0) {
    words += convertBelowThousand(thousand) + " Thousand ";
  }
  if (hundred > 0) {
    words += convertBelowThousand(hundred) + " ";
  }

  let result = words.trim();
  if (!result) {
    result = "Zero";
  }

  let finalWords = `${prefix} ${result}`;

  if (decimalPart > 0) {
    const paiseWords = convertBelowThousand(decimalPart);
    finalWords += ` and ${paiseWords} Paise`;
  }

  if (suffix) {
    finalWords += ` ${suffix}`;
  }

  // Clean up any extra internal spaces
  return finalWords.replace(/\s+/g, " ").trim();
}
