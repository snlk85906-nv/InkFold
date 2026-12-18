/**
 * Settings Validation Schemas
 *
 * Implements runtime data validation using Zod for store settings
 * per PRD Section 21.3.
 *
 * NOTE: Zod is installed (package.json: ^3.24.2).
 */

import { z } from 'zod';

/**
 * Validates hex color format (#RGB or #RRGGBB).
 */
export const themeColorSchema = z
  .string()
  .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'Must be a valid hex color (e.g. #00b67a or #000)');

/**
 * Validates theme configuration including color tokens, border radii, shadows, and transitions.
 */
export const themeConfigSchema = z.object({
  colors: z
    .object({
      primary: themeColorSchema,
      primary_hover: themeColorSchema,
      primary_dark: themeColorSchema.optional(),
      primary_light: themeColorSchema.optional(),
      primary_50: themeColorSchema.optional(),
      primary_100: themeColorSchema.optional(),
      primary_500: themeColorSchema.optional(),
      primary_600: themeColorSchema.optional(),
      primary_700: themeColorSchema.optional(),
      primary_800: themeColorSchema.optional(),
      primary_900: themeColorSchema.optional(),
      secondary: themeColorSchema.optional(),
      secondary_hover: themeColorSchema.optional(),
      accent: themeColorSchema.optional(),
      accent_hover: themeColorSchema.optional(),
      danger: themeColorSchema.optional(),
      danger_hover: themeColorSchema.optional(),
      success: themeColorSchema.optional(),
      warning: themeColorSchema.optional(),
      info: themeColorSchema.optional(),
      text_primary: themeColorSchema.optional(),
      text_secondary: themeColorSchema.optional(),
      text_muted: themeColorSchema.optional(),
      text_inverse: themeColorSchema.optional(),
      bg_primary: themeColorSchema.optional(),
      bg_secondary: themeColorSchema.optional(),
      bg_tertiary: themeColorSchema.optional(),
      bg_dark: themeColorSchema.optional(),
      bg_dark_secondary: themeColorSchema.optional(),
      border_default: themeColorSchema.optional(),
      border_light: themeColorSchema.optional(),
      border_focus: themeColorSchema.optional(),
      gradient_hero_from: themeColorSchema.optional(),
      gradient_hero_via: themeColorSchema.optional(),
      gradient_hero_to: themeColorSchema.optional(),
      rating_star: themeColorSchema.optional(),
      discount_badge: themeColorSchema.optional(),
      free_shipping_bar: themeColorSchema.optional(),
    })
    .passthrough(),
  border_radius: z.record(z.string()).optional(),
  shadows: z.record(z.string()).optional(),
  transitions: z.record(z.string()).optional(),
});

/**
 * Validates store business information, contact channels, and address.
 */
export const storeInfoSchema = z.object({
  store_name: z
    .string()
    .min(1, 'Store name is required')
    .max(100, 'Store name must be 100 characters or fewer'),
  tagline: z.string().max(200, 'Tagline must be 200 characters or fewer').optional(),
  legal_name: z.string().max(200, 'Legal name must be 200 characters or fewer').optional(),
  contact_email: z.string().email('Contact email must be a valid email address'),
  support_email: z.string().email('Support email must be a valid email address').optional().or(z.literal('')),
  contact_phone: z
    .string()
    .min(10, 'Contact phone must be at least 10 characters')
    .max(20, 'Contact phone must be 20 characters or fewer'),
  whatsapp_number: z
    .string()
    .regex(/^\+?\d{10,15}$/, 'WhatsApp number must be 10 to 15 digits (e.g. 919876543210)')
    .optional()
    .or(z.literal('')),
  whatsapp_prefilled_message: z.string().max(500).optional(),
  address: z
    .object({
      line1: z.string().optional(),
      line2: z.string().optional(),
      city: z.string().optional(),
      state: z.string().optional(),
      pincode: z.string().optional(),
      country: z.string().optional(),
    })
    .optional(),
  social_links: z.record(z.string()).optional(),
  business_hours: z.string().optional(),
  currency: z.string().default('INR').optional(),
  currency_symbol: z.string().default('₹').optional(),
  locale: z.string().default('en-IN').optional(),
});

/**
 * Validates default SEO metadata, templates, and canonical URLs.
 */
