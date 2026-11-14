import React from "react";
import { Link } from "react-router-dom";
import { BrandLogo } from "@/components/common/BrandLogo";
import {
  Plus,
  CheckCircle2,
  Phone,
  Mail,
  Clock,
  ShieldCheck,
  Truck,
  RotateCcw,
} from "lucide-react";
import { useCategories } from "@/hooks/useCategories";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useLabel } from "@/hooks/useLabel";
import type { NavigationConfig, StoreInfo } from "@/types/storeSettings";
import { SOCIAL_LINKS, SUPPORT_INFO } from "@/config/constants";
import {
  InstagramBrandIcon,
  FacebookBrandIcon,
  YoutubeBrandIcon,
  XBrandIcon,
} from "@/components/icons/BrandIcons";

// Fallback categories if database is loading/empty
const FALLBACK_FOOTER_CATEGORIES = [
  { id: "cervical", name: "Cervical Devices", slug: "cervical-devices" },
  { id: "posture", name: "Posture Correctors", slug: "posture-correctors" },
  { id: "massage", name: "Massage & Recovery", slug: "massage-tools" },
  { id: "ergonomic", name: "Ergonomic Accessories", slug: "ergonomic-accessories" },
  { id: "lumbar", name: "Lumbar Supports", slug: "lumbar-supports" },
];

