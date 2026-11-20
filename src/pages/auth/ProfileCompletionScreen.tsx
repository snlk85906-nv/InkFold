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
    <div className="w-full max-w-md mx-auto rounded-2xl sm:rounded-3xl bg-white p-4 sm:p-8 shadow-xl border border-slate-100/80 animate-in fade-in duration-200">
      <AuthHeader
        title="Almost there! 🎉"
        subtitle="What should we call you?"
        currentStep="completing_profile"
        flow="phone"
      />

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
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
              className={`h-12 w-full rounded-xl border bg-white pl-11 pr-4 text-base font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 disabled:bg-slate-50 ${
                errors.fullName
                  ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                  : "border-slate-200 focus:border-emerald-500 focus:ring-emerald-100"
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
              className={`h-12 w-full rounded-xl border bg-white pl-11 pr-4 text-base font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 disabled:bg-slate-50 ${
                errors.email
                  ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                  : "border-slate-200 focus:border-emerald-500 focus:ring-emerald-100"
              }`}
            />
          </div>
          {errors.email ? (
            <p className="text-xs font-medium text-red-600">{errors.email.message}</p>
          ) : (
            <p className="text-[11px] text-slate-500">
              Used to send official tax invoices and order delivery tracking receipts.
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
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition-all hover:bg-emerald-700 hover:shadow-emerald-600/35 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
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
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
          >
            Skip for now →
          </button>
        </div>
      </form>

      <AuthFooter />
    </div>
  );
}

export default ProfileCompletionScreen;
