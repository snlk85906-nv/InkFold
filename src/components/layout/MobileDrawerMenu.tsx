import React from "react";
import { Link } from "react-router-dom";
import {
  Home,
  ShoppingBag,
  Layers,
  Award,
  Phone,
  User,
  Truck,
  ChevronRight,
  LogOut,
  Sparkles,
  ExternalLink,
  ShieldCheck,
} from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/Accordion";
import { useAuth } from "@/hooks/useAuth";
import { useCategoryTree } from "@/hooks/useCategories";
import { useLabel } from "@/hooks/useLabel";
import { SUPPORT_INFO, SOCIAL_LINKS } from "@/config/constants";
import {
  WhatsAppBrandIcon,
  InstagramBrandIcon,
  FacebookBrandIcon,
  YoutubeBrandIcon,
  XBrandIcon,
} from "@/components/icons/BrandIcons";
import { cn } from "@/lib/utils";
import { getUserInitials } from "@/lib/avatar";
import { BrandLogo } from "@/components/common/BrandLogo";

interface MobileDrawerMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MobileDrawerMenu: React.FC<MobileDrawerMenuProps> = ({ isOpen, onClose }) => {
  const { isAuthenticated, user, profile, avatarUrl, displayName, signOut } = useAuth();
  const { categoriesTree } = useCategoryTree();

  const navHome = useLabel("nav_home");
  const navShop = useLabel("nav_shop");
  const navCategories = useLabel("nav_categories");
  const navAbout = useLabel("nav_about");
  const navContact = useLabel("nav_contact");
  const navTrackOrder = useLabel("nav_track_order");
  const bestsellerBadge = useLabel("bestseller_badge");
  const menuTitle = useLabel("mobile_menu_title");

  const handleSignOut = async () => {
    await signOut();
    onClose();
  };

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      side="left"
      size="md"
      className="p-0 flex flex-col bg-white"
      showCloseButton={true}
      title={<BrandLogo variant="full" />}
      aria-label={menuTitle}
    >
      <div className="flex flex-col h-full justify-between">
        {/* Navigation Section */}
        <div className="px-5 py-4 overflow-y-auto flex-1 divide-y divide-slate-100">
          {/* Main Direct Nav Links */}
          <nav className="py-2 space-y-1">
            <Link
              to="/"
              onClick={onClose}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-800 hover:bg-emerald-50 hover:text-emerald-700 transition"
            >
              <Home className="h-4 w-4 text-emerald-600" />
              <span>{navHome}</span>
            </Link>

            <Link
              to="/products"
              onClick={onClose}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-800 hover:bg-emerald-50 hover:text-emerald-700 transition"
            >
              <ShoppingBag className="h-4 w-4 text-emerald-600" />
              <span>{navShop}</span>
            </Link>

            {/* Accordion for Categories */}
            <div className="pt-1 pb-1">
              <Accordion type="single" className="border-none divide-none">
                <AccordionItem value="categories-accordion" className="border-none py-0">
                  <AccordionTrigger className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-800 hover:bg-emerald-50 hover:text-emerald-700 transition">
                    <div className="flex items-center gap-3">
                      <Layers className="h-4 w-4 text-emerald-600" />
                      <span>{navCategories}</span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="pt-1 pb-2 pl-4">
                    <div className="space-y-1 border-l-2 border-emerald-200/80 pl-3">
                      {categoriesTree.length > 0 ? (
                        categoriesTree.map((cat) => (
                          <div key={cat.id} className="space-y-1 py-1">
                            <Link
                              to={`/category/${cat.slug}`}
                              onClick={onClose}
                              className="flex items-center justify-between text-xs font-bold text-slate-800 hover:text-emerald-600 py-1"
                            >
                              <span>{cat.name}</span>
                              {cat.product_count !== undefined && cat.product_count > 0 && (
                                <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500 font-semibold">
                                  {cat.product_count}
                                </span>
                              )}
                            </Link>

                            {/* Subcategories */}
                            {cat.children && cat.children.length > 0 && (
                              <div className="pl-2 space-y-0.5">
                                {cat.children.map((child) => (
                                  <Link
                                    key={child.id}
                                    to={`/category/${child.slug}`}
                                    onClick={onClose}
                                    className="flex items-center gap-1.5 py-0.5 text-[11px] font-medium text-slate-500 hover:text-emerald-600"
                                  >
                                    <ChevronRight className="h-2.5 w-2.5 text-slate-400" />
                                    <span>{child.name}</span>
                                  </Link>
                                ))}
                              </div>
                            )}
                          </div>
                        ))
                      ) : (
                        <div className="space-y-2 py-1">
                          <Link
                            to="/category/cervical-devices"
                            onClick={onClose}
                            className="block text-xs font-semibold text-slate-700 hover:text-emerald-600"
                          >
                            Cervical Devices
                          </Link>
                          <Link
                            to="/category/posture-correctors"
                            onClick={onClose}
                            className="block text-xs font-semibold text-slate-700 hover:text-emerald-600"
                          >
                            Posture Correctors
                          </Link>
                          <Link
                            to="/category/massage-tools"
                            onClick={onClose}
                            className="block text-xs font-semibold text-slate-700 hover:text-emerald-600"
                          >
                            Massage & Recovery
                          </Link>
                          <Link
                            to="/category/ergonomic-accessories"
                            onClick={onClose}
                            className="block text-xs font-semibold text-slate-700 hover:text-emerald-600"
                          >
                            Ergonomic Accessories
                          </Link>
                        </div>
                      )}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            <Link
              to="/products?sort=best_selling"
              onClick={onClose}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-800 hover:bg-emerald-50 hover:text-emerald-700 transition"
            >
              <Award className="h-4 w-4 text-emerald-600" />
              <span>{bestsellerBadge}</span>
            </Link>

