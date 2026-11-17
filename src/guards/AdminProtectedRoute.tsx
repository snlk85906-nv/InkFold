import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import type { UserRole } from "@/types/database";

interface AdminProtectedRouteProps {
  children?: React.ReactNode;
  allowedRoles?: UserRole[];
  unauthorizedRedirectTo?: string;
  unauthenticatedRedirectTo?: string;
}

/**
 * Route guard that ensures the user is authenticated AND possesses an administrative role.
 * Defaults to allowing 'admin' and 'manager' roles.
 * Redirects unauthenticated users to /login and unauthorized users to storefront root (/).
 */
export function AdminProtectedRoute({
  children,
  allowedRoles = ["admin", "manager"],
  unauthorizedRedirectTo = "/",
  unauthenticatedRedirectTo = "/login",
}: AdminProtectedRouteProps) {
  const { isAuthenticated, profile, isLoading, isAuthInitializing } = useAuth();
  const location = useLocation();

  if (isAuthInitializing || isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4 rounded-xl bg-white p-8 shadow-sm">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
          <p className="text-sm font-medium text-slate-600">Verifying administrative access...</p>
        </div>
      </div>
    );
  }

  // Not logged in -> send to login
  if (!isAuthenticated) {
    return <Navigate to={unauthenticatedRedirectTo} state={{ from: location }} replace />;
  }

  // Logged in but missing required role -> send to storefront
  const userRole = profile?.role || "customer";
  const hasAccess = allowedRoles.includes(userRole);

  if (!hasAccess) {
    console.warn(
      `[AdminProtectedRoute] Access denied for user "${profile?.id}" with role "${userRole}". Required: ${allowedRoles.join(", ")}`
    );
    return <Navigate to={unauthorizedRedirectTo} replace />;
  }

  return children ? <>{children}</> : <Outlet />;
}

export default AdminProtectedRoute;
