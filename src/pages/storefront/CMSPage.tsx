import React, { useState, useMemo } from "react";
import { useParams, useLocation, Link } from "react-router-dom";
import {
  FileText,
  Clock,
  Calendar,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  HelpCircle,
  Truck,
  RotateCcw,
  AlertCircle,
  Share2,
  Search,
  ChevronDown,
  ChevronUp,
  Mail,
  Phone,
  MessageCircle,
  ExternalLink,
  ChevronRight,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { SEOHead } from "@/components/common/SEOHead";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { usePageContent } from "@/hooks/usePageContent";
import { CORE_POLICY_SLUGS } from "@/hooks/useAdminPages";
import { sanitizeHtml } from "@/utils/sanitize";
import { DEFAULT_SUPPORT_INFO } from "@/config/constants";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import type { StoreInfo } from "@/types/storeSettings";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export interface CMSPageProps {
  slug?: string;
}

export const CMSPage: React.FC<CMSPageProps> = ({ slug: propSlug }) => {
  const { slug: paramSlug } = useParams<{ slug: string }>();
  const location = useLocation();

  // Resolve slug from props, params, or URL path
  const resolvedSlug = useMemo(() => {
    if (propSlug) return propSlug.trim().toLowerCase();
    if (paramSlug) return paramSlug.trim().toLowerCase();
    const pathClean = location.pathname.replace(/^\/pages\//, "").replace(/^\//, "").split("/")[0];
    return pathClean.trim().toLowerCase();
  }, [propSlug, paramSlug, location.pathname]);

  const { data: page, isLoading, isPending, isError } = usePageContent(resolvedSlug);
  const isInitialLoading = (isLoading || isPending) && !page;
  const { data: storeInfo } = useStoreSettings<StoreInfo>("store_info");

  // Tier 1 Supabase config -> Tier 2 Constants fallback
  const supportEmail = storeInfo?.contact_email || storeInfo?.support_email || DEFAULT_SUPPORT_INFO.email;
  const supportPhone = storeInfo?.whatsapp_number || storeInfo?.contact_phone || DEFAULT_SUPPORT_INFO.phone;

  // Check if preview mode is requested via URL query (?preview=true)
  const isPreviewMode = new URLSearchParams(location.search).get("preview") === "true";

  // FAQ interactive state
  const [faqSearchQuery, setFaqSearchQuery] = useState("");
  const [openFaqIndices, setOpenFaqIndices] = useState<Record<number, boolean>>({ 0: true });

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: page?.title || "Cervical Pro",
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Page link copied to clipboard!");
    }
  };

  // ─── 1. Loading State ───
  if (isInitialLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-[var(--color-primary)]/20 border-t-[var(--color-primary)]" />
        <span className="text-xs font-semibold text-[var(--color-text-secondary)]">Loading document...</span>
      </div>
    );
  }

  // ─── 2. Not Found or Draft 404 Handling ───
  // Handle 404 for non-existent, draft, or archived pages (unless ?preview=true)
  const isDraftOrArchived = page && (page.status === "draft" || page.status === "archived" || page.is_published === false);
  const shouldRender404 = !isInitialLoading && (isError || !page || (isDraftOrArchived && !isPreviewMode));

  if (shouldRender404) {
    return (
      <div className="min-h-[65vh] bg-[var(--color-bg-secondary)]/60 py-20 flex items-center">
        <Container className="max-w-xl text-center space-y-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-[var(--color-text-muted)]">
            <FileText className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-[var(--color-text-primary)]">
              Page Not Found
            </h1>
            <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
              The page you are looking for ({resolvedSlug ? `/${resolvedSlug}` : ""}) does not exist, has been moved, or is currently unpublished.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link to="/">
              <Button variant="outline" size="sm">
                Return to Home
              </Button>
            </Link>
            <Link to="/products">
              <Button variant="primary" size="sm">
                Browse Products
              </Button>
            </Link>
          </div>
        </Container>
      </div>
    );
  }

  // ─── 3. Content Metrics & Formatting ───
  const rawBody = page.content || page.body || "";
  const wordCount = rawBody.replace(/<[^>]*>/g, " ").trim().split(/\s+/).filter(Boolean).length;
  const readTimeMin = Math.max(1, Math.ceil(wordCount / 200));

  const formattedDate = new Date(page.published_at || page.updated_at).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  // Breadcrumb items
  const isCore = CORE_POLICY_SLUGS.includes(page.slug);
  const breadcrumbItems = isCore
    ? [
        { label: "Home", href: "/" },
        { label: page.navigation_label || page.title, current: true },
      ]
    : [
        { label: "Home", href: "/" },
        { label: "Pages", href: "/pages" },
        { label: page.navigation_label || page.title, current: true },
      ];

  // Template resolution ('default' | 'policy' | 'landing' | 'faq')
  let currentTemplate = page.template || "default";
  if (currentTemplate === "standard" || currentTemplate === "story") currentTemplate = "default";
  if (currentTemplate === "warranty") currentTemplate = "policy";

  // Parse FAQ Accordion items if template is 'faq'
  const faqItems = (() => {
    if (currentTemplate !== "faq") return [];
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(rawBody, "text/html");
      const headings = doc.querySelectorAll("h2, h3");
      const items: { question: string; answerHtml: string }[] = [];

      headings.forEach((heading) => {
        const question = heading.textContent?.trim() || "";
        if (!question) return;

        let answer = "";
        let sibling = heading.nextElementSibling;
        while (sibling && sibling.tagName !== "H2" && sibling.tagName !== "H3") {
          answer += sibling.outerHTML;
          sibling = sibling.nextElementSibling;
        }

        if (answer.trim()) {
          items.push({ question, answerHtml: answer });
        }
      });

      return items;
    } catch {
      return [];
    }
  })();

  const filteredFaqItems = faqItems.filter((item) => {
    if (!faqSearchQuery.trim()) return true;
    const q = faqSearchQuery.toLowerCase();
    return (
      item.question.toLowerCase().includes(q) ||
      item.answerHtml.toLowerCase().includes(q)
    );
  });

  const toggleFaq = (index: number) => {
    setOpenFaqIndices((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const expandAllFaqs = () => {
    const allOpen: Record<number, boolean> = {};
    faqItems.forEach((_, idx) => {
      allOpen[idx] = true;
    });
    setOpenFaqIndices(allOpen);
  };

  const collapseAllFaqs = () => {
    setOpenFaqIndices({});
  };

  return (
    <div className="min-h-screen bg-[var(--color-bg-secondary)]/60 pb-20 pt-4 sm:pt-6 font-sans">
      {/* ── SEO Head with Page-Level Overrides falling back to seo_defaults ── */}
      <SEOHead
        title={page.seo_title || page.meta_title || page.title}
        description={
          page.seo_description ||
          page.meta_description ||
          page.excerpt ||
          `Official information, clinical guidelines, and policy documentation regarding ${page.title} from Cervical Pro.`
        }
        keywords={page.seo_keywords && page.seo_keywords.length > 0 ? page.seo_keywords : undefined}
        ogImage={page.og_image_url || page.featured_image_url || undefined}
        canonicalUrl={page.canonical_url || undefined}
        canonicalPath={page.canonical_url ? undefined : (isCore ? `/${page.slug}` : `/pages/${page.slug}`)}
        noIndex={Boolean(page.no_index)}
      />

      {/* Draft Mode Notice Banner if viewing via ?preview=true */}
      {isDraftOrArchived && isPreviewMode && (
        <div className="mb-4 bg-amber-500 text-slate-900 px-4 py-2.5 text-center text-xs font-bold shadow-xs">
          ⚠️ Admin Preview Mode — This page is currently unpublished ({page.status.toUpperCase()}) and is hidden from public customers.
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TEMPLATE 1: 'policy' — Legal / Policy Styling
         ───────────────────────────────────────────────────────────── */}
      {currentTemplate === "policy" && (
        <Container className="max-w-4xl">
          <Breadcrumb items={breadcrumbItems} className="mb-4 sm:mb-6" />

          {/* Policy Document Header */}
          <div className="mb-8 border-b border-slate-200/80 pb-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-badge)] bg-purple-50 border border-purple-200/80 px-3 py-1 text-xs font-bold uppercase tracking-wider text-purple-700">
                <ShieldCheck className="h-3.5 w-3.5 text-purple-600" />
                Official Store Policy
              </span>

              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 rounded-[var(--radius-button)] border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-[var(--color-bg-secondary)] transition cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>Share</span>
              </button>
            </div>

            <h1 className="font-heading text-2xl sm:text-4xl font-extrabold text-[var(--color-text-primary)] tracking-tight leading-tight">
              {page.title}
            </h1>

            {page.excerpt && (
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed font-medium">
                {page.excerpt}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--color-text-muted)] pt-1">
              <span className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
                <span>Published & Verified: {formattedDate}</span>
              </span>
              <span className="text-slate-300">•</span>
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
                <span>{readTimeMin} min read (~{wordCount} words)</span>
              </span>
              <span className="text-slate-300">•</span>
              <span className="flex items-center gap-1.5 text-purple-600 font-semibold">
                <CheckCircle2 className="h-3.5 w-3.5 text-purple-600" />
                <span>Compliant with Indian Consumer Protection</span>
              </span>
            </div>
          </div>

          {/* Legal Rich HTML Body */}
          <div className="rounded-[var(--radius-card)] border border-slate-200/80 bg-white p-6 sm:p-12 shadow-[var(--shadow-card)] mb-10">
            <div
              className="prose-storefront max-w-none"
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(rawBody) }}
            />
          </div>

          {/* Customer Grievance & Policy Support Box */}
          <div className="rounded-2xl border border-purple-100 bg-purple-50/60 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-2xs">
            <div className="space-y-1 text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start gap-2 text-sm font-bold text-purple-950 font-heading">
                <ShieldCheck className="h-4 w-4 text-purple-600" />
                <span>Questions regarding our official policies?</span>
              </div>
              <p className="text-xs text-purple-800 leading-relaxed">
                Reach our dedicated customer grievance and compliance team at{" "}
                <a href={`mailto:${supportEmail}`} className="font-semibold underline">
                  {supportEmail}
                </a>{" "}
                or WhatsApp us at {supportPhone}.
              </p>
            </div>

            <Link to="/contact" className="shrink-0">
              <Button
                variant="primary"
                size="sm"
                className="bg-purple-700 hover:bg-purple-800 font-bold text-xs text-white"
              >
                Contact Support
              </Button>
            </Link>
          </div>
        </Container>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TEMPLATE 2: 'faq' — FAQ Accordion Layout
         ───────────────────────────────────────────────────────────── */}
      {currentTemplate === "faq" && (
        <Container className="max-w-4xl">
          <Breadcrumb items={breadcrumbItems} className="mb-4 sm:mb-6" />

          {/* FAQ Header & Search Banner */}
          <div className="overflow-hidden rounded-[var(--radius-card)] bg-gradient-to-br from-[var(--color-bg-dark)] via-[var(--color-bg-dark-secondary)] to-[var(--color-primary-dark)] text-white p-8 sm:p-12 mb-8 shadow-sm space-y-5">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-badge)] bg-[var(--color-primary)]/20 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-emerald-300 border border-[var(--color-primary)]/30">
                <HelpCircle className="h-3.5 w-3.5" />
                Help & Knowledge Base
              </span>
              <h1 className="font-heading text-3xl sm:text-4xl font-extrabold tracking-tight">
                {page.title}
              </h1>
              <p className="text-sm text-slate-300 max-w-xl">
                {page.excerpt || "Find fast answers to common questions regarding clinical traction, safety, shipping, and returns."}
              </p>
            </div>

            {/* Live Instant Search Bar */}
            <div className="relative max-w-xl">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-text-muted)]" />
              <input
                type="text"
                placeholder="Search questions (e.g. daily usage, returns, doctor recommended)..."
                value={faqSearchQuery}
                onChange={(e) => setFaqSearchQuery(e.target.value)}
                className="w-full rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 py-3 pl-10 pr-4 text-xs sm:text-sm text-white placeholder-slate-400 focus:bg-white focus:text-[var(--color-text-primary)] focus:outline-hidden transition"
              />
            </div>
          </div>

          {/* Interactive Accordion Controls */}
          {faqItems.length > 0 && (
            <div className="flex items-center justify-between mb-4 px-1">
              <span className="text-xs font-bold text-[var(--color-text-secondary)]">
                Showing {filteredFaqItems.length} of {faqItems.length} questions
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={expandAllFaqs}
                  className="text-xs font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] cursor-pointer"
                >
                  Expand All
                </button>
                <span className="text-slate-300">•</span>
                <button
                  type="button"
                  onClick={collapseAllFaqs}
                  className="text-xs font-bold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] cursor-pointer"
                >
                  Collapse All
                </button>
              </div>
            </div>
          )}

          {/* FAQ Accordion List */}
          {faqItems.length > 0 ? (
            <div className="space-y-3 mb-10">
              {filteredFaqItems.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-[var(--color-text-secondary)] text-xs">
                  No questions matched your search query "{faqSearchQuery}". Try another keyword or contact customer support below.
                </div>
              ) : (
                filteredFaqItems.map((item, index) => {
                  const isOpen = Boolean(openFaqIndices[index]);
                  return (
                    <div
                      key={index}
                      className={cn(
                        "rounded-2xl border transition-all overflow-hidden bg-white shadow-2xs",
                        isOpen ? "border-[var(--color-primary)]/40 ring-1 ring-[var(--color-primary)]/20" : "border-slate-200/80 hover:border-slate-300"
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => toggleFaq(index)}
                        className="w-full flex items-center justify-between gap-4 p-5 text-left cursor-pointer"
                      >
                        <span className="font-heading text-sm sm:text-base font-bold text-[var(--color-text-primary)]">
                          {item.question}
                        </span>
                        <div
                          className={cn(
                            "flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-transform",
                            isOpen ? "bg-[var(--color-primary)]/15 text-[var(--color-primary-dark)] rotate-180" : "bg-slate-100 text-[var(--color-text-secondary)]"
                          )}
                        >
                          <ChevronDown className="h-4 w-4" />
                        </div>
                      </button>

                      {isOpen && (
                        <div className="border-t border-slate-100 px-5 pb-5 pt-3">
                          <div
                            className="prose-storefront text-xs sm:text-sm text-slate-600 leading-relaxed max-w-none"
                            dangerouslySetInnerHTML={{ __html: sanitizeHtml(item.answerHtml) }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            /* Fallback to Rich Body if questions not parsed as accordion */
            <div className="rounded-[var(--radius-card)] border border-slate-200/80 bg-white p-6 sm:p-12 shadow-[var(--shadow-card)] mb-10">
              <div
                className="prose-storefront max-w-none"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(rawBody) }}
              />
            </div>
          )}

          {/* Still Have Questions CTA */}
          <div className="rounded-[var(--radius-card)] border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/10 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-2xs">
            <div className="space-y-1 text-center sm:text-left">
              <h3 className="font-heading text-base font-extrabold text-[var(--color-primary-dark)]">
                Still have questions? We're here to help!
              </h3>
              <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                Our ergonomic orthopedic specialists are available on WhatsApp and email to answer any sizing, usage, or warranty question.
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <Link to="/contact">
                <Button variant="outline" size="sm" className="font-bold text-xs bg-white rounded-[var(--radius-button)]">
                  Email Support
                </Button>
              </Link>
              <a
                href="https://wa.me/919876543210"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button variant="primary" size="sm" className="bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] font-bold text-xs text-white rounded-[var(--radius-button)]">
                  Chat on WhatsApp
                </Button>
              </a>
            </div>
          </div>
        </Container>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TEMPLATE 3: 'landing' — Full-Width Landing Page
         ───────────────────────────────────────────────────────────── */}
      {currentTemplate === "landing" && (
        <div className="w-full space-y-10">
          {/* Landing Full-Width Hero */}
          <div className="relative overflow-hidden bg-gradient-to-br from-[var(--color-bg-dark)] via-[var(--color-primary-dark)] to-[var(--color-bg-dark)] text-white py-16 sm:py-24 px-4 text-center">
            <div className="max-w-3xl mx-auto space-y-4">
              <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-badge)] bg-[var(--color-primary)]/20 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-emerald-300 border border-[var(--color-primary)]/30">
                <Sparkles className="h-3.5 w-3.5" />
                Featured Experience
              </span>
              <h1 className="font-heading text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
                {page.title}
              </h1>
              {page.excerpt && (
                <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
                  {page.excerpt}
                </p>
              )}
            </div>
          </div>

          <Container className="max-w-5xl">
            {/* Landing Body Content */}
            <div className="rounded-[var(--radius-card)] border border-slate-200/80 bg-white p-6 sm:p-14 shadow-xs">
              <div
                className="prose-storefront max-w-none"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(rawBody) }}
              />
            </div>

            {/* Landing CTA Footer */}
            <div className="mt-12 text-center space-y-4">
              <Link to="/products">
                <Button
                  variant="primary"
                  size="lg"
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                  className="bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] font-bold px-8 shadow-md rounded-[var(--radius-button)]"
                >
                  Explore All Orthopedic Products
                </Button>
              </Link>
            </div>
          </Container>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TEMPLATE 4: 'default' — Standard Page Layout
         ───────────────────────────────────────────────────────────── */}
      {currentTemplate === "default" && (
        <Container className="max-w-4xl">
          <Breadcrumb items={breadcrumbItems} className="mb-4 sm:mb-6" />

          {/* Page Header Banner */}
          <div className="mb-8 border-b border-slate-200/80 pb-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-badge)] bg-[var(--color-primary)]/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[var(--color-primary-dark)]">
                <Sparkles className="h-3 w-3" />
                {page.category ? page.category.toUpperCase() : "INFORMATION"}
              </span>

              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 rounded-[var(--radius-button)] border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-[var(--color-bg-secondary)] transition cursor-pointer"
              >
                <Share2 className="h-3 w-3" />
                <span>Share</span>
              </button>
            </div>

            <div className="flex items-center gap-3.5 sm:gap-4">
              <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-primary)]/15 text-[var(--color-primary-dark)] shadow-2xs">
                <FileText className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <h1 className="font-heading text-2xl sm:text-4xl font-extrabold text-[var(--color-text-primary)] tracking-tight leading-tight">
                {page.title}
              </h1>
            </div>

            {page.excerpt && (
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed font-medium">
                {page.excerpt}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--color-text-muted)] pt-1">
              <span className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
                <span>Updated {formattedDate}</span>
              </span>
              <span className="text-slate-300">•</span>
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
                <span>{readTimeMin} min read (~{wordCount} words)</span>
              </span>
              <span className="text-slate-300">•</span>
              <span className="flex items-center gap-1.5 text-[var(--color-primary)] font-semibold">
                <CheckCircle2 className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                <span>Official Document</span>
              </span>
            </div>
          </div>

          {/* Dynamic Body Content Card */}
          <div className="rounded-[var(--radius-card)] border border-slate-200/80 bg-white p-6 sm:p-12 shadow-[var(--shadow-card)] mb-10">
            <div
              className="prose-storefront max-w-none"
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(rawBody) }}
            />
          </div>

          {/* Trust & Clinical Support Footer Bar */}
          <div className="rounded-[var(--radius-card)] border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/10 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-2xs">
            <div className="space-y-1 text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start gap-2 text-sm font-bold text-[var(--color-primary-dark)] font-heading">
                <ShieldCheck className="h-4 w-4 text-[var(--color-primary)]" />
                <span>Have questions regarding our policies or products?</span>
              </div>
              <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                Our clinical care specialists are available 10 AM – 7 PM IST on WhatsApp and email:{" "}
                <a href={`mailto:${supportEmail}`} className="font-semibold underline">
                  {supportEmail}
                </a>
              </p>
            </div>

            <Link to="/products" className="shrink-0">
              <Button
                variant="primary"
                size="sm"
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                className="bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] font-bold text-xs rounded-[var(--radius-button)]"
              >
                Explore Products
              </Button>
            </Link>
          </div>
        </Container>
      )}
    </div>
  );
};

export default CMSPage;

