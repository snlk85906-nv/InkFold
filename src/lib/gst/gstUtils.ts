/**
 * GST Utilities & Indian Financial Year Calculation
 * Reference: GST-PRD.md Section 4 F1 & Section 5
 */

/**
 * Returns the 4-digit Indian Financial Year label (e.g. '2526' for FY 2025-26).
 * Financial Year in India runs from April 1 to March 31.
 *
 * @param date Optional date to evaluate (defaults to current date)
 * @returns 4-digit string, e.g. '2526' for April 1, 2025 – March 31, 2026
 */
export function getCurrentFY(date: Date | string = new Date()): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const month = d.getMonth(); // 0 = Jan, 2 = Mar, 3 = Apr, 11 = Dec
  const year = d.getFullYear(); // e.g. 2026

  let startYear: number;
  let endYear: number;

  if (month < 3) {
    // Jan, Feb, Mar belong to previous calendar year's FY
    startYear = year - 1;
    endYear = year;
  } else {
    // Apr through Dec belong to current calendar year's FY
    startYear = year;
    endYear = year + 1;
  }

  const startPart = String(startYear % 100).padStart(2, "0");
  const endPart = String(endYear % 100).padStart(2, "0");

  return `${startPart}${endPart}`;
}

/**
 * Formats a 4-digit FY string into human-readable label.
 * Example: '2526' -> 'FY 2025-26'
 */
export function formatFY(fy: string): string {
  if (!fy || fy.length !== 4) return fy;
  const start = fy.slice(0, 2);
  const end = fy.slice(2, 4);
  return `FY 20${start}-${end}`;
}

/**
 * Returns the start and end ISO dates for a given FY.
 * Example: '2526' -> { startDate: '2025-04-01', endDate: '2026-03-31' }
 */
export function getFYDateRange(fy: string): { startDate: string; endDate: string } {
  if (!fy || fy.length !== 4) {
    const cur = getCurrentFY();
    return getFYDateRange(cur);
  }
  const startYear = 2000 + parseInt(fy.slice(0, 2), 10);
  const endYear = 2000 + parseInt(fy.slice(2, 4), 10);

  return {
    startDate: `${startYear}-04-01`,
    endDate: `${endYear}-03-31`,
  };
}

/**
 * Generates formatted invoice number with zero-padding (6 digits default).
 * Example: generateInvoiceNumber('INV', '2526', 42) -> 'INV/2526/000042'
 */
export function generateInvoiceNumber(
  prefix: string = "INV",
  fy: string = getCurrentFY(),
  counter: number = 1,
  paddingLength: number = 6
): string {
  const cleanPrefix = (prefix || "INV").trim().toUpperCase();
  const counterStr = String(counter).padStart(paddingLength, "0");
  return `${cleanPrefix}/${fy}/${counterStr}`;
}

/**
 * Generates formatted credit note number with zero-padding (6 digits default).
 * Example: generateCreditNoteNumber('CN', '2526', 1) -> 'CN/2526/000001'
 */
export function generateCreditNoteNumber(
  prefix: string = "CN",
  fy: string = getCurrentFY(),
  counter: number = 1,
  paddingLength: number = 6
): string {
  const cleanPrefix = (prefix || "CN").trim().toUpperCase();
  const counterStr = String(counter).padStart(paddingLength, "0");
  return `${cleanPrefix}/${fy}/${counterStr}`;
}

/**
 * Determines whether supply is intra-state (CGST + SGST) or inter-state (IGST).
 * Returns 'intra' if place_of_supply matches seller state, otherwise 'inter'.
 */
export function determineSupplyType(
  sellerStateCode: string | null | undefined,
  posCode: string | null | undefined
): "intra" | "inter" {
  if (!sellerStateCode || !posCode) return "inter";
  const s = sellerStateCode.trim().padStart(2, "0");
  const p = posCode.trim().padStart(2, "0");
  return s === p ? "intra" : "inter";
}

/**
 * Standard rounding helper for monetary values to 2 decimal places.
 */
