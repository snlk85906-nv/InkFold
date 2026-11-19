/**
 * Official Indian Goods and Services Tax (GST) State Codes List
 * Reference: CBIC / GSTN State Code Directory (01 to 38 + Special Territories)
 * Format: 2-digit zero-padded string code -> Full State / UT Name
 */

export interface GSTState {
  code: string;
  name: string;
}

export const GST_STATE_CODES: GSTState[] = [
  { code: "01", name: "Jammu and Kashmir" },
  { code: "02", name: "Himachal Pradesh" },
  { code: "03", name: "Punjab" },
  { code: "04", name: "Chandigarh" },
  { code: "05", name: "Uttarakhand" },
  { code: "06", name: "Haryana" },
  { code: "07", name: "Delhi" },
  { code: "08", name: "Rajasthan" },
  { code: "09", name: "Uttar Pradesh" },
  { code: "10", name: "Bihar" },
  { code: "11", name: "Sikkim" },
  { code: "12", name: "Arunachal Pradesh" },
  { code: "13", name: "Nagaland" },
  { code: "14", name: "Manipur" },
  { code: "15", name: "Mizoram" },
  { code: "16", name: "Tripura" },
  { code: "17", name: "Meghalaya" },
  { code: "18", name: "Assam" },
  { code: "19", name: "West Bengal" },
  { code: "20", name: "Jharkhand" },
  { code: "21", name: "Odisha" },
  { code: "22", name: "Chhattisgarh" },
  { code: "23", name: "Madhya Pradesh" },
  { code: "24", name: "Gujarat" },
  { code: "26", name: "Dadra and Nagar Haveli and Daman and Diu" },
  { code: "27", name: "Maharashtra" },
  { code: "29", name: "Karnataka" },
  { code: "30", name: "Goa" },
  { code: "31", name: "Lakshadweep" },
  { code: "32", name: "Kerala" },
  { code: "33", name: "Tamil Nadu" },
  { code: "34", name: "Puducherry" },
  { code: "35", name: "Andaman and Nicobar Islands" },
  { code: "36", name: "Telangana" },
  { code: "37", name: "Andhra Pradesh" },
  { code: "38", name: "Ladakh" },
  { code: "97", name: "Other Territory" },
  { code: "99", name: "Centre Jurisdiction" },
];

/**
 * Key-Value lookup map: 2-digit code -> Official State Name
 */
export const GST_STATE_CODE_MAP: Record<string, string> = Object.fromEntries(
  GST_STATE_CODES.map((s) => [s.code, s.name])
);

/**
 * Normalized State Name -> 2-digit code lookup map
 * Contains aliases for common typos and abbreviations (e.g. "J&K", "UP", "MH")
 */
export const GST_STATE_NAME_TO_CODE: Record<string, string> = {
  // Official names normalized
  "jammu and kashmir": "01",
  "jammu & kashmir": "01",
  "j&k": "01",
  "himachal pradesh": "02",
  "himachal": "02",
  "punjab": "03",
  "chandigarh": "04",
  "uttarakhand": "05",
  "uttaranchal": "05",
  "haryana": "06",
  "delhi": "07",
  "new delhi": "07",
  "nct of delhi": "07",
  "rajasthan": "08",
  "uttar pradesh": "09",
  "up": "09",
  "bihar": "10",
  "sikkim": "11",
  "arunachal pradesh": "12",
  "arunachal": "12",
  "nagaland": "13",
  "manipur": "14",
  "mizoram": "15",
  "tripura": "16",
  "meghalaya": "17",
  "assam": "18",
  "west bengal": "19",
  "bengal": "19",
  "wb": "19",
  "jharkhand": "20",
  "odisha": "21",
  "orissa": "21",
  "chhattisgarh": "22",
  "chattisgarh": "22",
  "madhya pradesh": "23",
  "mp": "23",
  "gujarat": "24",
  "dadra and nagar haveli and daman and diu": "26",
  "dadra & nagar haveli": "26",
  "daman and diu": "26",
  "daman & diu": "26",
  "maharashtra": "27",
  "mh": "27",
  "karnataka": "29",
  "ka": "29",
  "goa": "30",
  "lakshadweep": "31",
  "kerala": "32",
  "kl": "32",
  "tamil nadu": "33",
  "tamilnadu": "33",
  "tn": "33",
  "puducherry": "34",
  "pondicherry": "34",
  "andaman and nicobar islands": "35",
  "andaman & nicobar": "35",
  "andaman and nicobar": "35",
  "telangana": "36",
  "ts": "36",
  "andhra pradesh": "37",
  "ap": "37",
  "ladakh": "38",
  "other territory": "97",
  "centre jurisdiction": "99",
};

/**
 * Returns state name for a given 2-digit GST state code.
 */
export function getStateNameByCode(code: string | null | undefined): string | null {
  if (!code) return null;
  const normalized = code.trim().padStart(2, "0");
  return GST_STATE_CODE_MAP[normalized] || null;
}

/**
 * Resolves a state name or existing code into a valid 2-digit zero-padded GST state code.
 * Example inputs: "Maharashtra", "MH", "27", 27 -> "27"
 */
export function resolveStateCode(input: string | number | null | undefined): string | null {
  if (input === null || input === undefined) return null;
  const str = String(input).trim();
  if (!str) return null;

  // Direct 2-digit code check
  const padded = str.padStart(2, "0");
  if (GST_STATE_CODE_MAP[padded]) {
    return padded;
  }

  // Name / alias lookup
  const normalizedName = str.toLowerCase().replace(/[^a-z0-9& ]/g, "").trim();
  if (GST_STATE_NAME_TO_CODE[normalizedName]) {
    return GST_STATE_NAME_TO_CODE[normalizedName];
  }

  return null;
}

/**
 * GSTIN Regex validator per GST Rules:
 * 2 digits (state code) + 10 chars PAN + 1 entity num + 1 default 'Z' + 1 check digit
 */
export const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

/**
 * Validates whether a GSTIN string matches official statutory format.
 */
export function isValidGstin(gstin: string | null | undefined): boolean {
  if (!gstin) return false;
  const cleaned = gstin.trim().toUpperCase();
  if (!GSTIN_REGEX.test(cleaned)) return false;

  const stateCode = cleaned.slice(0, 2);
  return Boolean(GST_STATE_CODE_MAP[stateCode]);
}

/**
 * Extracts 2-digit state code from buyer or seller GSTIN.
 */
export function extractStateCodeFromGstin(gstin: string | null | undefined): string | null {
  if (!gstin) return null;
  const cleaned = gstin.trim().toUpperCase();
  if (cleaned.length >= 2) {
    const code = cleaned.slice(0, 2);
    if (GST_STATE_CODE_MAP[code]) return code;
  }
  return null;
}
