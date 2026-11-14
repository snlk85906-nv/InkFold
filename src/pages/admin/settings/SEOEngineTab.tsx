import React, { useState, useEffect, useRef } from "react";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useUpdateStoreSetting } from "@/hooks/useAdminSettings";
import type { SEODefaults } from "@/types/storeSettings";
import { DEFAULT_SEO_DEFAULTS } from "@/config/defaultStoreSettings";
import { uploadBrandAsset } from "@/utils/supabaseStorage";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  Globe,
  Save,
  Loader2,
  Upload,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Share2,
  Search,
  Bot,
  Binary,
  Code2,
  X,
  Plus,
  ExternalLink,
  Eye,
  RefreshCw,
} from "lucide-react";

export function SEOEngineTab() {
  const { data: dbSeo, isLoading } =
    useStoreSettings<SEODefaults>("seo_defaults");
  const updateSettingMutation = useUpdateStoreSetting();

  const [seo, setSeo] = useState<SEODefaults>(() => ({
    ...DEFAULT_SEO_DEFAULTS,
    ...(dbSeo || {}),
    og_defaults: {
      ...DEFAULT_SEO_DEFAULTS.og_defaults,
      ...(dbSeo?.og_defaults || {}),
    },
    twitter: {
      ...DEFAULT_SEO_DEFAULTS.twitter,
      ...(dbSeo?.twitter || {}),
    },
    robots: {
      ...DEFAULT_SEO_DEFAULTS.robots,
      ...(dbSeo?.robots || {}),
    },
    structured_data: {
      ...DEFAULT_SEO_DEFAULTS.structured_data,
      ...(dbSeo?.structured_data || {}),
      organization: {
        ...DEFAULT_SEO_DEFAULTS.structured_data.organization,
        ...(dbSeo?.structured_data?.organization || {}),
      },
      local_business: {
        ...DEFAULT_SEO_DEFAULTS.structured_data.local_business,
        ...(dbSeo?.structured_data?.local_business || {}),
      },
    },
  }));

  const [isSaving, setIsSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [keywordInput, setKeywordInput] = useState("");
  const [previewTab, setPreviewTab] = useState<"facebook" | "twitter" | "google">("google");

  const prevSeoRef = useRef<string | null>(null);
  useEffect(() => {
    if (dbSeo) {
      const serialized = JSON.stringify(dbSeo);
      if (prevSeoRef.current !== serialized) {
        prevSeoRef.current = serialized;
        setSeo({
          ...DEFAULT_SEO_DEFAULTS,
          ...dbSeo,
          og_defaults: {
            ...DEFAULT_SEO_DEFAULTS.og_defaults,
            ...(dbSeo.og_defaults || {}),
          },
          twitter: {
            ...DEFAULT_SEO_DEFAULTS.twitter,
            ...(dbSeo.twitter || {}),
          },
          robots: {
            ...DEFAULT_SEO_DEFAULTS.robots,
            ...(dbSeo.robots || {}),
          },
          structured_data: {
            ...DEFAULT_SEO_DEFAULTS.structured_data,
            ...(dbSeo.structured_data || {}),
            organization: {
              ...DEFAULT_SEO_DEFAULTS.structured_data.organization,
              ...(dbSeo.structured_data?.organization || {}),
            },
            local_business: {
              ...DEFAULT_SEO_DEFAULTS.structured_data.local_business,
              ...(dbSeo.structured_data?.local_business || {}),
            },
          },
        });
      }
    }
  }, [dbSeo]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateSettingMutation.mutateAsync({
        key: "seo_defaults",
        value: seo,
      });
      toast.success("SEO defaults & social cards saved successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to save SEO settings");
    } finally {
      setIsSaving(false);
    }
  };

  // Image Upload for OG
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    try {
      const res = await uploadBrandAsset(file, "seo");
      if (res.error || !res.url) {
        toast.error(res.error || "Failed to upload image");
        return;
      }

      setSeo((prev) => ({
        ...prev,
        og_defaults: {
          ...prev.og_defaults,
          image: res.url!,
        },
      }));
      toast.success("Open Graph share image uploaded!");
    } catch (err: any) {
      toast.error(err.message || "Failed to upload image");
    } finally {
      setUploadingImage(false);
    }
  };

  // Keyword tag helpers
  const handleAddKeyword = () => {
    const trimmed = keywordInput.trim();
    if (!trimmed) return;
    if (seo.default_keywords.includes(trimmed)) {
      toast.info("Keyword already exists");
      return;
    }
    setSeo((prev) => ({
      ...prev,
      default_keywords: [...prev.default_keywords, trimmed],
    }));
    setKeywordInput("");
  };

  const handleRemoveKeyword = (index: number) => {
    setSeo((prev) => ({
      ...prev,
      default_keywords: prev.default_keywords.filter((_, i) => i !== index),
    }));
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[300px] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        <p className="text-xs text-slate-500 font-medium">
          Loading SEO configuration...
        </p>
      </div>
    );
  }

  const titleLength = seo.default_title?.length || 0;
  const descLength = seo.default_description?.length || 0;
  const domainDisplay = (seo.canonical_base_url || "https://cervicalpro.in")
    .replace(/^https?:\/\//, "")
    .replace(/\/$/, "");

  return (
    <div className="space-y-8">
      {/* ── Page Header / Sticky Action Bar ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Globe className="h-5 w-5 text-emerald-600" />
            SEO Engine & Metadata Configuration
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage search engine meta titles, descriptions, Open Graph cards,
            Twitter cards, robots directives, and schema structured data.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          className="flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-600 text-xs font-bold text-white hover:bg-emerald-700 shadow-md transition disabled:opacity-50 cursor-pointer"
        >
          {isSaving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          <span>Save SEO Settings</span>
        </button>
      </div>

      {/* ────────────────────────────────────────────────────────────────────── */}
      {/* 1. TITLE TEMPLATE & CORE META TAGS                                    */}
      {/* ────────────────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Search className="h-4 w-4 text-emerald-600" />
            <span>Search Engine Meta Tags</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Google search snippet titles, descriptions, keywords, and title patterns.
          </p>
        </div>

        {/* Title Template */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
            Global Title Template Pattern
          </label>
          <input
            type="text"
            value={seo.title_template}
            onChange={(e) =>
              setSeo({ ...seo, title_template: e.target.value })
            }
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-mono font-semibold text-slate-900"
          />
          <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500">
            <span>Available tokens:</span>
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-700 font-mono">
              &#123;page_title&#125;
            </code>
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-700 font-mono">
              &#123;store_name&#125;
            </code>
          </div>
        </div>

        {/* Default Title with 70 Character Counter */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Default Homepage Title
            </label>
            <span
              className={cn(
                "text-xs font-bold font-mono",
                titleLength > 70
                  ? "text-rose-600"
                  : titleLength >= 50
                  ? "text-emerald-600"
                  : "text-slate-400"
              )}
            >
              {titleLength} / 70 characters
            </span>
          </div>
          <input
            type="text"
            value={seo.default_title}
            onChange={(e) =>
              setSeo({ ...seo, default_title: e.target.value })
            }
            className={cn(
              "w-full rounded-xl border px-3.5 py-2 text-xs font-semibold text-slate-900 transition",
              titleLength > 70
                ? "border-rose-300 focus:border-rose-500"
                : "border-slate-200 focus:border-emerald-500"
            )}
          />
          {titleLength > 70 && (
            <p className="text-[11px] text-rose-600 mt-1 flex items-center gap-1 font-medium">
              <AlertCircle className="h-3.5 w-3.5" />
              Titles over 70 characters will be truncated with an ellipsis on Google search.
            </p>
          )}
        </div>

        {/* Default Meta Description with 160 Character Counter */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Default Meta Description
            </label>
            <span
              className={cn(
                "text-xs font-bold font-mono",
                descLength > 160
                  ? "text-rose-600"
                  : descLength >= 120
                  ? "text-emerald-600"
                  : "text-slate-400"
              )}
            >
              {descLength} / 160 characters
            </span>
          </div>
          <textarea
            rows={3}
            value={seo.default_description}
            onChange={(e) =>
              setSeo({ ...seo, default_description: e.target.value })
            }
            className={cn(
              "w-full rounded-xl border p-3 text-xs text-slate-900 transition",
              descLength > 160
                ? "border-rose-300 focus:border-rose-500"
                : "border-slate-200 focus:border-emerald-500"
            )}
          />
          {descLength > 160 && (
            <p className="text-[11px] text-rose-600 mt-1 flex items-center gap-1 font-medium">
              <AlertCircle className="h-3.5 w-3.5" />
              Descriptions over 160 characters will be cut off on Google SERP listings.
            </p>
          )}
        </div>

        {/* Canonical Base URL */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
            Canonical Base URL
          </label>
          <input
            type="url"
            value={seo.canonical_base_url || ""}
            onChange={(e) =>
              setSeo({ ...seo, canonical_base_url: e.target.value })
            }
            placeholder="https://cervicalpro.in"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-mono font-semibold"
          />
          <span className="text-[10px] text-slate-400 mt-0.5 block">
            Used as the primary domain reference for canonical tags, sitemaps, and RSS feeds.
          </span>
        </div>

        {/* Default Keywords Tag Input */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
            Default Meta Keywords ({seo.default_keywords.length})
          </label>
          <div className="flex gap-2 mb-2">
            <input
              type="text"
              placeholder="Type keyword and press Enter or click Add..."
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddKeyword();
                }
              }}
              className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
            />
            <button
              type="button"
              onClick={handleAddKeyword}
              className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 transition"
            >
              Add Tag
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {seo.default_keywords.map((kw, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 border border-emerald-200/60"
              >
                <span>{kw}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveKeyword(idx)}
                  className="text-emerald-600 hover:text-rose-600"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────── */}
      {/* 2. OPEN GRAPH & TWITTER CARDS                                          */}
      {/* ────────────────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-6">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Share2 className="h-4 w-4 text-emerald-600" />
            <span>Open Graph & Social Share Defaults</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure how links from your store appear when shared across WhatsApp,
            Facebook, LinkedIn, iMessage, and Twitter.
          </p>
        </div>

        {/* OG Defaults Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              OG Site Name
            </label>
            <input
              type="text"
              value={seo.og_defaults.site_name}
              onChange={(e) =>
                setSeo({
                  ...seo,
                  og_defaults: {
                    ...seo.og_defaults,
                    site_name: e.target.value,
                  },
                })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              OG Type
            </label>
            <select
              value={seo.og_defaults.type}
              onChange={(e) =>
                setSeo({
                  ...seo,
                  og_defaults: { ...seo.og_defaults, type: e.target.value },
                })
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold"
            >
              <option value="website">website</option>
              <option value="product">product</option>
              <option value="article">article</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              OG Locale
            </label>
            <input
              type="text"
              value={seo.og_defaults.locale}
              onChange={(e) =>
                setSeo({
                  ...seo,
                  og_defaults: {
                    ...seo.og_defaults,
                    locale: e.target.value,
                  },
                })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-mono"
            />
          </div>
        </div>

        {/* OG Image Upload & Dimensions */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
          <div className="sm:col-span-2 space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
              Default Social Share Image (1200 x 630 px)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="https://..."
                value={seo.og_defaults.image}
                onChange={(e) =>
                  setSeo({
                    ...seo,
                    og_defaults: {
                      ...seo.og_defaults,
                      image: e.target.value,
                    },
                  })
                }
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-mono"
              />
              <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 transition cursor-pointer">
                {uploadingImage ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                <span>Upload</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>
            <span className="text-[10px] text-slate-400 block">
              Recommended 1200x630 resolution for crystal-clear preview on Facebook, LinkedIn & WhatsApp.
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-bold text-slate-600 mb-1">
                Width (px)
              </label>
              <input
                type="number"
                value={seo.og_defaults.image_width}
                onChange={(e) =>
                  setSeo({
                    ...seo,
                    og_defaults: {
                      ...seo.og_defaults,
                      image_width: Number(e.target.value),
                    },
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-600 mb-1">
                Height (px)
              </label>
              <input
                type="number"
                value={seo.og_defaults.image_height}
                onChange={(e) =>
                  setSeo({
                    ...seo,
                    og_defaults: {
                      ...seo.og_defaults,
                      image_height: Number(e.target.value),
                    },
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs"
              />
            </div>
          </div>
        </div>

        {/* Twitter Card Settings */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Twitter Card Type
            </label>
            <select
              value={seo.twitter.card_type}
              onChange={(e) =>
                setSeo({
                  ...seo,
                  twitter: { ...seo.twitter, card_type: e.target.value },
                })
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold"
            >
              <option value="summary_large_image">summary_large_image (Full Photo)</option>
              <option value="summary">summary (Square Thumbnail)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Twitter Site Handle
            </label>
            <input
              type="text"
              value={seo.twitter.site_handle}
              onChange={(e) =>
                setSeo({
                  ...seo,
                  twitter: { ...seo.twitter, site_handle: e.target.value },
                })
              }
              placeholder="@cervicalpro"
              className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Twitter Creator Handle
            </label>
            <input
              type="text"
              value={seo.twitter.creator_handle || ""}
              onChange={(e) =>
                setSeo({
                  ...seo,
                  twitter: { ...seo.twitter, creator_handle: e.target.value },
                })
              }
              placeholder="@founder_handle"
              className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-mono"
            />
          </div>
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────── */}
      {/* 3. LIVE SOCIAL PREVIEW (MOCK FACEBOOK, TWITTER & GOOGLE)              */}
      {/* ────────────────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Eye className="h-4 w-4 text-emerald-600" />
              <span>Live Search & Social Snippet Preview</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Real-time visualization of your store&apos;s link cards as buyers type.
            </p>
          </div>

          {/* Platform Switcher */}
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            {[
              { id: "google", label: "Google SERP" },
              { id: "facebook", label: "Facebook / OG" },
              { id: "twitter", label: "Twitter / X" },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPreviewTab(p.id as any)}
                className={cn(
                  "px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer",
                  previewTab === p.id
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* 1. Google SERP Preview */}
        {previewTab === "google" && (
          <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-1 font-sans max-w-xl">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center text-[10px]">
                CP
              </span>
              <div className="flex flex-col">
                <span className="text-xs font-medium text-slate-900">
                  {seo.og_defaults.site_name || "Cervical Pro"}
                </span>
                <span className="text-[11px] text-slate-500 font-mono">
                  {seo.canonical_base_url || "https://cervicalpro.in"}
                </span>
              </div>
            </div>

            <h4 className="text-base text-blue-800 hover:underline cursor-pointer font-medium pt-1 line-clamp-1">
              {seo.default_title || "Cervical Pro — Premium Orthopedic Devices"}
            </h4>

            <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
              {seo.default_description ||
                "Shop clinically-tested cervical traction devices, posture correctors & therapeutic massage tools."}
            </p>
          </div>
        )}

        {/* 2. Facebook / OpenGraph Preview */}
        {previewTab === "facebook" && (
          <div className="rounded-xl border border-slate-300 bg-slate-100 overflow-hidden max-w-lg shadow-sm">
            <div className="aspect-[1.91/1] w-full bg-slate-900 overflow-hidden flex items-center justify-center relative">
              {seo.og_defaults.image ? (
                <img
                  src={seo.og_defaults.image}
                  alt="OG Preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-slate-400 p-4 text-center">
                  <ImageIcon className="h-10 w-10 mb-2 opacity-50" />
                  <span className="text-xs">No share image provided</span>
                </div>
              )}
            </div>

            <div className="p-3 bg-slate-100 border-t border-slate-200 space-y-0.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 block truncate font-mono">
                {domainDisplay}
              </span>
              <h4 className="text-xs font-bold text-slate-900 line-clamp-1">
                {seo.default_title}
              </h4>
              <p className="text-[11px] text-slate-600 line-clamp-2">
                {seo.default_description}
              </p>
            </div>
          </div>
        )}

        {/* 3. Twitter Card Preview */}
        {previewTab === "twitter" && (
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden max-w-lg shadow-sm font-sans">
            <div className="aspect-[2/1] w-full bg-slate-900 overflow-hidden flex items-center justify-center relative">
              {seo.og_defaults.image ? (
                <img
                  src={seo.og_defaults.image}
                  alt="Twitter Card"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-slate-400 p-4 text-center">
                  <ImageIcon className="h-10 w-10 mb-2 opacity-50" />
                  <span className="text-xs">No card banner uploaded</span>
                </div>
              )}
            </div>

            <div className="p-3 space-y-1">
              <span className="text-[11px] text-slate-400 block font-mono">
                {domainDisplay} • {seo.twitter.site_handle || "@cervicalpro"}
              </span>
              <h4 className="text-xs font-bold text-slate-900 line-clamp-1">
                {seo.default_title}
              </h4>
              <p className="text-[11px] text-slate-500 line-clamp-2 leading-snug">
                {seo.default_description}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* ────────────────────────────────────────────────────────────────────── */}
      {/* 4. ROBOTS & INDEXING DIRECTIVES                                       */}
      {/* ────────────────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Bot className="h-4 w-4 text-emerald-600" />
            <span>Robots & Search Engine Crawling Directives</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Control whether search engine crawlers index and follow storefront pages.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
          <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={seo.robots.index}
              onChange={(e) =>
                setSeo({
                  ...seo,
                  robots: { ...seo.robots, index: e.target.checked },
                })
              }
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            <div>
              <span className="block font-bold">Allow Indexing (index)</span>
              <span className="text-[11px] text-slate-500 font-normal">
                Permit search engines like Google to index your product pages.
              </span>
            </div>
          </label>

          <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={seo.robots.follow}
              onChange={(e) =>
                setSeo({
                  ...seo,
                  robots: { ...seo.robots, follow: e.target.checked },
                })
              }
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            <div>
              <span className="block font-bold">Follow Links (follow)</span>
              <span className="text-[11px] text-slate-500 font-normal">
                Instruct bots to follow hyperlinks on your site pages.
              </span>
            </div>
          </label>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
            Additional Directives
          </label>
          <input
            type="text"
            value={seo.robots.additional || ""}
            onChange={(e) =>
              setSeo({
                ...seo,
                robots: { ...seo.robots, additional: e.target.value },
              })
            }
            placeholder="max-image-preview:large, max-snippet:-1"
            className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-mono"
          />
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────── */}
      {/* 5. STRUCTURED DATA & SCHEMA.ORG                                        */}
      {/* ────────────────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Code2 className="h-4 w-4 text-emerald-600" />
            <span>Structured Data & JSON-LD Schemas</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Rich snippets enabled for Google Search rich cards, reviews, price tags, and organization graph.
          </p>
        </div>

        {/* Schema Toggles */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
          <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={seo.structured_data.breadcrumb_enabled}
              onChange={(e) =>
                setSeo({
                  ...seo,
                  structured_data: {
                    ...seo.structured_data,
                    breadcrumb_enabled: e.target.checked,
                  },
                })
              }
              className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            BreadcrumbList Schema
          </label>

          <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={seo.structured_data.product_schema_enabled}
              onChange={(e) =>
                setSeo({
                  ...seo,
                  structured_data: {
                    ...seo.structured_data,
                    product_schema_enabled: e.target.checked,
                  },
                })
              }
              className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            Product & Offers Schema
          </label>

          <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={seo.structured_data.faq_schema_enabled}
              onChange={(e) =>
                setSeo({
                  ...seo,
                  structured_data: {
                    ...seo.structured_data,
                    faq_schema_enabled: e.target.checked,
                  },
                })
              }
              className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            FAQPage Schema
          </label>
        </div>

        {/* Organization Details */}
        <div className="space-y-3">
          <span className="text-xs font-bold text-slate-900 block">
            Organization Graph Metadata
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Organization Legal Name
              </label>
              <input
                type="text"
                value={seo.structured_data.organization.name}
                onChange={(e) =>
                  setSeo({
                    ...seo,
                    structured_data: {
                      ...seo.structured_data,
                      organization: {
                        ...seo.structured_data.organization,
                        name: e.target.value,
                      },
                    },
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Official URL
              </label>
              <input
                type="url"
                value={seo.structured_data.organization.url}
                onChange={(e) =>
                  setSeo({
                    ...seo,
                    structured_data: {
                      ...seo.structured_data,
                      organization: {
                        ...seo.structured_data.organization,
                        url: e.target.value,
                      },
                    },
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Customer Support Phone
              </label>
              <input
                type="text"
                value={seo.structured_data.organization.telephone}
                onChange={(e) =>
                  setSeo({
                    ...seo,
                    structured_data: {
                      ...seo.structured_data,
                      organization: {
                        ...seo.structured_data.organization,
                        telephone: e.target.value,
                      },
                    },
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Area Served (ISO Country Code)
              </label>
              <input
                type="text"
                value={seo.structured_data.organization.area_served}
                onChange={(e) =>
                  setSeo({
                    ...seo,
                    structured_data: {
                      ...seo.structured_data,
                      organization: {
                        ...seo.structured_data.organization,
                        area_served: e.target.value,
                      },
                    },
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Contact Type
              </label>
              <input
                type="text"
                value={seo.structured_data.organization.contact_type}
                onChange={(e) =>
                  setSeo({
                    ...seo,
                    structured_data: {
                      ...seo.structured_data,
                      organization: {
                        ...seo.structured_data.organization,
                        contact_type: e.target.value,
                      },
                    },
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>
        </div>

        {/* Local Business Schema Toggle */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-900 block">
                Local Business Schema
              </span>
              <span className="text-[11px] text-slate-500">
                Enhance local map presence with physical entity credentials.
              </span>
            </div>
            <input
              type="checkbox"
              checked={seo.structured_data.local_business.enabled}
              onChange={(e) =>
                setSeo({
                  ...seo,
                  structured_data: {
                    ...seo.structured_data,
                    local_business: {
                      ...seo.structured_data.local_business,
                      enabled: e.target.checked,
                    },
                  },
                })
              }
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
          </div>

          {seo.structured_data.local_business.enabled && (
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  Business Type
                </label>
                <input
                  type="text"
                  value={seo.structured_data.local_business.type}
                  onChange={(e) =>
                    setSeo({
                      ...seo,
                      structured_data: {
                        ...seo.structured_data,
                        local_business: {
                          ...seo.structured_data.local_business,
                          type: e.target.value,
                        },
                      },
                    })
                  }
                  placeholder="MedicalBusiness"
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  Price Range
                </label>
                <input
                  type="text"
                  value={seo.structured_data.local_business.price_range}
                  onChange={(e) =>
                    setSeo({
                      ...seo,
                      structured_data: {
                        ...seo.structured_data,
                        local_business: {
                          ...seo.structured_data.local_business,
                          price_range: e.target.value,
                        },
                      },
                    })
                  }
                  placeholder="₹₹"
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default SEOEngineTab;

