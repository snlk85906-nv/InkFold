import React from "react";
import { useParams, Link } from "react-router-dom";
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
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { SEOHead } from "@/components/common/SEOHead";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { usePageContent } from "@/hooks/usePageContent";
import { sanitizeHtml } from "@/utils/sanitize";
import { SUPPORT_INFO } from "@/config/constants";
import { toast } from "sonner";

export const CustomPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: pageData, isLoading, isError } = usePageContent(slug);

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: pageData?.title || "Cervical Pro",
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Page link copied to clipboard!");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-emerald-500/20 border-t-emerald-600" />
        <span className="text-xs font-semibold text-slate-500">Loading document...</span>
      </div>
    );
  }

  if (isError || !pageData || pageData.is_published === false) {
    return (
      <div className="min-h-[65vh] bg-slate-50/60 py-20 flex items-center">
        <Container className="max-w-xl text-center space-y-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <FileText className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900">
              Page Not Found
            </h1>
            <p className="text-sm text-slate-500 leading-relaxed">
              The page you are looking for ({slug ? `/${slug}` : ""}) does not exist, has been moved, or is currently unpublished.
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

  // Calculate approximate word count & reading time
  const wordCount = pageData.body.replace(/<[^>]*>/g, " ").trim().split(/\s+/).filter(Boolean).length;
  const readTimeMin = Math.max(1, Math.ceil(wordCount / 200));

  const formattedDate = new Date(pageData.updated_at).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="min-h-screen bg-slate-50/60 pb-20 pt-4 sm:pt-6 font-sans">
      <SEOHead
        title={pageData.meta_title || `${pageData.title} | Cervical Pro`}
        description={
          pageData.meta_description ||
          pageData.excerpt ||
          `Official information and guidelines regarding ${pageData.title} from Cervical Pro.`
        }
        canonicalUrl={`https://cervicalpro.in/pages/${pageData.slug}`}
      />

      <Container className="max-w-4xl">
        {/* Breadcrumb Navigation */}
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Pages", href: "/pages" },
            { label: pageData.title, current: true },
          ]}
          className="mb-4 sm:mb-6"
        />

        {/* Page Header Banner */}
        <div className="mb-8 border-b border-slate-200/80 pb-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-700">
              <Sparkles className="h-3 w-3" />
              {pageData.category ? pageData.category.toUpperCase() : "INFORMATION"}
            </span>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 transition cursor-pointer"
            >
              <Share2 className="h-3 w-3" />
              <span>Share</span>
            </button>
          </div>

          <div className="flex items-center gap-3.5 sm:gap-4">
            <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 shadow-2xs">
              <FileText className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <h1 className="font-heading text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
              {pageData.title}
            </h1>
          </div>

          {pageData.excerpt && (
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed font-medium">
              {pageData.excerpt}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 pt-1">
            <span className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              <span>Updated {formattedDate}</span>
            </span>
            <span className="text-slate-300">•</span>
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              <span>{readTimeMin} min read (~{wordCount} words)</span>
            </span>
            <span className="text-slate-300">•</span>
            <span className="flex items-center gap-1.5 text-emerald-600 font-semibold">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              <span>Official Verified Policy</span>
            </span>
          </div>
        </div>

        {/* Dynamic Body Content Card */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-12 shadow-xs mb-10">
          <div
            className="prose-storefront max-w-none"
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(pageData.body) }}
          />
        </div>

        {/* Trust & Clinical Support Footer Bar */}
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-2xs">
          <div className="space-y-1 text-center sm:text-left">
            <div className="flex items-center justify-center sm:justify-start gap-2 text-sm font-bold text-emerald-950 font-heading">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>Have questions regarding our policies or products?</span>
            </div>
            <p className="text-xs text-emerald-800 leading-relaxed">
              Our clinical care specialists are available 10 AM – 7 PM IST on WhatsApp and email:{" "}
              <a href={`mailto:${SUPPORT_INFO.email}`} className="font-semibold underline">
                {SUPPORT_INFO.email}
              </a>
            </p>
          </div>

          <Link to="/products" className="shrink-0">
            <Button
              variant="primary"
              size="sm"
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              className="bg-emerald-600 hover:bg-emerald-700 font-bold text-xs"
            >
              Explore Products
            </Button>
          </Link>
        </div>
      </Container>
    </div>
  );
};

export default CustomPage;