export const seoDefaultsSchema = z.object({
  title_template: z
    .string()
    .min(1, 'Title template is required')
    .max(200, 'Title template cannot exceed 200 characters'),
  default_title: z
    .string()
    .min(1, 'Default title is required')
    .max(70, 'Default title must be 70 characters or fewer for optimal SEO display'),
  default_description: z
    .string()
    .min(1, 'Default description is required')
    .max(160, 'Default description must be 160 characters or fewer for search snippet display'),
  default_keywords: z.array(z.string()).optional(),
  canonical_base_url: z
    .string()
    .url('Canonical base URL must be a valid URL (e.g. https://cervicalpro.in)'),
  og_defaults: z
    .object({
      site_name: z.string().optional(),
      type: z.string().optional(),
      image: z.string().url('OG image must be a valid URL').optional().or(z.literal('')),
      image_width: z.number().optional(),
      image_height: z.number().optional(),
      locale: z.string().optional(),
    })
    .optional(),
  twitter: z
    .object({
      card_type: z.string().optional(),
      site_handle: z.string().optional(),
      creator_handle: z.string().optional(),
    })
    .optional(),
  robots: z
    .object({
      index: z.boolean().optional(),
      follow: z.boolean().optional(),
      additional: z.string().optional(),
    })
    .optional(),
  structured_data: z.record(z.any()).optional(),
  sitemap: z.record(z.any()).optional(),
});

/**
 * Validates custom scripts injected into header and body, guarding against dangerous patterns.
 */
export const customScriptsSchema = z
  .object({
    head_scripts: z
      .string()
      .max(10000, 'Head scripts max length is 10,000 characters')
      .optional()
      .default(''),
    body_start_scripts: z
      .string()
      .max(10000, 'Body start scripts max length is 10,000 characters')
      .optional()
      .default(''),
    body_end_scripts: z
      .string()
      .max(10000, 'Body end scripts max length is 10,000 characters')
      .optional()
      .default(''),
  })
  .refine(
    (data) => {
      // Disallow dangerous or destructive code patterns (case-insensitive)
      const dangerousPatterns = [
        'eval(',
        'new function',
        'document.write',
        'document.cookie',
        'localstorage.clear',
        'sessionstorage.clear',
        'indexeddb.deletedatabase',
        'javascript:',
        'vbscript:',
      ];
      const combined = `${data.head_scripts || ''}${data.body_start_scripts || ''}${data.body_end_scripts || ''}`.toLowerCase();
      return !dangerousPatterns.some((pattern) => combined.includes(pattern));
    },
    {
      message:
        'Scripts contain potentially dangerous operations (eval, cookie access, or storage wipes)',
    }
  );

/**
 * Registry of setting schemas by key.
 */
export const SETTINGS_SCHEMAS: Record<string, z.ZodTypeAny> = {
  theme_config: themeConfigSchema,
  store_info: storeInfoSchema,
  seo_defaults: seoDefaultsSchema,
  custom_scripts: customScriptsSchema,
};

/**
 * Validates an arbitrary store setting against its schema if registered.
 *
 * @param key - The setting key (e.g. 'theme_config', 'store_info', etc.)
 * @param value - The value to validate
 * @returns Object with boolean valid status and an array of error messages if invalid
 */
export function validateSetting<K extends string>(
  key: K,
  value: unknown
): { valid: boolean; errors: string[] } {
  const schema = SETTINGS_SCHEMAS[key];

  if (!schema) {
    // If no schema is registered for this specific key, consider it valid
    return { valid: true, errors: [] };
  }

  const result = schema.safeParse(value);

  if (result.success) {
    return { valid: true, errors: [] };
  }

  const errors = result.error.errors.map((err) => {
    const path = err.path.length > 0 ? `${err.path.join('.')}: ` : '';
    return `${path}${err.message}`;
  });

  return { valid: false, errors };
}

// Inferred TypeScript types
export type ThemeConfigInput = z.infer<typeof themeConfigSchema>;
export type StoreInfoInput = z.infer<typeof storeInfoSchema>;
export type SeoDefaultsInput = z.infer<typeof seoDefaultsSchema>;
export type CustomScriptsInput = z.infer<typeof customScriptsSchema>;

