import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { Loader2, ShieldCheck, AlertCircle } from "lucide-react";

export function AuthCallbackPage() {
  const navigate = useNavigate();
  const { redirectUrl, refreshProfile } = useAuth();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function handleAuthCallback() {
      try {
        // Exchange code for session if handled automatically by Supabase client
        const { data, error: sessionErr } = await supabase.auth.getSession();

        if (sessionErr) {
          throw new Error(sessionErr.message);
        }

        const session = data?.session;
        if (!session?.user) {
          const { data: authStateData, error: userErr } = await supabase.auth.getUser();
          if (userErr || !authStateData?.user) {
            throw new Error(userErr?.message || "Unable to establish authenticated Google session.");
          }
        }

        const user = session?.user;
        if (!user) return;

        // Fetch user profile to check phone verification status
        const { data: profileData, error: profileErr } = await (supabase
          .from("profiles") as any)
          .select("*")
          .eq("id", user.id)
          .maybeSingle();

        if (profileErr) {
          console.warn("[AuthCallback] Profile fetch warning:", profileErr.message);
        }

        await refreshProfile();

        if (!isMounted) return;

        const profile = profileData as Record<string, any> | null;
        const isPhoneVerified = Boolean(profile?.phone_verified);

        // Retrieve saved target redirect
        const savedRedirect =
          sessionStorage.getItem("cervicalpro_auth_redirect_url") ||
          redirectUrl ||
          "/";

        if (!isPhoneVerified) {
          // Mandatory phone linking
          navigate("/link-phone", {
            replace: true,
            state: { from: { pathname: savedRedirect } },
          });
        } else {
          sessionStorage.removeItem("cervicalpro_auth_redirect_url");
          navigate(savedRedirect, { replace: true });
        }
      } catch (err: any) {
        console.error("[AuthCallback] error:", err);
        if (isMounted) {
          setError(err.message || "Failed to process Google sign in.");
        }
      }
    }

    handleAuthCallback();

    return () => {
      isMounted = false;
    };
  }, [navigate, redirectUrl, refreshProfile]);

  if (error) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl border border-slate-100 text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
            <AlertCircle className="h-8 w-8" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Authentication Failed</h2>
          <p className="text-sm text-slate-600">{error}</p>
          <button
            onClick={() => navigate("/login", { replace: true })}
            className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700 transition-colors"
          >
            Back to Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center p-4">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 shadow-inner">
          <ShieldCheck className="h-9 w-9 animate-pulse" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-slate-900">Completing sign in...</h3>
          <p className="text-xs text-slate-500">Verifying your Google account details</p>
        </div>
        <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
      </div>
    </div>
  );
}

export default AuthCallbackPage;
