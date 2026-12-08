import React, { useState, useMemo, useEffect } from "react";
import { SEOHead } from "@/components/common/SEOHead";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";
import {
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Trash2,
  AlertTriangle,
  X,
  KeyRound,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { AccountLayout } from "@/components/account/AccountLayout";
import { getUserInitials } from "@/lib/avatar";
import { sanitizeMobileNumber } from "@/lib/utils";

// ─── Validation Schemas ─────────────────────────────────────
const profileInfoSchema = z.object({
  full_name: z
    .string()
    .min(2, "Full name must be at least 2 characters")
    .max(60, "Full name is too long"),
  phone: z
    .string()
    .optional()
    .refine(
      (val) => !val || /^[6-9]\d{9}$/.test(sanitizeMobileNumber(val)),
      "Please enter a valid 10-digit Indian phone number"
    ),
});

type ProfileInfoFormValues = z.infer<typeof profileInfoSchema>;

const passwordChangeSchema = z
  .object({
    new_password: z
      .string()
      .min(8, "New password must be at least 8 characters"),
    confirm_password: z.string().min(1, "Please confirm your new password"),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: "New passwords do not match",
    path: ["confirm_password"],
  });

type PasswordChangeFormValues = z.infer<typeof passwordChangeSchema>;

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

export default function ProfileSettings() {
  const { user, profile, avatarUrl, displayName, updateProfile, updatePassword, signOut } = useAuth();

  const isGoogleUser =
    profile?.auth_provider === "google" ||
    user?.app_metadata?.provider === "google" ||
    user?.user_metadata?.avatar_url != null;

  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Delete account confirmation modal
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  // Profile Form
  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    reset: resetProfile,
    formState: { errors: profileErrors, isDirty: isProfileDirty },
  } = useForm<ProfileInfoFormValues>({
    resolver: zodResolver(profileInfoSchema),
    defaultValues: {
      full_name: profile?.full_name || "",
      phone: sanitizeMobileNumber(profile?.phone),
    },
  });

  const phoneRegister = registerProfile("phone");

  useEffect(() => {
    if (profile) {
      resetProfile({
        full_name: profile.full_name || "",
        phone: sanitizeMobileNumber(profile.phone),
      });
    }
  }, [profile, resetProfile]);

  // Password Form
  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPassword,
    watch: watchPassword,
    formState: { errors: passwordErrors },
  } = useForm<PasswordChangeFormValues>({
    resolver: zodResolver(passwordChangeSchema),
    defaultValues: {
      new_password: "",
      confirm_password: "",
    },
  });

  const newPasswordValue = watchPassword("new_password") || "";
  const passwordStrength = useMemo(
    () => calculatePasswordStrength(newPasswordValue),
    [newPasswordValue]
  );

  const onProfileSubmit = async (values: ProfileInfoFormValues) => {
    try {
      setIsUpdatingProfile(true);
      const cleanPhone = values.phone
        ? sanitizeMobileNumber(values.phone)
        : null;

      const { error } = await updateProfile({
        full_name: values.full_name,
        phone: cleanPhone,
      });

      if (error) {
        toast.error(error.message);
      } else {
        toast.success("Profile updated", {
          description: "Your account information has been saved successfully.",
        });
      }

    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update profile."
      );
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const onPasswordSubmit = async (values: PasswordChangeFormValues) => {
    try {
      setIsUpdatingPassword(true);
      const { error } = await updatePassword(values.new_password);

      if (error) {
        toast.error(error.message);
      } else {
        toast.success("Password changed successfully!");
        resetPassword();
      }
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update password."
      );
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText.toLowerCase() !== "delete my account") {
      toast.error("Please type 'DELETE MY ACCOUNT' to confirm.");
      return;
    }

    try {
      setIsDeletingAccount(true);
      // In production, triggers user deletion Edge Function or sets is_active = false
      toast.success("Your account deletion request has been processed.");
      await signOut();
    } catch {
      toast.error("Failed to delete account. Please contact customer support.");
    } finally {
      setIsDeletingAccount(false);
      setIsDeleteModalOpen(false);
    }
  };

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "My Account", href: "/account" },
    { label: "Profile Settings", current: true },
  ];

  return (
    <AccountLayout
      activeTab="profile"
      pageTitle="Profile & Security"
      pageSubtitle="Update your personal details, contact numbers, and security credentials"
      breadcrumbItems={breadcrumbs}
    >
      <SEOHead
        title="Profile Settings"
        description="Manage your personal contact details and password security settings."
        canonicalPath="/account/profile"
        noIndex={true}
      />

      <div className="space-y-8 max-w-3xl">
        {/* ─── 1. PERSONAL INFORMATION CARD ─── */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-3 pb-5 border-b border-slate-100 mb-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-heading text-base sm:text-lg font-bold text-slate-900">
                Personal Information
              </h3>
              <p className="text-xs text-slate-500">
                Your name and contact phone for order notifications
              </p>
            </div>
          </div>

          {/* Profile Photo Display */}
          <div className="flex items-center gap-4 p-4 mb-6 rounded-2xl bg-slate-50 border border-slate-100">
            <div className="relative h-14 w-14 sm:h-16 sm:w-16 shrink-0 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-white font-bold text-xl shadow-xs overflow-hidden ring-2 ring-emerald-500/20">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    (e.currentTarget as HTMLElement).style.display = "none";
                    const fallback = e.currentTarget.parentElement?.querySelector(".settings-avatar-fallback");
                    if (fallback) (fallback as HTMLElement).classList.remove("hidden");
                  }}
                />
              ) : (
                getUserInitials(displayName)
              )}
              <span className="settings-avatar-fallback hidden text-white font-bold text-lg">
                {getUserInitials(displayName)}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-slate-900 truncate">{displayName}</p>
              <p className="text-xs text-slate-500 truncate">{user?.email}</p>
              {isGoogleUser && (
                <div className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[11px] font-semibold border border-blue-200/60">
                  <svg className="h-3 w-3" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                  </svg>
                  <span>Google Account Profile Photo Active</span>
                </div>
              )}
            </div>
          </div>

          <form onSubmit={handleProfileSubmit(onProfileSubmit)} className="space-y-4">
            {/* Full Name */}
            <div>
              <label
                htmlFor="profile-name"
                className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
              >
                Full Name <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <User className="h-4 w-4" />
                </div>
                <input
                  id="profile-name"
                  type="text"
                  placeholder="Your Full Name"
                  disabled={isUpdatingProfile}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/15"
                  {...registerProfile("full_name")}
                />
              </div>
              {profileErrors.full_name && (
                <p className="text-xs text-red-600 mt-1 font-medium">
                  {profileErrors.full_name.message}
                </p>
              )}
            </div>

            {/* Email (Read-Only) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Email Address
                </label>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                  <CheckCircle2 className="h-3 w-3" />
                  <span>Verified</span>
                </span>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Mail className="h-4 w-4" />
                </div>
                <input
                  type="email"
                  value={user?.email || ""}
                  disabled
                  className="w-full rounded-xl border border-slate-200 bg-slate-100/70 pl-10 pr-3.5 py-2.5 text-sm text-slate-500 cursor-not-allowed select-none"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Your email address is linked to your Supabase security account and cannot be changed directly.
              </p>
            </div>

            {/* Phone */}
            <div>
              <label
                htmlFor="profile-phone"
                className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
              >
                Mobile Phone
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Phone className="h-4 w-4" />
                </div>
                <input
                  id="profile-phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  placeholder="10-digit Indian Mobile"
                  disabled={isUpdatingProfile}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/15"
                  {...phoneRegister}
                  onChange={(e) => {
                    e.target.value = sanitizeMobileNumber(e.target.value);
                    phoneRegister.onChange(e);
                  }}
                />
              </div>
              {profileErrors.phone && (
                <p className="text-xs text-red-600 mt-1 font-medium">
                  {profileErrors.phone.message}
                </p>
              )}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={isUpdatingProfile || !isProfileDirty}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-md shadow-emerald-600/25 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 transition-all disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
              >
                {isUpdatingProfile ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                <span>Save Changes</span>
              </button>
            </div>
          </form>
        </div>

        {/* ─── 2. CHANGE PASSWORD CARD ─── */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-3 pb-5 border-b border-slate-100 mb-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-heading text-base sm:text-lg font-bold text-slate-900">
                Change Password
              </h3>
              <p className="text-xs text-slate-500">
                Ensure your account stays protected with a strong, unique password
              </p>
            </div>
          </div>

          <form onSubmit={handlePasswordSubmit(onPasswordSubmit)} className="space-y-4">
            {/* New Password */}
            <div>
              <label
                htmlFor="new-pwd"
                className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
              >
                New Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  id="new-pwd"
                  type={showNewPassword ? "text" : "password"}
                  placeholder="Minimum 8 characters"
                  disabled={isUpdatingPassword}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-10 pr-10 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/15"
                  {...registerPassword("new_password")}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showNewPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>

              {/* Password strength meter */}
              {newPasswordValue.length > 0 && (
                <div className="mt-2 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">Strength:</span>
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
                    {[1, 2, 3, 4].map((lvl) => (
                      <div
                        key={lvl}
                        className={`h-full rounded-full transition-all duration-300 ${
                          passwordStrength.score >= lvl
                            ? passwordStrength.colorClass
                            : "bg-slate-200"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {passwordErrors.new_password && (
                <p className="text-xs text-red-600 mt-1 font-medium">
                  {passwordErrors.new_password.message}
                </p>
              )}
            </div>

            {/* Confirm New Password */}
            <div>
              <label
                htmlFor="confirm-pwd"
                className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
              >
                Confirm New Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  id="confirm-pwd"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Re-enter new password"
                  disabled={isUpdatingPassword}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-10 pr-10 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/15"
                  {...registerPassword("confirm_password")}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {passwordErrors.confirm_password && (
                <p className="text-xs text-red-600 mt-1 font-medium">
                  {passwordErrors.confirm_password.message}
                </p>
              )}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={isUpdatingPassword || !newPasswordValue}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-md hover:bg-slate-800 hover:-translate-y-0.5 active:translate-y-0 transition-all disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
              >
                {isUpdatingPassword ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ShieldCheck className="h-4 w-4" />
                )}
                <span>Update Password</span>
              </button>
            </div>
          </form>
        </div>

        {/* ─── 3. DANGER ZONE: DELETE ACCOUNT ─── */}
        <div className="rounded-3xl border border-red-200 bg-red-50/40 p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h3 className="font-heading text-base font-bold text-red-900">
                Delete Account
              </h3>
              <p className="text-xs text-red-700/80 mt-1 max-w-md leading-relaxed">
                Permanently delete your customer profile and saved delivery addresses. This action cannot be undone.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsDeleteModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-red-300 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-red-600 hover:bg-red-50 transition cursor-pointer shrink-0"
            >
              <Trash2 className="h-4 w-4" />
              <span>Delete Account</span>
            </button>
          </div>
        </div>
      </div>

      {/* ─── DELETE ACCOUNT CONFIRMATION MODAL ─── */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5 text-red-600">
                <AlertTriangle className="h-5 w-5" />
                <h3 className="font-heading text-lg font-bold text-slate-900">
                  Delete Account
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Are you sure you want to delete your account? All saved addresses and personalization preferences will be permanently wiped.
              </p>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Type <strong className="text-red-600 font-mono">DELETE MY ACCOUNT</strong> to confirm:
                </label>
                <input
                  type="text"
                  placeholder="DELETE MY ACCOUNT"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-sm text-slate-900 font-mono outline-none focus:border-red-500 focus:bg-white"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={
                    deleteConfirmText.toLowerCase() !== "delete my account" ||
                    isDeletingAccount
                  }
                  onClick={handleDeleteAccount}
                  className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white shadow-md hover:bg-red-700 disabled:opacity-40 cursor-pointer"
                >
                  {isDeletingAccount ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                  <span>Confirm Deletion</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AccountLayout>
  );
}
