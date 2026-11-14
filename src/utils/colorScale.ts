/**
 * Color Scale & Accessibility Utilities
 *
 * Implements pure TypeScript, zero-dependency color scale generation,
 * hover state computation, and WCAG 2.1 contrast ratio calculation
 * matching PRD Section 7.2 and 7.3.
 */

export type ColorScale = Record<
  '50' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900',
  string
>;

interface RGB {
  r: number;
  g: number;
  b: number;
}

interface HSL {
  h: number;
  s: number;
  l: number;
}

/**
 * Normalizes any 3-digit or 6-digit hex string into a standard 6-character #RRGGBB.
 */
function normalizeHex(hex: string): string {
  let cleaned = (hex || '').trim().replace(/^#/, '');
  if (cleaned.length === 3) {
    cleaned = cleaned
      .split('')
      .map((c) => c + c)
      .join('');
  }
  if (!/^[0-9A-Fa-f]{6}$/.test(cleaned)) {
    return '#00b67a'; // Fallback to brand primary if invalid
  }
  return `#${cleaned.toLowerCase()}`;
}

/**
 * Parses a hex string into RGB numeric values [0-255].
 */
function hexToRgb(hex: string): RGB {
  const normalized = normalizeHex(hex).slice(1);
  const r = parseInt(normalized.substring(0, 2), 16);
  const g = parseInt(normalized.substring(2, 4), 16);
  const b = parseInt(normalized.substring(4, 6), 16);
  return { r, g, b };
}

/**
 * Converts RGB components [0-255] back into a #RRGGBB hex string.
 */
function rgbToHex({ r, g, b }: RGB): string {
  const clamp = (val: number) => Math.max(0, Math.min(255, Math.round(val)));
  const toHex = (n: number) => clamp(n).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Converts RGB [0-255] to HSL ([0-360], [0-1], [0-1]).
 */
function rgbToHsl({ r, g, b }: RGB): HSL {
  const rNorm = r / 255;
  const gNorm = g / 255;
  const bNorm = b / 255;

  const max = Math.max(rNorm, gNorm, bNorm);
  const min = Math.min(rNorm, gNorm, bNorm);
  const diff = max - min;

  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (diff !== 0) {
    s = l > 0.5 ? diff / (2 - max - min) : diff / (max + min);
    switch (max) {
      case rNorm:
        h = (gNorm - bNorm) / diff + (gNorm < bNorm ? 6 : 0);
        break;
      case gNorm:
        h = (bNorm - rNorm) / diff + 2;
        break;
      case bNorm:
        h = (rNorm - gNorm) / diff + 4;
        break;
    }
    h /= 6;
  }

  return { h: Math.round(h * 360), s, l };
}

/**
 * Converts HSL ([0-360], [0-1], [0-1]) to RGB [0-255].
 */
function hslToRgb({ h, s, l }: HSL): RGB {
  const hNorm = (h % 360) / 360;

  if (s === 0) {
    const grey = Math.round(l * 255);
    return { r: grey, g: grey, b: grey };
  }

  const hue2rgb = (p: number, q: number, t: number) => {
    let tNorm = t;
    if (tNorm < 0) tNorm += 1;
    if (tNorm > 1) tNorm -= 1;
    if (tNorm < 1 / 6) return p + (q - p) * 6 * tNorm;
    if (tNorm < 1 / 2) return q;
    if (tNorm < 2 / 3) return p + (q - p) * (2 / 3 - tNorm) * 6;
    return p;
  };

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;

  const r = hue2rgb(p, q, hNorm + 1 / 3);
  const g = hue2rgb(p, q, hNorm);
  const b = hue2rgb(p, q, hNorm - 1 / 3);

  return {
    r: Math.round(r * 255),
    g: Math.round(g * 255),
    b: Math.round(b * 255),
  };
}

/**
 * Linearly interpolates (mixes) between two RGB colors by weight [0-1].
 * weight = 0 returns color1; weight = 1 returns color2.
 */
function mixRgb(color1: RGB, color2: RGB, weight: number): RGB {
  const w = Math.max(0, Math.min(1, weight));
  return {
    r: color1.r + (color2.r - color1.r) * w,
    g: color1.g + (color2.g - color1.g) * w,
    b: color1.b + (color2.b - color1.b) * w,
  };
}

/**
 * Generates a standard 10-step Tailwind-style color scale (50-900) from a base hex color.
 * Matches PRD Section 7.2.
 *
 * @param baseColor - The base hex color string (e.g. "#00b67a")
 * @returns A Record mapping step keys ('50' through '900') to hex color strings
 */
export function generateColorScale(baseColor: string): Record<string, string> {
  const baseRgb = hexToRgb(baseColor);
  const white: RGB = { r: 255, g: 255, b: 255 };
  const black: RGB = { r: 10, g: 15, b: 25 }; // Deep dark tint for richer 800/900

  return {
    '50': rgbToHex(mixRgb(baseRgb, white, 0.92)),
    '100': rgbToHex(mixRgb(baseRgb, white, 0.82)),
    '200': rgbToHex(mixRgb(baseRgb, white, 0.65)),
    '300': rgbToHex(mixRgb(baseRgb, white, 0.45)),
    '400': rgbToHex(mixRgb(baseRgb, white, 0.22)),
    '500': normalizeHex(baseColor),
    '600': rgbToHex(mixRgb(baseRgb, black, 0.15)),
    '700': rgbToHex(mixRgb(baseRgb, black, 0.32)),
    '800': rgbToHex(mixRgb(baseRgb, black, 0.52)),
    '900': rgbToHex(mixRgb(baseRgb, black, 0.72)),
  };
}

/**
 * Generates an interactive hover color by darkening the base color.
 *
 * @param base - The base hex color string
 * @returns Hex color string darkened for hover state
 */
export function generateHoverColor(base: string): string {
  const rgb = hexToRgb(base);
  const hsl = rgbToHsl(rgb);
  // Darken lightness slightly for clear hover feedback
  const darkenedHsl: HSL = {
    ...hsl,
    l: Math.max(0.08, hsl.l - 0.08),
  };
  return rgbToHex(hslToRgb(darkenedHsl));
}

/**
 * Calculates the relative luminance of an RGB color per W3C WCAG 2.1 specs:
 * https://www.w3.org/WAI/GL/wiki/Relative_luminance
 */
function getRelativeLuminance(rgb: RGB): number {
  const transform = (channel: number) => {
    const s = channel / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };

  const rLinear = transform(rgb.r);
  const gLinear = transform(rgb.g);
  const bLinear = transform(rgb.b);

  return 0.2126 * rLinear + 0.7152 * gLinear + 0.0722 * bLinear;
}

/**
 * Calculates the WCAG 2.1 contrast ratio between a foreground and background color.
 * Formula: (L1 + 0.05) / (L2 + 0.05) where L1 is lighter and L2 is darker.
 *
 * @param fg - Foreground color (hex string)
 * @param bg - Background color (hex string)
 * @returns The contrast ratio as a float rounded to two decimal places (e.g. 4.5 or 17.4)
 */
export function getContrastRatio(fg: string, bg: string): number {
  try {
    const fgRgb = hexToRgb(fg);
    const bgRgb = hexToRgb(bg);

    const l1 = getRelativeLuminance(fgRgb);
    const l2 = getRelativeLuminance(bgRgb);

    const lighter = Math.max(l1, l2);
    const darker = Math.min(l1, l2);

    const ratio = (lighter + 0.05) / (darker + 0.05);
    return Number(ratio.toFixed(2));
  } catch {
    return 1;
  }
}

/**
 * Determines whether the contrast between foreground and background colors
 * satisfies the WCAG 2.1 AA accessibility guidelines.
 *
 * - Normal text requires a contrast ratio of at least 4.5:1
 * - Large text (>= 18pt or >= 14pt bold) requires at least 3.0:1
 *
 * @param fg - Foreground color (hex string)
 * @param bg - Background color (hex string)
 * @param isLargeText - Whether the text qualifies as large text (default: false)
 * @returns True if contrast meets or exceeds the WCAG AA threshold
 */
export function meetsWCAG_AA(fg: string, bg: string, isLargeText: boolean = false): boolean {
  const ratio = getContrastRatio(fg, bg);
  const threshold = isLargeText ? 3.0 : 4.5;
  return ratio >= threshold;
}
