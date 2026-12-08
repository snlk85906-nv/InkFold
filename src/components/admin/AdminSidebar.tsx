import React from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  FolderTree,
  ShoppingCart,
  Users,
  Star,
  Tag,
  FileText,
  Settings,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  X,
  Store,
  Sparkles,
  ShieldCheck,
  MapPin,
  ListOrdered,
  BarChart3,
  Sliders,
  Images,
  FileSpreadsheet,
  Printer,
  Mail,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useRtoDashboard } from "@/hooks/useAdminRto";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useGstExceptionsCount } from "@/hooks/useGstSettings";
import type { StoreInfo } from "@/types/storeSettings";
import { BrandLogo } from "@/components/common/BrandLogo";
import { WhatsAppBrandIcon } from "@/components/icons/BrandIcons";

export interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  badge?: string | number;
  exact?: boolean;
}

export const ADMIN_NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard, exact: true },
  { label: "Products", href: "/admin/products", icon: Package },
  { label: "Categories", href: "/admin/categories", icon: FolderTree },
  { label: "Orders", href: "/admin/orders", icon: ShoppingCart },
  { label: "GST & Records", href: "/admin/gst", icon: FileSpreadsheet },
  { label: "Customers", href: "/admin/customers", icon: Users },
  { label: "Reviews", href: "/admin/reviews", icon: Star },
  { label: "Coupons", href: "/admin/coupons", icon: Tag },
  { label: "Pages", href: "/admin/pages", icon: FileText },
  { label: "Media Files", href: "/admin/media", icon: Images },
  { label: "Print Templates", href: "/admin/print-templates", icon: Printer },
  { label: "Email Templates", href: "/admin/email-templates", icon: Mail },
  { label: "WhatsApp Marketing", href: "/admin/whatsapp", icon: WhatsAppBrandIcon },
  { label: "Settings", href: "/admin/settings", icon: Settings },
];

export const RTO_NAV_ITEMS: NavItem[] = [
  { label: "RTO Center", href: "/admin/rto", icon: ShieldCheck, exact: true },
  { label: "Pincode Rules", href: "/admin/rto/pincodes", icon: MapPin },
  { label: "Verify Queue", href: "/admin/rto/queue", icon: ListOrdered },
  { label: "RTO Analytics", href: "/admin/rto/analytics", icon: BarChart3 },
  { label: "RTO Settings", href: "/admin/rto/settings", icon: Sliders },
];

interface AdminSidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  orderCountBadge?: number;
}

