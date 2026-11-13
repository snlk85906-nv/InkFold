/**
 * Color Scale & Accessibility Utilities
 *
 * NOTE: chroma-js is required by this module.
 * If not already installed, please run:
 *   npm install chroma-js @types/chroma-js
 */

import chroma from 'chroma-js';

export type ColorScale = Record<
  '50' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900',
  string
>;

/**
 * Generates a 10-step color scale (50-900) from a base hex color.
 * Uses chroma-js brightening and darkening transformations as defined in PRD Section 7.2.
 *
 * @param baseColor - The base hex color string (e.g. "#00b67a")
 * @returns A Record mapping step keys ('50' through '900') to hex color strings
 */
export function generateColorScale(baseColor: string): Record<string, string> {
  const scale = chroma
    .scale([
      chroma(baseColor).brighten(2.5).hex(), // 50
      chroma(baseColor).brighten(2).hex(),   // 100
      chroma(baseColor).brighten(1.5).hex(), // 200
      chroma(baseColor).brighten(1).hex(),   // 300
      chroma(baseColor).brighten(0.5).hex(), // 400
      baseColor,                             // 500
      chroma(baseColor).darken(0.5).hex(),   // 600
      chroma(baseColor).darken(1).hex(),     // 700
      chroma(baseColor).darken(1.5).hex(),   // 800
      chroma(baseColor).darken(2).hex(),     // 900
    ])
    .colors(10);

  return {
    '50': scale[0],
    '100': scale[1],
    '200': scale[2],
    '300': scale[3],
    '400': scale[4],
    '500': scale[5],
    '600': scale[6],
    '700': scale[7],
    '800': scale[8],
    '900': scale[9],
  };
}

/**
 * Generates an interactive hover color by darkening the base color by 0.5 units.
 *
 * @param base - The base hex color string
 * @returns Hex color string darkened by 0.5
 */
export function generateHoverColor(base: string): string {
  return chroma(base).darken(0.5).hex();
}

/**
 * Calculates the WCAG contrast ratio between a foreground and background color.
 *
 * @param fg - Foreground color (hex or CSS color string)
 * @param bg - Background color (hex or CSS color string)
 * @returns The contrast ratio as a float (e.g. 4.5 or 17.4), rounded to two decimal places
 */
export function getContrastRatio(fg: string, bg: string): number {
  try {
    const ratio = chroma.contrast(fg, bg);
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
 * @param fg - Foreground color (hex or CSS color string)
 * @param bg - Background color (hex or CSS color string)
 * @param isLargeText - Whether the text qualifies as large text (default: false)
 * @returns True if contrast meets or exceeds the WCAG AA threshold
 */
export function meetsWCAG_AA(fg: string, bg: string, isLargeText: boolean = false): boolean {
  const ratio = getContrastRatio(fg, bg);
  const threshold = isLargeText ? 3.0 : 4.5;
  return ratio >= threshold;
}

