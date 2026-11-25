import React, { useEffect } from "react";
import { useStoreSettings, useAllStoreSettings } from "@/hooks/useStoreSettings";
import type { ThemeConfig, TypographyConfig, BrandAssets } from "@/types/storeSettings";

export interface ThemeProviderProps {
  children: React.ReactNode;
}

/**
 * ThemeProvider component described in PRD Section 5.2.
 * Reads theme, typography, and brand asset configs from Supabase
 * and injects CSS custom properties onto the document root.
 */
export function ThemeProvider({ children }: ThemeProviderProps) {
  // Prime all store settings in a single bulk query (Layer 1 cache priming)
  useAllStoreSettings();

  const { data: themeConfig } = useStoreSettings<ThemeConfig>("theme_config");
  const { data: typographyConfig } = useStoreSettings<TypographyConfig>("typography_config");
  const { data: brandAssets } = useStoreSettings<BrandAssets>("brand_assets");

  // 1. ─── Color, Radius & Shadow Injection (depends on themeConfig) ───
  useEffect(() => {
    if (!themeConfig) return;

    const root = document.documentElement;
    const { colors, border_radius, shadows } = themeConfig;

    // Colors: --color-${key.replace(/_/g, '-')} = value
    if (colors) {
      Object.entries(colors).forEach(([key, value]) => {
        if (value) {
          root.style.setProperty(`--color-${key.replace(/_/g, "-")}`, value as string);
        }
      });

      // Backward & forward compatibility mappings for theme keys
      if (colors.text_primary) {
        root.style.setProperty("--color-text", colors.text_primary);
      } else if (colors.text) {
        root.style.setProperty("--color-text-primary", colors.text);
      }
      if (colors.bg_primary) {
        root.style.setProperty("--color-bg", colors.bg_primary);
      } else if (colors.bg) {
        root.style.setProperty("--color-bg-primary", colors.bg);
      }
      if (colors.border_default) {
        root.style.setProperty("--color-border", colors.border_default);
      } else if (colors.border) {
        root.style.setProperty("--color-border-default", colors.border);
      }
      if (colors.danger) {
        root.style.setProperty("--color-sale", colors.danger);
      } else if (colors.sale) {
        root.style.setProperty("--color-danger", colors.sale);
      }
      if (colors.rating_star) {
        root.style.setProperty("--color-rating", colors.rating_star);
      } else if (colors.rating) {
        root.style.setProperty("--color-rating-star", colors.rating);
      }
      if (colors.border_strong) {
        root.style.setProperty("--color-border-dark", colors.border_strong);
      }
      if (colors.paper) {
        root.style.setProperty("--color-bg-secondary", colors.paper);
      }
      if (colors.surface_muted) {
        root.style.setProperty("--color-bg-tertiary", colors.surface_muted);
      }
    }

    // Border Radius: --radius-${key} = value
    if (border_radius) {
      Object.entries(border_radius).forEach(([key, value]) => {
        if (value) {
          root.style.setProperty(`--radius-${key}`, value as string);
          if (key.includes("_")) {
            root.style.setProperty(`--radius-${key.replace(/_/g, "-")}`, value as string);
          }
        }
      });

      if (border_radius.pill) {
        root.style.setProperty("--radius-badge", border_radius.pill);
        root.style.setProperty("--radius-full", border_radius.pill);
      }
      if (border_radius.badge) {
        root.style.setProperty("--radius-pill", border_radius.badge);
      }
    }

    // Shadows: --shadow-${key.replace(/_/g, '-')} = value
    if (shadows) {
      Object.entries(shadows).forEach(([key, value]) => {
        if (value) {
          root.style.setProperty(`--shadow-${key.replace(/_/g, "-")}`, value as string);
        }
      });

      if (shadows.card) {
        root.style.setProperty("--shadow-card", shadows.card);
      }
      if (shadows.lift) {
        root.style.setProperty("--shadow-lift", shadows.lift);
        root.style.setProperty("--shadow-card-hover", shadows.lift);
      }
      if (shadows.sticker) {
        root.style.setProperty("--shadow-sticker", shadows.sticker);
      }
    }
  }, [themeConfig]);

  // 2. ─── Typography Injection (depends on typographyConfig) ───
  useEffect(() => {
    if (!typographyConfig) return;

    const root = document.documentElement;
    const { font_families, font_sizes, font_weights, line_heights, letter_spacing } = typographyConfig;

    // Font family variables
    if (font_families) {
      if (font_families.heading) {
        root.style.setProperty("--font-heading", `'${font_families.heading}', Georgia, serif`);
      }
      if (font_families.body) {
        root.style.setProperty("--font-body", `'${font_families.body}', system-ui, sans-serif`);
        root.style.setProperty("--font-primary", `'${font_families.body}', system-ui, sans-serif`);
        root.style.setProperty("--font-sans", `'${font_families.body}', system-ui, sans-serif`);
      }
      const handFont = (font_families as any).hand || font_families.accent;
      if (handFont) {
        root.style.setProperty("--font-hand", `'${handFont}', cursive`);
        root.style.setProperty("--font-accent", `'${handFont}', cursive`);
      }
      if (font_families.monospace) {
        root.style.setProperty("--font-mono", `'${font_families.monospace}', monospace`);
      }
    }

    // Font sizes: --fs-${key}
    if (font_sizes) {
      Object.entries(font_sizes).forEach(([key, value]) => {
        if (value) {
          root.style.setProperty(`--fs-${key}`, value as string);
          if (key.includes("_")) {
            root.style.setProperty(`--fs-${key.replace(/_/g, "-")}`, value as string);
          }
        }
      });
    }

    // Font weights: --fw-${key}
    if (font_weights) {
      Object.entries(font_weights).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          root.style.setProperty(`--fw-${key}`, String(value));
          if (key.includes("_")) {
            root.style.setProperty(`--fw-${key.replace(/_/g, "-")}`, String(value));
          }
        }
      });
    }

    // Line heights: --lh-${key}
    if (line_heights) {
      Object.entries(line_heights).forEach(([key, value]) => {
        if (value) {
          root.style.setProperty(`--lh-${key}`, value as string);
          if (key.includes("_")) {
            root.style.setProperty(`--lh-${key.replace(/_/g, "-")}`, value as string);
          }
        }
      });
    }

    // Letter spacing: --ls-${key}
    if (letter_spacing) {
      Object.entries(letter_spacing).forEach(([key, value]) => {
        if (value) {
          root.style.setProperty(`--ls-${key}`, value as string);
          if (key.includes("_")) {
            root.style.setProperty(`--ls-${key.replace(/_/g, "-")}`, value as string);
          }
        }
      });
    }
  }, [typographyConfig]);

  // 3. ─── Dynamic Google Fonts Loading (depends on typographyConfig?.google_fonts_import) ───
  useEffect(() => {
    if (!typographyConfig?.google_fonts_import) return;

    // Remove any existing dynamic google fonts link element
    const existingLink = document.getElementById("dynamic-google-fonts");
    if (existingLink) {
      existingLink.remove();
    }

    // Create new <link rel="stylesheet"> with the Google Fonts URL and append to document.head
    const link = document.createElement("link");
    link.id = "dynamic-google-fonts";
    link.rel = "stylesheet";
    link.href = typographyConfig.google_fonts_import;
    document.head.appendChild(link);

    // Cleanup on unmount or URL change
    return () => {
      const el = document.getElementById("dynamic-google-fonts");
      if (el) {
        el.remove();
      }
    };
  }, [typographyConfig?.google_fonts_import]);

  // 4. ─── Dynamic Favicon Injection (depends on brandAssets?.favicon) ───
  useEffect(() => {
    if (!brandAssets?.favicon) return;

    const { svg_url, ico_url, apple_touch_url } = brandAssets.favicon;

    // Update <link rel="icon" type="image/svg+xml"> href
    if (svg_url) {
      let svgLink = document.querySelector('link[rel="icon"][type="image/svg+xml"]') as HTMLLinkElement | null;
      if (!svgLink) {
        svgLink = document.createElement("link");
        svgLink.rel = "icon";
        svgLink.type = "image/svg+xml";
        document.head.appendChild(svgLink);
      }
      svgLink.href = svg_url;
    }

    // Update <link rel="icon" type="image/x-icon"> href
    if (ico_url) {
      let icoLink = document.querySelector('link[rel="icon"][type="image/x-icon"]') as HTMLLinkElement | null;
      if (!icoLink) {
        icoLink = document.createElement("link");
        icoLink.rel = "icon";
        icoLink.type = "image/x-icon";
        document.head.appendChild(icoLink);
      }
      icoLink.href = ico_url;
    }

    // Update <link rel="apple-touch-icon"> href
    if (apple_touch_url) {
      let appleLink = document.querySelector('link[rel="apple-touch-icon"]') as HTMLLinkElement | null;
      if (!appleLink) {
        appleLink = document.createElement("link");
        appleLink.rel = "apple-touch-icon";
        document.head.appendChild(appleLink);
      }
      appleLink.href = apple_touch_url;
    }
  }, [brandAssets?.favicon]);

  return <>{children}</>;
}

export default ThemeProvider;
