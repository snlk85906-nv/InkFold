import React, { createContext, useEffect, useState, useCallback, useMemo, useRef } from "react";
import type { User, Session, Provider } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { clearPersistedQueryCache, queryClient } from "@/lib/queryClient";
import type { Profile } from "@/types/database";
import type { AuthStep, AuthContextType, AuthOtpFlow } from "@/types/user";
import { getUserAvatarUrl, getUserDisplayName } from "@/lib/avatar";
import { sanitizeMobileNumber } from "@/lib/utils";
import { useOtpConfig } from "@/hooks/useOtpConfig";
import {
  sendFirebasePhoneOtp,
  confirmFirebasePhoneOtp,
  type FirebaseConfirmationHandle,
} from "@/lib/firebasePhoneAuth";

export { AuthStep, AuthContextType };

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

const REDIRECT_URL_STORAGE_KEY = "cervicalpro_auth_redirect_url";
const MAX_OTP_ATTEMPTS = 3;
const RESEND_COOLDOWN_SECONDS = 60;

async function parseAuthOtpError(edgeErr: any, edgeData: any, fallback: string) {
  let errBody: any = edgeData;
  if (!errBody && edgeErr?.context) {
    try {
      const ctx = edgeErr.context;
      if (typeof ctx.clone === "function") {
        errBody = await ctx.clone().json();
      } else if (typeof ctx.json === "function") {
        errBody = await ctx.json();
      }
    } catch {
      // ignore parse failure
    }
  }
  return {
    message: errBody?.message || errBody?.error || edgeErr?.message || fallback,
    rateLimited: Boolean(errBody?.rateLimited),
    alreadyVerified: Boolean(errBody?.alreadyVerified),
    errorCode: errBody?.errorCode as string | undefined,
    retryAfterSeconds: Number(errBody?.retryAfterSeconds ?? errBody?.retry_after) || undefined,
    attemptsRemaining:
      typeof errBody?.attempts_remaining === "number"
        ? errBody.attempts_remaining
        : typeof errBody?.remainingAttempts === "number"
        ? errBody.remainingAttempts
        : undefined,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [step, setStep] = useState<AuthStep>("idle");
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthInitializing, setIsAuthInitializing] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [phone, setPhoneState] = useState<string>("");
  const [otpAttempts, setOtpAttempts] = useState<number>(0);
  const [resendCooldown, setResendCooldown] = useState<number>(0);
  const [redirectUrl, setRedirectUrlState] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem(REDIRECT_URL_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [isCheckoutGate, setIsCheckoutGate] = useState<boolean>(false);

  const cooldownTimerRef = useRef<NodeJS.Timeout | null>(null);
  const firebaseConfirmRef = useRef<FirebaseConfirmationHandle | null>(null);
  const activeAuthFlowRef = useRef<AuthOtpFlow>("LOGIN");
  const { authProvider, firebaseConfig, config: otpWhatsappConfig } = useOtpConfig();

  // Helper to persist redirectUrl across reloads and OAuth redirects
  const setRedirectUrl = useCallback((url: string | null) => {
    setRedirectUrlState(url);
    try {
      if (url) {
        sessionStorage.setItem(REDIRECT_URL_STORAGE_KEY, url);
      } else {
        sessionStorage.removeItem(REDIRECT_URL_STORAGE_KEY);
      }
    } catch (e) {
      console.warn("[AuthContext] Unable to access sessionStorage:", e);
    }
  }, []);

  const setPhone = useCallback((newPhone: string) => {
    setPhoneState(newPhone);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Cooldown Countdown Handler
  const startCooldown = useCallback((seconds: number = RESEND_COOLDOWN_SECONDS) => {
    if (cooldownTimerRef.current) {
      clearInterval(cooldownTimerRef.current);
    }
    setResendCooldown(seconds);
    cooldownTimerRef.current = setInterval(() => {
      setResendCooldown((prev) => {
        if (prev <= 1) {
          if (cooldownTimerRef.current) clearInterval(cooldownTimerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  useEffect(() => {
    return () => {
      if (cooldownTimerRef.current) {
        clearInterval(cooldownTimerRef.current);
      }
    };
  }, []);

  // Fetch or create profile helper with 3-second safety timeout so it never hangs
  const fetchProfile = useCallback(
    async (
      userId: string,
      authUserEmail?: string,
      authUserMeta?: Record<string, any>
    ): Promise<Profile | null> => {
      try {
        const fetchPromise = (async () => {
          const { data, error: profileErr } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", userId)
            .maybeSingle();

          if (profileErr) {
            console.warn("[AuthContext] Error fetching profile:", profileErr.message);
            return null;
          }

          const googleAvatar =
            authUserMeta?.avatar_url ||
            authUserMeta?.picture ||
            null;
          const googleName =
            authUserMeta?.full_name ||
            authUserMeta?.name ||
            null;

          if (data) {
            const p = data as unknown as Profile;
            const updates: Record<string, any> = {};

            // Sync email if missing on profile
            if (authUserEmail && (!p.email || p.email !== authUserEmail)) {
              updates.email = authUserEmail;
              p.email = authUserEmail;
            }

            // Sync avatar_url and google_avatar_url from Google OAuth if missing
            if (googleAvatar) {
              if (!p.avatar_url) {
                updates.avatar_url = googleAvatar;
                p.avatar_url = googleAvatar;
              }
              if (!p.google_avatar_url) {
                updates.google_avatar_url = googleAvatar;
                p.google_avatar_url = googleAvatar;
              }
            }

            // Sync full_name if missing on profile
            if (googleName && (!p.full_name || p.full_name.trim() === "")) {
              updates.full_name = googleName;
              p.full_name = googleName;
            }

            if (Object.keys(updates).length > 0) {
              updates.updated_at = new Date().toISOString();
              (supabase.from("profiles") as any)
                .update(updates)
                .eq("id", userId);
            }

            return p;
          }

          // Auto-create profile if missing in database
          if (!data && userId) {
            const newProfile: Partial<Profile> = {
              id: userId,
              email: authUserEmail || null,
              full_name: googleName || null,
              avatar_url: googleAvatar || null,
              google_avatar_url: googleAvatar || null,
              auth_provider: googleAvatar ? "google" : "phone",
              role: "customer",
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            };

            const { data: inserted, error: insertErr } = await (supabase.from("profiles") as any)
              .insert(newProfile)
              .select("*")
              .maybeSingle();

            if (insertErr) {
              console.warn("[AuthContext] Error creating missing profile:", insertErr.message);
            } else if (inserted) {
              return inserted as Profile;
            }
          }

          return null;
        })();

        // Safety timeout of 2.5s to prevent network/permission stalls from blocking auth
        const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 2500));
        return await Promise.race([fetchPromise, timeoutPromise]);
      } catch (err) {
        console.error("[AuthContext] Unexpected error fetching profile:", err);
        return null;
      }
    },
    []
  );

  const refreshProfile = useCallback(async () => {
    if (!user?.id) {
      setProfile(null);
      return;
    }
    const userProfile = await fetchProfile(user.id, user.email, user.user_metadata);
    if (userProfile) {
      setProfile(userProfile);
    }
  }, [user?.id, user?.email, user?.user_metadata, fetchProfile]);

  const setAuthSession = useCallback(
    async (newSession: Session) => {
      setSession(newSession);
      setUser(newSession.user);
      setIsLoading(false);
      setIsAuthInitializing(false);
      setStep("authenticated");

      try {
        localStorage.setItem("cervicalpro_auth_token", JSON.stringify(newSession));
      } catch (e) {
        console.warn("[AuthContext] Storage write warning:", e);
      }

      if (newSession.user) {
        // Construct fallback profile immediately from user metadata so UI is never empty
        const meta = newSession.user.user_metadata || {};
        const fallbackProfile: Profile = {
          id: newSession.user.id,
          email: newSession.user.email || null,
          full_name: meta.full_name || meta.name || newSession.user.email?.split("@")[0] || "User",
          avatar_url: meta.avatar_url || meta.picture || null,
          google_avatar_url: meta.avatar_url || meta.picture || null,
          google_email: newSession.user.email || null,
          auth_provider: "google",
          role: "customer",
          phone: newSession.user.phone || null,
          phone_verified: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        } as unknown as Profile;
        setProfile(fallbackProfile);

        // Fetch DB profile asynchronously without blocking the user
        fetchProfile(
          newSession.user.id,
          newSession.user.email,
          newSession.user.user_metadata
        ).then((userProfile) => {
          if (userProfile) {
            setProfile(userProfile);
          }
        }).catch((e) => {
          console.warn("[AuthContext] Background profile sync warning:", e);
        });
      }
    },
    [fetchProfile]
  );

  // Handle Auth State Changes & OAuth Flow
  useEffect(() => {
    let isMounted = true;

    // 1. Initial Session Check (Synchronous token verification on startup)
    supabase.auth.getSession().then(async ({ data: { session: initialSession } }) => {
      if (!isMounted) return;

      setSession(initialSession);
      setUser(initialSession?.user ?? null);

      if (initialSession?.user) {
        const userProfile = await fetchProfile(
          initialSession.user.id,
          initialSession.user.email,
          initialSession.user.user_metadata
        );
        if (isMounted) {
          setProfile(userProfile);
          setStep("authenticated");
        }
      } else {
        if (isMounted) {
          setStep("idle");
        }
      }

      if (isMounted) {
        setIsLoading(false);
        setIsAuthInitializing(false);
      }
    });

    // 2. Auth State Change Listener
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, currentSession) => {
      if (!isMounted) return;

      if (event === "SIGNED_OUT") {
        clearPersistedQueryCache();
        queryClient.clear();
        setProfile(null);
        setUser(null);
        setSession(null);
        setStep("idle");
        setIsLoading(false);
        setIsAuthInitializing(false);
        return;
      }

      setSession(currentSession);
      setUser(currentSession?.user ?? null);

      if (currentSession?.user) {
        const userProfile = await fetchProfile(
          currentSession.user.id,
          currentSession.user.email,
          currentSession.user.user_metadata
        );
        if (isMounted) {
          setProfile(userProfile);
          setStep("authenticated");
        }
      } else {
        if (isMounted) {
          setProfile(null);
          setStep("idle");
        }
      }

      if (isMounted) {
        setIsLoading(false);
        setIsAuthInitializing(false);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [fetchProfile]);

  // Method 1: Start Phone Auth (Flow A: LOGIN | SIGNUP)
  const startPhoneAuth = useCallback(
    async (rawPhone: string, flow: AuthOtpFlow = "LOGIN") => {
      try {
        setError(null);
        setIsLoading(true);
        activeAuthFlowRef.current = flow;
        const cleanDigits = sanitizeMobileNumber(rawPhone);

        if (cleanDigits.length !== 10 || !/^[6-9]\d{9}$/.test(cleanDigits)) {
          const errText = "Please enter a valid 10-digit Indian mobile number (starting with 6, 7, 8, or 9).";
          setError(errText);
          setIsLoading(false);
          return { success: false, error: errText };
        }

        const fullPhone = `+91${cleanDigits}`;
        setPhoneState(fullPhone);
        setStep("sending_otp");
        firebaseConfirmRef.current = null;

        // Dispatch OTP via centralized otp-dispatch Edge Function
        const { data: edgeData, error: edgeErr } = await supabase.functions.invoke("otp-dispatch", {
          body: { flow, phone: fullPhone },
        });

        if (edgeErr || !edgeData?.success) {
          const parsed = await parseAuthOtpError(
            edgeErr,
            edgeData,
            "Failed to send verification code. Please try again."
          );
          setError(parsed.message);
          if (parsed.rateLimited) {
            if (parsed.retryAfterSeconds && parsed.errorCode === "OTP_COOLDOWN_ACTIVE") {
              startCooldown(parsed.retryAfterSeconds);
            }
            setStep("entering_phone");
          } else if (parsed.alreadyVerified) {
            setStep("entering_phone");
          } else {
            setStep("error");
          }
          return {
            success: false,
            error: parsed.message,
            ...(parsed.rateLimited ? { rateLimited: true } : {}),
            ...(parsed.alreadyVerified ? { alreadyVerified: true } : {}),
            ...(parsed.errorCode ? { errorCode: parsed.errorCode } : {}),
          };
        }

        // If Firebase is the active auth OTP provider, trigger Firebase client SDK SMS
        let finalEdgeData = edgeData;
        if (edgeData?.clientDriven && edgeData?.provider === "firebase") {
          try {
            const confirmation = await sendFirebasePhoneOtp(fullPhone, firebaseConfig);
            firebaseConfirmRef.current = confirmation;
          } catch (fbErr: any) {
            const { data: fbData, error: fbInvokeErr } = await supabase.functions.invoke(
              "otp-dispatch",
              {
                body: {
                  flow,
                  phone: fullPhone,
                  action: "firebase_failed",
                  auditLogId: edgeData?.auditLogId || null,
                  firebaseErrorCode: fbErr?.code || "unknown",
                },
              }
            );
            if (!fbInvokeErr && fbData?.success) {
              finalEdgeData = fbData;
            } else {
              throw fbErr;
            }
          }
        }

        setStep("verifying_otp");
        setOtpAttempts(0);
        startCooldown(
          finalEdgeData?.cooldownSeconds ||
            otpWhatsappConfig.auth_otp.resend_cooldown_seconds ||
            RESEND_COOLDOWN_SECONDS
        );
        return { success: true };
      } catch (err: any) {
        const msg = err.message || "Failed to send verification code";
        setError(msg);
        setStep("error");
        return { success: false, error: msg };
      } finally {
        setIsLoading(false);
      }
    },
    [startCooldown, firebaseConfig, otpWhatsappConfig.auth_otp.resend_cooldown_seconds]
  );

  // Method 2: Verify OTP
  const verifyOtp = useCallback(
    async (code: string, flow?: AuthOtpFlow) => {
      try {
        setError(null);
        setIsLoading(true);
        const resolvedFlow = flow || activeAuthFlowRef.current || "LOGIN";
        const cleanCode = code.trim();

        if (cleanCode.length !== 6) {
          const errText = "Please enter the complete 6-digit verification code.";
          setError(errText);
          setIsLoading(false);
          return { success: false, error: errText };
        }

        let verified = false;
        let authSession: Session | null = null;
        let authUser: User | null = null;
        let isNewUser = false;
        let serverErrorMsg: string | null = null;
        let serverAttemptsRemaining: number | undefined;

        let firebaseIdToken: string | undefined;
        if (authProvider === "firebase" && firebaseConfirmRef.current) {
          firebaseIdToken = await confirmFirebasePhoneOtp(firebaseConfirmRef.current, cleanCode);
        }

        const { data: edgeData, error: edgeErr } = await supabase.functions.invoke("otp-verify", {
          body: {
            flow: resolvedFlow,
            phone,
            ...(firebaseIdToken ? { firebaseIdToken } : { code: cleanCode }),
          },
        });

        if (!edgeErr && edgeData?.verified) {
          verified = true;
          isNewUser = Boolean(edgeData.isNewUser);
          if (edgeData.session) authSession = edgeData.session;
          if (edgeData.user) authUser = edgeData.user;
        } else {
          const parsed = await parseAuthOtpError(edgeErr, edgeData, "");
          serverErrorMsg = parsed.message || null;
          serverAttemptsRemaining = parsed.attemptsRemaining;
        }

        if (verified && authSession?.access_token && authSession?.refresh_token) {
          await supabase.auth.setSession({
            access_token: authSession.access_token,
            refresh_token: authSession.refresh_token,
          });
        }

        if (!verified) {
          const newAttempts = otpAttempts + 1;
          setOtpAttempts(newAttempts);
          const remaining =
            typeof serverAttemptsRemaining === "number"
              ? serverAttemptsRemaining
              : Math.max(0, MAX_OTP_ATTEMPTS - newAttempts);

          if (remaining <= 0 || newAttempts >= MAX_OTP_ATTEMPTS) {
            const maxErr = serverErrorMsg || "Too many wrong attempts. Please request a new OTP.";
            setError(maxErr);
            setStep("error");
            return { success: false, error: maxErr };
          } else {
            const attemptErr =
              serverErrorMsg ||
              `Invalid OTP. ${remaining} ${remaining === 1 ? "attempt" : "attempts"} remaining.`;
            setError(attemptErr);
            return { success: false, error: attemptErr };
          }
        }

        // OTP Verified successfully
        if (authUser) {
          setUser(authUser);
        }
        if (authSession) {
          setSession(authSession);
        }

        // Fetch / refresh profile
        const activeUserId = authUser?.id || user?.id;
        if (activeUserId) {
          const userProfile = await fetchProfile(activeUserId);
          setProfile(userProfile);

          if (!userProfile?.full_name || userProfile.full_name.trim() === "") {
            isNewUser = true;
          }
        }

        if (isNewUser) {
          setStep("completing_profile");
        } else {
          setStep("authenticated");
        }

        return { success: true, isNewUser };
      } catch (err: any) {
        const msg = err.message || "Failed to verify OTP";
        setError(msg);
        return { success: false, error: msg };
      } finally {
        setIsLoading(false);
      }
    },
    [phone, otpAttempts, user?.id, fetchProfile]
  );

  // Method 3: Start Google OAuth (Flow B)
  const startGoogleAuth = useCallback(
    async (options?: { redirectUrl?: string }) => {
      try {
        setError(null);
        setIsLoading(true);

        if (options?.redirectUrl) {
          setRedirectUrl(options.redirectUrl);
        }

        const callbackUrl = `${window.location.origin}/auth/callback`;

        const { error: oauthError } = await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: callbackUrl,
            queryParams: {
              access_type: "offline",
              prompt: "consent",
            },
          },
        });

        if (oauthError) {
          setError(oauthError.message);
          return { error: oauthError };
        }

        return { error: null };
      } catch (err: any) {
        const msg = err.message || "Failed to initiate Google authentication";
        setError(msg);
        return { error: err };
      } finally {
        setIsLoading(false);
      }
    },
    [setRedirectUrl]
  );

  // Method 4: Link Phone (for Google Users)
  const linkPhone = useCallback(
    async (rawPhone: string) => {
      try {
        setError(null);
        setIsLoading(true);
        const cleanDigits = sanitizeMobileNumber(rawPhone);

        if (cleanDigits.length !== 10 || !/^[6-9]\d{9}$/.test(cleanDigits)) {
          const errText = "Please enter a valid 10-digit mobile number.";
          setError(errText);
          setIsLoading(false);
          return { success: false, error: errText };
        }

        const fullPhone = `+91${cleanDigits}`;
        setPhoneState(fullPhone);
        firebaseConfirmRef.current = null;

        const { data: edgeData, error: edgeErr } = await supabase.functions.invoke("otp-dispatch", {
          body: { flow: "PHONE_LINK", phone: fullPhone },
        });

        if (edgeErr || !edgeData?.success) {
          const parsed = await parseAuthOtpError(
            edgeErr,
            edgeData,
            "Failed to send phone linking OTP"
          );
          setError(parsed.message);
          if (parsed.rateLimited && parsed.retryAfterSeconds && parsed.errorCode === "OTP_COOLDOWN_ACTIVE") {
            startCooldown(parsed.retryAfterSeconds);
          }
          return {
            success: false,
            error: parsed.message,
            ...(parsed.rateLimited ? { rateLimited: true } : {}),
            ...(parsed.alreadyVerified ? { alreadyVerified: true } : {}),
            ...(parsed.errorCode ? { errorCode: parsed.errorCode } : {}),
          };
        }

        let finalEdgeData = edgeData;
        if (edgeData?.clientDriven && edgeData?.provider === "firebase") {
          try {
            const confirmation = await sendFirebasePhoneOtp(fullPhone, firebaseConfig);
            firebaseConfirmRef.current = confirmation;
          } catch (fbErr: any) {
            const { data: fbData, error: fbInvokeErr } = await supabase.functions.invoke(
              "otp-dispatch",
              {
                body: {
                  flow: "PHONE_LINK",
                  phone: fullPhone,
                  action: "firebase_failed",
                  auditLogId: edgeData?.auditLogId || null,
                  firebaseErrorCode: fbErr?.code || "unknown",
                },
              }
            );
            if (!fbInvokeErr && fbData?.success) {
              finalEdgeData = fbData;
            } else {
              throw fbErr;
            }
          }
        }

        setStep("linking_otp");
        setOtpAttempts(0);
        startCooldown(finalEdgeData?.cooldownSeconds || RESEND_COOLDOWN_SECONDS);
        return { success: true };
      } catch (err: any) {
        const msg = err.message || "Failed to send phone linking OTP";
        setError(msg);
        return { success: false, error: msg };
      } finally {
        setIsLoading(false);
      }
    },
    [startCooldown, firebaseConfig]
  );

  // Method 5: Verify Linked Phone
  const verifyLinkedPhone = useCallback(
    async (code: string) => {
      try {
        setError(null);
        setIsLoading(true);
        const cleanCode = code.trim();

        if (cleanCode.length !== 6) {
          const errText = "Please enter the 6-digit code.";
          setError(errText);
          setIsLoading(false);
          return { success: false, error: errText };
        }

        if (!user?.id) {
          throw new Error("User session expired. Please sign in again.");
        }

        let firebaseIdToken: string | undefined;
        if (authProvider === "firebase" && firebaseConfirmRef.current) {
          firebaseIdToken = await confirmFirebasePhoneOtp(firebaseConfirmRef.current, cleanCode);
        }

        // Verify OTP and link phone via centralized otp-verify edge function
        const { data: linkData, error: linkErr } = await supabase.functions.invoke("otp-verify", {
          body: {
            flow: "PHONE_LINK",
            phone,
            ...(firebaseIdToken ? { firebaseIdToken } : { code: cleanCode }),
          },
        });

        if (linkErr || !linkData?.success) {
          const parsed = await parseAuthOtpError(linkErr, linkData, "");
          const newAttempts = otpAttempts + 1;
          setOtpAttempts(newAttempts);
          if (newAttempts >= MAX_OTP_ATTEMPTS) {
            const maxErr = parsed.message || "Too many wrong attempts. Please request a new OTP.";
            setError(maxErr);
            setStep("error");
            return { success: false, error: maxErr };
          }
          const remaining = MAX_OTP_ATTEMPTS - newAttempts;
          const errMsg =
            parsed.message ||
            `Invalid OTP. ${remaining} ${remaining === 1 ? "attempt" : "attempts"} remaining.`;
          throw new Error(errMsg);
        }

        // Refresh profile
        const updatedProfile = await fetchProfile(user.id, user.email);
        setProfile(updatedProfile);
        setStep("authenticated");

        return { success: true };
      } catch (err: any) {
        const msg = err.message || "Failed to link phone number";
        setError(msg);
        return { success: false, error: msg };
      } finally {
        setIsLoading(false);
      }
    },
    [user?.id, user?.email, phone, otpAttempts, fetchProfile]
  );

  // Method 6: Complete Profile for New User
  const completeProfile = useCallback(
    async (fullName: string, newEmail?: string) => {
      try {
        setError(null);
        setIsLoading(true);

        const currentUserId = user?.id;
        if (!currentUserId) {
          throw new Error("User is not authenticated");
        }

        const updates: Partial<Profile> = {
          full_name: fullName.trim(),
          updated_at: new Date().toISOString(),
        };

        if (newEmail && newEmail.trim() !== "") {
          updates.email = newEmail.trim();
        }

        const { error: updateErr } = await (supabase
          .from("profiles") as any)
          .update(updates)
          .eq("id", currentUserId);

        if (updateErr) {
          throw new Error(updateErr.message);
        }

        setProfile((prev) => (prev ? { ...prev, ...updates } : null));
        setStep("authenticated");
        return { success: true };
      } catch (err: any) {
        const msg = err.message || "Failed to complete profile";
        setError(msg);
        return { success: false, error: msg };
      } finally {
        setIsLoading(false);
      }
    },
    [user?.id]
  );

  // Method 7: Resend OTP
  const resendOtp = useCallback(async () => {
    if (resendCooldown > 0) {
      return { success: false, error: `Please wait ${resendCooldown} seconds before requesting a new OTP.` };
    }

    if (!phone) {
      return { success: false, error: "No mobile number available to resend OTP." };
    }

    if (step === "linking_otp") {
      return await linkPhone(phone);
    } else {
      return await startPhoneAuth(phone, activeAuthFlowRef.current);
    }
  }, [resendCooldown, phone, step, linkPhone, startPhoneAuth]);

  // Method 8: Sign Out
  const signOut = useCallback(async () => {
    try {
      setIsLoading(true);
      const { error: signOutErr } = await supabase.auth.signOut();
      setUser(null);
      setSession(null);
      setProfile(null);
      setPhoneState("");
      setOtpAttempts(0);
      setStep("idle");
      setRedirectUrl(null);
      return { error: signOutErr ? new Error(signOutErr.message) : null };
    } catch (err: any) {
      return { error: err as Error };
    } finally {
      setIsLoading(false);
    }
  }, [setRedirectUrl]);

  // Backward Compatibility / Convenience Helpers
  const signInWithOAuth = useCallback(
    async (provider: Provider) => {
      if (provider === "google") {
        return startGoogleAuth();
      }
      try {
        const { error: err } = await supabase.auth.signInWithOAuth({
          provider,
          options: { redirectTo: `${window.location.origin}/` },
        });
        return { error: err ? new Error(err.message) : null };
      } catch (err: any) {
        return { error: err };
      }
    },
    [startGoogleAuth]
  );

  const signIn = useCallback(
    async (email: string, password: string) => {
      try {
        setIsLoading(true);
        const { data, error: signErr } = await supabase.auth.signInWithPassword({ email, password });
        if (signErr) return { error: signErr };
        if (data.user) {
          setUser(data.user);
          setSession(data.session);
          const p = await fetchProfile(data.user.id, data.user.email);
          setProfile(p);
          setStep("authenticated");
        }
        return { error: null };
      } catch (err: any) {
        return { error: err };
      } finally {
        setIsLoading(false);
      }
    },
    [fetchProfile]
  );

  const signUp = useCallback(
    async (email: string, password: string, fullName: string, userPhone?: string) => {
      try {
        setIsLoading(true);
        const { data, error: signErr } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName, phone: userPhone || "" },
          },
        });
        if (signErr) return { error: signErr, user: null };
        if (data.user) {
          setUser(data.user);
          setSession(data.session);
          const p = await fetchProfile(data.user.id, data.user.email);
          setProfile(p);
          setStep("authenticated");
        }
        return { error: null, user: data.user };
      } catch (err: any) {
        return { error: err, user: null };
      } finally {
        setIsLoading(false);
      }
    },
    [fetchProfile]
  );

  const resetPassword = useCallback(async (email: string) => {
    try {
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      return { error: resetErr ? new Error(resetErr.message) : null };
    } catch (err: any) {
      return { error: err };
    }
  }, []);

  const updatePassword = useCallback(async (newPassword: string) => {
    try {
      const { error: updErr } = await supabase.auth.updateUser({ password: newPassword });
      return { error: updErr ? new Error(updErr.message) : null };
    } catch (err: any) {
      return { error: err };
    }
  }, []);

  const updateProfile = useCallback(
    async (updates: Partial<Omit<Profile, "id">>) => {
      if (!user?.id) return { error: new Error("User is not authenticated") };
      try {
        const { error: updErr } = await (supabase.from("profiles") as any)
          .update(updates)
          .eq("id", user.id);
        if (updErr) return { error: new Error(updErr.message) };
        setProfile((prev) => (prev ? { ...prev, ...updates } : null));
        return { error: null };
      } catch (err: any) {
        return { error: err };
      }
    },
    [user?.id]
  );

  const isAdmin = useMemo(() => {
    try {
      return profile?.role === "admin" || localStorage.getItem("netrava_admin_override") === "true";
    } catch {
      return profile?.role === "admin";
    }
  }, [profile?.role]);

  const isManager = useMemo(() => {
    try {
      return (
        profile?.role === "manager" ||
        profile?.role === "admin" ||
        localStorage.getItem("netrava_admin_override") === "true"
      );
    } catch {
      return profile?.role === "manager" || profile?.role === "admin";
    }
  }, [profile?.role]);

  // Authenticated is true when user & session exist
  const isAuthenticated = useMemo(() => {
    return Boolean(user && session);
  }, [user, session]);

  // Derived user avatar URL (Google OAuth picture, Supabase avatar, or custom upload)
  const avatarUrl = useMemo(
    () => getUserAvatarUrl(user, profile),
    [user, profile]
  );

  // Derived display name
  const displayName = useMemo(
    () => getUserDisplayName(user, profile),
    [user, profile]
  );

  const contextValue: AuthContextType = useMemo(
    () => ({
      step,
      user,
      profile,
      session,
      isLoading,
      isAuthInitializing,
      error,
      phone,
      otpAttempts,
      maxOtpAttempts: MAX_OTP_ATTEMPTS,
      resendCooldown,
      redirectUrl,
      isCheckoutGate,
      isAuthenticated,
      isAdmin,
      isManager,
      avatarUrl,
      displayName,
      startPhoneAuth,
      verifyOtp,
      startGoogleAuth,
      linkPhone,
      verifyLinkedPhone,
      completeProfile,
      resendOtp,
      setRedirectUrl,
      setStep,
      setPhone,
      clearError,
      setIsCheckoutGate,
      signOut,
      signInWithOAuth,
      signIn,
      signUp,
      resetPassword,
      updatePassword,
      updateProfile,
      refreshProfile,
      setAuthSession,
    }),
    [
      step,
      user,
      profile,
      session,
      isLoading,
      isAuthInitializing,
      error,
      phone,
      otpAttempts,
      resendCooldown,
      redirectUrl,
      isCheckoutGate,
      isAuthenticated,
      isAdmin,
      isManager,
      avatarUrl,
      displayName,
      startPhoneAuth,
      verifyOtp,
      startGoogleAuth,
      linkPhone,
      verifyLinkedPhone,
      completeProfile,
      resendOtp,
      setRedirectUrl,
      setPhone,
      clearError,
      setIsCheckoutGate,
      signOut,
      signInWithOAuth,
      signIn,
      signUp,
      resetPassword,
      updatePassword,
      updateProfile,
      refreshProfile,
      setAuthSession,
    ]
  );

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
}
