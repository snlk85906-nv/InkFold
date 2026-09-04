import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";

interface PhoneVerifiedGuardProps {
  children?: React.ReactNode;
  unauthenticatedRedirectTo?: string;
  unverifiedRedirectTo?: string;
}

/**
 * Route guard specifically for routes requiring a verified Indian mobile phone number
 * (e.g., Checkout, Account Details, Order History).
 * PRD v2.0 Section 19.1 & 19.6
 *
 * 1. Checks profile.phone_verified === true
 * 2. If unauthenticated -> redirects to /login
 * 3. If authenticated but phone not verified -> redirects to /link-phone preserving location
 */
export function PhoneVerifiedGuard({
  children,
  unauthenticatedRedirectTo = "/login",
  unverifiedRedirectTo = "/link-phone",
}: PhoneVerifiedGuardProps) {
  const { user, profile, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-emerald-500/20 border-t-emerald-600" />
          <p className="text-sm font-medium text-slate-500">Checking mobile verification...</p>
        </div>
      </div>
    );
  }

  // Not logged in -> redirect to login
  if (!user) {
    return (
      <Navigate
        to={unauthenticatedRedirectTo}
        state={{ from: location }}
        replace
      />
    );
  }

  // Logged in but phone not verified -> mandatory phone linking
  const isPhoneVerified = Boolean(profile?.phone_verified);

  if (!isPhoneVerified) {
    return (
      <Navigate
        to={unverifiedRedirectTo}
        state={{ from: location }}
        replace
      />
    );
  }

  return children ? <>{children}</> : <Outlet />;
}

export default PhoneVerifiedGuard;
