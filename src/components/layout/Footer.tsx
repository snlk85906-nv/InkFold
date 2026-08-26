import React from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  CheckCircle2,
  Phone,
  Mail,
  Clock,
  ShieldCheck,
  Truck,
  RotateCcw,
  Banknote,
} from "lucide-react";
import { useCategories } from "@/hooks/useCategories";
import { SOCIAL_LINKS, SUPPORT_INFO } from "@/config/constants";
import {
  UpiIcon,
  VisaIcon,
  MastercardIcon,
  RuPayIcon,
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

  const topCategories =
    categories.length > 0
      ? categories.slice(0, 5)
      : FALLBACK_FOOTER_CATEGORIES;

  return (
    <footer className="border-t border-slate-800 bg-slate-950 text-slate-400 font-sans">
      {/* ─── TRUST HIGHLIGHTS BAR ─── */}
      <div className="border-b border-slate-800/80 bg-slate-900/60 py-6">
        <div className="container-custom">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:gap-8">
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
            <Link to="/" className="group inline-flex items-center gap-2 font-heading tracking-tight">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-600 text-white font-bold shadow-sm shadow-emerald-600/30 group-hover:scale-105 transition-transform">
                <Plus className="h-5 w-5 stroke-[3]" />
              </span>
              <span className="text-xl font-black tracking-tight text-white leading-none">
                Cervical<span className="text-emerald-400">Pro</span>
              </span>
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

          {/* COLUMN 2: Quick Links */}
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
                <Link to="/products?sort=newest" className="hover:text-emerald-400 transition-colors">
                  New Arrivals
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

          {/* COLUMN 3: Categories */}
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

          {/* COLUMN 4: Policies & Contact */}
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

            <div className="space-y-1.5 text-xs text-slate-400 border-t border-slate-800/70 pt-4">
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-emerald-500" />
                <span>{SUPPORT_INFO.email}</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-emerald-500" />
                <span>{SUPPORT_INFO.phone}</span>
              </p>
              <p className="flex items-center gap-2 text-[11px] text-slate-500">
                <Clock className="h-3.5 w-3.5 text-slate-500" />
                <span>{SUPPORT_INFO.hours}</span>
              </p>
            </div>
          </div>
        </div>

        {/* ─── BOTTOM BAR: COPYRIGHT & OFFICIAL PAYMENT BRAND BADGES ─── */}
        <div className="mt-12 sm:mt-16 border-t border-slate-800/90 pt-8 flex flex-col items-center justify-between gap-4 md:flex-row text-xs text-slate-500">
          <div>
            &copy; {new Date().getFullYear()} Cervical Pro (Netrava Wellness Labs Pvt Ltd). All rights reserved.
          </div>

          {/* Official Payment Method Logos */}
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mr-1">
              Guaranteed Safe Checkout:
            </span>

            {/* Official UPI Badge */}
            <div className="inline-flex items-center justify-center rounded-lg border border-slate-800 bg-white px-2.5 py-1 shadow-2xs">
              <UpiIcon size={16} className="text-slate-900" />
            </div>

            {/* Official Visa Badge */}
            <div className="inline-flex items-center justify-center rounded-lg border border-slate-800 bg-white px-2.5 py-1 shadow-2xs">
              <VisaIcon size={14} />
            </div>

            {/* Official Mastercard Badge */}
            <div className="inline-flex items-center justify-center rounded-lg border border-slate-800 bg-white px-2 py-1 shadow-2xs">
              <MastercardIcon size={16} />
            </div>

            {/* Official RuPay Badge */}
            <div className="inline-flex items-center justify-center rounded-lg border border-slate-800 bg-white px-2.5 py-1 shadow-2xs">
              <RuPayIcon size={14} />
            </div>

            {/* Cash on Delivery Badge */}
            <div className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-emerald-400 shadow-2xs">
              <Banknote className="h-3.5 w-3.5" />
              <span>COD</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
