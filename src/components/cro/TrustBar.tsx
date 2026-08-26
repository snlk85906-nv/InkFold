import React from "react";
import { Truck, ShieldCheck, RotateCcw, Headphones } from "lucide-react";
import { cn } from "@/lib/utils";

interface TrustPillar {
  icon: React.ElementType;
  title: string;
  subtitle: string;
}

const TRUST_PILLARS: TrustPillar[] = [
  {
    icon: Truck,
    title: "Free Express Shipping",
    subtitle: "On all orders across India above ₹999",
  },
  {
    icon: ShieldCheck,
    title: "Clinical Certification",
    subtitle: "Doctor certified & 100% genuine medical tech",
  },
  {
    icon: RotateCcw,
    title: "30-Day Risk-Free Trial",
    subtitle: "100% money-back satisfaction guarantee",
  },
  {
    icon: Headphones,
    title: "24/7 Expert Support",
    subtitle: "Direct clinic assistance via WhatsApp & phone",
  },
];

interface TrustBarProps {
  className?: string;
  variant?: "light" | "card" | "bordered";
}

export const TrustBar: React.FC<TrustBarProps> = ({
  className,
  variant = "card",
}) => {
  return (
    <section
      aria-label="Store Guarantees & Trust Factors"
      className={cn(
        "rounded-2xl border border-slate-100 bg-gradient-to-b from-white to-slate-50/70 p-6 sm:p-8 shadow-xs",
        variant === "bordered" && "border-2 border-emerald-100 bg-emerald-50/20",
        className
      )}
    >
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
        {TRUST_PILLARS.map((pillar, index) => {
          const Icon = pillar.icon;
          return (
            <div
              key={index}
              className="group flex items-start gap-4 rounded-xl p-2 transition-colors duration-200"
            >
              {/* Icon Container */}
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 shadow-2xs group-hover:scale-108 group-hover:bg-emerald-600 group-hover:text-white transition-all duration-300">
                <Icon className="h-6 w-6" />
              </div>

              {/* Text Information */}
              <div className="space-y-0.5 min-w-0">
                <h3 className="font-heading text-sm font-bold text-slate-900 tracking-tight leading-snug">
                  {pillar.title}
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {pillar.subtitle}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default TrustBar;
