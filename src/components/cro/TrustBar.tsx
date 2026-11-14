import React from "react";
import { Truck, ShieldCheck, RotateCcw, Headphones, CheckCircle2 } from "lucide-react";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useLabel } from "@/hooks/useLabel";
import type { HomepageConfig } from "@/types/storeSettings";
import { cn } from "@/lib/utils";

const ICON_MAP: Record<string, React.ElementType> = {
  truck: Truck,
  "shield-check": ShieldCheck,
  "rotate-ccw": RotateCcw,
  headphones: Headphones,
  "check-circle-2": CheckCircle2,
};

interface TrustBarProps {
  className?: string;
  variant?: "light" | "card" | "bordered";
}

export const TrustBar: React.FC<TrustBarProps> = ({
  className,
  variant = "card",
}) => {
  const { data: homepageConfig } = useStoreSettings<HomepageConfig>("homepage_config");
  const freeShippingLabel = useLabel("free_shipping_badge");

  const fallbackPillars = [
    {
      icon: Truck,
      title: `${freeShippingLabel} Express`,
      subtitle: "On all orders across India above ₹999",
    },
    {
      icon: ShieldCheck,
      title: "Clinical Guarantee",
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

  const dbItems = homepageConfig?.trust_bar?.items;
  const pillars =
    dbItems && dbItems.length > 0
      ? dbItems.map((item) => ({
          icon: ICON_MAP[item.icon] || ShieldCheck,
          title: item.title,
          subtitle: item.subtitle,
        }))
      : fallbackPillars;

  return (
    <section
      aria-label="Store Guarantees & Trust Factors"
      className={cn(
        "rounded-[var(--radius-card)] border border-slate-100 bg-gradient-to-b from-white to-[var(--color-bg-secondary)]/70 p-6 sm:p-8 shadow-xs",
        variant === "bordered" && "border-2 border-[var(--color-primary)]/20 bg-[var(--color-primary-light)]/20",
        className
      )}
    >
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
        {pillars.map((pillar, index) => {
          const Icon = pillar.icon;
          return (
            <div
              key={index}
              className="group flex items-start gap-4 rounded-xl p-2 transition-colors duration-200"
            >
              {/* Icon Container */}
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-card)] bg-[var(--color-primary-light)] text-[var(--color-primary)] border border-[var(--color-primary)]/20 shadow-2xs group-hover:scale-108 group-hover:bg-[var(--color-primary)] group-hover:text-white transition-all duration-300">
                <Icon className="h-6 w-6" />
              </div>

              {/* Text Information */}
              <div className="space-y-0.5 min-w-0">
                <h3 className="font-heading text-sm font-bold text-[var(--color-text-primary)] tracking-tight leading-snug">
                  {pillar.title}
                </h3>
                <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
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
