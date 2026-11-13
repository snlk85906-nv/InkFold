/**
 * Google Fonts Utilities
 *
 * Implements Google Fonts URL building, parsing, and curated font lists
 * per PRD Section 6.2.
 */

/**
 * Curated list of 24 popular, high-quality Google Fonts suitable for modern e-commerce.
 */
export const POPULAR_FONTS: readonly string[] = [
  'Inter',
  'Montserrat',
  'Poppins',
  'Roboto',
  'Open Sans',
  'Lato',
  'Nunito',
  'Raleway',
  'Playfair Display',
  'Merriweather',
  'DM Sans',
  'Plus Jakarta Sans',
  'Outfit',
  'Space Grotesk',
  'Sora',
  'Manrope',
  'Lexend',
  'Urbanist',
  'Figtree',
  'Rubik',
  'Oswald',
  'Work Sans',
  'Noto Sans',
  'Cinzel',
] as const;

export type PopularFont = (typeof POPULAR_FONTS)[number];

/**
 * Constructs a valid Google Fonts CSS2 API URL for the given heading and body fonts.
 *
 * - Formats font names with spaces to '+' (e.g., 'Playfair Display' -> 'Playfair+Display')
 * - Deduplicates the family if heading and body use the same font, merging their weights
 * - Appends &display=swap for non-blocking font rendering
 *
 * @param headingFont - Font family name for headings
 * @param bodyFont - Font family name for body text
 * @param headingWeights - Optional array of font weights for headings (default: [600, 700, 800])
 * @param bodyWeights - Optional array of font weights for body text (default: [400, 500, 600, 700])
 * @returns Fully qualified Google Fonts CSS2 stylesheet URL
 */
export function buildGoogleFontsUrl(
  headingFont: string,
  bodyFont: string,
  headingWeights: number[] = [600, 700, 800],
  bodyWeights: number[] = [400, 500, 600, 700]
): string {
  const cleanHeading = (headingFont || '').trim();
  const cleanBody = (bodyFont || '').trim();

  if (!cleanHeading && !cleanBody) {
    return '';
  }

  const formatFamily = (name: string, weights: number[]): string => {
    const formattedName = name.replace(/\s+/g, '+');
    const sortedWeights = Array.from(new Set(weights)).sort((a, b) => a - b);
    if (sortedWeights.length === 0) {
      return `family=${formattedName}`;
    }
    return `family=${formattedName}:wght@${sortedWeights.join(';')}`;
  };

  // If both fonts are identical, merge and deduplicate weights into a single family query
  if (
    cleanHeading &&
    cleanBody &&
    cleanHeading.toLowerCase() === cleanBody.toLowerCase()
  ) {
    const mergedWeights = Array.from(
      new Set([...headingWeights, ...bodyWeights])
    ).sort((a, b) => a - b);
    return `https://fonts.googleapis.com/css2?${formatFamily(cleanHeading, mergedWeights)}&display=swap`;
  }

  const families: string[] = [];

  if (cleanHeading) {
    families.push(formatFamily(cleanHeading, headingWeights));
  }

  if (cleanBody) {
    families.push(formatFamily(cleanBody, bodyWeights));
  }

  return `https://fonts.googleapis.com/css2?${families.join('&')}&display=swap`;
}

/**
 * Parses a Google Fonts CSS2 or CSS1 URL and extracts the font families and numeric weights.
 *
 * @param url - Google Fonts stylesheet URL
 * @returns Object with array of family names and sorted array of unique numeric weights
 */
export function parseGoogleFontsUrl(url: string): {
  families: string[];
  weights: number[];
} {
  const families: string[] = [];
  const weightsSet = new Set<number>();

  if (!url || typeof url !== 'string') {
    return { families, weights: [] };
  }

  try {
    const queryString = url.includes('?') ? url.split('?')[1] : url;
    const params = new URLSearchParams(queryString);
    const familyParams = params.getAll('family');

    for (const famParam of familyParams) {
      if (!famParam) continue;

      // Split into family name and weight specification
      // Examples: "Montserrat:wght@600;700", "Playfair+Display", "Roboto:ital,wght@0,400;1,700"
      const [namePart, ...specParts] = famParam.split(':');
      const familyName = decodeURIComponent(namePart.replace(/\+/g, ' ')).trim();

      if (familyName && !families.includes(familyName)) {
        families.push(familyName);
      }

      const specPart = specParts.join(':');
      if (specPart) {
        const weightMatches = specPart.match(/\b([1-9]00)\b/g);
        if (weightMatches) {
          weightMatches.forEach((w) => weightsSet.add(parseInt(w, 10)));
        }
      }
    }
  } catch {
    // Regex fallback if URLSearchParams fails or format is non-standard
    const familyRegex = /family=([^&:]+)(?::(?:ital,)?wght@([^&]+)|:([^&]+))?/g;
    let match: RegExpExecArray | null;
    while ((match = familyRegex.exec(url)) !== null) {
      const familyName = decodeURIComponent(match[1].replace(/\+/g, ' ')).trim();
      if (familyName && !families.includes(familyName)) {
        families.push(familyName);
      }
      const weightString = match[2] || match[3] || '';
      const weightMatches = weightString.match(/\b([1-9]00)\b/g);
      if (weightMatches) {
        weightMatches.forEach((w) => weightsSet.add(parseInt(w, 10)));
      }
    }
  }

  return {
    families,
    weights: Array.from(weightsSet).sort((a, b) => a - b),
  };
}

