import React, { useState, useEffect, useMemo, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  Save,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  Loader2,
  Sparkles,
  Lock,
  Unlock,
  Check,
  FileText,
  FileCheck,
  Smartphone,
  Monitor,
  AlertTriangle,
  Upload,
  Trash2,
  Tag,
  X,
  Navigation,
  Calendar,
  Clock,
  ShieldCheck,
  HelpCircle,
  Archive,
  Image as ImageIcon,
  Link2,
} from "lucide-react";
import { VisualPageEditor } from "@/components/admin/VisualPageEditor";
import {
  useAdminPages,
  useCreatePage,
  useUpsertPageContent,
  CORE_POLICY_SLUGS,
  PAGE_TEMPLATES,
  TEMPLATE_STARTERS,
  type UpsertPagePayload,
} from "@/hooks/useAdminPages";
import type { Page, PageStatus, PageTemplate } from "@/types/database";
import { slugify, cn } from "@/lib/utils";
import { uploadBrandAsset } from "@/utils/supabaseStorage";
import { toast } from "sonner";

export default function AdminPageForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isNew = !id || id === "new";

  const { data: pages = [], isLoading: isLoadingPages } = useAdminPages();
  const createMutation = useCreatePage();
  const upsertMutation = useUpsertPageContent();

  // Find target page if editing
  const existingPage = useMemo(() => {
    if (isNew) return null;
    return pages.find((p) => p.id === id || p.slug === id) || null;
  }, [pages, id, isNew]);

  // General Form State
  const [formTitle, setFormTitle] = useState("");
  const [formSlug, setFormSlug] = useState("");
  const [slugLocked, setSlugLocked] = useState(isNew);
  const [formBody, setFormBody] = useState("");
  const [formCategory, setFormCategory] = useState("policy");
  const [formExcerpt, setFormExcerpt] = useState("");

  // Template Selector State ('default' | 'policy' | 'landing' | 'faq')
  const [formTemplate, setFormTemplate] = useState<PageTemplate>("default");

  // Status Management State ('draft' | 'published' | 'archived')
  const [formStatus, setFormStatus] = useState<PageStatus>("published");
  const [formPublishedAt, setFormPublishedAt] = useState<string | null>(null);

  // Navigation Controls State
  const [formShowInNav, setFormShowInNav] = useState(false);
  const [formNavLabel, setFormNavLabel] = useState("");
  const [formNavOrder, setFormNavOrder] = useState<number>(0);

  // SEO Override Fields State
  const [formSeoTitle, setFormSeoTitle] = useState("");
  const [formSeoDesc, setFormSeoDesc] = useState("");
  const [formKeywords, setFormKeywords] = useState<string[]>([]);
  const [keywordInput, setKeywordInput] = useState("");
  const [formOgImage, setFormOgImage] = useState("");
  const [formCanonicalUrl, setFormCanonicalUrl] = useState("");
  const [formNoIndex, setFormNoIndex] = useState(false);

  // Uploading state for OG Image
  const [isUploadingOg, setIsUploadingOg] = useState(false);

  // SEO preview state
  const [serpMode, setSerpMode] = useState<"desktop" | "mobile">("desktop");

  // Populate form when page loads or is found
  useEffect(() => {
    if (isNew) {
      const defaultStarter = TEMPLATE_STARTERS.default;
      setFormTitle("");
      setFormSlug("");
      setSlugLocked(true);
      setFormBody(defaultStarter.body);
      setFormCategory("policy");
      setFormTemplate("default");
      setFormExcerpt(defaultStarter.excerpt);
      setFormStatus("published");
      setFormPublishedAt(new Date().toISOString());
      setFormShowInNav(false);
      setFormNavLabel("");
      setFormNavOrder(pages.length + 1);
      setFormSeoTitle("");
      setFormSeoDesc("");
      setFormKeywords([]);
      setFormOgImage("");
      setFormCanonicalUrl("");
      setFormNoIndex(false);
    } else if (existingPage) {
      setFormTitle(existingPage.title || "");
      setFormSlug(existingPage.slug || "");
      setSlugLocked(false);
      setFormBody(existingPage.content || existingPage.body || "");
      setFormCategory(
        existingPage.category || (CORE_POLICY_SLUGS.includes(existingPage.slug) ? "policy" : "custom")
      );

      let tmpl = existingPage.template || "default";
      if (tmpl === "standard" || tmpl === "story") tmpl = "default";
      if (tmpl === "warranty") tmpl = "policy";
      setFormTemplate(tmpl);

      setFormExcerpt(existingPage.excerpt || "");

      const status =
        existingPage.status ||
        (existingPage.is_published === false ? "draft" : "published");
      setFormStatus(status);
      setFormPublishedAt(existingPage.published_at || (status === "published" ? existingPage.updated_at : null));

      setFormShowInNav(Boolean(existingPage.show_in_navigation));
      setFormNavLabel(existingPage.navigation_label || existingPage.title || "");
      setFormNavOrder(typeof existingPage.navigation_order === "number" ? existingPage.navigation_order : 0);

      setFormSeoTitle(existingPage.seo_title || existingPage.meta_title || "");
      setFormSeoDesc(existingPage.seo_description || existingPage.meta_description || "");
      setFormKeywords(Array.isArray(existingPage.seo_keywords) ? existingPage.seo_keywords : []);
      setFormOgImage(existingPage.og_image_url || existingPage.featured_image_url || "");
      setFormCanonicalUrl(existingPage.canonical_url || "");
      setFormNoIndex(Boolean(existingPage.no_index));
    }
  }, [existingPage, isNew, pages.length]);

  // Auto-generate slug from title if locked
  const handleTitleChange = (val: string) => {
    setFormTitle(val);
    if (slugLocked) {
      setFormSlug(slugify(val));
    }
    if (!formNavLabel || formNavLabel === formTitle) {
      setFormNavLabel(val);
    }
  };

  // Load a template blueprint
  const handleApplyTemplate = (tmplKey: string) => {
    let normalized = tmplKey;
    if (normalized === "standard" || normalized === "story") normalized = "default";
    if (normalized === "warranty") normalized = "policy";

    const starter = TEMPLATE_STARTERS[normalized] || TEMPLATE_STARTERS.default;
    if (!starter) return;

    if (formBody.trim().length > 50) {
      if (
        !confirm(
          `Switching to "${starter.title}" template blueprint will replace your current editor content. Do you want to proceed?`
        )
      ) {
        setFormTemplate(normalized);
        return;
      }
    }

    setFormTemplate(normalized);
    setFormBody(starter.body);
    if (!formExcerpt) setFormExcerpt(starter.excerpt);
    toast.info(`Loaded "${starter.title}" layout blueprint.`);
  };

  // Keywords Tag Input Handlers
  const handleAddKeyword = (val: string) => {
    const trimmed = val.trim();
    if (!trimmed) return;
    if (!formKeywords.includes(trimmed)) {
      setFormKeywords([...formKeywords, trimmed]);
    }
    setKeywordInput("");
  };

  const handleKeywordKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      handleAddKeyword(keywordInput);
    }
  };

  const handleRemoveKeyword = (kwToRemove: string) => {
    setFormKeywords(formKeywords.filter((k) => k !== kwToRemove));
  };

  // OG Image Upload
  const handleOgImageUpload = async (file: File) => {
    setIsUploadingOg(true);
    try {
      const res = await uploadBrandAsset(file, "og-images");
      if (res.error || !res.url) {
        throw new Error(res.error || "Image upload failed.");
      }
      setFormOgImage(res.url);
      toast.success("OG Image uploaded successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to upload OG image.");
    } finally {
      setIsUploadingOg(false);
    }
  };

  // Live URL determination
  const getLivePageUrl = (slug: string) => {
    if (CORE_POLICY_SLUGS.includes(slug)) {
      return `/${slug}`;
    }
    return `/pages/${slug}`;
  };

  // Save handler
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formTitle.trim()) {
      toast.error("Page title is required.");
      return;
    }

    const cleanSlug = formSlug.trim() || slugify(formTitle);
    if (!cleanSlug) {
      toast.error("A valid URL slug is required.");
      return;
    }

    const isPublished = formStatus === "published";
    const publishedAt =
      isPublished
        ? formPublishedAt || new Date().toISOString()
        : null;

    const payload: UpsertPagePayload = {
      id: existingPage?.id,
      slug: cleanSlug,
      title: formTitle.trim(),
      content: formBody,
      body: formBody,
      excerpt: formExcerpt.trim() || null,
      status: formStatus,
      is_published: isPublished,
      template: formTemplate,
      show_in_navigation: formShowInNav,
      navigation_label: formNavLabel.trim() || formTitle.trim(),
      navigation_order: Number(formNavOrder) || 0,
      seo_title: formSeoTitle.trim() || null,
      meta_title: formSeoTitle.trim() || null,
      seo_description: formSeoDesc.trim() || null,
      meta_description: formSeoDesc.trim() || null,
      seo_keywords: formKeywords,
      og_image_url: formOgImage.trim() || null,
      canonical_url: formCanonicalUrl.trim() || null,
      no_index: formNoIndex,
      published_at: publishedAt,
      category: formCategory,
    };

    try {
      if (isNew) {
        await createMutation.mutateAsync(payload);
        toast.success(`Page "${formTitle}" created successfully!`);
      } else {
        await upsertMutation.mutateAsync(payload);
        toast.success(`Page "${formTitle}" updated successfully.`);
      }
      navigate("/admin/pages");
    } catch (err: any) {
      toast.error(err.message || "Failed to save page.");
    }
  };

  // Loading state
  if (!isNew && isLoadingPages) {
    return (
      <div className="flex min-h-[500px] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        <p className="text-xs text-slate-500 font-medium">Loading page details...</p>
      </div>
    );
  }

  // Not found state
  if (!isNew && !isLoadingPages && !existingPage) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-bold font-heading text-slate-900">Page Document Not Found</h2>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          We could not locate any page matching identifier "{id}". It may have been removed or renamed.
        </p>
        <Link
          to="/admin/pages"
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-slate-800 transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Return to Pages List</span>
        </Link>
      </div>
    );
  }

  const isSaving = upsertMutation.isPending || createMutation.isPending;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* ── Top Header & Actions ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs flex flex-wrap items-center justify-between gap-4 sticky top-4 z-30 backdrop-blur-md bg-white/95">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/pages"
            className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 transition"
            title="Back to pages list"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <Link to="/admin/pages" className="hover:text-slate-700">
                Pages
              </Link>
              <span>/</span>
              <span className="text-slate-600">
                {isNew ? "New Page" : existingPage?.title || "Edit Page"}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-heading text-base font-bold text-slate-900 truncate max-w-xs sm:max-w-md">
                {formTitle || (isNew ? "Create New Page" : "Untitled Page")}
              </span>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                  formStatus === "published"
                    ? "bg-emerald-100 text-emerald-800"
                    : formStatus === "archived"
                    ? "bg-slate-100 text-slate-700"
                    : "bg-amber-100 text-amber-800"
                )}
              >
                {formStatus}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Quick Status Selector */}
          <select
            value={formStatus}
            onChange={(e) => {
              const nextStatus = e.target.value as PageStatus;
              setFormStatus(nextStatus);
              if (nextStatus === "published" && !formPublishedAt) {
                setFormPublishedAt(new Date().toISOString());
              }
            }}
            className={cn(
              "rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer",
              formStatus === "published"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : formStatus === "archived"
                ? "border-slate-200 bg-slate-50 text-slate-700"
                : "border-amber-200 bg-amber-50 text-amber-800"
            )}
          >
            <option value="published">Status: Published</option>
            <option value="draft">Status: Draft</option>
            <option value="archived">Status: Archived</option>
          </select>

          {/* Live Preview Button */}
          {!isNew && formSlug && (
            <Link
              to={getLivePageUrl(formSlug)}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>View Live</span>
            </Link>
          )}

          {/* Save / Create Button */}
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-sm shadow-emerald-700/25 hover:bg-emerald-700 transition cursor-pointer disabled:opacity-50"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save className="h-3.5 w-3.5" />
                <span>{isNew ? "Create & Publish" : "Save Changes"}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* ── Main Grid ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* ── Main Left Pane: Content & Body (2 cols) ── */}
        <div className="lg:col-span-2 space-y-6">
          {/* General Details Card */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
              <FileText className="h-4 w-4 text-emerald-600" />
              Page Content & Identifiers
            </h2>

            {/* Page Title */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Page Heading (H1) <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={formTitle}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="e.g. Return & 30-Day Money-Back Guarantee"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-bold text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:outline-hidden"
                required
              />
            </div>

            {/* URL Slug with Lock/Unlock */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  URL Slug <span className="text-rose-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => setSlugLocked(!slugLocked)}
                  className="flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  {slugLocked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                  <span>{slugLocked ? "Locked (Auto-generate)" : "Manual Editing"}</span>
                </button>
              </div>
              <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
                <span className="px-3 text-xs text-slate-400 font-mono">
                  https://cervicalpro.in{CORE_POLICY_SLUGS.includes(formSlug) ? "/" : "/pages/"}
                </span>
                <input
                  type="text"
                  value={formSlug}
                  onChange={(e) => setFormSlug(slugify(e.target.value))}
                  disabled={slugLocked}
                  className="flex-1 bg-transparent py-2.5 pr-3 text-xs font-mono text-slate-800 focus:outline-hidden disabled:text-slate-500"
                  required
                />
              </div>
            </div>

            {/* Excerpt / Subtitle */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Short Excerpt / Summary
              </label>
              <textarea
                rows={2}
                value={formExcerpt}
                onChange={(e) => setFormExcerpt(e.target.value)}
                placeholder="Brief 1-2 sentence overview for link cards, header summary, and search engine results..."
                className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-hidden leading-relaxed"
              />
            </div>
          </div>

          {/* Visual WYSIWYG Page Editor */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-emerald-600" />
                Visual Rich Content Authoring
              </label>
              <span className="text-[11px] text-slate-400">
                Rendered with <code className="text-emerald-700">.prose-storefront</code> styling
              </span>
            </div>
            <VisualPageEditor
              value={formBody}
              onChange={setFormBody}
              pageTitle={formTitle}
              pageCategory={formCategory}
            />
          </div>
        </div>

        {/* ── Sidebar Right Pane: Settings, Templates, Nav & SEO (1 col) ── */}
        <div className="space-y-6">
          {/* ── 1. Status Management Card ── */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
              <Clock className="h-4 w-4 text-emerald-600" />
              Publishing & Status Management
            </h3>

            {/* Status Radio / Selector */}
            <div className="space-y-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                Document State
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFormStatus("published");
                    if (!formPublishedAt) setFormPublishedAt(new Date().toISOString());
                  }}
                  className={cn(
                    "rounded-xl border p-2 text-center text-xs font-bold transition cursor-pointer flex flex-col items-center gap-1",
                    formStatus === "published"
                      ? "border-emerald-500 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/20"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  )}
                >
                  <Eye className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Published</span>
                </button>

                <button
                  type="button"
                  onClick={() => setFormStatus("draft")}
                  className={cn(
                    "rounded-xl border p-2 text-center text-xs font-bold transition cursor-pointer flex flex-col items-center gap-1",
                    formStatus === "draft"
                      ? "border-amber-500 bg-amber-50 text-amber-800 ring-2 ring-amber-500/20"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  )}
                >
                  <EyeOff className="h-3.5 w-3.5 text-amber-600" />
                  <span>Draft</span>
                </button>

                <button
                  type="button"
                  onClick={() => setFormStatus("archived")}
                  className={cn(
                    "rounded-xl border p-2 text-center text-xs font-bold transition cursor-pointer flex flex-col items-center gap-1",
                    formStatus === "archived"
                      ? "border-slate-500 bg-slate-100 text-slate-900 ring-2 ring-slate-400/20"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  )}
                >
                  <Archive className="h-3.5 w-3.5 text-slate-600" />
                  <span>Archived</span>
                </button>
              </div>
            </div>

            {/* Published At Date Display */}
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Publication Timeline
              </span>
              <div className="flex items-center gap-1.5 text-slate-700">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                <span className="font-medium">
                  {formPublishedAt
                    ? `Live since: ${new Date(formPublishedAt).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}`
                    : "Not published yet (draft mode)"}
                </span>
              </div>
              <p className="text-[10px] text-slate-400">
                Draft or archived pages return a 404 error to storefront visitors.
              </p>
            </div>
          </div>

          {/* ── 2. Template Selector Card (PRD Sec 14) ── */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <FileCheck className="h-4 w-4 text-emerald-600" />
                Page Template & Layout
              </h3>
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/80">
                PRD Sec. 14
              </span>
            </div>

            <div className="space-y-2">
              {PAGE_TEMPLATES.map((tmpl) => {
                const isSelected = formTemplate === tmpl.id;
                return (
                  <button
                    key={tmpl.id}
                    type="button"
                    onClick={() => handleApplyTemplate(tmpl.id)}
                    className={cn(
                      "w-full text-left rounded-xl p-3 text-xs transition border cursor-pointer",
                      isSelected
                        ? "border-emerald-500 bg-emerald-50/60 text-slate-900 shadow-2xs ring-1 ring-emerald-500/20"
                        : "border-slate-200/80 bg-white hover:bg-slate-50 text-slate-700"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {tmpl.id === "policy" && <ShieldCheck className="h-4 w-4 text-purple-600" />}
                        {tmpl.id === "landing" && <Sparkles className="h-4 w-4 text-emerald-600" />}
                        {tmpl.id === "faq" && <HelpCircle className="h-4 w-4 text-amber-600" />}
                        {tmpl.id === "default" && <FileText className="h-4 w-4 text-sky-600" />}
                        <span className="font-bold text-slate-900">{tmpl.label}</span>
                        <span className="rounded bg-slate-100 text-slate-600 px-1.5 py-0.2 text-[9px] font-bold">
                          '{tmpl.id}'
                        </span>
                      </div>
                      {isSelected && <Check className="h-4 w-4 text-emerald-600" />}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                      {tmpl.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ── 3. Navigation Controls Card (PRD Sec 14) ── */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
              <Navigation className="h-4 w-4 text-emerald-600" />
              Navigation & Menu Controls
            </h3>

            {/* Show in Navigation Toggle */}
            <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3">
              <div>
                <span className="block text-xs font-bold text-slate-800">
                  Show in Navigation
                </span>
                <span className="text-[11px] text-slate-400">
                  Display link in header/footer store menus
                </span>
              </div>
              <button
                type="button"
                onClick={() => setFormShowInNav(!formShowInNav)}
                className={cn(
                  "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden",
                  formShowInNav ? "bg-emerald-600" : "bg-slate-300"
                )}
              >
                <span
                  className={cn(
                    "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out",
                    formShowInNav ? "translate-x-5" : "translate-x-0"
                  )}
                />
              </button>
            </div>

            {/* Navigation Label */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                Navigation Label
              </label>
              <input
                type="text"
                value={formNavLabel}
                onChange={(e) => setFormNavLabel(e.target.value)}
                placeholder={formTitle || "e.g. Privacy Policy"}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-hidden"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">
                Short label shown on navigation bars and footer columns.
              </span>
            </div>

            {/* Navigation Order */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                Navigation Order Number
              </label>
              <input
                type="number"
                min="0"
                max="999"
                value={formNavOrder}
                onChange={(e) => setFormNavOrder(parseInt(e.target.value) || 0)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden font-mono"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">
                Lower values appear first (e.g. 1, 2, 3...).
              </span>
            </div>
          </div>

          {/* ── 4. SEO Override Fields & Social Card (PRD Sec 14) ── */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <Globe className="h-4 w-4 text-emerald-600" />
                SEO & Open Graph Overrides
              </h3>
              <div className="flex items-center rounded-lg border border-slate-200 p-0.5 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setSerpMode("desktop")}
                  className={cn(
                    "p-1 rounded text-slate-500 cursor-pointer",
                    serpMode === "desktop" && "bg-white text-slate-900 shadow-2xs"
                  )}
                  title="Desktop Search Preview"
                >
                  <Monitor className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setSerpMode("mobile")}
                  className={cn(
                    "p-1 rounded text-slate-500 cursor-pointer",
                    serpMode === "mobile" && "bg-white text-slate-900 shadow-2xs"
                  )}
                  title="Mobile Search Preview"
                >
                  <Smartphone className="h-3 w-3" />
                </button>
              </div>
            </div>

            {/* Google SERP Preview Box */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1 text-left font-sans">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Google Search Snippet ({serpMode})
                </span>
                {formNoIndex && (
                  <span className="rounded bg-rose-100 text-rose-800 px-1.5 py-0.2 text-[9px] font-bold">
                    noindex
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <span>https://cervicalpro.in</span>
                <span>›</span>
                <span className="font-mono">{formSlug || "page"}</span>
              </div>
              <div className="text-xs sm:text-sm font-medium text-blue-700 hover:underline truncate">
                {formSeoTitle || `${formTitle || "Page Title"} | Cervical Pro`}
              </div>
              <div className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                {formSeoDesc ||
                  formExcerpt ||
                  "Official information, clinical guidelines, and policy documentation from Cervical Pro."}
              </div>
            </div>

            {/* SEO Title */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  SEO Title
                </label>
                <span
                  className={cn(
                    "text-[10px] font-mono",
                    formSeoTitle.length > 60 ? "text-rose-500 font-bold" : "text-slate-400"
                  )}
                >
                  {formSeoTitle.length}/60 chars
                </span>
              </div>
              <input
                type="text"
                value={formSeoTitle}
                onChange={(e) => setFormSeoTitle(e.target.value)}
                placeholder={`${formTitle || "Page Title"} | Cervical Pro`}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-hidden"
              />
            </div>

            {/* SEO Description (160 char limit) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  SEO Description
                </label>
                <span
                  className={cn(
                    "text-[10px] font-mono",
                    formSeoDesc.length > 160 ? "text-rose-500 font-bold" : "text-slate-400"
                  )}
                >
                  {formSeoDesc.length}/160 chars
                </span>
              </div>
              <textarea
                rows={3}
                maxLength={160}
                value={formSeoDesc}
                onChange={(e) => setFormSeoDesc(e.target.value)}
                placeholder="High-converting meta summary for search engines (up to 160 characters)..."
                className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-hidden leading-relaxed"
              />
            </div>

            {/* SEO Keywords (Tag Input) */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                SEO Keywords (Tags)
              </label>
              <div className="rounded-xl border border-slate-200 bg-white p-2 focus-within:border-emerald-500 space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {formKeywords.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200/80 px-2 py-0.5 text-xs font-semibold"
                    >
                      <Tag className="h-3 w-3 text-emerald-600" />
                      <span>{tag}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveKeyword(tag)}
                        className="hover:text-rose-600 cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <input
                  type="text"
                  value={keywordInput}
                  onChange={(e) => setKeywordInput(e.target.value)}
                  onKeyDown={handleKeywordKeyDown}
                  placeholder="Type keyword and press Enter or comma..."
                  className="w-full bg-transparent text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden py-1"
                />
              </div>
            </div>

            {/* OG Image Upload & Preview */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                Open Graph (OG) Social Image
              </label>

              {formOgImage ? (
                <div className="relative rounded-xl border border-slate-200 overflow-hidden group">
                  <img
                    src={formOgImage}
                    alt="OG Social Card Preview"
                    className="w-full h-32 object-cover bg-slate-100"
                  />
                  <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="rounded-lg bg-white/90 text-slate-900 p-1.5 text-xs font-bold hover:bg-white cursor-pointer"
                      title="Replace Image"
                    >
                      Replace
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormOgImage("")}
                      className="rounded-lg bg-rose-600 text-white p-1.5 text-xs font-bold hover:bg-rose-700 cursor-pointer"
                      title="Remove Image"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-xl border-2 border-dashed border-slate-200 p-4 text-center cursor-pointer hover:border-emerald-400 hover:bg-emerald-50/20 transition space-y-1.5"
                >
                  <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                    {isUploadingOg ? (
                      <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                  </div>
                  <span className="block text-xs font-semibold text-slate-700">
                    {isUploadingOg ? "Uploading Image..." : "Upload Social Share Image (1200x630)"}
                  </span>
                  <span className="text-[10px] text-slate-400 block">
                    Supports PNG, WebP, JPG up to 5MB
                  </span>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleOgImageUpload(file);
                }}
                className="hidden"
              />

              {/* Direct URL input fallback */}
              <div className="mt-2 flex items-center rounded-xl border border-slate-200 px-2.5 py-1.5 bg-slate-50">
                <ImageIcon className="h-3.5 w-3.5 text-slate-400 mr-2 shrink-0" />
                <input
                  type="url"
                  value={formOgImage}
                  onChange={(e) => setFormOgImage(e.target.value)}
                  placeholder="Or paste direct image URL (https://...)"
                  className="w-full bg-transparent text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden"
                />
              </div>
            </div>

            {/* Canonical URL */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                Canonical URL (Optional Override)
              </label>
              <div className="flex items-center rounded-xl border border-slate-200 bg-white px-2.5 py-1.5">
                <Link2 className="h-3.5 w-3.5 text-slate-400 mr-2 shrink-0" />
                <input
                  type="url"
                  value={formCanonicalUrl}
                  onChange={(e) => setFormCanonicalUrl(e.target.value)}
                  placeholder={`https://cervicalpro.in${getLivePageUrl(formSlug || "page")}`}
                  className="w-full bg-transparent text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden font-mono"
                />
              </div>
              <span className="text-[10px] text-slate-400 mt-1 block">
                Specify canonical authority to prevent duplicate content penalties.
              </span>
            </div>

            {/* No-Index Toggle */}
            <div className="flex items-center justify-between rounded-xl border border-rose-100 bg-rose-50/50 p-3">
              <div>
                <span className="block text-xs font-bold text-rose-950">
                  No-Index This Page
                </span>
                <span className="text-[10px] text-rose-700">
                  Tell search engines (Google, Bing) not to index this page
                </span>
              </div>
              <input
                type="checkbox"
                checked={formNoIndex}
                onChange={(e) => setFormNoIndex(e.target.checked)}
                className="h-4 w-4 rounded border-rose-300 text-rose-600 focus:ring-rose-500 cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
