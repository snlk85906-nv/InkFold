import React, { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { Loader2, ShieldCheck, AlertCircle, Home, LogIn } from "lucide-react";
import type { Session, User } from "@supabase/supabase-js";

/**
 * Robust JWT parser that safely pads base64 strings and decodes UTF-8 payloads.
 */
function parseJwtPayload(token: string): any {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    let base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    while (base64.length % 4 !== 0) {
      base64 += "=";
    }
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const decoded = new TextDecoder("utf-8").decode(bytes);
    return JSON.parse(decoded);
  } catch (e) {
    console.warn("[AuthCallback] JWT decoding fallback:", e);
    return null;
  }
}

function extractAuthTokens(): {
  accessToken: string | null;
  refreshToken: string | null;
  expiresIn: string | null;
  expiresAt: string | null;
  tokenType: string | null;
  code: string | null;
  error: string | null;
  errorDescription: string | null;
} {
  const href = window.location.href;
  const hash = window.location.hash;
  const search = window.location.search;

  const searchParams = new URLSearchParams(search);
  const hashRaw = hash.startsWith("#") ? hash.slice(1) : hash;
  const hashParams = new URLSearchParams(hashRaw);

  let accessToken = searchParams.get("access_token") || hashParams.get("access_token");
  let refreshToken = searchParams.get("refresh_token") || hashParams.get("refresh_token");
  let expiresIn = searchParams.get("expires_in") || hashParams.get("expires_in");
  let expiresAt = searchParams.get("expires_at") || hashParams.get("expires_at");
  let tokenType = searchParams.get("token_type") || hashParams.get("token_type");
  let code = searchParams.get("code") || hashParams.get("code");
  let error = searchParams.get("error") || hashParams.get("error");
  let errorDescription = searchParams.get("error_description") || hashParams.get("error_description");

  // Regex fallback in case fragments were encoded or modified
  if (!accessToken && href.includes("access_token=")) {
    const match = href.match(/access_token=([^&]+)/);
    if (match) accessToken = decodeURIComponent(match[1]);
  }
  if (!refreshToken && href.includes("refresh_token=")) {
    const match = href.match(/refresh_token=([^&]+)/);
    if (match) refreshToken = decodeURIComponent(match[1]);
  }
  if (!expiresIn && href.includes("expires_in=")) {
    const match = href.match(/expires_in=([^&]+)/);
    if (match) expiresIn = decodeURIComponent(match[1]);
  }
  if (!expiresAt && href.includes("expires_at=")) {
    const match = href.match(/expires_at=([^&]+)/);
    if (match) expiresAt = decodeURIComponent(match[1]);
  }
  if (!code && href.includes("code=")) {
    const match = href.match(/code=([^&]+)/);
    if (match) code = decodeURIComponent(match[1]);
  }

  return { accessToken, refreshToken, expiresIn, expiresAt, tokenType, code, error, errorDescription };
}

