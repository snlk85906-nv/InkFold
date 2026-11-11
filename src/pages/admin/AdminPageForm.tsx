import React, { useState, useEffect, useMemo } from "react";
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
import type { PageContent } from "@/types/database";
import { slugify, cn } from "@/lib/utils";
import { toast } from "sonner";

export default function AdminPageForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const isNew = !id || id === "new";

  const { data: pages = [], isLoading: isLoadingPages } = useAdminPages();
  const createMutation = useCreatePage();
  const upsertMutation = useUpsertPageContent();

  // Find target page if editing
  const existingPage = useMemo(() => {
    if (isNew) return null;
    return pages.find((p) => p.id === id || p.slug === id) || null;
  }, [pages, id, isNew]);

  // Form State
  const [formTitle, setFormTitle] = useState("");
  const [formSlug, setFormSlug] = useState("");
  const [slugLocked, setSlugLocked] = useState(isNew);
  const [formBody, setFormBody] = useState("");
  const [formCategory, setFormCategory] = useState("policy");
  const [formTemplate, setFormTemplate] = useState("standard");
  const [formExcerpt, setFormExcerpt] = useState("");
  const [formMetaTitle, setFormMetaTitle] = useState("");
  const [formMetaDesc, setFormMetaDesc] = useState("");
  const [formIsPublished, setFormIsPublished] = useState(true);

  // SEO preview state
  const [serpMode, setSerpMode] = useState<"desktop" | "mobile">("desktop");

  // Populate form when page loads or is found
  useEffect(() => {
    if (isNew) {
      const defaultStarter = TEMPLATE_STARTERS.standard;
      setFormTitle("");
      setFormSlug("");
      setSlugLocked(true);
      setFormBody(defaultStarter.body);
      setFormCategory("policy");
      setFormTemplate("standard");
      setFormExcerpt(defaultStarter.excerpt);
      setFormMetaTitle("");
      setFormMetaDesc("");
      setFormIsPublished(true);
    } else if (existingPage) {
      setFormTitle(existingPage.title || "");
      setFormSlug(existingPage.slug || "");
      setSlugLocked(false);
      setFormBody(existingPage.body || "");
      setFormCategory(existingPage.category || (CORE_POLICY_SLUGS.includes(existingPage.slug) ? "policy" : "custom"));
      setFormTemplate(existingPage.template || "standard");
      setFormExcerpt(existingPage.excerpt || "");
      setFormMetaTitle(existingPage.meta_title || "");
      setFormMetaDesc(existingPage.meta_description || "");
      setFormIsPublished(existingPage.is_published ?? true);
    }
  }, [existingPage, isNew]);

  // Auto-generate slug from title if locked
  const handleTitleChange = (val: string) => {
    setFormTitle(val);
    if (slugLocked) {
      setFormSlug(slugify(val));
    }
  };

  // Load a template blueprint
  const handleApplyTemplate = (tmplKey: string) => {
    const starter = TEMPLATE_STARTERS[tmplKey];
    if (!starter) return;

    if (formBody.trim().length > 50) {
      if (!confirm("Applying this template blueprint will replace your current body content. Do you wish to proceed?")) {
        return;
      }
    }

    setFormTemplate(tmplKey);
    setFormBody(starter.body);
    if (!formExcerpt) setFormExcerpt(starter.excerpt);
    toast.info(`Loaded "${starter.title}" layout.`);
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

    const payload: UpsertPagePayload = {
      id: existingPage?.id,
      slug: cleanSlug,
      title: formTitle.trim(),
      body: formBody,
      meta_title: formMetaTitle.trim() || null,
      meta_description: formMetaDesc.trim() || null,
      is_published: formIsPublished,
      category: formCategory,
      template: formTemplate,
      excerpt: formExcerpt.trim() || null,
    };

    try {
      if (isNew) {
        await createMutation.mutateAsync(payload);
        toast.success(`Page "${formTitle}" created and published!`);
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
                  "rounded-full px-2 py-0.2 text-[10px] font-bold",
                  formIsPublished ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                )}
              >
                {formIsPublished ? "Published" : "Draft"}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Status Toggle Button */}
          <button
            type="button"
            onClick={() => setFormIsPublished(!formIsPublished)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer",
              formIsPublished
                ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                : "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100"
            )}
          >
            {formIsPublished ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            <span>{formIsPublished ? "Status: Live" : "Status: Draft"}</span>
          </button>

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
              Page Document Details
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
                Visual Content & Layout Authoring
              </label>
              <span className="text-[11px] text-slate-400">
                Visual WYSIWYG canvas • No HTML coding required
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

        {/* ── Sidebar Right Pane: Settings & SEO (1 col) ── */}
        <div className="space-y-6">
          {/* Publishing & Category Settings */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
              <FileCheck className="h-4 w-4 text-emerald-600" />
              Classification & Template
            </h3>

            {/* Category Selector */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                Store Section / Category
              </label>
              <select
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-emerald-500 focus:outline-hidden"
              >
                <option value="policy">Policies & Legal</option>
                <option value="company">About & Brand Story</option>
                <option value="support">Help & FAQs</option>
                <option value="custom">Custom Landing Page</option>
              </select>
            </div>

            {/* Template Starter Selector */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                Template Blueprint
              </label>
              <div className="space-y-1.5">
                {PAGE_TEMPLATES.map((tmpl) => (
                  <button
                    key={tmpl.id}
                    type="button"
                    onClick={() => handleApplyTemplate(tmpl.id)}
                    className={cn(
                      "w-full text-left rounded-xl p-2.5 text-xs transition border cursor-pointer",
                      formTemplate === tmpl.id
                        ? "border-emerald-500 bg-emerald-50/50 text-slate-900"
                        : "border-slate-200/70 hover:bg-slate-50 text-slate-700"
                    )}
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span>{tmpl.label}</span>
                      {formTemplate === tmpl.id && <Check className="h-3 w-3 text-emerald-600" />}
                    </div>
                    <p className="text-[10px] text-slate-400 mt-0.5 leading-tight">{tmpl.description}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* SEO Inspector & Google Snippet Card */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <Globe className="h-4 w-4 text-emerald-600" />
                Search Engine Optimization (SEO)
              </h3>
              <div className="flex items-center rounded-lg border border-slate-200 p-0.5 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setSerpMode("desktop")}
                  className={cn("p-1 rounded text-slate-500", serpMode === "desktop" && "bg-white text-slate-900 shadow-2xs")}
                  title="Desktop Search Preview"
                >
                  <Monitor className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setSerpMode("mobile")}
                  className={cn("p-1 rounded text-slate-500", serpMode === "mobile" && "bg-white text-slate-900 shadow-2xs")}
                  title="Mobile Search Preview"
                >
                  <Smartphone className="h-3 w-3" />
                </button>
              </div>
            </div>

            {/* Google SERP Preview Box */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1 text-left font-sans">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Google SERP Preview ({serpMode})
              </span>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <span>https://cervicalpro.in</span>
                <span>›</span>
                <span className="font-mono">{formSlug || "document"}</span>
              </div>
              <div className="text-xs sm:text-sm font-medium text-blue-700 hover:underline truncate">
                {formMetaTitle || `${formTitle || "Page Title"} | Cervical Pro`}
              </div>
              <div className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                {formMetaDesc || formExcerpt || "Read clinical decompression therapy guidelines and official terms from Cervical Pro."}
              </div>
            </div>

            {/* Meta Title */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">Meta Title</label>
                <span className={cn("text-[10px] font-mono", formMetaTitle.length > 60 ? "text-rose-500 font-bold" : "text-slate-400")}>
                  {formMetaTitle.length}/60 chars
                </span>
              </div>
              <input
                type="text"
                value={formMetaTitle}
                onChange={(e) => setFormMetaTitle(e.target.value)}
                placeholder={`${formTitle} | Cervical Pro`}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-hidden"
              />
            </div>

            {/* Meta Description */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">Meta Description</label>
                <span className={cn("text-[10px] font-mono", formMetaDesc.length > 160 ? "text-rose-500 font-bold" : "text-slate-400")}>
                  {formMetaDesc.length}/160 chars
                </span>
              </div>
              <textarea
                rows={3}
                value={formMetaDesc}
                onChange={(e) => setFormMetaDesc(e.target.value)}
                placeholder="Short description displayed on search results to maximize click-through rates..."
                className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-hidden leading-relaxed"
              />
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

