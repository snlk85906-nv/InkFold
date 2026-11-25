import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Home,
  ShoppingBag,
  Search,
  ArrowRight,
  Compass,
  Sparkles,
  ShieldCheck,
  ChevronRight,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SEOHead } from "@/components/common/SEOHead";

const POPULAR_CATEGORIES = [
  { name: "Notebooks & Journals", slug: "notebooks", count: "12 Products" },
  { name: "Pens & Writing", slug: "pens", count: "18 Products" },
  { name: "Art & Craft", slug: "art", count: "10 Products" },
  { name: "Paper & Sticky Notes", slug: "paper", count: "8 Products" },
];

export default function NotFoundPage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <div className="min-h-[80vh] flex flex-col justify-center bg-gradient-to-b from-[var(--color-bg-secondary)] via-white to-[var(--color-primary)]/5 py-16 sm:py-24">
      <SEOHead
        title="Page Not Found (404)"
        description="The page you are looking for does not exist or has slipped behind the bookshelf. Explore notebooks, pens, and desk essentials."
        noIndex={true}
      />

      <Container size="narrow">
        <div className="text-center">
          {/* Animated 404 Illustration / Compass Badge */}
          <div className="relative mx-auto mb-6 flex h-28 w-28 sm:h-32 sm:w-32 items-center justify-center">
            {/* Glowing Backdrop Ring */}
            <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-[var(--color-primary)]/20 to-[var(--color-primary-dark)]/20 blur-xl animate-pulse" />

            {/* Central Icon Container */}
            <div className="relative flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-3xl border border-[var(--color-primary)]/30 bg-gradient-to-b from-[var(--color-primary)]/10 to-white text-[var(--color-primary)] shadow-lg shadow-[var(--color-primary)]/10">
              <Compass className="h-12 w-12 sm:h-14 sm:w-14 stroke-[1.5] animate-spin-slow" />
            </div>

            {/* Floating Mini 404 Pill */}
            <span className="absolute -top-1 -right-1 rounded-[var(--radius-badge)] bg-[var(--color-primary)] px-3 py-0.5 text-xs font-black tracking-wider text-white shadow-md">
              404
            </span>
          </div>

          {/* Headline & Subtitle */}
          <div className="inline-flex items-center gap-1.5 rounded-[var(--radius-badge)] bg-[var(--color-paper)] px-3.5 py-1 text-xs font-bold text-[var(--color-text-secondary)] mb-4 border border-[var(--color-border)]">
            <Sparkles className="h-3.5 w-3.5 text-[var(--color-primary)]" />
            <span>Desk &amp; Stationery Goods</span>
          </div>

          <h1 className="font-heading text-3xl sm:text-4xl md:text-5xl font-extrabold text-[var(--color-text-primary)] tracking-tight">
            This page slipped behind the bookshelf.
          </h1>

          <p className="mt-3 text-sm sm:text-base text-[var(--color-text-secondary)] max-w-md mx-auto leading-relaxed">
            We couldn't find the page you were looking for. Let's get you back to your workspace or help you find the right supplies.
          </p>

          {/* Action CTAs */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 max-w-md mx-auto">
            <Link
              to="/"
              className="w-full sm:w-auto flex-1 inline-flex items-center justify-center gap-2 rounded-[var(--radius-button)] bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-primary-dark)] px-6 py-3.5 text-sm font-bold text-white shadow-[var(--shadow-card)] shadow-[var(--color-primary)]/25 hover:shadow-[var(--shadow-card-hover)] hover:shadow-[var(--color-primary)]/35 hover:-translate-y-0.5 active:translate-y-0 transition-all"
            >
              <Home className="h-4 w-4" />
              <span>Go Home</span>
            </Link>

            <Link
              to="/products"
              className="w-full sm:w-auto flex-1 inline-flex items-center justify-center gap-2 rounded-[var(--radius-button)] border border-slate-300 bg-white px-6 py-3.5 text-sm font-bold text-slate-800 shadow-2xs hover:bg-[var(--color-bg-secondary)] hover:border-slate-400 active:scale-98 transition-all"
            >
              <ShoppingBag className="h-4 w-4 text-[var(--color-primary)]" />
              <span>Browse Products</span>
            </Link>
          </div>

          {/* Quick Search Bar */}
          <div className="mt-12 max-w-md mx-auto">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)] mb-2">
              Looking for something specific?
            </p>
            <form onSubmit={handleSearch} className="relative">
              <input
                type="text"
                placeholder="Search notebooks, archival pens, brush sets..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-white pl-11 pr-24 py-3 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] shadow-xs outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20 transition-all"
              />
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-text-muted)]" />
              <button
                type="submit"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-[var(--radius-button)] bg-[var(--color-primary)] px-4 py-1.5 text-xs font-bold text-white hover:bg-[var(--color-primary-hover)] transition"
              >
                Search
              </button>
            </form>
          </div>

          {/* Popular Categories Links */}
          <div className="mt-12 pt-8 border-t border-slate-200/80">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-4">
              Explore Popular Collections
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl mx-auto">
              {POPULAR_CATEGORIES.map((cat) => (
                <Link
                  key={cat.slug}
                  to={`/category/${cat.slug}`}
                  className="group flex flex-col items-center rounded-[var(--radius-card)] border border-slate-200 bg-white p-3.5 shadow-[var(--shadow-card)] hover:border-[var(--color-primary)]/40 hover:bg-[var(--color-primary)]/5 hover:shadow-xs transition-all text-center"
                >
                  <span className="text-xs font-bold text-slate-800 group-hover:text-[var(--color-primary)] transition-colors">
                    {cat.name}
                  </span>
                  <span className="text-[10px] font-medium text-[var(--color-text-muted)] mt-0.5">
                    {cat.count}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}
