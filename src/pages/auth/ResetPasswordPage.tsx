import React, { useState, useEffect, useMemo } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { SEOHead } from "@/components/common/SEOHead";
import { toast } from "sonner";
import {
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  Loader2,
  CheckCircle2,
  ShieldCheck,
  KeyRound,
  ArrowLeft,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/lib/supabase";
import { BrandLogo } from "@/components/common/BrandLogo";

const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(100, "Password is too long"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

interface PasswordStrength {
  score: number;
  label: "Weak" | "Fair" | "Good" | "Strong";
  colorClass: string;
}

function calculatePasswordStrength(pass: string): PasswordStrength {
  if (!pass) {
    return { score: 0, label: "Weak", colorClass: "bg-slate-200" };
  }

  let score = 0;
  if (pass.length >= 8) score += 1;
  if (/[a-z]/.test(pass) && /[A-Z]/.test(pass)) score += 1;
  if (/\d/.test(pass)) score += 1;
  if (/[^A-Za-z0-9]/.test(pass)) score += 1;

  let label: PasswordStrength["label"] = "Weak";
  let colorClass = "bg-red-500";

  if (score === 2) {
    label = "Fair";
    colorClass = "bg-amber-500";
  } else if (score === 3) {
    label = "Good";
    colorClass = "bg-emerald-400";
  } else if (score === 4) {
    label = "Strong";
    colorClass = "bg-emerald-600";
  }

  return { score, label, colorClass };
}

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { updatePassword, signOut } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [invalidTokenError, setInvalidTokenError] = useState<string | null>(null);
  const [isCheckingRecovery, setIsCheckingRecovery] = useState(true);
  const [hasValidRecoverySession, setHasValidRecoverySession] = useState(false);

  // Verify URL errors AND confirm an active Supabase recovery session exists
  useEffect(() => {
    let mounted = true;
    const hash = window.location.hash;
    const search = location.search;

    if (hash.includes("error=") || search.includes("error=")) {
      const params = new URLSearchParams(
        hash.includes("error=") ? hash.replace(/^#/, "") : search
      );
      const desc = params.get("error_description");
      setInvalidTokenError(
        desc
          ? decodeURIComponent(desc.replace(/\+/g, " "))
          : "Your password reset link is invalid or has expired."
      );
      setIsCheckingRecovery(false);
      return;
    }

    const hashParams = new URLSearchParams(hash.replace(/^#/, ""));
    const searchParams = new URLSearchParams(search);
    const hasRecoveryUrlParams =
      hashParams.get("type") === "recovery" ||
      Boolean(hashParams.get("access_token")) ||
      Boolean(searchParams.get("code")) ||
      searchParams.get("type") === "recovery";

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && session && hasRecoveryUrlParams)) {
        setHasValidRecoverySession(true);
        setInvalidTokenError(null);
        setIsCheckingRecovery(false);
      }
    });

    (async () => {
      try {
        const code = searchParams.get("code");
        if (code) {
          const { data: codeData, error: codeErr } = await supabase.auth.exchangeCodeForSession(code);
          if (!mounted) return;
          if (!codeErr && codeData?.session) {
            setHasValidRecoverySession(true);
            setIsCheckingRecovery(false);
            return;
          }
        }

        // Wait briefly for detectSessionInUrl hash processing if recovery params were present
        if (hasRecoveryUrlParams) {
          await new Promise((r) => setTimeout(r, 400));
        }

        const { data: sessionData } = await supabase.auth.getSession();
        if (!mounted) return;

        if (sessionData?.session?.user) {
          setHasValidRecoverySession(true);
        } else {
          setInvalidTokenError(
            "Your password reset link is missing, invalid, or has expired. Please request a new reset link."
          );
        }
      } catch {
        if (mounted) {
          setInvalidTokenError("Unable to verify your password reset link. Please request a new one.");
        }
      } finally {
        if (mounted) setIsCheckingRecovery(false);
      }
    })();

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [location.search]);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });

  const passwordValue = watch("password") || "";
  const passwordStrength = useMemo(
    () => calculatePasswordStrength(passwordValue),
    [passwordValue]
  );

  const onSubmit = async (values: ResetPasswordFormValues) => {
    if (!hasValidRecoverySession) {
      setInvalidTokenError("Your password reset session has expired. Please request a new link.");
      return;
    }
    try {
      setIsSubmitting(true);
      setServerError(null);

      const { error } = await updatePassword(values.password);

      if (error) {
        setServerError(error.message);
        toast.error(error.message);
        return;
      }

      // Clear the temporary recovery session so user signs in cleanly with the new password
      await signOut().catch(() => {});

      setIsSuccess(true);
      toast.success("Password has been reset successfully!");
      
      // Auto-redirect to /login after 2.5 seconds
      setTimeout(() => {
        navigate("/login", { replace: true });
      }, 2500);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Failed to reset password. Please try again.";
      setServerError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-140px)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-slate-50 via-white to-emerald-50/20">
      <SEOHead
        title="Set New Password"
        description="Choose a new, secure password for your NETRAVA account."
        canonicalPath="/reset-password"
        noIndex={true}
      />

      {/* Ambient background glow */}
      <div className="absolute top-12 left-1/2 -translate-x-1/2 w-full max-w-7xl h-64 bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent blur-3xl pointer-events-none -z-10" />

      <div className="w-full max-w-md">
        {/* Main Card */}
        <div className="rounded-3xl border border-slate-200/80 bg-white/95 p-6 sm:p-9 shadow-xl shadow-slate-200/50 backdrop-blur-xl">
          {/* Brand Logo Header */}
          <div className="text-center mb-8 flex flex-col items-center">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 font-heading tracking-tight group"
              aria-label="Home"
            >
              <BrandLogo variant="full" />
            </Link>

            <div className="mt-6 flex justify-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/50">
                <KeyRound className="h-6 w-6" />
              </div>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-slate-900 tracking-tight mt-4">
              Set New Password
            </h1>
            <p className="text-sm text-slate-500 mt-1.5">
              Choose a strong, unique password for your NETRAVA account.
            </p>
          </div>

          {/* Verifying Token / Invalid Link Error Alert */}
          {isCheckingRecovery ? (
            <div className="py-10 flex flex-col items-center gap-3 text-center">
              <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
              <p className="text-xs font-medium text-slate-500">
                Verifying your password reset token...
              </p>
            </div>
          ) : invalidTokenError || !hasValidRecoverySession ? (
            <div className="space-y-6 animate-fade-in">
              <div className="rounded-2xl border border-red-200 bg-red-50/90 p-5 text-center">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-red-600 text-white shadow-md shadow-red-600/20 mb-3">
                  <AlertCircle className="h-5 w-5" />
                </div>
                <h2 className="text-base font-bold text-slate-900 font-heading">
                  Link Expired or Invalid
                </h2>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  {invalidTokenError}
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <Link
                  to="/forgot-password"
                  className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 text-white font-semibold text-sm shadow-md shadow-emerald-600/25 hover:shadow-lg hover:shadow-emerald-600/35 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
                >
                  <span>Request a New Reset Link</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <Link
                  to="/login"
                  className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 hover:border-slate-300 hover:text-slate-900 active:scale-[0.99] transition-all duration-200"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back to Sign In</span>
                </Link>
              </div>
            </div>
          ) : isSuccess ? (
            /* Success State */
            <div className="space-y-6 animate-fade-in">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-5 text-center">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600 text-white shadow-md shadow-emerald-600/20 mb-3">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <h2 className="text-base font-bold text-slate-900 font-heading">
                  Password Reset Complete!
                </h2>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  Your password has been successfully updated. You can now sign in with your new credentials.
                </p>
                <p className="text-[11px] text-emerald-700 font-medium mt-2 animate-pulse">
                  Redirecting you to Sign In...
                </p>
              </div>

              <Link
                to="/login"
                className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 text-white font-semibold text-sm shadow-md shadow-emerald-600/25 hover:shadow-lg hover:shadow-emerald-600/35 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
              >
                <span>Go to Sign In</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            /* Reset Form */
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {serverError && (
                <div
                  role="alert"
                  className="mb-4 rounded-xl border border-red-200 bg-red-50/90 p-3.5 text-sm text-red-700 flex items-start gap-2.5 animate-fade-in"
                >
                  <AlertCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
                  <div className="flex-1 font-medium">{serverError}</div>
                </div>
              )}

              {/* New Password */}
              <div>
                <label
                  htmlFor="new-password"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                >
                  New Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="h-4 w-4" />
                  </div>
                  <input
                    id="new-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Minimum 8 characters"
                    disabled={isSubmitting}
                    className={`w-full rounded-xl border bg-slate-50/50 pl-10 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-all duration-200 outline-none focus:bg-white ${
                      errors.password
                        ? "border-red-400 ring-2 ring-red-100"
                        : "border-slate-200 hover:border-slate-300 focus:border-emerald-500 focus:ring-3 focus:ring-emerald-500/15"
                    }`}
                    {...register("password")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>

                {/* Password Strength Meter */}
                {passwordValue.length > 0 && (
                  <div className="mt-2 space-y-1.5 animate-fade-in">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">Password strength:</span>
                      <span
                        className={`font-semibold ${
                          passwordStrength.score >= 3
                            ? "text-emerald-600"
                            : passwordStrength.score === 2
                            ? "text-amber-600"
                            : "text-red-600"
                        }`}
                      >
                        {passwordStrength.label}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5 h-1.5">
                      {[1, 2, 3, 4].map((level) => (
                        <div
                          key={level}
                          className={`h-full rounded-full transition-all duration-300 ${
                            passwordStrength.score >= level
                              ? passwordStrength.colorClass
                              : "bg-slate-200"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {errors.password && (
                  <p className="text-xs text-red-600 font-medium mt-1 flex items-center gap-1">
                    <span>{errors.password.message}</span>
                  </p>
                )}
              </div>

              {/* Confirm Password */}
              <div>
                <label
                  htmlFor="confirm-new-password"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                >
                  Confirm New Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="h-4 w-4" />
                  </div>
                  <input
                    id="confirm-new-password"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Re-enter new password"
                    disabled={isSubmitting}
                    className={`w-full rounded-xl border bg-slate-50/50 pl-10 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-all duration-200 outline-none focus:bg-white ${
                      errors.confirmPassword
                        ? "border-red-400 ring-2 ring-red-100"
                        : "border-slate-200 hover:border-slate-300 focus:border-emerald-500 focus:ring-3 focus:ring-emerald-500/15"
                    }`}
                    {...register("confirmPassword")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="text-xs text-red-600 font-medium mt-1 flex items-center gap-1">
                    <span>{errors.confirmPassword.message}</span>
                  </p>
                )}
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-2 h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 text-white font-semibold text-sm shadow-md shadow-emerald-600/25 hover:shadow-lg hover:shadow-emerald-600/35 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 disabled:opacity-60 disabled:pointer-events-none cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Updating Password...</span>
                  </>
                ) : (
                  <>
                    <span>Reset Password</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              <div className="pt-4 text-center">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-emerald-600 transition-colors"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back to Sign In</span>
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
