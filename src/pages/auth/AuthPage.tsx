import React, { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { useAuth } from "@/hooks/useAuth";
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

  // Read target return destination from URL query or router state
  const targetDestination =
    (location.state as { from?: { pathname?: string } })?.from?.pathname ||
    new URLSearchParams(location.search).get("redirect") ||
    redirectUrl ||
    "/";

  // Sync redirectUrl into context on mount
  useEffect(() => {
    if (targetDestination && targetDestination !== "/login" && targetDestination !== "/register") {
      setRedirectUrl(targetDestination);
    }
  }, [targetDestination, setRedirectUrl]);

  // Set initial step if specified by route (e.g. /link-phone)
  useEffect(() => {
    if (initialStep) {
      setStep(initialStep);
    } else if (step === "idle") {
      setStep("choosing");
    }
  }, [initialStep, step, setStep]);

  // If already authenticated with verified phone, redirect to target
  useEffect(() => {
    if (isAuthenticated && step === "authenticated") {
      const destination =
        sessionStorage.getItem("cervicalpro_auth_redirect_url") ||
        redirectUrl ||
        "/";
      const timer = setTimeout(() => {
        sessionStorage.removeItem("cervicalpro_auth_redirect_url");
        navigate(destination, { replace: true });
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [isAuthenticated, step, redirectUrl, navigate]);

  // Action Handlers
  const handleContinuePhone = async (phoneDigits: string) => {
    clearError();
    await startPhoneAuth(phoneDigits);
  };

  const handleContinueGoogle = async () => {
    clearError();
    await startGoogleAuth({ redirectUrl: targetDestination });
  };

  const handleVerifyOtp = async (code: string) => {
    clearError();
    await verifyOtp(code);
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
    const destination =
      sessionStorage.getItem("cervicalpro_auth_redirect_url") ||
      redirectUrl ||
      "/";
    sessionStorage.removeItem("cervicalpro_auth_redirect_url");
    navigate(destination, { replace: true });
  };

  // Determine current active step
  const currentStep = initialStep || step;

  return (
    <div className="min-h-[85vh] bg-gradient-to-b from-slate-50 via-slate-50/50 to-white flex items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
      <Helmet>
        <title>
          {currentStep === "linking_phone" || currentStep === "linking_otp"
            ? "Verify Mobile Number | CervicalPro"
            : currentStep === "completing_profile"
            ? "Complete Profile | CervicalPro"
            : currentStep === "verifying_otp"
            ? "Verify OTP | CervicalPro"
            : "Sign In or Register | CervicalPro"}
        </title>
        <meta
          name="description"
          content="Fast & secure mobile OTP authentication for your CervicalPro account and orders."
        />
      </Helmet>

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
