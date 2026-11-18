/**
 * Pure SVG Code 128 (Subset B) Barcode Generator.
 * Used for standard courier AWBs, Shiprocket, Delhivery, Bluedart, and Order Numbers.
 */

// Code 128 pattern table (107 patterns). Each number represents bar & space widths.
// 6 digits represent width of [bar1, space1, bar2, space2, bar3, space3].
const CODE128_PATTERNS: string[] = [
  "212222", "222122", "222221", "121223", "121322", "131222", "122213", "122312", "132212", "221213", // 0-9
  "221312", "231212", "112232", "122132", "122231", "113222", "123122", "123221", "223211", "221132", // 10-19
  "221231", "213212", "223112", "312131", "311222", "321122", "321221", "312212", "322112", "322211", // 20-29
  "212123", "212321", "232121", "111323", "131123", "131321", "112313", "132113", "132311", "211313", // 30-39
  "231113", "231311", "112133", "112331", "132131", "113123", "113321", "133121", "313121", "211331", // 40-49
  "231131", "213113", "213311", "213131", "311123", "311321", "331121", "312113", "312311", "332111", // 50-59
  "314111", "221411", "431111", "111224", "111422", "121124", "121421", "141122", "141221", "112214", // 60-69
  "112412", "122114", "122411", "142112", "142211", "241211", "221114", "413111", "241112", "134111", // 70-79
  "111242", "121142", "121241", "114212", "124112", "124211", "411212", "421112", "421211", "212141", // 80-89
  "214121", "412121", "111143", "111341", "131141", "114113", "114311", "411113", "411311", "113141", // 90-99
  "114131", "311141", "411131", "211412", "211214", "211232", "2331112" // 100-106 (106 is STOP: 7 digits)
];

const START_CODE_B = 104;
const STOP_CODE = 106;

export interface BarcodeRenderOptions {
  height?: number;
  barWidth?: number;
  displayValue?: boolean;
  fontSize?: number;
  textColor?: string;
  className?: string;
}

/**
 * Encodes text using Code 128 Subset B.
 */
export function encodeCode128B(text: string): string {
  const codes: number[] = [START_CODE_B];
  let checksum = START_CODE_B;

  for (let i = 0; i < text.length; i++) {
    const charCode = text.charCodeAt(i);
    // Code 128B maps ASCII 32 to 127
    const code = charCode >= 32 && charCode <= 127 ? charCode - 32 : 0;
    codes.push(code);
    checksum += code * (i + 1);
  }

  const checkCode = checksum % 103;
  codes.push(checkCode);
  codes.push(STOP_CODE);

  // Convert codes to bar pattern string
  let pattern = "";
  for (const code of codes) {
    pattern += CODE128_PATTERNS[code] || "";
  }

  return pattern;
}

/**
 * Returns SVG path and total width for a Code 128 Barcode.
 */
export function generateBarcodeSvgData(text: string, barWidth: number = 2, height: number = 50) {
  const cleanText = text.trim();
  const pattern = encodeCode128B(cleanText);

  let currentX = 0;
  const bars: { x: number; width: number }[] = [];

  for (let i = 0; i < pattern.length; i++) {
    const width = parseInt(pattern[i], 10) * barWidth;
    const isBar = i % 2 === 0;
    if (isBar) {
      bars.push({ x: currentX, width });
    }
    currentX += width;
  }

  return {
    totalWidth: currentX,
    height,
    bars,
    text: cleanText,
  };
}
