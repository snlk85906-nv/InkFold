import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";

interface ProtectedRouteProps {
  children?: React.ReactNode;
  redirectTo?: string;
}

/**
 * Route guard that ensures the user is authenticated.
 * PRD v2.0 Section 19.2.3 & 19.6
 *
 * 1. Shows loader while checking session
 * 2. If Google user with unverified phone -> redirects to mandatory /link-phone
 * 3. If unauthenticated -> redirects to /login (with return URL saved in state)
 */
export function ProtectedRoute({
  children,
  redirectTo = "/login",
}: ProtectedRouteProps) {
  const { user, profile, isLoading, isAuthInitializing, isAuthenticated } = useAuth();
  const location = useLocation();

  if (isAuthInitializing || isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-emerald-500/20 border-t-emerald-600" />
          <p className="text-sm font-medium text-slate-500">Verifying session...</p>
        </div>
      </div>
    );
  }

  // Not logged in at all
  if (!user) {
    return <Navigate to={redirectTo} state={{ from: location }} replace />;
  }

  // Google user without verified phone number -> Mandatory phone linking
  const isGoogleUser =
    profile?.auth_provider === "google" || user.app_metadata?.provider === "google";
  const isPhoneVerified = Boolean(profile?.phone_verified);

  if (isGoogleUser && !isPhoneVerified) {
    return <Navigate to="/link-phone" state={{ from: location }} replace />;
  }

  // If user is partially logged in or not verified
  if (!isAuthenticated && !isPhoneVerified) {
    return <Navigate to={redirectTo} state={{ from: location }} replace />;
  }

  return children ? <>{children}</> : <Outlet />;
}

export default ProtectedRoute;
