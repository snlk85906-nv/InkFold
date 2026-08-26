import React, { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Helmet } from "react-helmet-async";
import { toast } from "sonner";
import {
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  Plus,
  Loader2,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

// Form validation schema
const registerSchema = z
  .object({
    fullName: z
      .string()
      .min(2, "Full name must be at least 2 characters")
      .max(60, "Full name is too long"),
    email: z
      .string()
      .min(1, "Email is required")
      .email("Please enter a valid email address"),
    phone: z
      .string()
      .optional()
      .refine(
        (val) => !val || /^[6-9]\d{9}$/.test(val.replace(/[\s-+]/g, "").slice(-10)),
        "Please enter a valid 10-digit Indian phone number"
      ),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(100, "Password is too long"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
    termsAccepted: z.literal(true, {
      errorMap: () => ({
        message: "You must accept the Terms of Service & Privacy Policy",
      }),
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

// Password strength calculation helper
interface PasswordStrength {
  score: number; // 0 to 4
  label: "Very Weak" | "Weak" | "Fair" | "Good" | "Strong";
  colorClass: string;
  hasLength: boolean;
  hasUpperLower: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
}

function calculatePasswordStrength(pass: string): PasswordStrength {
  if (!pass) {
    return {
      score: 0,
      label: "Very Weak",
      colorClass: "bg-slate-200",
      hasLength: false,
      hasUpperLower: false,
      hasNumber: false,
      hasSpecial: false,
    };
  }

  const hasLength = pass.length >= 8;
  const hasUpperLower = /[a-z]/.test(pass) && /[A-Z]/.test(pass);
  const hasNumber = /\d/.test(pass);
  const hasSpecial = /[^A-Za-z0-9]/.test(pass);

  let score = 0;
  if (hasLength) score += 1;
  if (hasUpperLower) score += 1;
  if (hasNumber) score += 1;
  if (hasSpecial) score += 1;

  let label: PasswordStrength["label"] = "Weak";
  let colorClass = "bg-red-500";

  if (score === 1) {
    label = "Weak";
    colorClass = "bg-red-500";
  } else if (score === 2) {
    label = "Fair";
    colorClass = "bg-amber-500";
  } else if (score === 3) {
    label = "Good";
    colorClass = "bg-emerald-400";
  } else if (score === 4) {
    label = "Strong";
    colorClass = "bg-emerald-600";
  }

  return {
    score,
    label,
    colorClass,
    hasLength,
    hasUpperLower,
    hasNumber,
    hasSpecial,
  };
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const { signUp, signInWithOAuth, isAuthenticated } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  // If already authenticated, redirect to /account
  React.useEffect(() => {
    if (isAuthenticated) {
      navigate("/account", { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
      termsAccepted: false as unknown as true,
    },
  });

  const passwordValue = watch("password") || "";
  const passwordStrength = useMemo(
    () => calculatePasswordStrength(passwordValue),
    [passwordValue]
  );

  const onSubmit = async (values: RegisterFormValues) => {
    try {
      setIsSubmitting(true);
      setServerError(null);

      const cleanPhone = values.phone
        ? values.phone.replace(/[\s-+]/g, "").slice(-10)
        : undefined;

      const { error } = await signUp(
        values.email,
        values.password,
        values.fullName,
        cleanPhone
      );

      if (error) {
        let msg = error.message;
        if (error.message.includes("already registered")) {
          msg = "An account with this email already exists. Please sign in instead.";
        }
        setServerError(msg);
        toast.error(msg);
        return;
      }

      toast.success("Welcome to Cervical Pro! Your account has been created.");
      navigate("/account", { replace: true });
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "An unexpected error occurred. Please try again.";
      setServerError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setIsGoogleLoading(true);
      setServerError(null);
      const { error } = await signInWithOAuth("google");
      if (error) {
        let msg = error.message;
        if (
          msg.includes("400") ||
          msg.toLowerCase().includes("bad request") ||
          msg.toLowerCase().includes("provider is not enabled") ||
          msg.toLowerCase().includes("unsupported_provider")
        ) {
          msg = "Google sign-in is not enabled in your Supabase Auth settings yet. Please register with your email and password.";
        }
        setServerError(msg);
        toast.error(msg, { duration: 6000 });
      }
    } catch (err: unknown) {
      const msg = "Google sign-in is not configured yet in Supabase Auth. Please use email and password.";
      setServerError(msg);
      toast.error(msg, { duration: 6000 });
    } finally {
      setIsGoogleLoading(false);
    }
  };


  return (
    <div className="relative min-h-[calc(100vh-140px)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-slate-50 via-white to-emerald-50/20">
      <Helmet>
        <title>Create an Account | Cervical Pro — Orthopedic Wellness</title>
        <meta
          name="description"
          content="Create your Cervical Pro account to unlock fast checkout, order tracking, exclusive discounts, and personalized orthopedic wellness support."
        />
      </Helmet>

      {/* Ambient background accents */}
      <div className="absolute top-12 left-1/2 -translate-x-1/2 w-full max-w-7xl h-64 bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent blur-3xl pointer-events-none -z-10" />

      <div className="w-full max-w-md">
        {/* Main Card */}
        <div className="rounded-3xl border border-slate-200/80 bg-white/95 p-6 sm:p-9 shadow-xl shadow-slate-200/50 backdrop-blur-xl">
          {/* Brand Emblem & Headline */}
          <div className="text-center mb-8">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 font-heading tracking-tight group"
              aria-label="Cervical Pro Home"
            >
              <span className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white shadow-md shadow-emerald-600/25 group-hover:scale-105 transition-transform duration-200">
                <Plus className="h-6 w-6 stroke-[3]" />
                <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                </span>
              </span>
              <div className="flex flex-col text-left">
                <span className="font-heading text-xl sm:text-2xl font-black tracking-tight text-slate-900 leading-none">
                  Cervical<span className="text-emerald-600">Pro</span>
                </span>
                <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400 leading-none mt-1">
                  Orthopedic Tech
                </span>
              </div>
            </Link>

            <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-slate-900 tracking-tight mt-6">
              Create Account
            </h1>
            <p className="text-sm text-slate-500 mt-1.5">
              Join thousands finding daily spine & posture relief
            </p>
          </div>

          {/* Server Error Alert */}
          {serverError && (
            <div
              role="alert"
              className="mb-6 rounded-xl border border-red-200 bg-red-50/90 p-3.5 text-sm text-red-700 flex items-start gap-2.5 animate-fade-in"
            >
              <AlertCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium">{serverError}</div>
            </div>
          )}

          {/* Registration Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Full Name */}
            <div>
              <label
                htmlFor="register-name"
                className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
              >
                Full Name <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <User className="h-4 w-4" />
                </div>
                <input
                  id="register-name"
                  type="text"
                  autoComplete="name"
                  placeholder="John Doe"
                  disabled={isSubmitting}
                  className={`w-full rounded-xl border bg-slate-50/50 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-all duration-200 outline-none focus:bg-white ${
                    errors.fullName
                      ? "border-red-400 ring-2 ring-red-100"
                      : "border-slate-200 hover:border-slate-300 focus:border-emerald-500 focus:ring-3 focus:ring-emerald-500/15"
                  }`}
                  {...register("fullName")}
                />
              </div>
              {errors.fullName && (
                <p className="text-xs text-red-600 font-medium mt-1 flex items-center gap-1">
                  <span>{errors.fullName.message}</span>
                </p>
              )}
            </div>

            {/* Email Field */}
            <div>
              <label
                htmlFor="register-email"
                className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
              >
                Email Address <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Mail className="h-4 w-4" />
                </div>
                <input
                  id="register-email"
                  type="email"
                  autoComplete="email"
                  placeholder="name@example.com"
                  disabled={isSubmitting}
                  className={`w-full rounded-xl border bg-slate-50/50 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-all duration-200 outline-none focus:bg-white ${
                    errors.email
                      ? "border-red-400 ring-2 ring-red-100"
                      : "border-slate-200 hover:border-slate-300 focus:border-emerald-500 focus:ring-3 focus:ring-emerald-500/15"
                  }`}
                  {...register("email")}
                />
              </div>
              {errors.email && (
                <p className="text-xs text-red-600 font-medium mt-1 flex items-center gap-1">
                  <span>{errors.email.message}</span>
                </p>
              )}
            </div>

            {/* Phone (Optional) */}
            <div>
              <label
                htmlFor="register-phone"
                className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
              >
                Mobile Phone <span className="text-slate-400 font-normal text-[11px]">(Optional — for delivery SMS)</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Phone className="h-4 w-4" />
                </div>
                <input
                  id="register-phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="9876543210"
                  disabled={isSubmitting}
                  className={`w-full rounded-xl border bg-slate-50/50 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-all duration-200 outline-none focus:bg-white ${
                    errors.phone
                      ? "border-red-400 ring-2 ring-red-100"
                      : "border-slate-200 hover:border-slate-300 focus:border-emerald-500 focus:ring-3 focus:ring-emerald-500/15"
                  }`}
                  {...register("phone")}
                />
              </div>
              {errors.phone && (
                <p className="text-xs text-red-600 font-medium mt-1 flex items-center gap-1">
                  <span>{errors.phone.message}</span>
                </p>
              )}
            </div>

            {/* Password Field */}
            <div>
              <label
                htmlFor="register-password"
                className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
              >
                Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  id="register-password"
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

              {/* Real-time Password Strength Meter */}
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
                  {/* Progress segment bars */}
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

            {/* Confirm Password Field */}
            <div>
              <label
                htmlFor="register-confirm-password"
                className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
              >
                Confirm Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  id="register-confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Re-enter password"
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

            {/* Terms & Privacy Acceptance Checkbox */}
            <div className="pt-1">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500/20 transition"
                  {...register("termsAccepted")}
                />
                <span className="text-xs text-slate-600 leading-relaxed">
                  I agree to the{" "}
                  <Link
                    to="/terms"
                    target="_blank"
                    className="font-semibold text-emerald-600 hover:text-emerald-700 hover:underline"
                  >
                    Terms of Service
                  </Link>{" "}
                  and{" "}
                  <Link
                    to="/privacy-policy"
                    target="_blank"
                    className="font-semibold text-emerald-600 hover:text-emerald-700 hover:underline"
                  >
                    Privacy Policy
                  </Link>
                </span>
              </label>
              {errors.termsAccepted && (
                <p className="text-xs text-red-600 font-medium mt-1">
                  {errors.termsAccepted.message}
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
                  <span>Creating Account...</span>
                </>
              ) : (
                <>
                  <span>Create Account</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-3 font-semibold text-slate-400 tracking-wider">
                or continue with
              </span>
            </div>
          </div>

          {/* Google OAuth Button */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isGoogleLoading || isSubmitting}
            className="w-full h-11 inline-flex items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 hover:border-slate-300 hover:text-slate-900 active:scale-[0.99] transition-all duration-200 disabled:opacity-60 disabled:pointer-events-none cursor-pointer"
          >
            {isGoogleLoading ? (
              <Loader2 className="h-4 w-4 animate-spin text-slate-500" />
            ) : (
              <svg className="h-4 w-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
            )}
            <span>Sign up with Google</span>
          </button>

          {/* Trust badges list */}
          <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-2 gap-2 text-[11px] text-slate-500 font-medium">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              <span>Fast 1-Click Checkout</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              <span>Track Orders Live</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              <span>Exclusive Member Deals</span>
            </div>
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              <span>Secure SSL Privacy</span>
            </div>
          </div>

          {/* Already Have an Account Link */}
          <div className="mt-6 pt-6 border-t border-slate-100 text-center text-sm text-slate-600">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-bold text-emerald-600 hover:text-emerald-700 hover:underline transition-colors ml-0.5"
            >
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
