import React from "react";
import { Navigate, Outlet, useLocation, Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import type { UserRole } from "@/types/database";
import { ShieldAlert, Lock, Home, LogOut } from "lucide-react";

interface AdminProtectedRouteProps {
  children?: React.ReactNode;
  allowedRoles?: UserRole[];
  unauthorizedRedirectTo?: string;
  unauthenticatedRedirectTo?: string;
}

export function AdminProtectedRoute({
  children,
  allowedRoles = ["admin", "manager"],
  unauthenticatedRedirectTo = "/login",
}: AdminProtectedRouteProps) {
  const {
    isAuthenticated,
    user,
    profile,
    isLoading,
    isAuthInitializing,
    signOut,
  } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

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

  // 2. Strictly verify role from server-fetched database profile (never client overrides)
  const userRole: UserRole = profile?.role || "customer";
  const hasAccess = Boolean(profile) && allowedRoles.includes(userRole);

  if (hasAccess) {
    return children ? <>{children}</> : <Outlet />;
  }

  const handleSignOut = async () => {
    await signOut();
    navigate("/login", { replace: true });
  };

  const displayName = profile?.full_name || user?.email || "User";

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50/80 p-4">
      <div className="w-full max-w-lg rounded-3xl bg-white p-6 sm:p-10 shadow-xl border border-slate-200/80 animate-in fade-in zoom-in-95 duration-200">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-200/60 shadow-xs">
          <ShieldAlert className="h-8 w-8" />
        </div>

        <div className="mt-5 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100/80 px-3 py-1 text-xs font-bold text-rose-800">
            <Lock className="h-3 w-3" />
            <span>403 — Access Denied</span>
          </span>
          <h1 className="mt-3 font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Administrative Access Required
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
            You are signed in as <strong className="text-slate-900">{displayName}</strong>
            {user.email ? (
              <>
                {" "}(<span className="font-mono text-xs text-slate-500">{user.email}</span>)
              </>
            ) : null}
            , which does not hold administrator privileges. Please contact a store administrator to grant access.
          </p>
        </div>

        <div className="mt-8 pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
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