export function AuthCallbackPage() {
  const navigate = useNavigate();
  const { redirectUrl, setAuthSession, isAuthenticated, user } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const isHandled = useRef(false);

  // Helper to determine destination
  const getDestination = () => {
    let target =
      sessionStorage.getItem("cervicalpro_auth_redirect_url") ||
      redirectUrl ||
      "/";
    sessionStorage.removeItem("cervicalpro_auth_redirect_url");

    if (
      !target ||
      target === "/login" ||
      target === "/register" ||
      target.includes("/auth/callback")
    ) {
      target = "/";
    }
    return target;
  };

  useEffect(() => {
    // If user is already authenticated, redirect immediately
    if (isAuthenticated && user) {
      navigate(getDestination(), { replace: true });
      return;
    }

    if (isHandled.current) return;

    // Safety timeout: If auth callback takes more than 4 seconds, redirect home
    const safetyTimer = setTimeout(() => {
      if (!isHandled.current) {
        isHandled.current = true;
        navigate("/", { replace: true });
      }
    }, 4500);

    async function handleAuthCallback() {
      try {
        const {
          accessToken,
          refreshToken,
          expiresIn,
          expiresAt,
          tokenType,
          code,
          error: errorParam,
          errorDescription: errorDesc,
        } = extractAuthTokens();

        if (errorParam || errorDesc) {
          throw new Error(errorDesc || errorParam || "Authentication was cancelled or failed.");
        }

        let session: Session | null = null;

        // Clean URL fragment immediately to avoid leaking tokens
        if (window.history?.replaceState) {
          window.history.replaceState(null, "", window.location.pathname);
        }

        // Method A: Set session directly in Supabase client if access_token is present
        if (accessToken) {
          try {
            const { data: setSessionData, error: setSessionErr } = await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken || "",
            });
            if (!setSessionErr && setSessionData?.session) {
              session = setSessionData.session;
            }
          } catch (e) {
            console.warn("[AuthCallback] supabase.auth.setSession notice:", e);
          }

          // Fallback manual session construction if Supabase client setSession had a transient issue
          if (!session) {
            const payload = parseJwtPayload(accessToken);
            if (payload && payload.sub) {
              const userObj: User = {
                id: payload.sub,
                app_metadata: payload.app_metadata || { provider: "google" },
                user_metadata: payload.user_metadata || {},
                aud: payload.aud || "authenticated",
                email: payload.email,
                phone: payload.phone || "",
                created_at: payload.iat ? new Date(payload.iat * 1000).toISOString() : new Date().toISOString(),
                role: payload.role || "authenticated",
                updated_at: new Date().toISOString(),
              };

              session = {
                access_token: accessToken,
                refresh_token: refreshToken || "",
                expires_in: expiresIn ? Number(expiresIn) : 3600,
                expires_at: expiresAt ? Number(expiresAt) : Math.floor(Date.now() / 1000) + 3600,
                token_type: (tokenType as "bearer") || "bearer",
                user: userObj,
              };
            }
          }
        }

        // Method B: If PKCE code is present in URL query
        if (!session && code) {
          try {
            const { data: codeData, error: codeErr } = await supabase.auth.exchangeCodeForSession(code);
            if (!codeErr && codeData?.session) {
              session = codeData.session;
            }
          } catch (e: any) {
            console.warn("[AuthCallback] PKCE exchange notice:", e?.message);
          }
        }

        // Method C: Check existing session in storage
        if (!session) {
          const { data: sessionData } = await supabase.auth.getSession();
          if (sessionData?.session) {
            session = sessionData.session;
          }
        }

        if (!session?.user) {
          // If we have an existing user in context, proceed
          if (user) {
            isHandled.current = true;
            clearTimeout(safetyTimer);
            navigate(getDestination(), { replace: true });
            return;
          }
          throw new Error("Unable to establish your login session. Please try signing in again.");
        }

        // Prevent repeated execution
        isHandled.current = true;
        clearTimeout(safetyTimer);

        // Register session in AuthContext & LocalStorage
        await setAuthSession(session);

        // Non-blocking background profile sync in Supabase
        const targetUser = session.user;
        const meta = targetUser.user_metadata || {};
        const googleAvatar = meta.avatar_url || meta.picture || null;
        const googleName = meta.full_name || meta.name || null;

        (async () => {
          try {
            const { data: profileData } = await (supabase.from("profiles") as any)
              .select("id, phone_verified")
              .eq("id", targetUser.id)
              .maybeSingle();

            if (profileData) {
              const updates: Record<string, any> = {};
              if (googleAvatar) updates.avatar_url = googleAvatar;
              if (googleName) updates.full_name = googleName;
              if (targetUser.email) updates.google_email = targetUser.email;
              updates.auth_provider = "google";
              updates.updated_at = new Date().toISOString();
              await (supabase.from("profiles") as any)
                .update(updates)
                .eq("id", targetUser.id);
            } else {
              await (supabase.from("profiles") as any).insert({
                id: targetUser.id,
                email: targetUser.email,
                google_email: targetUser.email,
                full_name: googleName,
                avatar_url: googleAvatar,
                google_avatar_url: googleAvatar,
                auth_provider: "google",
                role: "customer",
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              });
            }
          } catch (e) {
            console.warn("[AuthCallback] Background profile sync notice:", e);
          }
        })();

        // Immediately navigate to target destination
        navigate(getDestination(), { replace: true });
      } catch (err: any) {
        console.error("[AuthCallback] error:", err);
        setError(err.message || "Failed to process Google sign in.");
      }
    }

    handleAuthCallback();

    // Listen for auth state change from Supabase as a live backup
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, curSession) => {
      if (curSession?.user && !isHandled.current) {
        isHandled.current = true;
        clearTimeout(safetyTimer);
        setAuthSession(curSession).then(() => {
          navigate(getDestination(), { replace: true });
        });
      }
    });

    return () => {
      clearTimeout(safetyTimer);
      subscription.unsubscribe();
    };
  }, [navigate, redirectUrl, setAuthSession, isAuthenticated, user]);

  if (error) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl bg-white p-6 sm:p-8 shadow-xl border border-slate-100 text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
            <AlertCircle className="h-8 w-8" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 font-heading">Authentication Failed</h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{error}</p>
          <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
            <button
              onClick={() => navigate("/login", { replace: true })}
              className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-[var(--color-primary,#4F46E5)] py-2.5 sm:py-3 text-xs sm:text-sm font-bold text-white hover:bg-[var(--color-primary-hover,#4338CA)] transition-colors cursor-pointer"
            >
              <LogIn className="h-4 w-4" />
              <span>Back to Sign In</span>
            </button>
            <button
              onClick={() => navigate("/", { replace: true })}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 sm:py-3 px-4 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Home className="h-4 w-4" />
              <span>Home</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center p-4">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--color-primary,#4F46E5)]/10 text-[var(--color-primary,#4F46E5)] shadow-inner">
          <ShieldCheck className="h-9 w-9 animate-pulse" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-slate-900 font-heading">Completing sign in...</h3>
          <p className="text-xs text-slate-500">Verifying your Google account details</p>
        </div>
        <Loader2 className="h-6 w-6 animate-spin text-[var(--color-primary,#4F46E5)]" />
      </div>
    </div>
  );
}

export default AuthCallbackPage;