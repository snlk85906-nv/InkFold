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
  { name: "Cervical Devices", slug: "cervical-devices", count: "8 Products" },
  { name: "Posture Correctors", slug: "posture-correctors", count: "6 Products" },
  { name: "Massage & Recovery", slug: "massage-tools", count: "7 Products" },
  { name: "Lumbar Support", slug: "lumbar-support", count: "5 Products" },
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
    <div className="min-h-[80vh] flex flex-col justify-center bg-gradient-to-b from-slate-50 via-white to-emerald-50/20 py-16 sm:py-24">
      <SEOHead
        title="Page Not Found (404) | Cervical Pro"
        description="The page you are looking for does not exist or has been moved. Explore doctor-recommended cervical and spine wellness products."
        noIndex={true}
      />

      <Container size="narrow">
        <div className="text-center">
          {/* Animated 404 Illustration / Compass Badge */}
          <div className="relative mx-auto mb-6 flex h-28 w-28 sm:h-32 sm:w-32 items-center justify-center">
            {/* Glowing Backdrop Ring */}
            <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-emerald-500/20 to-teal-400/20 blur-xl animate-pulse" />

            {/* Central Icon Container */}
            <div className="relative flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-3xl border border-emerald-200/80 bg-gradient-to-b from-emerald-50 to-white text-emerald-600 shadow-lg shadow-emerald-500/10">
              <Compass className="h-12 w-12 sm:h-14 sm:w-14 stroke-[1.5] animate-spin-slow" />
            </div>

            {/* Floating Mini 404 Pill */}
            <span className="absolute -top-1 -right-1 rounded-full bg-emerald-600 px-3 py-0.5 text-xs font-black tracking-wider text-white shadow-md">
              404
            </span>
          </div>

          {/* Headline & Subtitle */}
          <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-1 text-xs font-bold text-slate-700 mb-4 border border-slate-200/80">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>Spine & Orthopedic Care</span>
          </div>

          <h1 className="font-heading text-3xl sm:text-4xl md:text-5xl font-extrabold text-slate-900 tracking-tight">
            Page Not Found
          </h1>

          <p className="mt-3 text-sm sm:text-base text-slate-600 max-w-md mx-auto leading-relaxed">
            The page you're looking for doesn't exist or has been moved. Let's get you back on track to pain-free living.
          </p>

          {/* Action CTAs */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 max-w-md mx-auto">
            <Link
              to="/"
              className="w-full sm:w-auto flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-emerald-600/25 hover:shadow-lg hover:shadow-emerald-600/35 hover:-translate-y-0.5 active:translate-y-0 transition-all"
            >
              <Home className="h-4 w-4" />
              <span>Go Home</span>
            </Link>

            <Link
              to="/products"
              className="w-full sm:w-auto flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-bold text-slate-800 shadow-2xs hover:bg-slate-50 hover:border-slate-400 active:scale-98 transition-all"
            >
              <ShoppingBag className="h-4 w-4 text-emerald-600" />
              <span>Browse Products</span>
            </Link>
          </div>

          {/* Quick Search Bar */}
          <div className="mt-12 max-w-md mx-auto">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Looking for something specific?
            </p>
            <form onSubmit={handleSearch} className="relative">
              <input
                type="text"
                placeholder="Search traction collars, pillows, braces..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-white pl-11 pr-24 py-3 text-sm text-slate-900 placeholder:text-slate-400 shadow-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
              />
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <button
                type="submit"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 transition"
              >
                Search
              </button>
            </form>
          </div>

          {/* Popular Categories Links */}
          <div className="mt-12 pt-8 border-t border-slate-200/80">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">
              Explore Popular Collections
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl mx-auto">
              {POPULAR_CATEGORIES.map((cat) => (
                <Link
                  key={cat.slug}
                  to={`/category/${cat.slug}`}
                  className="group flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs hover:border-emerald-300 hover:bg-emerald-50/40 hover:shadow-xs transition-all text-center"
                >
                  <span className="text-xs font-bold text-slate-800 group-hover:text-emerald-700 transition-colors">
                    {cat.name}
                  </span>
                  <span className="text-[10px] font-medium text-slate-400 mt-0.5">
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
