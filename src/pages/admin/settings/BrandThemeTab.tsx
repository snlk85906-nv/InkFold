import React, { useState } from "react";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useUpdateStoreSetting } from "@/hooks/useAdminSettings";
import type { ThemeConfig, TypographyConfig, BrandAssets } from "@/types/storeSettings";
import {
  DEFAULT_THEME_CONFIG,
  DEFAULT_TYPOGRAPHY_CONFIG,
  DEFAULT_BRAND_ASSETS,
} from "@/config/defaultStoreSettings";
import { toast } from "sonner";
import {
  Palette,
  Type,
  Image as ImageIcon,
  Save,
  Loader2,
  RefreshCw,
  Eye,
  Star,
  Check,
} from "lucide-react";

const POPULAR_GOOGLE_FONTS = [
  "Montserrat",
  "Inter",
  "Poppins",
  "Roboto",
  "Open Sans",
  "Lato",
  "Nunito",
  "Raleway",
  "Playfair Display",
  "Merriweather",
  "Plus Jakarta Sans",
  "Outfit",
  "Space Grotesk",
  "Urbanist",
];

interface ColorPickerFieldProps {
  label: string;
  description?: string;
  value: string;
  onChange: (value: string) => void;
}

function ColorPickerField({
  label,
  description,
  value,
  onChange,
}: ColorPickerFieldProps) {
  // Normalize value for native <input type="color"> (requires standard 7-char #RRGGBB)
  const isValidHex = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(value || "");
  const pickerValue = isValidHex
    ? value.length === 4
      ? `#${value[1]}${value[1]}${value[2]}${value[2]}${value[3]}${value[3]}`
      : value
    : "#000000";

  return (
    <div className="space-y-1.5 rounded-xl border border-slate-200/90 bg-white p-3 shadow-2xs hover:border-slate-300 transition-colors">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold text-slate-800 tracking-tight">{label}</label>
        {description && (
          <span className="text-[10px] text-slate-400 font-medium">{description}</span>
        )}
      </div>

      <div className="flex items-center gap-2.5">
        {/* Clickable Custom Color Swatch */}
        <div className="relative group shrink-0">
          <div
            className="h-10 w-10 shrink-0 rounded-xl border border-slate-300/80 shadow-xs transition-transform group-hover:scale-105 group-active:scale-95 cursor-pointer ring-1 ring-black/5"
            style={{ backgroundColor: isValidHex ? value : "#00b67a" }}
          />
          {/* Overlay hidden native picker that activates on swatch click */}
          <input
            type="color"
            value={pickerValue}
            onChange={(e) => onChange(e.target.value)}
            className="absolute inset-0 h-full w-full opacity-0 cursor-pointer"
            title={`Pick ${label}`}
          />
        </div>

        {/* Hex Text Input */}
        <div className="relative flex-1">
          <input
            type="text"
            value={value}
            onChange={(e) => {
              let val = e.target.value.trim();
              if (val && !val.startsWith("#")) val = `#${val}`;
              onChange(val);
            }}
            placeholder="#000000"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 font-mono text-xs font-bold uppercase tracking-wider text-slate-800 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition"
          />
        </div>
      </div>
    </div>
  );
}