export function AdminSidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  orderCountBadge,
}: AdminSidebarProps) {
  const location = useLocation();
  const { data: rtoData } = useRtoDashboard();
  const { data: storeInfo } = useStoreSettings<StoreInfo>("store_info");
  const { data: gstExceptionsCount = 0 } = useGstExceptionsCount();
  const pendingQueueCount = rtoData?.stats?.pendingVerificationsCount ?? 7;

  const storeName = storeInfo?.store_name || "NETRAVA";

  const isNavActive = (item: NavItem) => {
    if (item.exact) {
      return location.pathname === item.href || location.pathname === `${item.href}/dashboard`;
    }
    if (item.href === "/admin/orders" && location.pathname.startsWith("/admin/abandoned-carts")) {
      return true;
    }
    return location.pathname.startsWith(item.href);
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-xs transition-opacity lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex flex-col h-screen h-[100dvh] bg-slate-900 text-slate-300 border-r border-slate-800 transition-all duration-300 ease-in-out scrollbar-none no-scrollbar",
          // Mobile state
          mobileOpen ? "translate-x-0 shadow-2xl z-50" : "-translate-x-full lg:translate-x-0",
          // Desktop collapsed vs expanded width
          collapsed ? "w-[72px]" : "w-[280px]"
        )}
      >
        {/* Top Brand Header */}
        <div
          className={cn(
            "flex h-16 shrink-0 items-center border-b border-slate-800/80 px-4 transition-all",
            collapsed ? "justify-center" : "justify-between"
          )}
        >
          <Link
            to="/admin"
            className={cn(
              "flex items-center gap-2.5 font-heading font-bold text-white transition-all group overflow-hidden",
              collapsed && "justify-center"
            )}
            title={`${storeName} Admin`}
          >
            {collapsed ? (
              <BrandLogo variant="icon" className="h-9 w-9 shrink-0" />
            ) : (
              <div className="flex items-center gap-2.5 min-w-0">
                <BrandLogo variant="icon" className="h-9 w-9 shrink-0" />
                <div className="flex flex-col overflow-hidden min-w-0">
                  <span className="truncate text-sm font-bold tracking-tight text-white flex items-center gap-1.5">
                    <span className="truncate">{storeName}</span>
                    <span className="shrink-0 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-400 uppercase tracking-wide">
                      Admin
                    </span>
                  </span>
                  <span className="text-[10px] font-normal text-slate-400 truncate">Store Management</span>
                </div>
              </div>
            )}
          </Link>

          {/* Mobile Close Button */}
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden transition-colors"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Menu Links */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4 space-y-4 scrollbar-none no-scrollbar [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&::-webkit-scrollbar-thumb]:hidden">
          {/* SECTION 1: CORE STORE MANAGEMENT */}
          <div>
            {!collapsed && (
              <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Core Management
              </div>
            )}

            <nav className="space-y-1">
              {ADMIN_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item);
                const isGstExceptions = item.href === "/admin/gst" && gstExceptionsCount > 0;
                const badge =
                  item.href === "/admin/orders" && orderCountBadge
                    ? orderCountBadge
                    : isGstExceptions
                    ? gstExceptionsCount
                    : item.badge;

                return (
                  <Link
                    key={item.href}
                    to={item.href}
                    onClick={onCloseMobile}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "group relative flex min-h-[42px] items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-150 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500",
                      active
                        ? "bg-emerald-600 text-white shadow-md shadow-emerald-900/40 font-semibold"
                        : "text-slate-400 hover:bg-slate-800/80 hover:text-white",
                      collapsed && "justify-center px-0 py-2.5"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0 transition-transform group-hover:scale-110",
                        active ? "text-white" : "text-slate-400 group-hover:text-emerald-400"
                      )}
                    />

                    {!collapsed && (
                      <div className="flex flex-1 items-center justify-between overflow-hidden">
                        <span className="truncate">{item.label}</span>
                        {badge !== undefined && (
                          <span
                            className={cn(
                              "ml-2 rounded-full px-2 py-0.5 text-xs font-semibold shrink-0",
                              isGstExceptions
                                ? active
                                  ? "bg-white text-rose-800 font-bold"
                                  : "bg-rose-500 text-white animate-pulse"
                                : active
                                ? "bg-white text-emerald-800 font-bold"
                                : "bg-emerald-500/20 text-emerald-300"
                            )}
                          >
                            {badge}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Floating tooltip for collapsed view on desktop */}
                    {collapsed && (
                      <div className="pointer-events-none absolute left-full z-50 ml-3 hidden rounded-md bg-slate-950 px-2.5 py-1 text-xs font-medium text-white shadow-xl group-hover:block whitespace-nowrap">
                        {item.label}
                        {badge !== undefined && ` (${badge})`}
                      </div>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* SECTION 2: 🛡️ RTO & FRAUD CONTROL */}
          <div className="pt-2 border-t border-slate-800/60">
            {!collapsed && (
              <div className="flex items-center justify-between px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  RTO Defense
                </span>
                <span className="rounded bg-emerald-500/20 px-1 py-0.2 text-[9px] font-bold text-emerald-300 uppercase">
                  v2.0
                </span>
              </div>
            )}

            <nav className="space-y-1">
              {RTO_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item);
                const badge = item.href === "/admin/rto/queue" && pendingQueueCount > 0 ? pendingQueueCount : item.badge;

                return (
                  <Link
                    key={item.href}
                    to={item.href}
                    onClick={onCloseMobile}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "group relative flex min-h-[42px] items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-150 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500",
                      active
                        ? "bg-emerald-600 text-white shadow-md shadow-emerald-900/40 font-semibold"
                        : "text-slate-400 hover:bg-slate-800/80 hover:text-white",
                      collapsed && "justify-center px-0 py-2.5"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0 transition-transform group-hover:scale-110",
                        active ? "text-white" : "text-emerald-400/80 group-hover:text-emerald-300"
                      )}
                    />

                    {!collapsed && (
                      <div className="flex flex-1 items-center justify-between overflow-hidden">
                        <span className="truncate">{item.label}</span>
                        {badge !== undefined && (
                          <span
                            className={cn(
                              "ml-2 rounded-full px-2 py-0.5 text-xs font-bold shrink-0",
                              active
                                ? "bg-white text-emerald-800 font-bold"
                                : "bg-rose-500 text-white animate-pulse"
                            )}
                          >
                            {badge}
                          </span>
                        )}
                      </div>
                    )}

                    {collapsed && (
                      <div className="pointer-events-none absolute left-full z-50 ml-3 hidden rounded-md bg-slate-950 px-2.5 py-1 text-xs font-medium text-white shadow-xl group-hover:block whitespace-nowrap">
                        {item.label}
                        {badge !== undefined && ` (${badge})`}
                      </div>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {!collapsed && (
            <div className="pt-2 px-3">
              <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-3">
                <div className="flex items-center gap-2 text-xs font-medium text-emerald-400 mb-1">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Pro Store v2.0</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Fast PostgreSQL Supabase storage & realtime synchronization active.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions: View Store & Collapse Toggle */}
        <div className="shrink-0 border-t border-slate-800/80 p-3 space-y-2">
          {/* View Live Store link */}
          <Link
            to="/"
            target="_blank"
            rel="noopener noreferrer"
            title={collapsed ? "View Live Store" : undefined}
            className={cn(
              "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 hover:bg-slate-800 hover:text-white transition-all",
              collapsed && "justify-center px-0 py-3"
            )}
          >
            <Store className="h-5 w-5 shrink-0 text-slate-400 group-hover:text-emerald-400 transition-colors" />
            {!collapsed && (
              <div className="flex flex-1 items-center justify-between overflow-hidden">
                <span className="truncate font-medium">View Live Store</span>
                <ExternalLink className="h-3.5 w-3.5 text-slate-400 group-hover:text-slate-300" />
              </div>
            )}
            {collapsed && (
              <div className="pointer-events-none absolute left-full z-50 ml-3 hidden rounded-md bg-slate-950 px-2.5 py-1 text-xs font-medium text-white shadow-xl group-hover:block whitespace-nowrap">
                View Live Store ↗
              </div>
            )}
          </Link>

          {/* Desktop Collapse Toggle Button */}
          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? "Expand sidebar (280px)" : "Collapse sidebar (72px)"}
            className={cn(
              "hidden lg:flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-slate-400 hover:bg-slate-800 hover:text-white transition-all cursor-pointer",
              collapsed && "justify-center px-0 py-2.5"
            )}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4 text-emerald-400" />
            ) : (
              <>
                <ChevronLeft className="h-4 w-4 text-slate-400" />
                <span className="truncate">Collapse Sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}

export default AdminSidebar;
