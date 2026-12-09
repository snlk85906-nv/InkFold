import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  ShoppingBag,
  MapPin,
  User,
  LogOut,
  Truck,
  ShieldCheck,
  ChevronRight,
  Shield,
  Clock,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useUserOrders } from "@/hooks/useUserOrders";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { Container } from "@/components/ui/Container";
import { getUserInitials, getUserAvatarUrl, getUserDisplayName } from "@/lib/avatar";
import { toast } from "sonner";

interface AccountLayoutProps {
  children: React.ReactNode;
  activeTab?: "dashboard" | "orders" | "addresses" | "profile";
  pageTitle?: string;
  pageSubtitle?: string;
  breadcrumbItems?: { label: string; href?: string; current?: boolean }[];
  action?: React.ReactNode;
}

export const AccountLayout: React.FC<AccountLayoutProps> = ({
  children,
  activeTab,
  pageTitle,
  pageSubtitle,
  breadcrumbItems,
  action,
}) => {
  const { user, profile, signOut, isAdmin, isManager, avatarUrl: authAvatarUrl, displayName: authDisplayName } = useAuth();
  const { data: orders = [] } = useUserOrders();
  const location = useLocation();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    try {
      const { error } = await signOut();
      if (error) {
        toast.error(error.message);
      } else {
        toast.success("Signed out successfully.");
        navigate("/login", { replace: true });
      }
    } catch {
      toast.error("Failed to sign out. Please try again.");
    }
  };

  const navItems = [
    {
      id: "dashboard",
      label: "Dashboard",
      href: "/account",
      icon: LayoutDashboard,
      badge: null,
      isActive:
        activeTab === "dashboard" ||
        (location.pathname === "/account" && !activeTab),
    },
    {
      id: "orders",
      label: "My Orders",
      href: "/account/orders",
      icon: ShoppingBag,
      badge: orders.length > 0 ? orders.length : null,
      isActive:
        activeTab === "orders" ||
        location.pathname.startsWith("/account/orders"),
    },
    {
      id: "addresses",
      label: "Saved Addresses",
      href: "/account/addresses",
      icon: MapPin,
      badge: null,
      isActive:
        activeTab === "addresses" ||
        location.pathname.startsWith("/account/addresses"),
    },
    {
      id: "profile",
      label: "Profile Settings",
      href: "/account/profile",
      icon: User,
      badge: null,
      isActive:
        activeTab === "profile" ||
        location.pathname.startsWith("/account/profile"),
    },
  ];

  // Derive display name, avatar, and initials
  const displayName = authDisplayName || getUserDisplayName(user, profile, "Customer");
  const avatarUrl = authAvatarUrl || getUserAvatarUrl(user, profile);
  const userInitials = getUserInitials(displayName);

  const defaultBreadcrumbs = [
    { label: "Home", href: "/" },
    { label: "My Account", href: "/account", current: location.pathname === "/account" },
  ];

  return (
    <div className="min-h-screen bg-slate-50/70 pb-20 pt-4 sm:pt-6">
      <Container className="max-w-7xl">
        {/* Breadcrumb Bar */}
        <Breadcrumb
          items={breadcrumbItems || defaultBreadcrumbs}
          className="mb-4 sm:mb-6"
        />

        {/* Account Header Hero Banner */}
        <div className="relative mb-6 sm:mb-8 overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 p-6 sm:p-8 text-white shadow-xl shadow-slate-900/10">
          <div className="absolute top-0 right-0 -mt-12 -mr-12 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-1/3 -mb-12 h-48 w-48 rounded-full bg-teal-500/10 blur-2xl pointer-events-none" />

          <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="flex items-center gap-4 sm:gap-5">
              {/* Avatar / Initials / Google Profile Picture */}
              <div className="relative h-16 w-16 sm:h-20 sm:w-20 shrink-0 rounded-2xl shadow-lg shadow-emerald-500/25 ring-4 ring-white/10">
                <div className="flex h-full w-full items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 font-heading text-xl sm:text-2xl font-bold text-white overflow-hidden">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={displayName}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                      onError={(e) => {
                        (e.currentTarget as HTMLElement).style.display = "none";
                        const fallback = e.currentTarget.parentElement?.querySelector(".account-avatar-fallback");
                        if (fallback) (fallback as HTMLElement).classList.remove("hidden");
                      }}
                    />
                  ) : (
                    userInitials
                  )}
                  <span className="account-avatar-fallback hidden flex items-center justify-center h-full w-full text-white font-bold text-xl sm:text-2xl">
                    {userInitials}
                  </span>
                </div>
                <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white ring-2 ring-slate-900 z-10 shadow-sm">
                  <ShieldCheck className="h-3.5 w-3.5" />
                </span>
              </div>

              {/* User Identity Info */}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-heading text-xl sm:text-2xl font-black tracking-tight text-white">
                    {displayName}
                  </h1>
                  {(isAdmin || isManager) && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-300 ring-1 ring-amber-500/30">
                      <Shield className="h-3 w-3" />
                      {isAdmin ? "Admin" : "Manager"}
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-slate-300 font-medium mt-0.5">
                  {user?.email}
                </p>
                <div className="mt-2 flex items-center gap-3 text-[11px] text-slate-400">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3 text-emerald-400" />
                    Member since {new Date(user?.created_at || Date.now()).toLocaleDateString("en-US", { month: "short", year: "numeric" })}
                  </span>
                  <span className="h-1 w-1 rounded-full bg-slate-600" />
                  <span className="text-emerald-400 font-semibold">Verified Customer</span>
                </div>
              </div>
            </div>

            {/* Quick Actions / Storefront Shortcuts */}
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to="/track"
                className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-xs sm:text-sm font-semibold text-white backdrop-blur-md hover:bg-white/20 transition-all active:scale-[0.98]"
              >
                <Truck className="h-4 w-4 text-emerald-400" />
                <span>Track Live Order</span>
              </Link>
              {(isAdmin || isManager) && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-md hover:bg-emerald-500 transition-all active:scale-[0.98]"
                >
                  <Shield className="h-4 w-4" />
                  <span>Admin Panel</span>
                </Link>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                className="lg:hidden inline-flex items-center gap-2 rounded-xl bg-rose-500/20 border border-rose-400/30 px-4 py-2 text-xs sm:text-sm font-semibold text-rose-100 backdrop-blur-md hover:bg-rose-500/30 transition-all active:scale-[0.98] cursor-pointer"
              >
                <LogOut className="h-4 w-4 text-rose-300" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Horizontal Navigation Tabs */}
        <div className="lg:hidden mb-6 overflow-x-auto scrollbar-none">
          <div className="flex items-center gap-2 min-w-max p-1 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
            {navItems.map((item) => {
              const IconComp = item.icon;
              return (
                <Link
                  key={item.id}
                  to={item.href}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                    item.isActive
                      ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/25"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                  }`}
                >
                  <IconComp className="h-4 w-4" />
                  <span>{item.label}</span>
                  {item.badge !== null && (
                    <span
                      className={`ml-0.5 rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                        item.isActive
                          ? "bg-white text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Main Grid: Desktop Sidebar + Content Area */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Desktop Sidebar (col-span-3) */}
          <aside className="hidden lg:block lg:col-span-3 space-y-4 sticky top-24">
            <div className="rounded-3xl border border-slate-200/80 bg-white p-3 shadow-xs">
              <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Account Navigation
              </div>
              <nav className="space-y-1 mt-1">
                {navItems.map((item) => {
                  const IconComp = item.icon;
                  return (
                    <Link
                      key={item.id}
                      to={item.href}
                      className={`group flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                        item.isActive
                          ? "bg-emerald-50 text-emerald-700 font-bold"
                          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                            item.isActive
                              ? "bg-emerald-600 text-white shadow-xs shadow-emerald-600/20"
                              : "bg-slate-100 text-slate-500 group-hover:bg-slate-200 group-hover:text-slate-700"
                          }`}
                        >
                          <IconComp className="h-4 w-4" />
                        </span>
                        <span>{item.label}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {item.badge !== null && (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                            {item.badge}
                          </span>
                        )}
                        <ChevronRight
                          className={`h-4 w-4 text-slate-400 transition-transform ${
                            item.isActive ? "translate-x-0.5 text-emerald-600" : "opacity-0 group-hover:opacity-100"
                          }`}
                        />
                      </div>
                    </Link>
                  );
                })}
              </nav>

              <div className="my-3 border-t border-slate-100" />

              <div className="space-y-1">
                <Link
                  to="/track"
                  className="group flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-all"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-500 group-hover:bg-slate-200 group-hover:text-slate-700">
                      <Truck className="h-4 w-4" />
                    </span>
                    <span>Track Shipment</span>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-400 opacity-0 group-hover:opacity-100" />
                </Link>

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full group flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50 transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-red-500 group-hover:bg-red-100 group-hover:text-red-700">
                      <LogOut className="h-4 w-4" />
                    </span>
                    <span>Sign Out</span>
                  </div>
                </button>
              </div>
            </div>

            {/* Need Help Assistance Card */}
            <div className="rounded-2xl border border-slate-200/80 bg-[var(--color-paper)] p-4 text-slate-700">
              <h4 className="text-xs font-bold font-heading text-slate-900 uppercase tracking-wider">
                Need Help with Orders?
              </h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Our customer support specialists are available Mon–Sat 9AM–7PM IST.
              </p>
              <div className="mt-3 flex items-center gap-2">
                <Link
                  to="/contact"
                  className="text-xs font-bold text-[var(--color-primary)] hover:underline"
                >
                  Contact Support →
                </Link>
              </div>
            </div>
          </aside>

          {/* Dynamic Content Area (col-span-9) */}
          <main className="lg:col-span-9">
            {/* Header Title with Action if provided */}
            {(pageTitle || action) && (
              <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  {pageTitle && (
                    <h2 className="font-heading text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
                      {pageTitle}
                    </h2>
                  )}
                  {pageSubtitle && (
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                      {pageSubtitle}
                    </p>
                  )}
                </div>
                {action && <div>{action}</div>}
              </div>
            )}

            {children}
          </main>
        </div>
      </Container>
    </div>
  );
};