export function BrandThemeTab() {
  const { data: dbTheme } = useStoreSettings<ThemeConfig>("theme_config");
  const { data: dbTypography } = useStoreSettings<TypographyConfig>("typography_config");
  const { data: dbAssets } = useStoreSettings<BrandAssets>("brand_assets");

  const updateSettingMutation = useUpdateStoreSetting();

  // Local editable state initialized with database or defaults
  const [theme, setTheme] = useState<ThemeConfig>(dbTheme || DEFAULT_THEME_CONFIG);
  const [typography, setTypography] = useState<TypographyConfig>(dbTypography || DEFAULT_TYPOGRAPHY_CONFIG);
  const [assets, setAssets] = useState<BrandAssets>(dbAssets || DEFAULT_BRAND_ASSETS);
  const [subTab, setSubTab] = useState<"colors" | "typography" | "assets">("colors");
  const [isSaving, setIsSaving] = useState(false);

  // Sync state if db changes with equality guards to avoid redundant renders
  const prevThemeRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (dbTheme) {
      const serialized = JSON.stringify(dbTheme);
      if (prevThemeRef.current !== serialized) {
        prevThemeRef.current = serialized;
        setTheme(dbTheme);
      }
    }
  }, [dbTheme]);

  const prevTypographyRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (dbTypography) {
      const serialized = JSON.stringify(dbTypography);
      if (prevTypographyRef.current !== serialized) {
        prevTypographyRef.current = serialized;
        setTypography(dbTypography);
      }
    }
  }, [dbTypography]);

  const prevAssetsRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (dbAssets) {
      const serialized = JSON.stringify(dbAssets);
      if (prevAssetsRef.current !== serialized) {
        prevAssetsRef.current = serialized;
        setAssets(dbAssets);
      }
    }
  }, [dbAssets]);

  const handleColorChange = (key: keyof ThemeConfig["colors"], value: string) => {
    setTheme((prev) => ({
      ...prev,
      colors: {
        ...prev.colors,
        [key]: value,
      },
    }));
  };

  const handleTypographyFamilyChange = (type: "heading" | "body" | "accent", fontName: string) => {
    const updatedFamilies = {
      ...typography.font_families,
      [type]: fontName,
    };

    // Auto-generate Google Fonts import URL
    const headingFont = type === "heading" ? fontName : typography.font_families.heading;
    const bodyFont = type === "body" ? fontName : typography.font_families.body;

    const familiesParam =
      headingFont === bodyFont
        ? `family=${headingFont.replace(/ /g, "+")}:wght@400;500;600;700;800`
        : `family=${bodyFont.replace(/ /g, "+")}:wght@400;500;600;700&family=${headingFont.replace(/ /g, "+")}:wght@600;700;800`;

    const googleImport = `https://fonts.googleapis.com/css2?${familiesParam}&display=swap`;

    setTypography((prev) => ({
      ...prev,
      font_families: updatedFamilies,
      google_fonts_import: googleImport,
    }));
  };

  const handleSaveAll = async () => {
    setIsSaving(true);
    try {
      await Promise.all([
        updateSettingMutation.mutateAsync({ key: "theme_config", value: theme }),
        updateSettingMutation.mutateAsync({ key: "typography_config", value: typography }),
        updateSettingMutation.mutateAsync({ key: "brand_assets", value: assets }),
      ]);
      toast.success("Theme, typography, and brand assets saved successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to save theme settings");
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetDefaults = () => {
    if (confirm("Reset all theme, typography, and logo settings to system defaults?")) {
      setTheme(DEFAULT_THEME_CONFIG);
      setTypography(DEFAULT_TYPOGRAPHY_CONFIG);
      setAssets(DEFAULT_BRAND_ASSETS);
      toast.info("Settings reset to defaults. Click 'Save Changes' to persist.");
    }
  };

  return (
    <div className="space-y-6">
      {/* ── Subtabs & Actions ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab("colors")}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
              subTab === "colors"
                ? "bg-emerald-600 text-white shadow-sm"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <Palette className="h-4 w-4" />
            Brand Colors & Tokens
          </button>
          <button
            type="button"
            onClick={() => setSubTab("typography")}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
              subTab === "typography"
                ? "bg-emerald-600 text-white shadow-sm"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <Type className="h-4 w-4" />
            Typography & Fonts
          </button>
          <button
            type="button"
            onClick={() => setSubTab("assets")}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
              subTab === "assets"
                ? "bg-emerald-600 text-white shadow-sm"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <ImageIcon className="h-4 w-4" />
            Logos & Favicons
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={handleSaveAll}
            disabled={isSaving}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-xs font-bold text-white hover:bg-emerald-700 shadow-md transition disabled:opacity-50"
          >
            {isSaving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save Brand & Theme
          </button>
        </div>
      </div>

      {/* ── SUBTAB 1: BRAND COLORS ── */}
      {subTab === "colors" && (
        <div className="space-y-6">
          {/* 1. Primary Colors */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Palette className="h-4 w-4 text-emerald-600" />
                Primary Brand Colors
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                These colors define primary buttons, accents, icons, and hero gradients on the customer storefront.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <ColorPickerField
                label="Primary Brand Color"
                description="Buttons & Links"
                value={theme.colors.primary}
                onChange={(val) => handleColorChange("primary", val)}
              />
              <ColorPickerField
                label="Primary Hover State"
                description="Hover interactions"
                value={theme.colors.primary_hover}
                onChange={(val) => handleColorChange("primary_hover", val)}
              />
              <ColorPickerField
                label="Secondary / Success"
                description="Highlights & ticks"
                value={theme.colors.secondary}
                onChange={(val) => handleColorChange("secondary", val)}
              />
              <ColorPickerField
                label="Accent / Urgency"
                description="Badges & timers"
                value={theme.colors.accent}
                onChange={(val) => handleColorChange("accent", val)}
              />
            </div>
          </div>

          {/* 2. Text & Feedback Colors */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Text & Feedback Colors</h3>
              <p className="text-xs text-slate-500 mt-0.5">Control body typography contrast, review stars, and alerts.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <ColorPickerField
                label="Primary Text"
                description="Headings & body"
                value={theme.colors.text_primary}
                onChange={(val) => handleColorChange("text_primary", val)}
              />
              <ColorPickerField
                label="Secondary Text"
                description="Subtitles & captions"
                value={theme.colors.text_secondary}
                onChange={(val) => handleColorChange("text_secondary", val)}
              />
              <ColorPickerField
                label="Danger / Error"
                description="Validation & alerts"
                value={theme.colors.danger}
                onChange={(val) => handleColorChange("danger", val)}
              />
              <ColorPickerField
                label="Rating Star Color"
                description="Customer reviews"
                value={theme.colors.rating_star}
                onChange={(val) => handleColorChange("rating_star", val)}
              />
            </div>
          </div>

          {/* 3. Surface & Background Colors */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Surfaces & Boundaries</h3>
              <p className="text-xs text-slate-500 mt-0.5">Configure backgrounds and dividing borders across storefront sections.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <ColorPickerField
                label="Storefront Background"
                description="Main page canvas"
                value={theme.colors.bg_primary}
                onChange={(val) => handleColorChange("bg_primary", val)}
              />
              <ColorPickerField
                label="Card Background"
                description="Product cards & containers"
                value={theme.colors.bg_secondary}
                onChange={(val) => handleColorChange("bg_secondary", val)}
              />
              <ColorPickerField
                label="Dark Sections"
                description="Footer & dark hero"
                value={theme.colors.bg_dark}
                onChange={(val) => handleColorChange("bg_dark", val)}
              />
              <ColorPickerField
                label="Default Border"
                description="Dividers & outlines"
                value={theme.colors.border_default}
                onChange={(val) => handleColorChange("border_default", val)}
              />
            </div>
          </div>

          {/* 4. Marketing & Badge Colors */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Conversion & Badge Tokens</h3>
              <p className="text-xs text-slate-500 mt-0.5">Colors for discount callouts, free shipping bar, and hero gradients.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <ColorPickerField
                label="Discount Badge"
                description="Sale pill on cards"
                value={theme.colors.discount_badge}
                onChange={(val) => handleColorChange("discount_badge", val)}
              />
              <ColorPickerField
                label="Free Shipping Bar"
                description="Progress indicator"
                value={theme.colors.free_shipping_bar}
                onChange={(val) => handleColorChange("free_shipping_bar", val)}
              />
              <ColorPickerField
                label="Hero Gradient (Start)"
                description="Top banner gradient"
                value={theme.colors.gradient_hero_from}
                onChange={(val) => handleColorChange("gradient_hero_from", val)}
              />
              <ColorPickerField
                label="Hero Gradient (End)"
                description="Top banner gradient"
                value={theme.colors.gradient_hero_to}
                onChange={(val) => handleColorChange("gradient_hero_to", val)}
              />
            </div>
          </div>

          {/* 5. Live Component Preview */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Eye className="h-4 w-4 text-emerald-600" />
              Storefront UI Live Preview
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-6 rounded-2xl border border-slate-100 bg-slate-50/70">
              {/* Buttons & Badges */}
              <div className="space-y-4 md:col-span-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Buttons & Badges</div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    style={{ backgroundColor: theme.colors.primary, color: "#ffffff" }}
                    className="px-5 py-2.5 rounded-xl font-bold text-xs shadow-md transition hover:opacity-90"
                  >
                    Primary Add to Cart
                  </button>
                  <button
                    type="button"
                    style={{
                      border: `2px solid ${theme.colors.primary}`,
                      color: theme.colors.primary,
                      backgroundColor: "transparent",
                    }}
                    className="px-5 py-2.5 rounded-xl font-bold text-xs hover:bg-slate-100/50"
                  >
                    Outline CTA Button
                  </button>
                  <span
                    style={{ backgroundColor: theme.colors.accent, color: "#ffffff" }}
                    className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider shadow-xs"
                  >
                    Flash Deal Badge
                  </span>
                  <span
                    style={{ backgroundColor: theme.colors.discount_badge || theme.colors.danger, color: "#ffffff" }}
                    className="px-3 py-1 rounded-full text-xs font-bold text-white shadow-xs"
                  >
                    40% OFF
                  </span>
                </div>

                {/* Rating Stars */}
                <div className="flex items-center gap-2 pt-2">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className="h-4 w-4 fill-current"
                        style={{ color: theme.colors.rating_star }}
                      />
                    ))}
                  </div>
                  <span className="text-xs font-bold text-slate-700">4.9 / 5.0 (2,410+ Reviews)</span>
                </div>
              </div>

              {/* Sample Product Card */}
              <div
                className="rounded-2xl border p-4 shadow-sm space-y-3"
                style={{
                  backgroundColor: theme.colors.bg_secondary || "#ffffff",
                  borderColor: theme.colors.border_default || "#e2e8f0",
                }}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full"
                    style={{ backgroundColor: theme.colors.discount_badge, color: "#ffffff" }}
                  >
                    Save ₹1,500
                  </span>
                  <span className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1">
                    <Check className="h-3 w-3" /> In Stock
                  </span>
                </div>
                <div>
                  <h4
                    className="text-xs font-bold"
                    style={{ color: theme.colors.text_primary }}
                  >
                    Cervical Traction Device Pro
                  </h4>
                  <p
                    className="text-[11px] mt-0.5"
                    style={{ color: theme.colors.text_secondary }}
                  >
                    Doctor recommended cervical spine decompression
                  </p>
                </div>
                <div className="flex items-baseline gap-2 pt-1">
                  <span
                    className="text-sm font-extrabold"
                    style={{ color: theme.colors.text_primary }}
                  >
                    ₹3,499
                  </span>
                  <span
                    className="text-xs line-through"
                    style={{ color: theme.colors.text_secondary }}
                  >
                    ₹4,999
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── SUBTAB 2: TYPOGRAPHY ── */}
      {subTab === "typography" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Type className="h-4 w-4 text-emerald-600" />
                Google Fonts & Typeface Selection
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Fonts are dynamically streamed from Google Fonts and applied globally to headings and body text.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* Heading Font */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">
                  Heading Font Family (h1–h6, titles)
                </label>
                <select
                  value={typography.font_families.heading}
                  onChange={(e) => handleTypographyFamilyChange("heading", e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-800"
                >
                  {POPULAR_GOOGLE_FONTS.map((font) => (
                    <option key={font} value={font}>
                      {font}
                    </option>
                  ))}
                </select>
              </div>

              {/* Body Font */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">
                  Body Font Family (paragraphs, buttons, tables)
                </label>
                <select
                  value={typography.font_families.body}
                  onChange={(e) => handleTypographyFamilyChange("body", e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-800"
                >
                  {POPULAR_GOOGLE_FONTS.map((font) => (
                    <option key={font} value={font}>
                      {font}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Google Fonts Import URL */}
            <div className="space-y-2 pt-2">
              <label className="text-xs font-bold text-slate-700 block">
                Google Fonts Import URL (Auto-Generated)
              </label>
              <input
                type="text"
                value={typography.google_fonts_import}
                onChange={(e) =>
                  setTypography((prev) => ({ ...prev, google_fonts_import: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono text-slate-600"
              />
            </div>
          </div>

          {/* Typography Live Preview */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Eye className="h-4 w-4 text-emerald-600" />
              Live Typography Rendering Preview
            </h3>
            <div
              className="p-6 rounded-2xl border border-slate-100 bg-slate-50 space-y-4"
              style={{ fontFamily: `'${typography.font_families.body}', sans-serif` }}
            >
              <h1
                style={{
                  fontFamily: `'${typography.font_families.heading}', sans-serif`,
                  fontSize: typography.font_sizes.h1,
                  lineHeight: typography.line_heights.heading,
                }}
                className="font-extrabold text-slate-900"
              >
                Cervical Traction & Spine Relief
              </h1>
              <h2
                style={{
                  fontFamily: `'${typography.font_families.heading}', sans-serif`,
                  fontSize: typography.font_sizes.h2,
                }}
                className="font-bold text-slate-800"
              >
                Doctor-Engineered Wellness for Modern Living
              </h2>
              <p
                style={{
                  fontSize: typography.font_sizes.body,
                  lineHeight: typography.line_heights.body,
                }}
                className="text-slate-600 max-w-2xl"
              >
                Experience therapeutic cervical decompression from the comfort of home. Restores
                the natural lordotic curvature, relieves pinched nerves, and decompresses spinal
                discs safely in under 15 minutes a day.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── SUBTAB 3: LOGOS & ASSETS ── */}
      {subTab === "assets" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ImageIcon className="h-4 w-4 text-emerald-600" />
                Store Brand Logo Assets
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Upload your store logo or provide an image URL. If empty, the system automatically renders
                the dynamic coded logo using your store name.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* Primary Logo */}
              <div className="space-y-2 rounded-xl border border-slate-200 p-4 bg-slate-50/50">
                <label className="text-xs font-bold text-slate-700 block">
                  Primary Logo URL (Full Color)
                </label>
                <input
                  type="text"
                  placeholder="https://.../logo.png or SVG"
                  value={assets.logo.primary_url}
                  onChange={(e) =>
                    setAssets((prev) => ({
                      ...prev,
                      logo: { ...prev.logo, primary_url: e.target.value },
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                />
                {assets.logo.primary_url && (
                  <div className="mt-2 p-2 border border-slate-200 rounded-lg bg-white inline-block">
                    <img src={assets.logo.primary_url} alt="Logo Preview" className="h-8 object-contain" />
                  </div>
                )}
              </div>

              {/* White Logo */}
              <div className="space-y-2 rounded-xl border border-slate-200 p-4 bg-slate-50/50">
                <label className="text-xs font-bold text-slate-700 block">
                  White Logo URL (For Dark Footer / Hero)
                </label>
                <input
                  type="text"
                  placeholder="https://.../logo-white.png"
                  value={assets.logo.white_url}
                  onChange={(e) =>
                    setAssets((prev) => ({
                      ...prev,
                      logo: { ...prev.logo, white_url: e.target.value },
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                />
              </div>

              {/* Alt Text */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">Logo Alt Text</label>
                <input
                  type="text"
                  value={assets.logo.alt_text}
                  onChange={(e) =>
                    setAssets((prev) => ({
                      ...prev,
                      logo: { ...prev.logo, alt_text: e.target.value },
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                />
              </div>

              {/* Display Dimensions */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Width (px)</label>
                  <input
                    type="number"
                    value={assets.logo.width}
                    onChange={(e) =>
                      setAssets((prev) => ({
                        ...prev,
                        logo: { ...prev.logo, width: Number(e.target.value) || 160 },
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Height (px)</label>
                  <input
                    type="number"
                    value={assets.logo.height}
                    onChange={(e) =>
                      setAssets((prev) => ({
                        ...prev,
                        logo: { ...prev.logo, height: Number(e.target.value) || 40 },
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Favicons & Social Share */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Favicon & Open Graph Image</h3>
              <p className="text-xs text-slate-500 mt-0.5">Browser tab icon and social media preview card banner.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">Favicon SVG / ICO URL</label>
                <input
                  type="text"
                  placeholder="https://.../favicon.svg"
                  value={assets.favicon.svg_url}
                  onChange={(e) =>
                    setAssets((prev) => ({
                      ...prev,
                      favicon: { ...prev.favicon, svg_url: e.target.value },
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">Default Open Graph (OG) Image URL</label>
                <input
                  type="text"
                  placeholder="https://.../og-banner.jpg (1200x630)"
                  value={assets.og_default_image}
                  onChange={(e) =>
                    setAssets((prev) => ({ ...prev, og_default_image: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default BrandThemeTab;