export const Footer: React.FC = () => {
  const { data: categories = [] } = useCategories();
  const { data: navConfig } = useStoreSettings<NavigationConfig>("navigation_config");
  const { data: storeInfo } = useStoreSettings<StoreInfo>("store_info");

  // Call hooks unconditionally at top level
  const defaultNewsletterTitle = useLabel("footer_newsletter_title");
  const defaultNewsletterSubtitle = useLabel("footer_newsletter_subtitle");
  const defaultNewsletterButtonText = useLabel("footer_newsletter_cta");
  const copyrightText = useLabel("footer_copyright", {
    year: new Date().getFullYear(),
    store_name: storeInfo?.store_name || "Cervical Pro",
  });

  const newsletterTitle = navConfig?.footer?.newsletter_title || defaultNewsletterTitle;
  const newsletterSubtitle = navConfig?.footer?.newsletter_subtitle || defaultNewsletterSubtitle;
  const newsletterButtonText = navConfig?.footer?.newsletter_button_text || defaultNewsletterButtonText;
  const newsletterPlaceholder = navConfig?.footer?.newsletter_placeholder || "Enter your email";

  const topCategories =
    categories.length > 0
      ? categories.slice(0, 5)
      : FALLBACK_FOOTER_CATEGORIES;

  return (
    <footer className="border-t border-slate-800 bg-slate-950 text-slate-400 font-sans">
      {/* ─── TRUST HIGHLIGHTS BAR ─── */}
      <div className="border-b border-slate-800/80 bg-slate-900/60 py-6">
        <div className="container-custom">
          <div className="grid grid-cols-1 xs:grid-cols-2 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                <Truck className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-white">Free Express Shipping</h4>
                <p className="text-[11px] text-slate-400">On all orders over ₹999</p>
              </div>
            </div>


            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-white">Clinical Guarantee</h4>
                <p className="text-[11px] text-slate-400">Doctor tested & certified</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                <RotateCcw className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-white">30-Day Easy Returns</h4>
                <p className="text-[11px] text-slate-400">100% money-back policy</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-white">Secure Payments</h4>
                <p className="text-[11px] text-slate-400">UPI, Cards, NetBanking, COD</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ─── MAIN 4-COLUMN FOOTER ─── */}
      <div className="container-custom sm:py-16" style={{padding:"14px 0"}}>
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-12">
          {/* COLUMN 1: Brand & Official Socials */}
          <div className="space-y-4">
            <Link to="/" className="group inline-flex items-center gap-2 font-heading tracking-tight" aria-label="Home">
              <BrandLogo variant="white" />
            </Link>

            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              India's premier orthopedic wellness brand engineering clinical-grade cervical traction collars, posture trainers, and spinal decompression equipment.
            </p>

            {/* Official Social Media Icons */}
            <div className="pt-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-3">
                Follow Our Clinical Channel
              </div>
              <div className="flex items-center gap-2.5">
                <a
                  href={SOCIAL_LINKS.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Follow CervicalPro on Instagram"
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800/80 text-slate-400 hover:bg-[#E4405F] hover:text-white transition-all shadow-xs"
                >
                  <InstagramBrandIcon size={18} />
                </a>
                <a
                  href={SOCIAL_LINKS.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Follow CervicalPro on Facebook"
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800/80 text-slate-400 hover:bg-[#1877F2] hover:text-white transition-all shadow-xs"
                >
                  <FacebookBrandIcon size={18} />
                </a>
                <a
                  href={SOCIAL_LINKS.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Subscribe to CervicalPro on YouTube"
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800/80 text-slate-400 hover:bg-[#FF0000] hover:text-white transition-all shadow-xs"
                >
                  <YoutubeBrandIcon size={18} />
                </a>
                <a
                  href={SOCIAL_LINKS.twitter}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Follow CervicalPro on X (Twitter)"
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800/80 text-slate-400 hover:bg-black hover:text-white transition-all shadow-xs"
                >
                  <XBrandIcon size={16} />
                </a>
              </div>
            </div>
          </div>

          {/* COLUMNS 2, 3, 4: Dynamic Admin-Configured Columns with Fallback */}
          {navConfig?.footer?.columns && navConfig.footer.columns.length > 0 ? (
            navConfig.footer.columns.map((col, idx) => (
              <div key={idx}>
                <h4 className="font-heading text-sm font-bold uppercase tracking-wider text-white mb-4">
                  {col.title}
                </h4>
                <ul className="space-y-2.5 text-xs sm:text-sm">
                  {col.links.map((link, lIdx) => (
                    <li key={lIdx}>
                      <Link to={link.url} className="hover:text-emerald-400 transition-colors">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          ) : (
            <>
              {/* Fallback COLUMN 2: Quick Links */}
              <div>
                <h4 className="font-heading text-sm font-bold uppercase tracking-wider text-white mb-4">
                  Quick Links
                </h4>
                <ul className="space-y-2.5 text-xs sm:text-sm">
                  <li>
                    <Link to="/" className="hover:text-emerald-400 transition-colors">
                      Home
                    </Link>
                  </li>
                  <li>
                    <Link to="/products" className="hover:text-emerald-400 transition-colors">
                      All Products
                    </Link>
                  </li>
                  <li>
                    <Link to="/products?sort=best_selling" className="hover:text-emerald-400 transition-colors">
                      Best Sellers
                    </Link>
                  </li>
                  <li>
                    <Link to="/contact" className="hover:text-emerald-400 transition-colors">
                      Contact Us
                    </Link>
                  </li>
                  <li>
                    <Link to="/track" className="hover:text-emerald-400 transition-colors">
                      Track Order
                    </Link>
                  </li>
                </ul>
              </div>

              {/* Fallback COLUMN 3: Categories */}
              <div>
                <h4 className="font-heading text-sm font-bold uppercase tracking-wider text-white mb-4">
                  Categories
                </h4>
                <ul className="space-y-2.5 text-xs sm:text-sm">
                  {topCategories.map((cat) => (
                    <li key={cat.id}>
                      <Link
                        to={`/category/${cat.slug}`}
                        className="hover:text-emerald-400 transition-colors"
                      >
                        {cat.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Fallback COLUMN 4: Policies & Contact */}
              <div>
                <h4 className="font-heading text-sm font-bold uppercase tracking-wider text-white mb-4">
                  Policies & Support
                </h4>
                <ul className="space-y-2.5 text-xs sm:text-sm mb-6">
                  <li>
                    <Link to="/shipping-policy" className="hover:text-emerald-400 transition-colors">
                      Shipping Policy
                    </Link>
                  </li>
                  <li>
                    <Link to="/refund-policy" className="hover:text-emerald-400 transition-colors">
                      Refund & Return Policy
                    </Link>
                  </li>
                  <li>
                    <Link to="/privacy-policy" className="hover:text-emerald-400 transition-colors">
                      Privacy Policy
                    </Link>
                  </li>
                  <li>
                    <Link to="/terms" className="hover:text-emerald-400 transition-colors">
                      Terms of Service
                    </Link>
                  </li>
                  <li>
                    <Link to="/about" className="hover:text-emerald-400 transition-colors">
                      About Our Brand
                    </Link>
                  </li>
                </ul>
              </div>
            </>
          )}
        </div>

        {/* ─── NEWSLETTER SUBSCRIPTION SECTION ─── */}
        {navConfig?.footer?.show_newsletter !== false && (
          <div className="mt-12 rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="text-center md:text-left">
                <h4 className="font-heading text-base sm:text-lg font-bold text-white">
                  {newsletterTitle}
                </h4>
                <p className="mt-1 text-xs sm:text-sm text-slate-400">
                  {newsletterSubtitle}
                </p>
              </div>
              <form
                onSubmit={(e) => e.preventDefault()}
                className="flex w-full md:w-auto max-w-md items-center gap-2"
              >
                <input
                  type="email"
                  placeholder={newsletterPlaceholder}
                  className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-xs sm:text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-emerald-500 transition-colors shrink-0 cursor-pointer"
                >
                  {newsletterButtonText}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ─── BOTTOM BAR: COPYRIGHT (CENTERED) ─── */}
        <div className="mt-12 sm:mt-16 border-t border-slate-800/90 pt-8 text-center text-xs text-slate-500">
          <p>
            {copyrightText}
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
