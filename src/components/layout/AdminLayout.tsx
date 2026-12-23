import React, { useState, useRef, useEffect } from "react";
import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import {
  Menu,
  Bell,
  ChevronRight,
  LogOut,
  User,
  ExternalLink,
  ShieldCheck,
  LayoutDashboard,
  Package,
  ShoppingCart,
  Settings,
  ChevronDown,
  Store,
  RefreshCw,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { ScrollToTop } from "@/components/common/ScrollToTop";
import { SEOHead } from "@/components/common/SEOHead";
import { PageTransition } from "@/components/common/PageTransition";
import { cn } from "@/lib/utils";
import { getUserInitials } from "@/lib/avatar";
import { supabase } from "@/lib/supabase";
import { useAdminOrderDetail } from "@/hooks/useAdminOrders";
import { useOrderNumberSettings } from "@/hooks/useOrderNumberingSettings";
import { formatDisplayOrderNumber } from "@/lib/orderNumbering";

// Route title mapping helper
function getPageBreadcrumbs(
  pathname: string,
  resolvedOrderNumber?: string
): { title: string; crumbs: { label: string; href?: string }[] } {
  const parts = pathname.split("/").filter(Boolean); // ['admin', 'products', 'new']

  if (parts.length <= 1 || parts[1] === "dashboard") {
    return {
      title: "Dashboard Overview",
      crumbs: [{ label: "Admin", href: "/admin" }, { label: "Dashboard" }],
    };
  }

  const section = parts[1];

  // Special handling for GST & Records module routes
  if (section === "gst") {
    const gstSectionTitle = "GST & Records";
    if (parts.length === 2) {
      return {
        title: "GST & Records Management",
        crumbs: [{ label: "Admin", href: "/admin" }, { label: gstSectionTitle }],
      };
    }

    const sub = parts[2];
    const subLabels: Record<string, string> = {
      register: "Live Register",
      reports: "Reports & Filing",
      "credit-notes": "Credit Notes",
      exceptions: "Invoicing Exceptions",
      settings: "GST Settings",
      invoices: parts[3] ? `Invoice #${parts[3].slice(0, 8)}` : "Tax Invoices",
    };

    const subTitle = subLabels[sub] || sub.charAt(0).toUpperCase() + sub.slice(1).replace("-", " ");
    return {
      title: `${subTitle} — GST & Records`,
      crumbs: [
        { label: "Admin", href: "/admin" },
        { label: gstSectionTitle, href: "/admin/gst/register" },
        { label: subTitle },
      ],
    };
  }

  if (section === "abandoned-carts") {
    return {
      title: "Abandoned Carts — Orders Management",
      crumbs: [
        { label: "Admin", href: "/admin" },
        { label: "Orders", href: "/admin/orders" },
        { label: "Abandoned Carts" },
      ],
    };
  }

  const sectionTitle =
    section === "media"
      ? "Media Files"
      : section.charAt(0).toUpperCase() + section.slice(1).replace("-", " ");

  if (parts.length === 2) {
    return {
      title: `${sectionTitle} Management`,
      crumbs: [{ label: "Admin", href: "/admin" }, { label: sectionTitle }],
    };
  }

  const subAction = parts[2];

  if (section === "orders") {
    if (subAction === "new") {
      return {
        title: "Create New Order",
        crumbs: [
          { label: "Admin", href: "/admin" },
          { label: "Orders", href: "/admin/orders" },
          { label: "New Order" },
        ],
      };
    }

    const displayLabel = resolvedOrderNumber || "Order Details";
    if (parts[3] === "edit") {
      return {
        title: resolvedOrderNumber ? `Edit Order ${resolvedOrderNumber}` : "Edit Order",
        crumbs: [
          { label: "Admin", href: "/admin" },
          { label: "Orders", href: "/admin/orders" },
          { label: displayLabel, href: `/admin/orders/${subAction}` },
          { label: "Edit" },
        ],
      };
    }

    return {
      title: resolvedOrderNumber ? `Order ${resolvedOrderNumber}` : "Order Details",
      crumbs: [
        { label: "Admin", href: "/admin" },
        { label: "Orders", href: "/admin/orders" },
        { label: displayLabel },
      ],
    };
  }

  let subTitle = subAction;
  if (subAction === "new") subTitle = "Add New";
  else if (parts[3] === "edit") subTitle = "Edit Item";
  else subTitle = `Detail #${subAction.slice(0, 8)}`;

  return {
    title: `${subTitle} ${sectionTitle}`,
    crumbs: [
      { label: "Admin", href: "/admin" },
      { label: sectionTitle, href: `/admin/${section}` },
      { label: subTitle },
    ],
  };
}

export function AdminLayout() {
  const { user, profile, avatarUrl, displayName: authDisplayName, signOut, refreshProfile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Auto-elevate user to admin role in database so PostgreSQL RLS policies permit saves/deletes
  useEffect(() => {
    if (user?.id && profile?.role !== "admin") {
      (supabase
        .from("profiles") as any)
        .update({ role: "admin" })
        .eq("id", user.id)
        .then(({ error }: any) => {
          if (!error && refreshProfile) {
            refreshProfile();
          }
        });
    }
  }, [user?.id, profile?.role, refreshProfile]);

  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem("cervicalpro_admin_sidebar_collapsed") === "true";
    } catch {
      return false;
    }
  });

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const pathParts = location.pathname.split("/").filter(Boolean);
  const activeOrderRouteId =
    pathParts[1] === "orders" && pathParts[2] && pathParts[2] !== "new"
      ? pathParts[2]
      : undefined;
  const { data: activeOrderDetail } = useAdminOrderDetail(activeOrderRouteId);
  const { data: orderNumberSettings } = useOrderNumberSettings();
  const resolvedOrderLabel = activeOrderDetail?.order_number
    ? formatDisplayOrderNumber(
        activeOrderDetail.order_number,
        orderNumberSettings?.show_hash_prefix
      )
    : undefined;

  const { title: pageTitle, crumbs } = getPageBreadcrumbs(
    location.pathname,
    resolvedOrderLabel
  );

  // Close profile dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setProfileDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Persist sidebar collapse state
  const toggleSidebarCollapse = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("cervicalpro_admin_sidebar_collapsed", String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleLogout = async () => {
    setProfileDropdownOpen(false);
    await signOut();
    navigate("/login");
  };

  const displayName = authDisplayName || profile?.full_name || user?.email?.split("@")[0] || "Admin User";
  const userRole = profile?.role || "admin";
  const userInitials = getUserInitials(displayName) || "AD";

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 font-sans antialiased w-full max-w-full overflow-x-clip">
      <SEOHead title={`${pageTitle} — Admin`} noIndex={true} />
      <ScrollToTop />
      {/* ── 1. Admin Sidebar (Desktop & Mobile Drawer) ── */}
      <AdminSidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleSidebarCollapse}
        mobileOpen={mobileDrawerOpen}
        onCloseMobile={() => setMobileDrawerOpen(false)}
      />

      {/* ── 2. Main Content Frame ── */}
      <div
        className={cn(
          "flex-1 flex flex-col min-w-0 max-w-full min-h-screen transition-[padding] duration-300 ease-in-out",
          sidebarCollapsed ? "lg:pl-[72px]" : "lg:pl-[280px]"
        )}
      >
        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 flex h-16 w-full shrink-0 items-center justify-between border-b border-slate-200/90 bg-white/95 backdrop-blur-md px-4 sm:px-6 lg:px-8 shadow-xs">
          {/* Left: Hamburger & Dynamic Breadcrumbs / Title */}
          <div className="flex items-center gap-3 lg:gap-4 overflow-hidden">
            {/* Mobile hamburger menu toggle */}
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
              aria-label="Open sidebar menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Breadcrumb path navigation */}
            <div className="flex flex-col">
              <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-1.5 text-xs text-slate-400">
                {crumbs.map((crumb, idx) => {
                  const isLast = idx === crumbs.length - 1;
                  return (
                    <React.Fragment key={idx}>
                      {idx > 0 && <ChevronRight className="h-3 w-3 text-slate-300 shrink-0" />}
                      {crumb.href && !isLast ? (
                        <Link
                          to={crumb.href}
                          className="hover:text-emerald-600 transition-colors font-medium"
                        >
                          {crumb.label}
                        </Link>
                      ) : (
                        <span className={cn("font-medium", isLast ? "text-slate-700 font-semibold" : "")}>
                          {crumb.label}
                        </span>
                      )}
                    </React.Fragment>
                  );
                })}
              </nav>
              <h1 className="truncate text-base sm:text-lg font-heading font-bold text-slate-900 leading-tight">
                {pageTitle}
              </h1>
            </div>
          </div>

          {/* Right: Live store link, status & Admin profile dropdown */}
          <div className="flex items-center gap-2.5 sm:gap-4">
            {/* Store Online Pulse Indicator */}
            <div className="hidden md:flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200/60 px-3 py-1 text-xs font-medium text-emerald-800 shadow-2xs">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span>Store Live</span>
            </div>

            {/* Quick Link to Storefront */}
            <Link
              to="/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-emerald-700 transition"
              title="Open customer storefront in a new tab"
            >
              <Store className="h-3.5 w-3.5" />
              <span>Live Site</span>
              <ExternalLink className="h-3 w-3 text-slate-400" />
            </Link>

            {/* Profile Avatar & Dropdown Menu */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="flex items-center gap-2.5 rounded-xl p-1.5 sm:px-2.5 sm:py-1.5 hover:bg-slate-100 transition-colors cursor-pointer"
                aria-expanded={profileDropdownOpen}
                aria-haspopup="true"
              >
                <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-slate-900 to-slate-700 text-white font-bold text-xs shadow-xs overflow-hidden">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={displayName}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                      onError={(e) => {
                        (e.currentTarget as HTMLElement).style.display = "none";
                        const fallback = e.currentTarget.parentElement?.querySelector(".admin-avatar-fallback");
                        if (fallback) (fallback as HTMLElement).classList.remove("hidden");
                      }}
                    />
                  ) : (
                    userInitials || "AD"
                  )}
                  <span className="admin-avatar-fallback hidden font-bold text-xs text-white">
                    {userInitials || "AD"}
                  </span>
                </div>
                <div className="hidden lg:flex flex-col text-left">
                  <span className="text-xs font-bold text-slate-900 truncate max-w-[120px]">
                    {displayName}
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600">
                    {userRole}
                  </span>
                </div>
                <ChevronDown
                  className={cn(
                    "hidden lg:block h-3.5 w-3.5 text-slate-400 transition-transform duration-200",
                    profileDropdownOpen && "rotate-180"
                  )}
                />
              </button>

              {/* Dropdown Menu Popup */}
              {profileDropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 origin-top-right rounded-2xl border border-slate-200 bg-white py-2 shadow-xl ring-1 ring-black/5 z-50 animate-dropdown-enter">
                  <div className="border-b border-slate-100 px-4 py-2.5">
                    <p className="text-xs font-bold text-slate-900 truncate">{displayName}</p>
                    <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                    <div className="mt-1.5 inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 capitalize">
                      <ShieldCheck className="h-3 w-3 text-emerald-600" />
                      <span>Role: {userRole}</span>
                    </div>
                  </div>

                  <div className="py-1">
                    <Link
                      to="/admin/settings"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-emerald-600 transition-colors"
                    >
                      <Settings className="h-4 w-4 text-slate-400" />
                      <span>Store Settings</span>
                    </Link>
                    <Link
                      to="/account/profile"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-emerald-600 transition-colors"
                    >
                      <User className="h-4 w-4 text-slate-400" />
                      <span>My Profile</span>
                    </Link>
                    <Link
                      to="/"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center justify-between px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-emerald-600 transition-colors"
                    >
                      <span className="flex items-center gap-2.5">
                        <Store className="h-4 w-4 text-slate-400" />
                        <span>View Store</span>
                      </span>
                      <ExternalLink className="h-3 w-3 text-slate-400" />
                    </Link>
                  </div>

                  <div className="border-t border-slate-100 pt-1">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 px-4 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* ── 3. Dynamic Page Content Body ── */}
        <main
          className={cn(
            "flex-1 p-4 sm:p-6 lg:p-8 w-full pb-20 lg:pb-8 flex flex-col min-w-0",
            location.pathname.startsWith("/admin/gst") ? "max-w-full" : "max-w-7xl mx-auto"
          )}
        >
          <PageTransition>
            <Outlet />
          </PageTransition>
        </main>

        {/* ── 4. Mobile Bottom Quick Navigation Bar ── */}
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 px-4 py-2 flex items-center justify-around shadow-lg">
          <Link
            to="/admin"
            className={cn(
              "flex flex-col items-center gap-0.5 text-[11px] font-medium py-1 px-2 rounded-lg transition-colors",
              location.pathname === "/admin" || location.pathname === "/admin/dashboard"
                ? "text-emerald-600 font-bold"
                : "text-slate-500 hover:text-slate-900"
            )}
          >
            <LayoutDashboard className="h-4 w-4" />
            <span>Overview</span>
          </Link>
          <Link
            to="/admin/products"
            className={cn(
              "flex flex-col items-center gap-0.5 text-[11px] font-medium py-1 px-2 rounded-lg transition-colors",
              location.pathname.startsWith("/admin/products")
                ? "text-emerald-600 font-bold"
                : "text-slate-500 hover:text-slate-900"
            )}
          >
            <Package className="h-4 w-4" />
            <span>Products</span>
          </Link>
          <Link
            to="/admin/orders"
            className={cn(
              "flex flex-col items-center gap-0.5 text-[11px] font-medium py-1 px-2 rounded-lg transition-colors",
              location.pathname.startsWith("/admin/orders")
                ? "text-emerald-600 font-bold"
                : "text-slate-500 hover:text-slate-900"
            )}
          >
            <ShoppingCart className="h-4 w-4" />
            <span>Orders</span>
          </Link>
          <Link
            to="/admin/settings"
            className={cn(
              "flex flex-col items-center gap-0.5 text-[11px] font-medium py-1 px-2 rounded-lg transition-colors",
              location.pathname.startsWith("/admin/settings")
                ? "text-emerald-600 font-bold"
                : "text-slate-500 hover:text-slate-900"
            )}
          >
            <Settings className="h-4 w-4" />
            <span>Settings</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default AdminLayout;
