import React from "react";
import { Link } from "react-router-dom";
import { Shield } from "lucide-react";
import type { AuthStep } from "@/types/user";

export interface AuthHeaderProps {
  title: string;
  subtitle?: string;
  currentStep?: AuthStep;
  flow?: "phone" | "google" | "auto";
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
      {/* Brand Logo */}
      <Link to="/" className="group mb-4 inline-flex items-center gap-2">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-600/20 transition-transform group-hover:scale-105">
          <Shield className="h-6 w-6 fill-white/20" />
        </div>
        <span className="text-2xl font-black tracking-tight text-slate-900">
          Cervical<span className="text-emerald-600">Pro</span>
        </span>
      </Link>

      {/* Step Indicator Dots */}
      <div className="mb-4 flex items-center gap-2">
        {activeStepList.map((st, idx) => {
          const status = getStepStatus(idx);
          return (
            <div key={st.label} className="flex items-center gap-2">
              <div
                className={`flex items-center gap-1.5 transition-all ${
                  status === "active"
                    ? "text-emerald-700 font-bold"
                    : status === "completed"
                    ? "text-emerald-600 font-medium"
                    : "text-slate-400 font-normal"
                }`}
              >
                <div
                  className={`h-2.5 rounded-full transition-all ${
                    status === "active"
                      ? "w-6 bg-emerald-600 shadow-sm shadow-emerald-500/30"
                      : status === "completed"
                      ? "w-2.5 bg-emerald-500"
                      : "w-2.5 bg-slate-200"
                  }`}
                />
                <span className="text-[11px] hidden sm:inline">{st.label}</span>
              </div>
              {idx < activeStepList.length - 1 && (
                <div className="h-0.5 w-3 bg-slate-200 rounded-full" />
              )}
            </div>
          );
        })}
      </div>

      {/* Title & Subtitle */}
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
        {title}
      </h1>
      {subtitle && (
        <p className="mt-2 max-w-sm text-sm font-medium text-slate-600">
          {subtitle}
        </p>
      )}
    </div>
  );
}

export default AuthHeader;
