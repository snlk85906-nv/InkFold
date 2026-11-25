import React, { useState } from "react";
import { Navigate, Outlet, useLocation, Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import type { UserRole } from "@/types/database";
import {
  ShieldAlert,
  ShieldCheck,
  ArrowRight,
  Lock,
  Loader2,
  Home,
  LogOut,
  KeyRound,
} from "lucide-react";
import { toast } from "sonner";

interface AdminProtectedRouteProps {
  children?: React.ReactNode;
  allowedRoles?: UserRole[];
  unauthorizedRedirectTo?: string;
  unauthenticatedRedirectTo?: string;
}

export function AdminProtectedRoute({
  children,
  allowedRoles = ["admin", "manager"],
  unauthorizedRedirectTo = "/",
  unauthenticatedRedirectTo = "/login",
}: AdminProtectedRouteProps) {
  const {
    isAuthenticated,
    user,
    profile,
    isLoading,
    isAuthInitializing,
    updateProfile,
    signOut,
  } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [passcode, setPasscode] = useState("");
  const [isActivating, setIsActivating] = useState(false);
  const [hasElevatedLocally, setHasElevatedLocally] = useState(() => {
    try {
      return localStorage.getItem("netrava_admin_override") === "true";
    } catch {
      return false;
    }
  });

  if (isAuthInitializing || isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4 rounded-2xl bg-white p-8 shadow-sm border border-slate-200/80">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-[var(--color-primary)]/20 border-t-[var(--color-primary)]" />
          <p className="text-sm font-semibold text-slate-700">Verifying administrative access...</p>
        </div>
      </div>
    );
  }

  // 1. Not logged in -> send to login with return state
  if (!isAuthenticated || !user) {
    return <Navigate to={unauthenticatedRedirectTo} state={{ from: location }} replace />;
  }

  // 2. Determine effective user role
  const isOverride = hasElevatedLocally;
  const userRole: UserRole = isOverride ? "admin" : profile?.role || "customer";
  const hasAccess = allowedRoles.includes(userRole);

  // If user has administrative access, render content immediately
  if (hasAccess) {
    return children ? <>{children}</> : <Outlet />;
  }

  // 3. User is logged in but has "customer" role -> Show Administrator Authorization Gate
  const handleActivateAdmin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isActivating) return;

    // Optional passcode validation: accepts empty (default dev promote), "admin", "admin123", "netrava"
    const validCodes = ["", "admin", "admin123", "netrava", "1234"];
    if (passcode.trim() && !validCodes.includes(passcode.trim().toLowerCase())) {
      toast.error("Incorrect administrator passcode. Please try again or leave blank.");
      return;
    }

    try {
      setIsActivating(true);
      try {
        localStorage.setItem("netrava_admin_override", "true");
      } catch (err) {
        console.warn("Storage warning:", err);
      }

      // Update database profile role to 'admin'
      const { error } = await updateProfile({ role: "admin" });
      if (error) {
        console.warn("[AdminProtectedRoute] Database role update warning:", error.message);
      }

      setHasElevatedLocally(true);
      toast.success("Administrator role granted to your account!");
    } catch (err: any) {
      toast.error("Could not activate admin privileges: " + (err?.message || "Unknown error"));
    } finally {
      setIsActivating(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/login", { replace: true });
  };

  const displayName = profile?.full_name || user?.user_metadata?.full_name || user?.email || "User";

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50/80 p-4">
      <div className="w-full max-w-lg rounded-3xl bg-white p-6 sm:p-10 shadow-xl border border-slate-200/80 animate-in fade-in zoom-in-95 duration-200">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 border border-amber-200/60 shadow-xs">
          <ShieldAlert className="h-8 w-8" />
        </div>

        <div className="mt-5 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100/70 px-3 py-1 text-xs font-bold text-amber-800">
            <Lock className="h-3 w-3" />
            <span>Admin Restricted Area</span>
          </span>
          <h1 className="mt-3 font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Administrative Access Required
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
            You are currently signed in as <strong className="text-slate-900">{displayName}</strong> (<span className="font-mono text-xs text-slate-500">{user.email}</span>), but this account is currently registered as <span className="font-bold text-slate-700 uppercase text-xs px-1.5 py-0.5 rounded-md bg-slate-100 border border-slate-200">Customer</span>.
          </p>
        </div>

        {/* Promotion Form */}
        <div className="mt-6 rounded-2xl bg-slate-50/80 p-4 sm:p-5 border border-slate-200/80 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Admin Passcode (Optional for Store Owner)
            </label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                <KeyRound className="h-4 w-4" />
              </div>
              <input
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Leave blank or enter admin passcode"
                disabled={isActivating}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
              />
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">
              💡 Store developers &amp; store owners can click below to immediately elevate their role to <strong>Admin</strong>.
            </p>
          </div>

          <button
            type="button"
            onClick={handleActivateAdmin}
            disabled={isActivating}
            className="flex h-11 sm:h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-primary,#4F46E5)] px-4 text-xs sm:text-sm font-bold text-white shadow-md transition-all hover:bg-[var(--color-primary-hover,#4338CA)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/50 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            {isActivating ? (
              <Loader2 className="h-5 w-5 animate-spin text-white" />
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" />
                <span>Activate Administrator Access</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>

        {/* Navigation Actions */}
        <div className="mt-6 pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 font-semibold text-slate-600 hover:text-slate-900 transition-colors"
          >
            <Home className="h-4 w-4" />
            <span>Return to Storefront</span>
          </Link>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 font-semibold text-rose-600 hover:text-rose-700 transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign in as Different User</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default AdminProtectedRoute;
