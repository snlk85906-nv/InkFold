
import React, { useState, useEffect, useRef } from "react";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useUpdateStoreSetting } from "@/hooks/useAdminSettings";
import type {
  ThemeConfig,
  TypographyConfig,
  BrandAssets,
} from "@/types/storeSettings";
import {
  DEFAULT_THEME_CONFIG,
  DEFAULT_TYPOGRAPHY_CONFIG,
  DEFAULT_BRAND_ASSETS,
} from "@/config/defaultStoreSettings";
import { POPULAR_FONTS, buildGoogleFontsUrl } from "@/utils/googleFonts";
import {
  generateColorScale,
  generateHoverColor,
  getContrastRatio,
  meetsWCAG_AA,
} from "@/utils/colorScale";
import { uploadBrandAsset } from "@/utils/supabaseStorage";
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
  Sparkles,
  Upload,
  Trash2,
  AlertCircle,
  ShieldCheck,
  Sliders,
  ExternalLink,
  Layers,
} from "lucide-react";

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
        {/* Clickable Custom Color Swatch with overlaid native color input */}
        <div className="relative group shrink-0">
          <div
            className="h-10 w-10 shrink-0 rounded-xl border border-slate-300/80 shadow-xs transition-transform group-hover:scale-105 group-active:scale-95 cursor-pointer ring-1 ring-black/5"
            style={{ backgroundColor: isValidHex ? value : "#00b67a" }}
          />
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
            value={value || ""}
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

interface AssetUploadFieldProps {
  label: string;
  description: string;
  value: string;
  onChange: (url: string) => void;
  folder?: string;
  accept?: string;
  previewBackground?: "light" | "dark" | "checkered";
  recommendedSize?: string;
}

function AssetUploadField({
  label,
  description,
  value,
  onChange,
  folder = "logos",
  accept = "image/*",
  previewBackground = "light",
  recommendedSize,
}: AssetUploadFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const result = await uploadBrandAsset(file, folder);
      if (result.error) {
        toast.error(`Upload failed: ${result.error}`);
      } else if (result.url) {
        onChange(result.url);
        toast.success(`Asset "${file.name}" uploaded successfully!`);
      }
    } catch (err: any) {
      toast.error(err.message || "Upload failed");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const bgClasses = {
    light: "bg-slate-50 border-slate-200",
    dark: "bg-slate-950 border-slate-800 text-white",
    checkered: "bg-slate-100 border-slate-200",
  }[previewBackground];

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
      <div className="flex items-start justify-between gap-2">
        <div>
          <label className="text-xs font-bold text-slate-800 block">{label}</label>
          <p className="text-[11px] text-slate-400 mt-0.5">{description}</p>
          {recommendedSize && (
            <span className="inline-block mt-1 text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md font-semibold">
              {recommendedSize}
            </span>
          )}
        </div>

        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 transition"
            title="Remove asset"
          >
            <Trash2 className="h-3 w-3" />
            <span>Remove</span>
          </button>
        )}
      </div>

      {/* Asset Preview Box */}
      <div
        className={`flex h-20 w-full items-center justify-center rounded-xl border p-2 transition-all ${bgClasses}`}
      >
        {value ? (
          <img
            src={value}
            alt={label}
            className="max-h-full max-w-full object-contain"
            onError={(e) => {
              (e.target as HTMLElement).style.display = "none";
            }}
          />
        ) : (
          <div className="flex flex-col items-center justify-center gap-1 text-slate-400">
            <ImageIcon className="h-5 w-5 opacity-40" />
            <span className="text-[10px] font-medium">No image uploaded</span>
          </div>
        )}
      </div>

      {/* Upload Controls & URL fallback */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept={accept}
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white shadow-xs hover:bg-slate-800 transition disabled:opacity-50 cursor-pointer"
          >
            {isUploading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Uploading to Supabase...</span>
              </>
            ) : (
              <>
                <Upload className="h-3.5 w-3.5" />
                <span>Upload New File</span>
              </>
            )}
          </button>
        </div>

        <input
          type="text"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Or paste public asset URL..."
          className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 font-mono text-[11px] text-slate-700 focus:bg-white focus:border-emerald-500 focus:outline-none"
        />
      </div>
    </div>
  );
}

