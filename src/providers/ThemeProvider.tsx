import React, { useEffect } from "react";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import type { ThemeConfig, TypographyConfig, BrandAssets } from "@/types/storeSettings";

export interface ThemeProviderProps {
  children: React.ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const { data: themeConfig } = useStoreSettings<ThemeConfig>("theme_config");
  const { data: typographyConfig } = useStoreSettings<TypographyConfig>("typography_config");
  const { data: brandAssets } = useStoreSettings<BrandAssets>("brand_assets");

  // 1. ─── Inject Color, Radius, Shadow Variables ───
  useEffect(() => {
    if (!themeConfig) return;

    const root = document.documentElement;
    const { colors, border_radius, shadows } = themeConfig;

    // Colors
    if (colors) {
      Object.entries(colors).forEach(([key, value]) => {
        if (value) {
          root.style.setProperty(`--color-${key.replace(/_/g, "-")}`, value as string);
        }
      });
    }

    // Border Radius
    if (border_radius) {
      Object.entries(border_radius).forEach(([key, value]) => {
        if (value) {
          root.style.setProperty(`--radius-${key.replace(/_/g, "-")}`, value as string);
        }
      });
    }

    // Shadows
    if (shadows) {
      Object.entries(shadows).forEach(([key, value]) => {
        if (value) {
          root.style.setProperty(`--shadow-${key.replace(/_/g, "-")}`, value as string);
        }
      });
    }
  }, [themeConfig]);

  // 2. ─── Inject Typography CSS Variables ───
  useEffect(() => {
    if (!typographyConfig) return;

    const root = document.documentElement;
    const { font_families, font_sizes, font_weights, line_heights, letter_spacing } = typographyConfig;

    // Font Families
    if (font_families) {
      if (font_families.heading) {
        root.style.setProperty("--font-heading", `'${font_families.heading}', system-ui, sans-serif`);
      }
      if (font_families.body) {
        root.style.setProperty("--font-body", `'${font_families.body}', system-ui, sans-serif`);
        root.style.setProperty("--font-primary", `'${font_families.body}', system-ui, sans-serif`);
        root.style.setProperty("--font-sans", `'${font_families.body}', system-ui, sans-serif`);
      }
      if (font_families.accent) {
        root.style.setProperty("--font-accent", `'${font_families.accent}', system-ui, sans-serif`);
      }
      if (font_families.monospace) {
        root.style.setProperty("--font-mono", `'${font_families.monospace}', monospace`);
      }
    }

    // Font Sizes
    if (font_sizes) {
      Object.entries(font_sizes).forEach(([key, value]) => {
        if (value) {
          root.style.setProperty(`--fs-${key.replace(/_/g, "-")}`, value as string);
        }
      });
    }

    // Font Weights
    if (font_weights) {
      Object.entries(font_weights).forEach(([key, value]) => {
        if (value) {
          root.style.setProperty(`--fw-${key.replace(/_/g, "-")}`, String(value));
        }
      });
    }

    // Line Heights
    if (line_heights) {
      Object.entries(line_heights).forEach(([key, value]) => {
        if (value) {
          root.style.setProperty(`--lh-${key.replace(/_/g, "-")}`, value as string);
        }
      });
    }

    // Letter Spacing
    if (letter_spacing) {
      Object.entries(letter_spacing).forEach(([key, value]) => {
        if (value) {
          root.style.setProperty(`--ls-${key.replace(/_/g, "-")}`, value as string);
        }
      });
    }
  }, [typographyConfig]);

  // 3. ─── Dynamic Google Fonts Loading ───
  useEffect(() => {
    if (!typographyConfig?.google_fonts_import) return;

    const existingLink = document.getElementById("dynamic-google-fonts") as HTMLLinkElement | null;
    if (existingLink && existingLink.href === typographyConfig.google_fonts_import) {
      return;
    }

    if (existingLink) {
      existingLink.remove();
    }

    const link = document.createElement("link");
    link.id = "dynamic-google-fonts";
    link.rel = "stylesheet";
    link.href = typographyConfig.google_fonts_import;
    document.head.appendChild(link);
  }, [typographyConfig?.google_fonts_import]);

  // 4. ─── Dynamic Favicon Injection ───
  useEffect(() => {
    if (!brandAssets?.favicon) return;

    const { svg_url, ico_url, apple_touch_url } = brandAssets.favicon;

    // SVG Favicon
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

    // ICO Favicon
    if (ico_url) {
      let icoLink = document.querySelector('link[rel="icon"]:not([type="image/svg+xml"])') as HTMLLinkElement | null;
      if (!icoLink) {
        icoLink = document.createElement("link");
        icoLink.rel = "icon";
        icoLink.type = "image/x-icon";
        document.head.appendChild(icoLink);
      }
      icoLink.href = ico_url;
    }

    // Apple Touch Icon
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

