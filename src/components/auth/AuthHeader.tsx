import React from "react";
import type { AuthStep } from "@/types/user";

export interface AuthHeaderProps {
  title?: string;
  subtitle?: string;
  currentStep?: AuthStep;
  flow?: "auto" | "google" | "phone";
}

export function AuthHeader({
  title,
  subtitle,
  currentStep = "choosing",
  flow = "auto",
}: AuthHeaderProps) {
  // Determine flow type
  const isGoogleFlow =
    flow === "google" ||
    currentStep === "linking_phone" ||
    currentStep === "linking_otp";

  // Define steps
  const phoneSteps: { label: string; key: AuthStep[] }[] = [
    { label: "Mobile", key: ["choosing", "entering_phone", "sending_otp"] },
    { label: "Verify OTP", key: ["verifying_otp"] },
    { label: "Profile", key: ["completing_profile", "authenticated"] },
  ];

  const googleSteps: { label: string; key: AuthStep[] }[] = [
    { label: "Google", key: ["choosing"] },
    { label: "Mobile", key: ["linking_phone"] },
    { label: "Verify", key: ["linking_otp", "authenticated"] },
  ];

  const activeStepList = isGoogleFlow ? googleSteps : phoneSteps;

  const getStepStatus = (index: number) => {
    const activeIndex = activeStepList.findIndex((s) => s.key.includes(currentStep));
    const currentIndex = activeIndex === -1 ? 0 : activeIndex;

    if (index < currentIndex || currentStep === "authenticated") return "completed";
    if (index === currentIndex) return "active";
    return "upcoming";
  };

  return (
    <div className="flex flex-col items-center text-center">
      {/* Step Indicator Dots */}
      <div className="mb-2.5 sm:mb-4 flex items-center gap-1.5 sm:gap-2">
        {activeStepList.map((st, idx) => {
          const status = getStepStatus(idx);
          return (
            <div key={st.label} className="flex items-center gap-1.5 sm:gap-2">
              <div
                className={`flex items-center gap-1 sm:gap-1.5 transition-all ${
                  status === "active"
                    ? "text-[var(--color-primary-dark)] font-bold"
                    : status === "completed"
                    ? "text-[var(--color-primary)] font-medium"
                    : "text-slate-400 font-normal"
                }`}
              >
                <div
                  className={`h-2 sm:h-2.5 rounded-full transition-all ${
                    status === "active"
                      ? "w-5 sm:w-6 bg-[var(--color-primary)] shadow-sm shadow-[var(--color-primary)]/30"
                      : status === "completed"
                      ? "w-2 sm:w-2.5 bg-[var(--color-primary)]/70"
                      : "w-2 sm:w-2.5 bg-slate-200"
                  }`}
                />
                <span className="text-[11px] hidden sm:inline">{st.label}</span>
              </div>
              {idx < activeStepList.length - 1 && (
                <div className="h-0.5 w-2 sm:w-3 bg-slate-200 rounded-full" />
              )}
            </div>
          );
        })}
      </div>

      {/* Title & Subtitle */}
      <h1 className="font-heading text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-[var(--color-text-primary)] leading-tight">
        {title}
      </h1>
      {subtitle && (
        <p className="mt-1 sm:mt-2 max-w-sm text-xs sm:text-sm font-medium text-[var(--color-text-secondary)]">
          {subtitle}
        </p>
      )}
    </div>
  );
}

export default AuthHeader;