export function BrandThemeTab() {
  const { data: dbTheme } = useStoreSettings<ThemeConfig>("theme_config");
  const { data: dbTypography } = useStoreSettings<TypographyConfig>("typography_config");
  const { data: dbAssets } = useStoreSettings<BrandAssets>("brand_assets");

  // Specific mutation hooks for each key
  const updateThemeMutation = useUpdateStoreSetting("theme_config");
  const updateTypographyMutation = useUpdateStoreSetting("typography_config");
  const updateAssetsMutation = useUpdateStoreSetting("brand_assets");

  const [theme, setTheme] = useState<ThemeConfig>(dbTheme || DEFAULT_THEME_CONFIG);
  const [typography, setTypography] = useState<TypographyConfig>(dbTypography || DEFAULT_TYPOGRAPHY_CONFIG);
  const [assets, setAssets] = useState<BrandAssets>(dbAssets || DEFAULT_BRAND_ASSETS);
  const [subTab, setSubTab] = useState<"colors" | "typography" | "assets">("colors");

  // State to track if primary color has changed and can generate a scale
  const [generatedScalePreview, setGeneratedScalePreview] = useState<Record<string, string> | null>(null);

  // Sync state if database data updates
  const prevThemeRef = useRef<string | null>(null);
  useEffect(() => {
    if (dbTheme) {
      const serialized = JSON.stringify(dbTheme);
      if (prevThemeRef.current !== serialized) {
        prevThemeRef.current = serialized;
        setTheme(dbTheme);
      }
    }
  }, [dbTheme]);

  const prevTypographyRef = useRef<string | null>(null);
  useEffect(() => {
    if (dbTypography) {
      const serialized = JSON.stringify(dbTypography);
      if (prevTypographyRef.current !== serialized) {
        prevTypographyRef.current = serialized;
        setTypography(dbTypography);
      }
    }
  }, [dbTypography]);

  const prevAssetsRef = useRef<string | null>(null);
  useEffect(() => {
    if (dbAssets) {
      const serialized = JSON.stringify(dbAssets);
      if (prevAssetsRef.current !== serialized) {
        prevAssetsRef.current = serialized;
        setAssets(dbAssets);
      }
    }
  }, [dbAssets]);

  // Color change helper
  const handleColorChange = (key: keyof ThemeConfig["colors"], value: string) => {
    setTheme((prev) => ({
      ...prev,
      colors: {
        ...prev.colors,
        [key]: value,
      },
    }));
  };

  // Auto-generate scale from primary color
  const handleGenerateScale = () => {
    try {
      const base = theme.colors.primary;
      const scale = generateColorScale(base);
      const hover = generateHoverColor(base);

      setGeneratedScalePreview(scale);
      setTheme((prev) => ({
        ...prev,
        colors: {
          ...prev.colors,
          primary_50: scale["50"],
          primary_100: scale["100"],
          primary_500: scale["500"],
          primary_600: scale["600"],
          primary_700: scale["700"],
          primary_800: scale["800"],
          primary_900: scale["900"],
          primary_hover: hover,
          primary_dark: scale["700"],
          primary_light: scale["50"],
        },
      }));
      toast.success("10-step primary color scale auto-generated!");
    } catch (err: any) {
      toast.error(err.message || "Failed to generate color scale. Verify hex format.");
    }
  };

  // Google Fonts URL Auto-generator
  const handleAutoGenerateGoogleFontsUrl = () => {
    const headingFont = typography.font_families.heading || "Montserrat";
    const bodyFont = typography.font_families.body || "Inter";
    const headingWeight = typography.font_weights.heading_primary || 700;
    const bodyWeight = typography.font_weights.body_regular || 400;

    const url = buildGoogleFontsUrl(
      headingFont,
      bodyFont,
      [600, headingWeight, 800].filter((v, i, a) => a.indexOf(v) === i),
      [bodyWeight, 500, 600, 700].filter((v, i, a) => a.indexOf(v) === i)
    );

    setTypography((prev) => ({
      ...prev,
      google_fonts_import: url,
    }));
    toast.success("Google Fonts CSS2 URL auto-generated!");
  };

  // Save handlers per section
  const handleSaveColors = async () => {
    try {
      await updateThemeMutation.mutateAsync(theme);
      toast.success("Brand & Theme colors saved successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to save theme colors");
    }
  };

  const handleSaveTypography = async () => {
    try {
      await updateTypographyMutation.mutateAsync(typography);
      toast.success("Typography configuration saved successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to save typography settings");
    }
  };

  const handleSaveAssets = async () => {
    try {
      await updateAssetsMutation.mutateAsync(assets);
      toast.success("Brand assets and logos saved successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to save brand assets");
    }
  };

  const handleResetCurrentSubTab = () => {
    if (subTab === "colors") {
      if (confirm("Reset colors to system defaults?")) {
        setTheme(DEFAULT_THEME_CONFIG);
        toast.info("Colors reset to defaults. Click 'Save Changes' to persist.");
      }
    } else if (subTab === "typography") {
      if (confirm("Reset typography to system defaults?")) {
        setTypography(DEFAULT_TYPOGRAPHY_CONFIG);
        toast.info("Typography reset to defaults. Click 'Save Changes' to persist.");
      }
    } else {
      if (confirm("Reset brand assets to system defaults?")) {
        setAssets(DEFAULT_BRAND_ASSETS);
        toast.info("Brand assets reset to defaults. Click 'Save Changes' to persist.");
      }
    }
  };

  // WCAG Contrast Checks
  const primaryOnWhiteRatio = getContrastRatio(theme.colors.primary, theme.colors.bg_primary || "#ffffff");
  const textOnBgRatio = getContrastRatio(theme.colors.text_primary, theme.colors.bg_primary || "#ffffff");
  const primaryOnDarkRatio = getContrastRatio(theme.colors.primary, theme.colors.bg_dark || "#020617");
  const textSecondaryRatio = getContrastRatio(theme.colors.text_secondary, theme.colors.bg_primary || "#ffffff");

  const getWcagBadge = (ratio: number) => {
    if (ratio >= 7.0) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
          <Check className="h-3 w-3" /> AAA Pass ({ratio}:1)
        </span>
      );
    }
    if (ratio >= 4.5) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <Check className="h-3 w-3" /> AA Pass ({ratio}:1)
        </span>
      );
    }
    if (ratio >= 3.0) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
          <AlertCircle className="h-3 w-3" /> AA Large Only ({ratio}:1)
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
        <AlertCircle className="h-3 w-3" /> Fail ({ratio}:1)
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* ── Subtabs Navigation Bar ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab("colors")}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              subTab === "colors"
                ? "bg-emerald-600 text-white shadow-sm"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <Palette className="h-4 w-4" />
            2a. Colors & Themes
          </button>
          <button
            type="button"
            onClick={() => setSubTab("typography")}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              subTab === "typography"
                ? "bg-emerald-600 text-white shadow-sm"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <Type className="h-4 w-4" />
            2b. Typography & Fonts
          </button>
          <button
            type="button"
            onClick={() => setSubTab("assets")}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              subTab === "assets"
                ? "bg-emerald-600 text-white shadow-sm"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <ImageIcon className="h-4 w-4" />
            2c. Brand Assets & Logos
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleResetCurrentSubTab}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>

          {/* Section-specific Save Button */}
          {subTab === "colors" && (
            <button
              type="button"
              onClick={handleSaveColors}
              disabled={updateThemeMutation.isPending}
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 text-xs font-bold text-white hover:bg-emerald-700 shadow-sm transition disabled:opacity-50 cursor-pointer"
            >
              {updateThemeMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>Save Colors</span>
            </button>
          )}

          {subTab === "typography" && (
            <button
              type="button"
              onClick={handleSaveTypography}
              disabled={updateTypographyMutation.isPending}
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 text-xs font-bold text-white hover:bg-emerald-700 shadow-sm transition disabled:opacity-50 cursor-pointer"
            >
              {updateTypographyMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>Save Typography</span>
            </button>
          )}

          {subTab === "assets" && (
            <button
              type="button"
              onClick={handleSaveAssets}
              disabled={updateAssetsMutation.isPending}
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 text-xs font-bold text-white hover:bg-emerald-700 shadow-sm transition disabled:opacity-50 cursor-pointer"
            >
              {updateAssetsMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>Save Brand Assets</span>
            </button>
          )}
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════
          2a. COLORS (EDITS 'theme_config')
      ══════════════════════════════════════════════════════════════════ */}
      {subTab === "colors" && (
        <div className="space-y-6">
          {/* ── Auto-Generate Color Scale Callout ── */}
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-emerald-950 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-emerald-600" />
                Color Scale Generator & Palette Synchronizer
              </h3>
              <p className="text-xs text-emerald-800/80">
                Generate 50–900 lightness tokens, hover states, and dark shades mathematically from your primary color (
                <span className="font-mono font-bold">{theme.colors.primary}</span>).
              </p>
            </div>
            <button
              type="button"
              onClick={handleGenerateScale}
              className="shrink-0 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 transition cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              <span>Auto-generate scale</span>
            </button>
          </div>

          {/* Scale Swatches Preview (if generated or existing) */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              Primary Scale Preview (50 → 900)
            </span>
            <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
              {[
                { step: "50", color: theme.colors.primary_50 },
                { step: "100", color: theme.colors.primary_100 },
                { step: "200", color: generatedScalePreview?.["200"] || theme.colors.primary_light },
                { step: "300", color: generatedScalePreview?.["300"] || "#80dac0" },
                { step: "400", color: generatedScalePreview?.["400"] || "#33c595" },
                { step: "500", color: theme.colors.primary },
                { step: "600", color: theme.colors.primary_hover },
                { step: "700", color: theme.colors.primary_dark },
                { step: "800", color: theme.colors.primary_800 || "#006b47" },
                { step: "900", color: theme.colors.primary_900 || "#004d33" },
              ].map((item) => (
                <div
                  key={item.step}
                  className="flex flex-col items-center justify-center p-2 rounded-xl text-center shadow-2xs border border-slate-200/60"
                  style={{ backgroundColor: item.color }}
                >
                  <span
                    className="text-[10px] font-mono font-bold"
                    style={{
                      color:
                        getContrastRatio(item.color || "#000", "#ffffff") > 3
                          ? "#ffffff"
                          : "#0f172a",
                    }}
                  >
                    {item.step}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* ── WCAG Accessibility Contrast Checker ── */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  WCAG Accessibility Contrast Checker
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Calculates real-time luminance contrast ratios against WCAG 2.1 AA (4.5:1 for normal text) and AAA (7.0:1) standards.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Primary on White */}
              <div className="rounded-xl border border-slate-200/80 p-3.5 space-y-2 bg-slate-50/50">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">Primary on White</span>
                  {getWcagBadge(primaryOnWhiteRatio)}
                </div>
                <div
                  className="h-9 w-full rounded-lg flex items-center justify-center text-xs font-bold"
                  style={{
                    backgroundColor: theme.colors.bg_primary || "#ffffff",
                    color: theme.colors.primary,
                    border: "1px solid #e2e8f0",
                  }}
                >
                  Sample CTA Text
                </div>
              </div>

              {/* Text on Background */}
              <div className="rounded-xl border border-slate-200/80 p-3.5 space-y-2 bg-slate-50/50">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">Text on Canvas</span>
                  {getWcagBadge(textOnBgRatio)}
                </div>
                <div
                  className="h-9 w-full rounded-lg flex items-center justify-center text-xs font-bold"
                  style={{
                    backgroundColor: theme.colors.bg_primary || "#ffffff",
                    color: theme.colors.text_primary,
                    border: "1px solid #e2e8f0",
                  }}
                >
                  Heading & Body Sample
                </div>
              </div>

              {/* Secondary Text on BG */}
              <div className="rounded-xl border border-slate-200/80 p-3.5 space-y-2 bg-slate-50/50">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">Subtitle on Canvas</span>
                  {getWcagBadge(textSecondaryRatio)}
                </div>
                <div
                  className="h-9 w-full rounded-lg flex items-center justify-center text-xs font-semibold"
                  style={{
                    backgroundColor: theme.colors.bg_primary || "#ffffff",
                    color: theme.colors.text_secondary,
                    border: "1px solid #e2e8f0",
                  }}
                >
                  Captions & Notes
                </div>
              </div>

              {/* Primary on Dark */}
              <div className="rounded-xl border border-slate-200/80 p-3.5 space-y-2 bg-slate-50/50">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">Primary on Dark Hero</span>
                  {getWcagBadge(primaryOnDarkRatio)}
                </div>
                <div
                  className="h-9 w-full rounded-lg flex items-center justify-center text-xs font-bold"
                  style={{
                    backgroundColor: theme.colors.bg_dark || "#020617",
                    color: theme.colors.primary,
                  }}
                >
                  Dark Hero Accent
                </div>
              </div>
            </div>
          </div>

          {/* 1. Group: Brand Colors */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Palette className="h-4 w-4 text-emerald-600" />
              1. Brand Palette Tokens
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <ColorPickerField
                label="Primary Brand"
                description="Buttons & Highlights"
                value={theme.colors.primary}
                onChange={(val) => handleColorChange("primary", val)}
              />
              <ColorPickerField
                label="Primary Hover"
                description="Button hover state"
                value={theme.colors.primary_hover}
                onChange={(val) => handleColorChange("primary_hover", val)}
              />
              <ColorPickerField
                label="Primary Dark"
                description="Pressed / deep shade"
                value={theme.colors.primary_dark}
                onChange={(val) => handleColorChange("primary_dark", val)}
              />
              <ColorPickerField
                label="Primary Light"
                description="Subtle pill backgrounds"
                value={theme.colors.primary_light}
                onChange={(val) => handleColorChange("primary_light", val)}
              />
              <ColorPickerField
                label="Secondary Brand"
                description="Ticks, badges & sub-CTAs"
                value={theme.colors.secondary}
                onChange={(val) => handleColorChange("secondary", val)}
              />
              <ColorPickerField
                label="Secondary Hover"
                description="Secondary hover"
                value={theme.colors.secondary_hover}
                onChange={(val) => handleColorChange("secondary_hover", val)}
              />
              <ColorPickerField
                label="Accent / Urgency"
                description="Flash deals & timers"
                value={theme.colors.accent}
                onChange={(val) => handleColorChange("accent", val)}
              />
              <ColorPickerField
                label="Accent Hover"
                description="Accent hover state"
                value={theme.colors.accent_hover}
                onChange={(val) => handleColorChange("accent_hover", val)}
              />
            </div>
          </div>

          {/* 2. Group: Semantic Colors */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
              2. Semantic & Feedback Colors
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <ColorPickerField
                label="Success"
                description="Success notifications"
                value={theme.colors.success}
                onChange={(val) => handleColorChange("success", val)}
              />
              <ColorPickerField
                label="Warning"
                description="Attention alerts"
                value={theme.colors.warning}
                onChange={(val) => handleColorChange("warning", val)}
              />
              <ColorPickerField
                label="Danger / Error"
                description="Errors & sale badges"
                value={theme.colors.danger}
                onChange={(val) => handleColorChange("danger", val)}
              />
              <ColorPickerField
                label="Danger Hover"
                description="Hover error states"
                value={theme.colors.danger_hover}
                onChange={(val) => handleColorChange("danger_hover", val)}
              />
              <ColorPickerField
                label="Info"
                description="Informational tooltips"
                value={theme.colors.info}
                onChange={(val) => handleColorChange("info", val)}
              />
            </div>
          </div>

          {/* 3. Group: Text Colors */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
              3. Text & Typography Colors
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <ColorPickerField
                label="Primary Text"
                description="Headings & primary copy"
                value={theme.colors.text_primary}
                onChange={(val) => handleColorChange("text_primary", val)}
              />
              <ColorPickerField
                label="Secondary Text"
                description="Subtitles & descriptions"
                value={theme.colors.text_secondary}
                onChange={(val) => handleColorChange("text_secondary", val)}
              />
              <ColorPickerField
                label="Muted Text"
                description="Placeholders & breadcrumbs"
                value={theme.colors.text_muted}
                onChange={(val) => handleColorChange("text_muted", val)}
              />
              <ColorPickerField
                label="Inverse Text"
                description="Text on dark backgrounds"
                value={theme.colors.text_inverse}
                onChange={(val) => handleColorChange("text_inverse", val)}
              />
            </div>
          </div>

          {/* 4. Group: Background Colors */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
              4. Surface & Canvas Backgrounds
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <ColorPickerField
                label="Canvas (Primary)"
                description="Default body background"
                value={theme.colors.bg_primary}
                onChange={(val) => handleColorChange("bg_primary", val)}
              />
              <ColorPickerField
                label="Card Background"
                description="Product cards & modals"
                value={theme.colors.bg_secondary}
                onChange={(val) => handleColorChange("bg_secondary", val)}
              />
              <ColorPickerField
                label="Tertiary Surface"
                description="Section dividing background"
                value={theme.colors.bg_tertiary}
                onChange={(val) => handleColorChange("bg_tertiary", val)}
              />
              <ColorPickerField
                label="Dark Background"
                description="Footer & dark hero"
                value={theme.colors.bg_dark}
                onChange={(val) => handleColorChange("bg_dark", val)}
              />
              <ColorPickerField
                label="Dark Secondary"
                description="Sub-dark panels"
                value={theme.colors.bg_dark_secondary}
                onChange={(val) => handleColorChange("bg_dark_secondary", val)}
              />
            </div>
          </div>

          {/* 5. Group: Border Colors */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
              5. Borders & Outlines
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <ColorPickerField
                label="Default Border"
                description="Dividers and card borders"
                value={theme.colors.border_default}
                onChange={(val) => handleColorChange("border_default", val)}
              />
              <ColorPickerField
                label="Light Border"
                description="Subtle table dividers"
                value={theme.colors.border_light}
                onChange={(val) => handleColorChange("border_light", val)}
              />
              <ColorPickerField
                label="Focus Border"
                description="Input focus ring & active state"
                value={theme.colors.border_focus}
                onChange={(val) => handleColorChange("border_focus", val)}
              />
            </div>
          </div>

          {/* 6. Group: Gradients & Badges */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
              6. Hero Gradients & E-Commerce Badges
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <ColorPickerField
                label="Hero Gradient (From)"
                description="Top banner gradient start"
                value={theme.colors.gradient_hero_from}
                onChange={(val) => handleColorChange("gradient_hero_from", val)}
              />
              <ColorPickerField
                label="Hero Gradient (Via)"
                description="Top banner gradient middle"
                value={theme.colors.gradient_hero_via}
                onChange={(val) => handleColorChange("gradient_hero_via", val)}
              />
              <ColorPickerField
                label="Hero Gradient (To)"
                description="Top banner gradient end"
                value={theme.colors.gradient_hero_to}
                onChange={(val) => handleColorChange("gradient_hero_to", val)}
              />
              <ColorPickerField
                label="Rating Stars"
                description="Customer review stars"
                value={theme.colors.rating_star}
                onChange={(val) => handleColorChange("rating_star", val)}
              />
              <ColorPickerField
                label="Discount Badge"
                description="Sale pill badge"
                value={theme.colors.discount_badge}
                onChange={(val) => handleColorChange("discount_badge", val)}
              />
              <ColorPickerField
                label="Free Shipping Bar"
                description="Cart progress indicator"
                value={theme.colors.free_shipping_bar}
                onChange={(val) => handleColorChange("free_shipping_bar", val)}
              />
            </div>
          </div>

          {/* Section Save Button */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={handleSaveColors}
              disabled={updateThemeMutation.isPending}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 text-xs font-bold text-white shadow-md hover:bg-emerald-700 transition cursor-pointer disabled:opacity-50"
            >
              {updateThemeMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Saving Colors...</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>Save Colors & Themes</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          2b. TYPOGRAPHY (EDITS 'typography_config')
      ══════════════════════════════════════════════════════════════════ */}
      {subTab === "typography" && (
        <div className="space-y-6">
          {/* 1. Google Fonts Families */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Type className="h-4 w-4 text-emerald-600" />
                Font Families (Curated POPULAR_FONTS)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Select high-performance web typefaces for storefront headings and body paragraphs.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">
                  Heading Font Family (h1–h6, titles)
                </label>
                <select
                  value={typography.font_families.heading}
                  onChange={(e) =>
                    setTypography((prev) => ({
                      ...prev,
                      font_families: { ...prev.font_families, heading: e.target.value },
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-800 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
                >
                  {POPULAR_FONTS.map((font) => (
                    <option key={font} value={font}>
                      {font}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">
                  Body Font Family (paragraphs, buttons, descriptions)
                </label>
                <select
                  value={typography.font_families.body}
                  onChange={(e) =>
                    setTypography((prev) => ({
                      ...prev,
                      font_families: { ...prev.font_families, body: e.target.value },
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-800 focus:border-emerald-500 focus:outline-hidden cursor-pointer"
                >
                  {POPULAR_FONTS.map((font) => (
                    <option key={font} value={font}>
                      {font}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Google Fonts Import URL + Auto-Generate */}
            <div className="space-y-2 pt-3 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700">
                  Google Fonts CSS2 Import URL
                </label>
                <button
                  type="button"
                  onClick={handleAutoGenerateGoogleFontsUrl}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Auto-generate</span>
                </button>
              </div>
              <input
                type="text"
                value={typography.google_fonts_import}
                onChange={(e) =>
                  setTypography((prev) => ({ ...prev, google_fonts_import: e.target.value }))
                }
                placeholder="https://fonts.googleapis.com/css2?family=..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-xs font-mono text-slate-700 focus:bg-white focus:border-emerald-500 focus:outline-hidden"
              />
            </div>
          </div>

          {/* 2. Font Size Inputs (h1-h6, body, caption, button, badge, price) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Sliders className="h-4 w-4 text-emerald-600" />
                Font Sizes (Number Inputs in Pixels)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Tune font scale for each layout element. Values are converted into responsive CSS rem variables.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
              {[
                { key: "h1", label: "H1 Headline", defaultVal: "48px" },
                { key: "h2", label: "H2 Section", defaultVal: "36px" },
                { key: "h3", label: "H3 Subhead", defaultVal: "30px" },
                { key: "h4", label: "H4 Feature", defaultVal: "24px" },
                { key: "h5", label: "H5 Card Title", defaultVal: "20px" },
                { key: "h6", label: "H6 Subtitle", defaultVal: "18px" },
                { key: "body", label: "Body Text", defaultVal: "16px" },
                { key: "caption", label: "Caption / Fine", defaultVal: "12px" },
                { key: "button_md", label: "Button Text", defaultVal: "14px" },
                { key: "badge", label: "Badge Pill", defaultVal: "11px" },
                { key: "price_large", label: "Product Price", defaultVal: "32px" },
                { key: "nav_link", label: "Nav Links", defaultVal: "14px" },
              ].map((item) => {
                const currentVal =
                  (typography.font_sizes as any)?.[item.key] || item.defaultVal;
                const numericVal = parseInt(currentVal) || 16;

                return (
                  <div key={item.key} className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700 block">
                      {item.label}
                    </label>
                    <div className="relative flex items-center">
                      <input
                        type="number"
                        min={8}
                        max={120}
                        value={numericVal}
                        onChange={(e) => {
                          const val = Number(e.target.value) || 16;
                          setTypography((prev) => ({
                            ...prev,
                            font_sizes: {
                              ...prev.font_sizes,
                              [item.key]: `${val}px`,
                            },
                          }));
                        }}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                      />
                      <span className="absolute right-3 text-[10px] font-bold text-slate-400">
                        px
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. Font Weights (Sliders 100-900) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Font Weight Sliders (100–900)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Adjust typographic weight hierarchies for headline impact and body readability.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Heading Weight Slider */}
              <div className="space-y-2 rounded-xl border border-slate-200/80 p-4 bg-slate-50/50">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800">Heading Font Weight</label>
                  <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    {typography.font_weights.heading_primary} (
                    {typography.font_weights.heading_primary >= 800
                      ? "Black"
                      : typography.font_weights.heading_primary >= 700
                      ? "Bold"
                      : typography.font_weights.heading_primary >= 600
                      ? "Semibold"
                      : "Medium"}
                    )
                  </span>
                </div>
                <input
                  type="range"
                  min="100"
                  max="900"
                  step="100"
                  value={typography.font_weights.heading_primary}
                  onChange={(e) => {
                    const weight = Number(e.target.value);
                    setTypography((prev) => ({
                      ...prev,
                      font_weights: {
                        ...prev.font_weights,
                        heading_primary: weight,
                        heading_secondary: Math.max(100, weight - 100),
                      },
                    }));
                  }}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
              </div>

              {/* Body Weight Slider */}
              <div className="space-y-2 rounded-xl border border-slate-200/80 p-4 bg-slate-50/50">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800">Body Font Weight</label>
                  <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    {typography.font_weights.body_regular} (
                    {typography.font_weights.body_regular >= 600
                      ? "Semibold"
                      : typography.font_weights.body_regular >= 500
                      ? "Medium"
                      : "Regular"}
                    )
                  </span>
                </div>
                <input
                  type="range"
                  min="100"
                  max="900"
                  step="100"
                  value={typography.font_weights.body_regular}
                  onChange={(e) => {
                    const weight = Number(e.target.value);
                    setTypography((prev) => ({
                      ...prev,
                      font_weights: {
                        ...prev.font_weights,
                        body_regular: weight,
                      },
                    }));
                  }}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* 4. Line Heights & Letter Spacing */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Line Heights & Letter Spacing
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Vertical rhythm and tracking for headlines, buttons, and body copy.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Line Height: Headings
                </label>
                <input
                  type="text"
                  value={typography.line_heights.heading}
                  onChange={(e) =>
                    setTypography((prev) => ({
                      ...prev,
                      line_heights: { ...prev.line_heights, heading: e.target.value },
                    }))
                  }
                  placeholder="1.2"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Line Height: Body
                </label>
                <input
                  type="text"
                  value={typography.line_heights.body}
                  onChange={(e) =>
                    setTypography((prev) => ({
                      ...prev,
                      line_heights: { ...prev.line_heights, body: e.target.value },
                    }))
                  }
                  placeholder="1.6"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Letter Spacing: Headings
                </label>
                <input
                  type="text"
                  value={typography.letter_spacing.heading}
                  onChange={(e) =>
                    setTypography((prev) => ({
                      ...prev,
                      letter_spacing: { ...prev.letter_spacing, heading: e.target.value },
                    }))
                  }
                  placeholder="-0.02em"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Letter Spacing: Buttons
                </label>
                <input
                  type="text"
                  value={typography.letter_spacing.button}
                  onChange={(e) =>
                    setTypography((prev) => ({
                      ...prev,
                      letter_spacing: { ...prev.letter_spacing, button: e.target.value },
                    }))
                  }
                  placeholder="0.02em"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                />
              </div>
            </div>
          </div>

          {/* 5. Live Typography Preview */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Eye className="h-4 w-4 text-emerald-600" />
              Live Storefront Typography Preview
            </h3>
            <div
              className="p-6 rounded-2xl border border-slate-200/80 bg-slate-50/70 space-y-4"
              style={{ fontFamily: `'${typography.font_families.body}', sans-serif` }}
            >
              <h1
                style={{
                  fontFamily: `'${typography.font_families.heading}', sans-serif`,
                  fontSize: typography.font_sizes.h1,
                  fontWeight: typography.font_weights.heading_primary,
                  lineHeight: typography.line_heights.heading,
                  letterSpacing: typography.letter_spacing.heading,
                }}
                className="text-slate-900 tracking-tight"
              >
                Cervical Spine Decompression
              </h1>
              <h2
                style={{
                  fontFamily: `'${typography.font_families.heading}', sans-serif`,
                  fontSize: typography.font_sizes.h2,
                  fontWeight: typography.font_weights.heading_secondary,
                }}
                className="text-slate-800"
              >
                Doctor-Engineered Relief from Neck Pain & Stiffness
              </h2>
              <p
                style={{
                  fontSize: typography.font_sizes.body,
                  fontWeight: typography.font_weights.body_regular,
                  lineHeight: typography.line_heights.body,
                }}
                className="text-slate-600 max-w-2xl"
              >
                Experience therapeutic cervical decompression from the comfort of home. Restores
                natural lordotic curvature, decompresses spinal discs, and alleviates pinched nerve
                tension safely in under 15 minutes a day.
              </p>
              <div className="flex items-center gap-3 pt-2">
                <span
                  style={{
                    fontSize: typography.font_sizes.price_large,
                    fontWeight: typography.font_weights.price,
                  }}
                  className="font-extrabold text-emerald-600"
                >
                  ₹3,499
                </span>
                <span
                  style={{
                    fontSize: typography.font_sizes.button_md,
                    fontWeight: typography.font_weights.button,
                    letterSpacing: typography.letter_spacing.button,
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold inline-block"
                >
                  Add To Cart
                </span>
              </div>
            </div>
          </div>

          {/* Section Save Button */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={handleSaveTypography}
              disabled={updateTypographyMutation.isPending}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 text-xs font-bold text-white shadow-md hover:bg-emerald-700 transition cursor-pointer disabled:opacity-50"
            >
              {updateTypographyMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Saving Typography...</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>Save Typography</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          2c. BRAND ASSETS (EDITS 'brand_assets')
      ══════════════════════════════════════════════════════════════════ */}
      {subTab === "assets" && (
        <div className="space-y-6">
          {/* 1. Brand Logos Section */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ImageIcon className="h-4 w-4 text-emerald-600" />
                Store Brand Logo Variations
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Upload image assets to the Supabase Storage <span className="font-mono text-emerald-700">brand-assets</span> bucket.
                Supports SVG vector logos, PNG with transparency, and modern WebP.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {/* Primary Logo */}
              <AssetUploadField
                label="Primary Logo (Full Color)"
                description="Default logo on light navigation headers"
                recommendedSize="400×100 px (SVG or PNG)"
                value={assets.logo.primary_url}
                onChange={(url) =>
                  setAssets((prev) => ({
                    ...prev,
                    logo: { ...prev.logo, primary_url: url },
                  }))
                }
                folder="logos"
                previewBackground="light"
              />

              {/* White Logo */}
              <AssetUploadField
                label="White Logo"
                description="For dark footer backgrounds and dark hero"
                recommendedSize="400×100 px (White SVG/PNG)"
                value={assets.logo.white_url}
                onChange={(url) =>
                  setAssets((prev) => ({
                    ...prev,
                    logo: { ...prev.logo, white_url: url },
                  }))
                }
                folder="logos"
                previewBackground="dark"
              />

              {/* Dark Logo */}
              <AssetUploadField
                label="Dark Monochrome Logo"
                description="High-contrast dark variant for documents"
                recommendedSize="400×100 px"
                value={assets.logo.dark_url || ""}
                onChange={(url) =>
                  setAssets((prev) => ({
                    ...prev,
                    logo: { ...prev.logo, dark_url: url },
                  }))
                }
                folder="logos"
                previewBackground="light"
              />

              {/* Icon Only Logo */}
              <AssetUploadField
                label="Square Icon-Only Logo"
                description="Compact emblem for mobile drawer & avatars"
                recommendedSize="120×120 px (Square)"
                value={assets.logo.icon_only_url}
                onChange={(url) =>
                  setAssets((prev) => ({
                    ...prev,
                    logo: { ...prev.logo, icon_only_url: url },
                  }))
                }
                folder="logos"
                previewBackground="checkered"
              />
            </div>

            {/* Display Dimensions & Alt Text */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Display Width (px)
                </label>
                <input
                  type="number"
                  min={40}
                  max={600}
                  value={assets.logo.width || 160}
                  onChange={(e) =>
                    setAssets((prev) => ({
                      ...prev,
                      logo: { ...prev.logo, width: Number(e.target.value) || 160 },
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Display Height (px)
                </label>
                <input
                  type="number"
                  min={20}
                  max={200}
                  value={assets.logo.height || 40}
                  onChange={(e) =>
                    setAssets((prev) => ({
                      ...prev,
                      logo: { ...prev.logo, height: Number(e.target.value) || 40 },
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Logo Accessibility Alt Text
                </label>
                <input
                  type="text"
                  value={assets.logo.alt_text || ""}
                  onChange={(e) =>
                    setAssets((prev) => ({
                      ...prev,
                      logo: { ...prev.logo, alt_text: e.target.value },
                    }))
                  }
                  placeholder="Cervical Pro - Orthopedic Tech"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                />
              </div>
            </div>
          </div>

          {/* 2. Favicons Section (SVG, ICO, PNG Variants) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Layers className="h-4 w-4 text-emerald-600" />
                Browser Favicons & PWA Touch Icons
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Upload your browser tab icons and progressive web app homescreen shortcuts.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {/* SVG Favicon */}
              <AssetUploadField
                label="SVG Favicon"
                description="Modern vector tab icon"
                recommendedSize="Scalable SVG"
                value={assets.favicon.svg_url}
                onChange={(url) =>
                  setAssets((prev) => ({
                    ...prev,
                    favicon: { ...prev.favicon, svg_url: url },
                  }))
                }
                folder="favicons"
                accept=".svg,image/svg+xml"
                previewBackground="checkered"
              />

              {/* ICO Favicon */}
              <AssetUploadField
                label="ICO Favicon"
                description="Legacy browser tab fallback (.ico)"
                recommendedSize="32×32 or 48×48 px"
                value={assets.favicon.ico_url}
                onChange={(url) =>
                  setAssets((prev) => ({
                    ...prev,
                    favicon: { ...prev.favicon, ico_url: url },
                  }))
                }
                folder="favicons"
                accept=".ico,image/x-icon,image/vnd.microsoft.icon"
                previewBackground="checkered"
              />

              {/* PNG 192 */}
              <AssetUploadField
                label="PNG 192×192"
                description="Android PWA homescreen icon"
                recommendedSize="192×192 px PNG"
                value={assets.favicon.png_192_url}
                onChange={(url) =>
                  setAssets((prev) => ({
                    ...prev,
                    favicon: { ...prev.favicon, png_192_url: url },
                  }))
                }
                folder="favicons"
                accept="image/png"
                previewBackground="checkered"
              />

              {/* Apple Touch Icon */}
              <AssetUploadField
                label="Apple Touch Icon"
                description="iOS Safari bookmark icon"
                recommendedSize="180×180 px PNG"
                value={assets.favicon.apple_touch_url}
                onChange={(url) =>
                  setAssets((prev) => ({
                    ...prev,
                    favicon: { ...prev.favicon, apple_touch_url: url },
                  }))
                }
                folder="favicons"
                accept="image/png"
                previewBackground="checkered"
              />
            </div>
          </div>

          {/* 3. Open Graph Social Share Image */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Default Open Graph (OG) Share Image
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Banner shown when links to your store are shared on WhatsApp, Facebook, iMessage, and Twitter.
              </p>
            </div>

            <div className="max-w-xl">
              <AssetUploadField
                label="Open Graph Share Banner"
                description="Recommended dimensions: 1200×630 pixels"
                recommendedSize="1200×630 px (PNG/JPEG)"
                value={assets.og_default_image}
                onChange={(url) =>
                  setAssets((prev) => ({ ...prev, og_default_image: url }))
                }
                folder="social"
                previewBackground="light"
              />
            </div>
          </div>

          {/* Section Save Button */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={handleSaveAssets}
              disabled={updateAssetsMutation.isPending}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 text-xs font-bold text-white shadow-md hover:bg-emerald-700 transition cursor-pointer disabled:opacity-50"
            >
              {updateAssetsMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Saving Assets...</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>Save Brand Assets</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