export function round2(num: number): number {
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

/**
 * Formats a date into official GST Offline Tool format (DD-MMM-YYYY, e.g. 19-Nov-2026).
 */
export function formatGstPortalDate(dateStr: string | Date | undefined | null): string {
  if (!dateStr) return "";
  const d = typeof dateStr === "string" ? new Date(dateStr) : dateStr;
  if (isNaN(d.getTime())) return "";
  const day = String(d.getDate()).padStart(2, "0");
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const month = months[d.getMonth()];
  const year = d.getFullYear();
  return `${day}-${month}-${year}`;
}

export type ReportPeriodPreset =
  | "this_month"
  | "last_month"
  | "this_quarter"
  | "last_quarter"
  | "this_fy"
  | "last_fy"
  | "custom";

export interface PeriodDateRange {
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  label: string;
}

/**
 * Computes exact start and end dates for GST reporting periods (Indian financial cycle).
 */
export function getReportPeriodRange(
  preset: ReportPeriodPreset,
  customStart?: string,
  customEnd?: string,
  baseDate: Date = new Date()
): PeriodDateRange {
  const toIso = (d: Date) => d.toISOString().split("T")[0];

  const now = new Date(baseDate);
  const curYear = now.getFullYear();
  const curMonth = now.getMonth(); // 0-11

  if (preset === "custom") {
    const s = customStart || toIso(new Date(curYear, curMonth, 1));
    const e = customEnd || toIso(now);
    return { startDate: s, endDate: e, label: `Custom (${s} to ${e})` };
  }

  if (preset === "this_month") {
    const s = new Date(curYear, curMonth, 1);
    const e = new Date(curYear, curMonth + 1, 0); // last day of month
    const monthNames = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ];
    return {
      startDate: toIso(s),
      endDate: toIso(e),
      label: `${monthNames[curMonth]} ${curYear}`,
    };
  }

  if (preset === "last_month") {
    const s = new Date(curYear, curMonth - 1, 1);
    const e = new Date(curYear, curMonth, 0);
    const monthNames = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ];
    return {
      startDate: toIso(s),
      endDate: toIso(e),
      label: `${monthNames[s.getMonth()]} ${s.getFullYear()}`,
    };
  }

  // Indian Financial Year Quarters:
  // Q1: Apr - Jun (months 3, 4, 5)
  // Q2: Jul - Sep (months 6, 7, 8)
  // Q3: Oct - Dec (months 9, 10, 11)
  // Q4: Jan - Mar (months 0, 1, 2)
  let qNum = 1;
  let qStartMonth = 3;
  let qYear = curYear;

  if (curMonth >= 3 && curMonth <= 5) {
    qNum = 1;
    qStartMonth = 3;
    qYear = curYear;
  } else if (curMonth >= 6 && curMonth <= 8) {
    qNum = 2;
    qStartMonth = 6;
    qYear = curYear;
  } else if (curMonth >= 9 && curMonth <= 11) {
    qNum = 3;
    qStartMonth = 9;
    qYear = curYear;
  } else {
    qNum = 4;
    qStartMonth = 0;
    qYear = curYear;
  }

  if (preset === "this_quarter") {
    const s = new Date(qYear, qStartMonth, 1);
    const e = new Date(qYear, qStartMonth + 3, 0);
    const fyCode = getCurrentFY(s);
    return {
      startDate: toIso(s),
      endDate: toIso(e),
      label: `Q${qNum} (${formatFY(fyCode)})`,
    };
  }

  if (preset === "last_quarter") {
    let lastQNum = qNum - 1;
    let lastQStartMonth = qStartMonth - 3;
    let lastQYear = qYear;
    if (lastQNum < 1) {
      lastQNum = 4;
      lastQStartMonth = 0;
      lastQYear = curYear - 1;
    }
    const s = new Date(lastQYear, lastQStartMonth, 1);
    const e = new Date(lastQYear, lastQStartMonth + 3, 0);
    const fyCode = getCurrentFY(s);
    return {
      startDate: toIso(s),
      endDate: toIso(e),
      label: `Q${lastQNum} (${formatFY(fyCode)})`,
    };
  }

  if (preset === "this_fy") {
    const fy = getCurrentFY(now);
    const range = getFYDateRange(fy);
    return {
      startDate: range.startDate,
      endDate: range.endDate,
      label: formatFY(fy),
    };
  }

  if (preset === "last_fy") {
    const curFy = getCurrentFY(now);
    const startYr = parseInt(curFy.slice(0, 2), 10) - 1;
    const endYr = parseInt(curFy.slice(2, 4), 10) - 1;
    const lastFy = `${String(startYr).padStart(2, "0")}${String(endYr).padStart(2, "0")}`;
    const range = getFYDateRange(lastFy);
    return {
      startDate: range.startDate,
      endDate: range.endDate,
      label: formatFY(lastFy),
    };
  }

  return {
    startDate: toIso(new Date(curYear, curMonth, 1)),
    endDate: toIso(now),
    label: "Current Month",
  };
}
