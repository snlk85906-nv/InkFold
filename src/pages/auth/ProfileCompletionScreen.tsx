import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { User, Mail, ArrowRight, Loader2 } from "lucide-react";
import { AuthHeader, AuthFooter } from "@/components/auth";
import { useAuth } from "@/hooks/useAuth";

const profileCompletionSchema = z.object({
  fullName: z
    .string()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name is too long"),
  email: z
    .string()
    .email("Please enter a valid email address")
    .optional()
    .or(z.literal("")),
});

type ProfileCompletionValues = z.infer<typeof profileCompletionSchema>;

interface ProfileCompletionScreenProps {
  onComplete: (name: string, email?: string) => Promise<void>;
  isLoading?: boolean;
}

export function ProfileCompletionScreen({
  onComplete,
  isLoading = false,
}: ProfileCompletionScreenProps) {
  const { profile, error } = useAuth();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProfileCompletionValues>({
    resolver: zodResolver(profileCompletionSchema),
    defaultValues: {
      fullName: profile?.full_name || "",
      email: profile?.email || "",
    },
  });

  const onSubmit = async (data: ProfileCompletionValues) => {
    await onComplete(data.fullName.trim(), data.email ? data.email.trim() : undefined);
  };

  const handleSkip = async () => {
    await onComplete("Customer", undefined);
  };

  return (
    <div className="w-full max-w-md md:max-w-3xl lg:max-w-4xl mx-auto rounded-2xl sm:rounded-3xl bg-white shadow-xl border border-slate-100/80 overflow-hidden animate-in fade-in duration-200">
      <div className="grid grid-cols-1 md:grid-cols-12 min-h-[460px]">
        {/* Left Info Pane */}
        <div className="md:col-span-5 bg-gradient-to-br from-[var(--color-paper,#FAF9F5)] to-slate-50/80 p-6 sm:p-8 md:p-10 flex flex-col justify-between border-b md:border-b-0 md:border-r border-[var(--color-border,#E8E6DD)]">
          <div>
            {/* Step Indicator */}
            <div className="mb-4 sm:mb-6 flex items-center gap-1.5 sm:gap-2">
              <div className="flex items-center gap-1.5 text-[var(--color-primary,#4F46E5)] font-medium">
                <div className="h-2.5 w-2.5 rounded-full bg-[var(--color-primary,#4F46E5)]/70" />
                <span className="text-xs">Mobile</span>
              </div>
              <div className="h-0.5 w-3 bg-slate-200 rounded-full" />
              <div className="flex items-center gap-1.5 text-[var(--color-primary,#4F46E5)] font-medium">
                <div className="h-2.5 w-2.5 rounded-full bg-[var(--color-primary,#4F46E5)]/70" />
                <span className="text-xs">Verify OTP</span>
              </div>
              <div className="h-0.5 w-3 bg-slate-200 rounded-full" />
              <div className="flex items-center gap-1.5 text-[var(--color-primary-dark,#3730A3)] font-bold">
                <div className="h-2.5 w-6 rounded-full bg-[var(--color-primary,#4F46E5)] shadow-xs" />
                <span className="text-xs">Profile</span>
              </div>
            </div>

            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--color-text,#1B1B33)] leading-tight">
              Almost there! 🎉
            </h1>
            <p className="mt-2 text-xs sm:text-sm font-medium text-[var(--color-text-secondary,#5C5C75)] leading-relaxed">
              Tell us your name so we can personalize your desk stationery experience and invoices.
            </p>
          </div>

          <div className="pt-6 mt-6 border-t border-[var(--color-border,#E8E6DD)] text-xs text-[var(--color-text-secondary,#5C5C75)]">
            🔒 Your data is private and encrypted.
          </div>
        </div>

        {/* Right Form Pane */}
        <div className="md:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-center">
          <div className="w-full max-w-sm mx-auto space-y-4">
            <div>
              <h2 className="font-heading text-lg sm:text-xl font-bold text-[var(--color-text,#1B1B33)]">
                Complete Your Profile
              </h2>
              <p className="text-xs text-[var(--color-text-secondary,#5C5C75)] mt-0.5">
                What should we call you?
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Full Name */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                    <User className="h-5 w-5" />
                  </div>
                  <input
                    type="text"
                    autoFocus
                    {...register("fullName")}
                    placeholder="e.g. Priya Sharma"
                    disabled={isLoading || isSubmitting}
                    className={`h-11 sm:h-12 w-full rounded-xl border bg-white pl-11 pr-4 text-sm font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 disabled:bg-slate-50 ${
                      errors.fullName
                        ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                        : "border-slate-200 focus:border-[var(--color-primary)] focus:ring-[var(--color-primary)]/20"
                    }`}
                  />
                </div>
                {errors.fullName && (
                  <p className="text-xs font-medium text-red-600">
                    {errors.fullName.message}
                  </p>
                )}
              </div>

              {/* Email Address */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Email Address
                  </label>
                  <span className="text-[11px] font-medium text-slate-400">(Optional)</span>
                </div>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                    <Mail className="h-5 w-5" />
                  </div>
                  <input
                    type="email"
                    {...register("email")}
                    placeholder="e.g. priya@example.com"
                    disabled={isLoading || isSubmitting}
                    className={`h-11 sm:h-12 w-full rounded-xl border bg-white pl-11 pr-4 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 disabled:bg-slate-50 ${
                      errors.email
                        ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                        : "border-slate-200 focus:border-[var(--color-primary)] focus:ring-[var(--color-primary)]/20"
                    }`}
                  />
                </div>
                {errors.email ? (
                  <p className="text-xs font-medium text-red-600">{errors.email.message}</p>
                ) : (
                  <p className="text-[11px] text-slate-500">
                    Used to send tax invoices and order delivery tracking receipts.
                  </p>
                )}
              </div>

              {error && (
                <p className="text-center text-xs font-medium text-red-600 animate-in fade-in">
                  {error}
                </p>
              )}

              {/* Complete Signup Button */}
              <button
                type="submit"
                disabled={isLoading || isSubmitting}
                className="flex h-11 sm:h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-primary,#4F46E5)] px-4 text-xs sm:text-sm font-bold text-white shadow-md transition-all hover:bg-[var(--color-primary-hover,#4338CA)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/50 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none cursor-pointer"
              >
                {isSubmitting || isLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin text-white" />
                ) : (
                  <>
                    <span>Complete Signup</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              {/* Skip option */}
              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={handleSkip}
                  disabled={isLoading || isSubmitting}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                >
                  Skip for now →
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProfileCompletionScreen;
