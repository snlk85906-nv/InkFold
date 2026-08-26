import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  FileText,
  Save,
  ExternalLink,
  Search,
  CheckCircle2,
  Globe,
  Loader2,
  Clock,
  Sparkles,
  HelpCircle,
  ShieldCheck,
  Truck,
  RotateCcw,
  Info,
} from "lucide-react";
import {
  useAdminPages,
  useUpsertPageContent,
  type UpsertPagePayload,
} from "@/hooks/useAdminPages";
import type { PageContent } from "@/types/database";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const PAGE_ICONS: Record<string, any> = {
  about: Info,
  "shipping-policy": Truck,
  "refund-policy": RotateCcw,
  "privacy-policy": ShieldCheck,
  terms: FileText,
};

export default function AdminPages() {
  const { data: pages = [], isLoading } = useAdminPages();
  const upsertMutation = useUpsertPageContent();

  const [selectedSlug, setSelectedSlug] = useState<string>("about");

  // Form State
  const [formTitle, setFormTitle] = useState("");
  const [formBody, setFormBody] = useState("");
  const [formMetaTitle, setFormMetaTitle] = useState("");
  const [formMetaDesc, setFormMetaDesc] = useState("");

  const activePage = pages.find((p) => p.slug === selectedSlug) || pages[0];

  useEffect(() => {
    if (activePage) {
      setFormTitle(activePage.title);
      setFormBody(activePage.body);
      setFormMetaTitle(activePage.meta_title || "");
      setFormMetaDesc(activePage.meta_description || "");
    }
  }, [activePage, selectedSlug]);

  const handleSavePage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePage) return;

    const payload: UpsertPagePayload = {
      slug: activePage.slug,
      title: formTitle.trim(),
      body: formBody,
      meta_title: formMetaTitle.trim() || null,
      meta_description: formMetaDesc.trim() || null,
    };

    try {
      await upsertMutation.mutateAsync(payload);
      toast.success(`Page "${formTitle}" saved successfully.`);
    } catch (err: any) {
      toast.error(err.message || "Failed to save page content.");
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        <p className="text-xs text-slate-500 font-medium">Loading editable policy pages...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── 1. Page Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-slate-900 tracking-tight">
            Informational & Policy Pages
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage terms, refund guarantees, shipping policies, and company mission statements.
          </p>
        </div>

        {activePage && (
          <Link
            to={`/${activePage.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-emerald-600 transition"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Preview Live Page</span>
          </Link>
        )}
      </div>

      {/* ── 2. Master-Detail Layout (Page Selector on Left, Editor on Right) ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        {/* Left Navigation Sidebar (1 col) */}
        <div className="space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-2 block mb-1">
            Editable Store Pages
          </span>

          <div className="space-y-1.5 rounded-2xl border border-slate-200/90 bg-white p-2 shadow-xs">
            {pages.map((p) => {
              const Icon = PAGE_ICONS[p.slug] || FileText;
              const isSelected = selectedSlug === p.slug;

              return (
                <button
                  key={p.slug}
                  type="button"
                  onClick={() => setSelectedSlug(p.slug)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left transition-all cursor-pointer",
                    isSelected
                      ? "bg-slate-900 text-white shadow-xs"
                      : "text-slate-700 hover:bg-slate-100"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      isSelected ? "text-emerald-400" : "text-slate-400"
                    )}
                  />
                  <div className="overflow-hidden">
                    <span className="block truncate text-xs font-bold">{p.title}</span>
                    <span
                      className={cn(
                        "block font-mono text-[10px] truncate",
                        isSelected ? "text-slate-300" : "text-slate-400"
                      )}
                    >
                      /{p.slug}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Editor Pane (3 cols) */}
        <div className="lg:col-span-3 space-y-6">
          {activePage ? (
            <form onSubmit={handleSavePage} className="space-y-6">
              <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-base font-bold font-heading text-slate-900">
                      Editing: {formTitle || activePage.title}
                    </h2>
                    <span className="text-xs font-mono text-slate-400">
                      URL: https://cervicalpro.in/{activePage.slug}
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={upsertMutation.isPending}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-sm shadow-emerald-700/20 hover:bg-emerald-700 transition cursor-pointer disabled:opacity-50"
                  >
                    {upsertMutation.isPending ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        <Save className="h-3.5 w-3.5" />
                        <span>Save Page Content</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Page Title */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Page Heading (H1) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-bold text-slate-900 focus:border-emerald-500 focus:outline-hidden"
                    required
                  />
                </div>

                {/* Content Body (HTML / Markdown Editor) */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Page Body Content (HTML / Markdown) <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[11px] text-slate-400">Supports HTML tags: &lt;p&gt;, &lt;h2&gt;, &lt;ul&gt;, &lt;strong&gt;</span>
                  </div>
                  <textarea
                    rows={14}
                    value={formBody}
                    onChange={(e) => setFormBody(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 p-4 font-mono text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden leading-relaxed"
                    required
                  />
                </div>

                {/* SEO Metadata Card */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                    Search Engine Optimization (SEO)
                  </span>

                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Meta Page Title</label>
                    <input
                      type="text"
                      value={formMetaTitle}
                      onChange={(e) => setFormMetaTitle(e.target.value)}
                      placeholder={`${formTitle} | Cervical Pro`}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Meta Description</label>
                    <textarea
                      rows={2}
                      value={formMetaDesc}
                      onChange={(e) => setFormMetaDesc(e.target.value)}
                      placeholder="Summary of this policy page for Google search engine results..."
                      className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-hidden leading-relaxed"
                    />
                  </div>
                </div>
              </div>
            </form>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-slate-400">
              Select a page from the sidebar to begin editing.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
