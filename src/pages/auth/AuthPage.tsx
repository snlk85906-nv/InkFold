import React, { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { SEOHead } from "@/components/common/SEOHead";
import { useAuth } from "@/hooks/useAuth";
import { sanitizeInternalRedirectPath } from "@/utils/security";
import type { AuthStep } from "@/types/user";

// Screen Components
import { AuthChoiceScreen } from "./AuthChoiceScreen";
import { PhoneInputScreen } from "./PhoneInputScreen";
import { OtpVerificationScreen } from "./OtpVerificationScreen";
import { ProfileCompletionScreen } from "./ProfileCompletionScreen";
import { PhoneLinkingScreen } from "./PhoneLinkingScreen";
import { PhoneLinkingOtpScreen } from "./PhoneLinkingOtpScreen";
import { AuthSuccessScreen } from "./AuthSuccessScreen";
import { AuthErrorScreen } from "./AuthErrorScreen";

interface AuthPageProps {
  initialStep?: AuthStep;
}

export function AuthPage({ initialStep }: AuthPageProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    step,
    setStep,
    user,
    profile,
    isLoading,
    isAuthInitializing,
    error,
    clearError,
    isAuthenticated,
    redirectUrl,
    setRedirectUrl,
    startPhoneAuth,
    verifyOtp,
    startGoogleAuth,
    linkPhone,
    verifyLinkedPhone,
    completeProfile,
    resendOtp,
  } = useAuth();

  // Read target return destination from URL query or router state (validated internal path)
  const rawDestination =
    (location.state as { from?: { pathname?: string } })?.from?.pathname ||
    new URLSearchParams(location.search).get("redirect") ||
    redirectUrl ||
    "/";
  const targetDestination = sanitizeInternalRedirectPath(rawDestination, "/");

  // Sync redirectUrl into context on mount
  useEffect(() => {
    if (targetDestination && targetDestination !== "/") {
      setRedirectUrl(targetDestination);
    }
  }, [targetDestination, setRedirectUrl]);

  // Set initial step if specified by route (e.g. /link-phone) once auth initialization finishes
  useEffect(() => {
    if (isAuthInitializing) return;
    if (initialStep) {
      setStep(initialStep);
    } else if (location.pathname === "/link-phone") {
      setStep("linking_phone");
    } else if (location.pathname === "/verify-otp") {
      setStep("verifying_otp");
    } else if (location.pathname === "/complete-profile") {
      setStep("completing_profile");
    } else if (step === "idle") {
      setStep("choosing");
    }
  }, [initialStep, step, setStep, isAuthInitializing, location.pathname]);

  // If already authenticated with verified phone, redirect to target immediately
  useEffect(() => {
    if (!isAuthInitializing && isAuthenticated && step === "authenticated") {
      const destination = sanitizeInternalRedirectPath(
        sessionStorage.getItem("cervicalpro_auth_redirect_url") || redirectUrl || "/",
        "/"
      );
      sessionStorage.removeItem("cervicalpro_auth_redirect_url");
      navigate(destination, { replace: true });
    }
  }, [isAuthenticated, step, redirectUrl, navigate, isAuthInitializing]);

  const authFlow: "LOGIN" | "SIGNUP" =
    location.pathname === "/register" ? "SIGNUP" : "LOGIN";

  // Action Handlers
  const handleContinuePhone = async (phoneDigits: string) => {
    clearError();
    await startPhoneAuth(phoneDigits, authFlow);
  };

  const handleContinueGoogle = async () => {
    clearError();
    await startGoogleAuth({ redirectUrl: targetDestination });
  };

  const handleVerifyOtp = async (code: string) => {
    clearError();
    await verifyOtp(code, authFlow);
  };

  const handleSendLinkingOtp = async (phoneDigits: string) => {
    clearError();
    await linkPhone(phoneDigits);
  };

  const handleVerifyLinkedOtp = async (code: string) => {
    clearError();
    await verifyLinkedPhone(code);
  };

  const handleCompleteProfile = async (name: string, email?: string) => {
    clearError();
    await completeProfile(name, email);
  };

  const handleResend = async () => {
    clearError();
    await resendOtp();
  };

  const handleSuccessContinue = () => {
    const destination = sanitizeInternalRedirectPath(
      sessionStorage.getItem("cervicalpro_auth_redirect_url") || redirectUrl || "/",
      "/"
    );
    sessionStorage.removeItem("cervicalpro_auth_redirect_url");
    navigate(destination, { replace: true });
  };

  // Determine current active step
  const currentStep =
    initialStep ||
    (location.pathname === "/link-phone" ? "linking_phone" : null) ||
    (location.pathname === "/verify-otp" ? "verifying_otp" : null) ||
    (location.pathname === "/complete-profile" ? "completing_profile" : null) ||
    (step !== "idle" ? step : "choosing");

  if (isAuthInitializing) {
    return (
      <div className="min-h-[85vh] bg-graph-paper bg-[var(--color-bg-secondary)] flex items-center justify-center px-3 sm:px-6 lg:px-8 py-4 sm:py-12">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-[var(--color-primary)]/20 border-t-[var(--color-primary)]" />
          <span className="text-xs font-semibold text-slate-500">Verifying session...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[85vh] bg-graph-paper bg-[var(--color-bg-secondary)] flex items-center justify-center px-3 sm:px-6 lg:px-8 py-4 sm:py-12">
      <SEOHead
        title={
          currentStep === "linking_phone" || currentStep === "linking_otp"
            ? "Verify Mobile Number"
            : currentStep === "completing_profile"
            ? "Complete Profile"
            : currentStep === "verifying_otp"
            ? "Verify OTP"
            : "Sign In or Register"
        }
        description="Fast & secure mobile OTP authentication for your account and stationery orders."
        canonicalPath="/login"
        noIndex={true}
      />

      <div className="w-full">
        {/* Step Router */}
        {currentStep === "choosing" || currentStep === "idle" ? (
          <AuthChoiceScreen
            onContinuePhone={handleContinuePhone}
            onContinueGoogle={handleContinueGoogle}
            isLoading={isLoading}
          />
        ) : currentStep === "entering_phone" ? (
          <PhoneInputScreen
            onBack={() => setStep("choosing")}
            onSubmitPhone={handleContinuePhone}
            isLoading={isLoading}
          />
        ) : currentStep === "sending_otp" || currentStep === "verifying_otp" ? (
          <OtpVerificationScreen
            onVerifyOtp={handleVerifyOtp}
            onChangeNumber={() => setStep("choosing")}
            onResendOtp={handleResend}
            isLoading={isLoading}
          />
        ) : currentStep === "completing_profile" ? (
          <ProfileCompletionScreen
            onComplete={handleCompleteProfile}
            isLoading={isLoading}
          />
        ) : currentStep === "linking_phone" ? (
          <PhoneLinkingScreen
            onSendLinkingOtp={handleSendLinkingOtp}
            isLoading={isLoading}
          />
        ) : currentStep === "linking_otp" ? (
          <PhoneLinkingOtpScreen
            onVerifyLinkedOtp={handleVerifyLinkedOtp}
            onChangeNumber={() => setStep("linking_phone")}
            onResendOtp={handleResend}
            isLoading={isLoading}
          />
        ) : currentStep === "authenticated" ? (
          <AuthSuccessScreen onContinue={handleSuccessContinue} />
        ) : currentStep === "error" ? (
          <AuthErrorScreen
            errorMessage={error}
            onRetry={() => setStep("choosing")}
            onReset={() => {
              clearError();
              setStep("choosing");
            }}
          />
        ) : (
          <AuthChoiceScreen
            onContinuePhone={handleContinuePhone}
            onContinueGoogle={handleContinueGoogle}
            isLoading={isLoading}
          />
        )}
      </div>
    </div>
  );
}

export default AuthPage;
