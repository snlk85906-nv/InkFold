/**
 * Indian GST Compliance & Formatting Utilities.
 * Handles GST state codes, intra-state vs inter-state tax splits (CGST/SGST vs IGST),
 * and Indian currency Number-to-Words for official Tax Invoices.
 */

export const INDIAN_STATE_GST_CODES: Record<string, string> = {
  "jammu and kashmir": "01",
  "jammu & kashmir": "01",
  "himachal pradesh": "02",
  "punjab": "03",
  "chandigarh": "04",
  "uttarakhand": "05",
  "haryana": "06",
  "delhi": "07",
  "rajasthan": "08",
  "uttar pradesh": "09",
  "bihar": "10",
  "sikkim": "11",
  "arunachal pradesh": "12",
  "nagaland": "13",
  "manipur": "14",
  "mizoram": "15",
  "tripura": "16",
  "meghalaya": "17",
  "assam": "18",
  "west bengal": "19",
  "jharkhand": "20",
  "odisha": "21",
  "chhattisgarh": "22",
  "madhya pradesh": "23",
  "gujarat": "24",
  "daman and diu": "26",
  "maharashtra": "27",
  "andhra pradesh": "37",
  "karnataka": "29",
  "goa": "30",
  "lakshadweep": "31",
  "kerala": "32",
  "tamil nadu": "33",
  "puducherry": "34",
  "andaman and nicobar": "35",
  "telangana": "36",
  "ladakh": "38",
};

/**
 * Returns 2-digit Indian GST State code.
 */
export function getGstStateCode(stateName?: string | null): string {
  if (!stateName) return "00";
  const clean = stateName.toLowerCase().trim();
  return INDIAN_STATE_GST_CODES[clean] || "00";
}

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];

const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

function convertLessThanThousand(n: number): string {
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
 * Converts numbers to Indian English currency words (e.g. "Nine Hundred Ninety Nine Rupees Only").
 */
export function numberToWordsIndian(num: number): string {
  if (num === 0) return "Zero Rupees Only";
  const wholeNumber = Math.floor(Math.abs(num));
  const paise = Math.round((Math.abs(num) - wholeNumber) * 100);

  let n = wholeNumber;
  let words = "";

  const crore = Math.floor(n / 10000000);
  n %= 10000000;
  const lakh = Math.floor(n / 100000);
  n %= 100000;
  const thousand = Math.floor(n / 1000);
  n %= 1000;

  if (crore > 0) {
    words += convertLessThanThousand(crore) + " Crore ";
  }
  if (lakh > 0) {
    words += convertLessThanThousand(lakh) + " Lakh ";
  }
  if (thousand > 0) {
    words += convertLessThanThousand(thousand) + " Thousand ";
  }
  if (n > 0) {
    words += convertLessThanThousand(n) + " ";
  }

  words = words.trim() + " Rupees";

  if (paise > 0) {
    words += " and " + convertLessThanThousand(paise) + " Paise";
  }

  return words + " Only";
}

export interface GstTaxBreakdown {
  isInterState: boolean;
  taxableAmount: number;
  gstRate: number;
  totalTax: number;
  cgstRate: number;
  cgstAmount: number;
  sgstRate: number;
  sgstAmount: number;
  igstRate: number;
  igstAmount: number;
}

/**
 * Calculates GST component (CGST+SGST vs IGST) given supplier state and buyer state.
 */
export function calculateGstBreakdown(
  totalPriceInclusive: number,
  gstRatePercentage: number = 18,
  supplierState: string = "Maharashtra",
  buyerState: string = "Maharashtra"
): GstTaxBreakdown {
  const isInterState =
    supplierState.toLowerCase().trim() !== buyerState.toLowerCase().trim();

  // If inclusive: taxableAmount = totalPriceInclusive / (1 + rate/100)
  const taxableAmount = Math.round((totalPriceInclusive / (1 + gstRatePercentage / 100)) * 100) / 100;
  const totalTax = Math.round((totalPriceInclusive - taxableAmount) * 100) / 100;

  if (isInterState) {
    return {
      isInterState: true,
      taxableAmount,
      gstRate: gstRatePercentage,
      totalTax,
      cgstRate: 0,
      cgstAmount: 0,
      sgstRate: 0,
      sgstAmount: 0,
      igstRate: gstRatePercentage,
      igstAmount: totalTax,
    };
  } else {
    const halfRate = gstRatePercentage / 2;
    const halfAmount = Math.round((totalTax / 2) * 100) / 100;
    return {
      isInterState: false,
      taxableAmount,
      gstRate: gstRatePercentage,
      totalTax,
      cgstRate: halfRate,
      cgstAmount: halfAmount,
      sgstRate: halfRate,
      sgstAmount: Math.round((totalTax - halfAmount) * 100) / 100,
      igstRate: 0,
      igstAmount: 0,
    };
  }
}