            <Link
              to="/contact"
              onClick={onClose}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-800 hover:bg-emerald-50 hover:text-emerald-700 transition"
            >
              <Phone className="h-4 w-4 text-emerald-600" />
              <span>{navContact}</span>
            </Link>

            <Link
              to="/about"
              onClick={onClose}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-800 hover:bg-emerald-50 hover:text-emerald-700 transition"
            >
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>{navAbout}</span>
            </Link>
          </nav>

          {/* Quick Info & Track Order */}
          <div className="py-3 space-y-1">
            <Link
              to="/track"
              onClick={onClose}
              className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition"
            >
              <div className="flex items-center gap-2.5">
                <Truck className="h-4 w-4 text-slate-400" />
                <span>{navTrackOrder}</span>
              </div>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
            </Link>
          </div>
        </div>

        {/* Bottom User & Social Section */}
        <div className="border-t border-slate-100 bg-slate-50/80 p-5 space-y-4">
          {/* User Account State */}
          {isAuthenticated ? (
            <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white p-3 shadow-xs">
              <Link
                to="/account"
                onClick={onClose}
                className="flex items-center gap-2.5 min-w-0"
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    className="h-8 w-8 shrink-0 rounded-full object-cover ring-2 ring-emerald-500/20"
                    onError={(e) => {
                      (e.currentTarget as HTMLElement).style.display = "none";
                      const fallback = e.currentTarget.parentElement?.querySelector(".drawer-avatar-fallback");
                      if (fallback) (fallback as HTMLElement).classList.remove("hidden");
                    }}
                  />
                ) : (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                    <User className="h-4 w-4" />
                  </div>
                )}
                <div className="drawer-avatar-fallback hidden flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 font-bold text-xs">
                  {getUserInitials(displayName)}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">
                    {displayName}
                  </p>
                  <p className="text-[10px] text-slate-400 truncate">
                    {user?.email}
                  </p>
                </div>
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                title="Sign Out"
                className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-slate-50 transition"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Link
                to="/login"
                onClick={onClose}
                className="btn btn-primary w-full py-2.5 text-xs font-bold text-center"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                onClick={onClose}
                className="btn btn-outline w-full py-2.5 text-xs font-bold text-center"
              >
                Register
              </Link>
            </div>
          )}

          {/* Social Links & Support */}
          <div className="space-y-3 pt-1">
            <a
              href={SUPPORT_INFO.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-xl bg-[#25D366] py-2.5 px-4 text-xs font-bold text-white shadow-sm hover:opacity-95 transition"
            >
              <WhatsAppBrandIcon size={18} className="fill-white" />
              <span>Chat with Clinic Support on WhatsApp</span>
            </a>

            <div className="flex items-center justify-between pt-1 text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <a
                  href={SOCIAL_LINKS.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-200 text-slate-700 hover:bg-[#E4405F] hover:text-white transition"
                >
                  <InstagramBrandIcon size={14} />
                </a>
                <a
                  href={SOCIAL_LINKS.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-200 text-slate-700 hover:bg-[#1877F2] hover:text-white transition"
                >
                  <FacebookBrandIcon size={14} />
                </a>
                <a
                  href={SOCIAL_LINKS.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-200 text-slate-700 hover:bg-[#FF0000] hover:text-white transition"
                >
                  <YoutubeBrandIcon size={14} />
                </a>
                <a
                  href={SOCIAL_LINKS.twitter}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="X"
                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-200 text-slate-700 hover:bg-black hover:text-white transition"
                >
                  <XBrandIcon size={12} />
                </a>
              </div>
              <span className="text-[11px] text-slate-400 font-semibold">CervicalPro v2.0</span>
            </div>
          </div>
        </div>
      </div>
    </Sheet>
  );
};

export default MobileDrawerMenu;
