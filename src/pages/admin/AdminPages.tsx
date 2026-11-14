import React, { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FileText,
  ExternalLink,
  Search,
  CheckCircle2,
  Clock,
  Sparkles,
  HelpCircle,
  ShieldCheck,
  Truck,
  RotateCcw,
  Info,
  Plus,
  Trash2,
  Copy,
  LayoutGrid,
  List,
  AlertTriangle,
  RefreshCw,
  X,
  Loader2,
  Navigation,
  Archive,
  Layers,
  Calendar,
} from "lucide-react";
import {
  useAdminPages,
  useDeletePage,
  useDuplicatePage,
  useTogglePagePublish,
  CORE_POLICY_SLUGS,
  PAGE_CATEGORIES,
  PAGE_TEMPLATES,
} from "@/hooks/useAdminPages";
import type { Page, PageStatus } from "@/types/database";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const PAGE_ICONS: Record<string, any> = {
  about: Info,
  "shipping-policy": Truck,
  "refund-policy": RotateCcw,
  "privacy-policy": ShieldCheck,
  terms: FileText,
  faq: HelpCircle,
  warranty: ShieldCheck,
};

type ViewMode = "table" | "grid";

export default function AdminPages() {
  const navigate = useNavigate();
  const { data: pages = [], isLoading, isFetching, refetch } = useAdminPages();
  const deleteMutation = useDeletePage();
  const duplicateMutation = useDuplicatePage();
  const togglePublishMutation = useTogglePagePublish();

  // Layout View Mode
  const [listLayout, setListLayout] = useState<ViewMode>("table");

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<"all" | PageStatus>("all");
  const [selectedTemplate, setSelectedTemplate] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"updated_at" | "title" | "slug" | "navigation_order">("navigation_order");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  // Modals
  const [deleteModalPage, setDeleteModalPage] = useState<Page | null>(null);

  // KPI Calculations
  const stats = useMemo(() => {
    const total = pages.length;
    const published = pages.filter((p) => p.status === "published" || (p.status !== "draft" && p.status !== "archived" && p.is_published !== false)).length;
    const drafts = pages.filter((p) => p.status === "draft" || (p.status !== "published" && p.is_published === false)).length;
    const inNavigation = pages.filter((p) => p.show_in_navigation).length;
    const coreCount = pages.filter((p) => CORE_POLICY_SLUGS.includes(p.slug)).length;
    return { total, published, drafts, inNavigation, coreCount };
  }, [pages]);

  // Filtered & Sorted Pages
  const filteredPages = useMemo(() => {
    return pages
      .filter((p) => {
        // Search
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchTitle = p.title.toLowerCase().includes(q);
          const matchSlug = p.slug.toLowerCase().includes(q);
          const matchExcerpt = (p.excerpt || "").toLowerCase().includes(q);
          const matchNav = (p.navigation_label || "").toLowerCase().includes(q);
          if (!matchTitle && !matchSlug && !matchExcerpt && !matchNav) return false;
        }

        // Category
        if (selectedCategory !== "all") {
          const cat = p.category || (CORE_POLICY_SLUGS.includes(p.slug) ? "policy" : "custom");
          if (cat !== selectedCategory) return false;
        }

        // Status
        const pStatus: PageStatus = p.status || (p.is_published === false ? "draft" : "published");
        if (selectedStatus !== "all" && pStatus !== selectedStatus) return false;

        // Template
        if (selectedTemplate !== "all") {
          let tmpl = p.template || "default";
          if (tmpl === "standard" || tmpl === "story") tmpl = "default";
          if (tmpl === "warranty") tmpl = "policy";
          if (tmpl !== selectedTemplate) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === "navigation_order") {
          const orderA = typeof a.navigation_order === "number" ? a.navigation_order : 999;
          const orderB = typeof b.navigation_order === "number" ? b.navigation_order : 999;
          return sortOrder === "asc" ? orderA - orderB : orderB - orderA;
        }
        if (sortBy === "updated_at") {
          const timeA = new Date(a.updated_at).getTime();
          const timeB = new Date(b.updated_at).getTime();
          return sortOrder === "asc" ? timeA - timeB : timeB - timeA;
        }
        const valA: string = (a as any)[sortBy] || "";
        const valB: string = (b as any)[sortBy] || "";
        return sortOrder === "asc" ? valA.localeCompare(valB) : valB.localeCompare(valA);
      });
  }, [pages, searchQuery, selectedCategory, selectedStatus, selectedTemplate, sortBy, sortOrder]);

  // Quick duplicate
  const handleDuplicate = async (page: Page) => {
    try {
      const cloned = await duplicateMutation.mutateAsync(page);
      toast.success(`Page cloned as "${cloned.title}". Redirecting to editor...`);
      navigate(`/admin/pages/${cloned.id || cloned.slug}`);
    } catch (err: any) {
      toast.error(err.message || "Failed to duplicate page.");
    }
  };

  // Quick cycle status: published -> draft -> archived -> published
  const handleCycleStatus = async (page: Page) => {
    const currentStatus = page.status || (page.is_published === false ? "draft" : "published");
    let nextStatus: PageStatus = "published";
    if (currentStatus === "published") nextStatus = "draft";
    else if (currentStatus === "draft") nextStatus = "archived";
    else nextStatus = "published";

    try {
      await togglePublishMutation.mutateAsync({
        slug: page.slug,
        status: nextStatus,
        isPublished: nextStatus === "published",
      });
      toast.success(`Page "${page.title}" status changed to ${nextStatus.toUpperCase()}.`);
    } catch (err: any) {
      toast.error(err.message || "Failed to update publish state.");
    }
  };

  // Delete Action
  const confirmDeletePage = async () => {
    if (!deleteModalPage) return;
    try {
      await deleteMutation.mutateAsync({ slug: deleteModalPage.slug, id: deleteModalPage.id });
      toast.success(`Page "${deleteModalPage.title}" has been deleted.`);
      setDeleteModalPage(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete page.");
    }
  };

  // Determine Live Preview URL
  const getLivePageUrl = (slug: string) => {
    if (CORE_POLICY_SLUGS.includes(slug)) {
      return `/${slug}`;
    }
    return `/pages/${slug}`;
  };

  // Helper for template badge styling
  const renderTemplateBadge = (template?: string) => {
    let tmpl = template || "default";
    if (tmpl === "standard" || tmpl === "story") tmpl = "default";
    if (tmpl === "warranty") tmpl = "policy";

    switch (tmpl) {
      case "policy":
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-purple-50 text-purple-700 border border-purple-200/80 px-2 py-0.5 text-[10px] font-bold">
            <ShieldCheck className="h-3 w-3" />
            <span>Policy</span>
          </span>
        );
      case "landing":
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/80 px-2 py-0.5 text-[10px] font-bold">
            <Sparkles className="h-3 w-3" />
            <span>Landing</span>
          </span>
        );
      case "faq":
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 text-amber-800 border border-amber-200/80 px-2 py-0.5 text-[10px] font-bold">
            <HelpCircle className="h-3 w-3" />
            <span>FAQ</span>
          </span>
        );
      case "default":
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 text-sky-700 border border-sky-200/80 px-2 py-0.5 text-[10px] font-bold">
            <FileText className="h-3 w-3" />
            <span>Default</span>
          </span>
        );
    }
  };

  // Helper for status badge styling
  const renderStatusBadge = (page: Page) => {
    const status = page.status || (page.is_published === false ? "draft" : "published");
    switch (status) {
      case "published":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>Published</span>
          </span>
        );
      case "archived":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 px-2.5 py-0.5 text-[11px] font-bold">
            <Archive className="h-3 w-3 text-slate-500" />
            <span>Archived</span>
          </span>
        );
      case "draft":
      default:
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-0.5 text-[11px] font-bold">
            <Clock className="h-3 w-3 text-amber-500" />
            <span>Draft</span>
          </span>
        );
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[500px] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        <p className="text-xs text-slate-500 font-medium">Loading store CMS & policy pages...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── 1. Top Bar / Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-5">
        <div>
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 shadow-2xs">
              <FileText className="h-4.5 w-4.5" />
            </div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-slate-900 tracking-tight">
                Store Pages & CMS
              </h1>
              <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                PRD Sec. 14
              </span>
            </div>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Author and publish dynamic pages, legal policies, landing pages, and FAQs with comprehensive SEO and navigation control.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition cursor-pointer disabled:opacity-50"
            title="Refresh page list"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin text-emerald-600")} />
            <span>Sync</span>
          </button>

          <Link
            to="/admin/pages/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-emerald-700/25 hover:bg-emerald-700 transition"
          >
            <Plus className="h-4 w-4" />
            <span>Create New Page</span>
          </Link>
        </div>
      </div>

      {/* ── 2. KPI Metrics Bar ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
            Total Pages
          </span>
          <div className="flex items-baseline justify-between">
            <span className="font-heading text-2xl font-extrabold text-slate-900">{stats.total}</span>
            <FileText className="h-4 w-4 text-slate-400" />
          </div>
          <span className="text-[10px] text-slate-500">Live, draft & landing pages</span>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 block mb-1">
            Published
          </span>
          <div className="flex items-baseline justify-between">
            <span className="font-heading text-2xl font-extrabold text-emerald-600">{stats.published}</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <span className="text-[10px] text-slate-500">Publicly accessible storefront</span>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 block mb-1">
            Drafts
          </span>
          <div className="flex items-baseline justify-between">
            <span className="font-heading text-2xl font-extrabold text-amber-600">{stats.drafts}</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <span className="text-[10px] text-slate-500">Unpublished revisions</span>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-sky-600 block mb-1">
            In Navigation
          </span>
          <div className="flex items-baseline justify-between">
            <span className="font-heading text-2xl font-extrabold text-sky-600">{stats.inNavigation}</span>
            <Navigation className="h-4 w-4 text-sky-500" />
          </div>
          <span className="text-[10px] text-slate-500">Header / footer linked</span>
        </div>
      </div>

      {/* ── 3. Search & Filter Bar ── */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between rounded-2xl border border-slate-200/90 bg-white p-3 shadow-2xs">
        <div className="flex flex-wrap flex-1 items-center gap-2">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by title, URL slug, or keywords..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 pl-9 pr-3 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-hidden transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value as any)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-emerald-500 focus:outline-hidden"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Drafts Only</option>
            <option value="archived">Archived</option>
          </select>

          {/* Template Filter */}
          <select
            value={selectedTemplate}
            onChange={(e) => setSelectedTemplate(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-emerald-500 focus:outline-hidden"
          >
            <option value="all">All Templates</option>
            <option value="default">Default Page</option>
            <option value="policy">Legal / Policy</option>
            <option value="landing">Landing Page</option>
            <option value="faq">FAQ Accordion</option>
          </select>

          {/* Sort By */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-emerald-500 focus:outline-hidden"
          >
            <option value="navigation_order">Sort: Nav Order</option>
            <option value="updated_at">Sort: Last Updated</option>
            <option value="title">Sort: Title</option>
            <option value="slug">Sort: Slug</option>
          </select>
        </div>

        {/* Layout Switch */}
        <div className="flex items-center gap-2 self-end lg:self-auto">
          <div className="flex items-center rounded-xl border border-slate-200 p-0.5 bg-slate-50">
            <button
              type="button"
              onClick={() => setListLayout("table")}
              className={cn(
                "rounded-lg p-1.5 text-xs font-medium transition cursor-pointer",
                listLayout === "table" ? "bg-white text-emerald-600 shadow-2xs" : "text-slate-400 hover:text-slate-600"
              )}
              title="Table List View"
            >
              <List className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setListLayout("grid")}
              className={cn(
                "rounded-lg p-1.5 text-xs font-medium transition cursor-pointer",
                listLayout === "grid" ? "bg-white text-emerald-600 shadow-2xs" : "text-slate-400 hover:text-slate-600"
              )}
              title="Card Grid View"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ── 4. Category Tabs ── */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {PAGE_CATEGORIES.map((cat) => {
          const count =
            cat.id === "all"
              ? pages.length
              : pages.filter(
                  (p) => (p.category || (CORE_POLICY_SLUGS.includes(p.slug) ? "policy" : "custom")) === cat.id
                ).length;
          const isSelected = selectedCategory === cat.id;

          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition whitespace-nowrap cursor-pointer",
                isSelected
                  ? "bg-slate-900 text-white shadow-xs"
                  : "bg-white text-slate-600 border border-slate-200/90 hover:bg-slate-100"
              )}
            >
              <span>{cat.label}</span>
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.2 text-[10px] font-mono",
                  isSelected ? "bg-slate-800 text-slate-200" : "bg-slate-100 text-slate-500"
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* ── 5. List Presentation: Table or Grid ── */}
      {listLayout === "table" ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="border-b border-slate-200/80 bg-slate-50/75 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-3 px-4">Page Title & URL</th>
                <th className="py-3 px-3">Template</th>
                <th className="py-3 px-3">Navigation</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 hidden md:table-cell">Published At</th>
                <th className="py-3 px-3 hidden sm:table-cell">Last Modified</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPages.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <FileText className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                    <p className="text-sm font-semibold text-slate-700">No pages matched your criteria</p>
                    <p className="text-xs text-slate-400 mt-0.5">Try adjusting your search query or filters.</p>
                  </td>
                </tr>
              ) : (
                filteredPages.map((page) => {
                  const Icon = PAGE_ICONS[page.slug] || FileText;
                  const isCore = CORE_POLICY_SLUGS.includes(page.slug);

                  return (
                    <tr key={page.slug} className="group hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={cn(
                              "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                              isCore
                                ? "bg-emerald-50 text-emerald-600 border border-emerald-100"
                                : "bg-slate-100 text-slate-600"
                            )}
                          >
                            <Icon className="h-4 w-4" />
                          </div>
                          <div className="overflow-hidden">
                            <div className="flex items-center gap-1.5">
                              <Link
                                to={`/admin/pages/${page.id || page.slug}`}
                                className="font-bold text-slate-900 hover:text-emerald-600 truncate transition"
                              >
                                {page.title}
                              </Link>
                              {isCore && (
                                <span className="rounded bg-sky-100 text-sky-800 px-1 py-0.2 text-[9px] font-bold uppercase tracking-wider">
                                  Core
                                </span>
                              )}
                              {page.no_index && (
                                <span className="rounded bg-rose-100 text-rose-800 px-1 py-0.2 text-[9px] font-bold uppercase tracking-wider">
                                  No-Index
                                </span>
                              )}
                            </div>
                            <span className="font-mono text-[11px] text-slate-400 block truncate">
                              {getLivePageUrl(page.slug)}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Template Column */}
                      <td className="py-3.5 px-3">
                        {renderTemplateBadge(page.template)}
                      </td>

                      {/* Navigation Column */}
                      <td className="py-3.5 px-3">
                        {page.show_in_navigation ? (
                          <div className="flex items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 text-emerald-700 px-2 py-0.5 text-[10px] font-bold">
                              <Navigation className="h-2.5 w-2.5" />
                              <span>#{page.navigation_order ?? 0}</span>
                            </span>
                            <span className="text-[11px] text-slate-600 truncate max-w-[120px]" title={page.navigation_label || page.title}>
                              {page.navigation_label || page.title}
                            </span>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">Hidden</span>
                        )}
                      </td>

                      {/* Status Column */}
                      <td className="py-3.5 px-3">
                        <button
                          type="button"
                          onClick={() => handleCycleStatus(page)}
                          className="cursor-pointer group/toggle text-left"
                          title="Click to cycle status (Published / Draft / Archived)"
                        >
                          {renderStatusBadge(page)}
                        </button>
                      </td>

                      {/* Published At Column */}
                      <td className="py-3.5 px-3 hidden md:table-cell text-slate-500 font-mono text-[11px]">
                        {page.published_at ? (
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3 text-slate-400" />
                            {new Date(page.published_at).toLocaleDateString("en-IN", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">—</span>
                        )}
                      </td>

                      {/* Last Modified Column */}
                      <td className="py-3.5 px-3 hidden sm:table-cell text-slate-400 text-[11px]">
                        {new Date(page.updated_at).toLocaleDateString("en-IN", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </td>

                      {/* Actions Column */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            to={getLivePageUrl(page.slug)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
                            title="View live page"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>

                          <button
                            type="button"
                            onClick={() => handleDuplicate(page)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
                            title="Duplicate page"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>

                          <Link
                            to={`/admin/pages/${page.id || page.slug}`}
                            className="rounded-lg bg-emerald-50 text-emerald-700 px-2.5 py-1 text-xs font-bold hover:bg-emerald-100 transition"
                          >
                            Edit
                          </Link>

                          {!isCore && (
                            <button
                              type="button"
                              onClick={() => setDeleteModalPage(page)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                              title="Delete page"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      ) : (
        /* ── Grid View ── */
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPages.map((page) => {
            const Icon = PAGE_ICONS[page.slug] || FileText;
            const isCore = CORE_POLICY_SLUGS.includes(page.slug);

            return (
              <div
                key={page.slug}
                className="group relative rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs hover:border-slate-300 hover:shadow-sm transition flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                          isCore
                            ? "bg-emerald-50 text-emerald-600 border border-emerald-100"
                            : "bg-slate-100 text-slate-600"
                        )}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <Link
                          to={`/admin/pages/${page.id || page.slug}`}
                          className="font-bold text-sm text-slate-900 hover:text-emerald-600 transition block truncate max-w-[180px]"
                        >
                          {page.title}
                        </Link>
                        <span className="font-mono text-[10px] text-slate-400 block truncate">
                          {getLivePageUrl(page.slug)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCycleStatus(page)}
                      className="cursor-pointer"
                    >
                      {renderStatusBadge(page)}
                    </button>
                  </div>

                  {page.excerpt && (
                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                      {page.excerpt}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
                    {renderTemplateBadge(page.template)}

                    {page.show_in_navigation ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 text-emerald-700 px-2 py-0.5 text-[10px] font-bold">
                        <Navigation className="h-2.5 w-2.5" />
                        <span>Nav #{page.navigation_order ?? 0}</span>
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400 italic">Not in Nav</span>
                    )}

                    {page.no_index && (
                      <span className="rounded bg-rose-100 text-rose-800 px-1.5 py-0.5 text-[9px] font-bold">
                        No-Index
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-[10px] text-slate-400">
                    {page.published_at ? `Live: ${new Date(page.published_at).toLocaleDateString()}` : "Draft"}
                  </span>

                  <div className="flex items-center gap-1">
                    <Link
                      to={getLivePageUrl(page.slug)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      title="View live page"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleDuplicate(page)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                      title="Duplicate page"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>

                    <Link
                      to={`/admin/pages/${page.id || page.slug}`}
                      className="rounded-lg bg-emerald-50 text-emerald-700 px-2 py-1 text-xs font-bold hover:bg-emerald-100 transition"
                    >
                      Edit
                    </Link>

                    {!isCore && (
                      <button
                        type="button"
                        onClick={() => setDeleteModalPage(page)}
                        className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        title="Delete page"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── 6. Delete Confirmation Modal ── */}
      {deleteModalPage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="rounded-xl bg-rose-50 p-2.5">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <h3 className="text-base font-bold font-heading text-slate-900">
                Confirm Page Deletion
              </h3>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to permanently delete page{" "}
              <strong>"{deleteModalPage.title}"</strong> (
              <code className="text-slate-800">/{deleteModalPage.slug}</code>)? Any customer links pointing to this URL will return a 404 error.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteModalPage(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeletePage}
                disabled={deleteMutation.isPending}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-rose-700 transition cursor-pointer disabled:opacity-50"
              >
                {deleteMutation.isPending ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete Permanently</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
