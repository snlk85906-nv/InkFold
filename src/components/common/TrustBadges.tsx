import React from "react";
import {
  Truck,
  ShieldCheck,
  Shield,
  RotateCcw,
  Headphones,
  CheckCircle2,
  Lock,
  Award,
  Star,
  Clock,
  Heart,
  CreditCard,
  Activity,
  Zap,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import type { CROConfig } from "@/types/storeSettings";

const ICON_MAP: Record<string, React.ElementType> = {
  truck: Truck,
  "shield-check": ShieldCheck,
  shieldcheck: ShieldCheck,
  shield: Shield,
  "rotate-ccw": RotateCcw,
  rotateccw: RotateCcw,
  return: RotateCcw,
  headphones: Headphones,
  support: Headphones,
  "check-circle": CheckCircle2,
  "check-circle-2": CheckCircle2,
  checkcircle: CheckCircle2,
  lock: Lock,
  secure: Lock,
  award: Award,
  star: Star,
  clock: Clock,
  heart: Heart,
  "credit-card": CreditCard,
  creditcard: CreditCard,
  activity: Activity,
  zap: Zap,
  sparkles: Sparkles,
};

const DEFAULT_ITEMS = [
  {
    icon: "truck",
    title: "Free Express Shipping",
    subtitle: "Delivered in 2-4 days across India",
  },
  {
    icon: "shield-check",
    title: "Archival Grade Quality",
    subtitle: "100% acid-free & bleed-tested",
  },
  {
    icon: "rotate-ccw",
    title: "7-Day Return Guarantee",
    subtitle: "Hassle-free stationery exchange",
  },
  {
    icon: "headphones",
    title: "Dedicated Desk Support",
    subtitle: "Direct assistance via WhatsApp & email",
  },
];

export interface TrustBadgesProps {
  className?: string;
  position?: "below_atc" | "product_footer" | "both";
  columns?: 2 | 3 | 4;
}

export const TrustBadges: React.FC<TrustBadgesProps> = ({
  className,
  position: componentPosition,
  columns,
}) => {
  const { data: croConfig, isLoading } = useStoreSettings<CROConfig>("cro_config");
  const config = croConfig?.trust_badges;

  const isEnabled = config?.enabled !== false;

  // Filter based on position if specified
  if (
    componentPosition &&
    config?.position &&
    config.position !== "both" &&
    config.position !== componentPosition
  ) {
    return null;
  }

  if (!isEnabled && !isLoading) {
    return null;
  }

  const items =
    config?.items && config.items.length > 0 ? config.items : DEFAULT_ITEMS;

  const colClass =
    columns === 2
      ? "grid-cols-1 sm:grid-cols-2"
      : columns === 3
      ? "grid-cols-1 sm:grid-cols-3"
      : columns === 4
      ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
      : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4";

  return (
    <div className={cn("grid gap-3 sm:gap-4", colClass, className)}>
      {items.map((item, index) => {
        const IconComponent =
          ICON_MAP[item.icon?.toLowerCase()] || ShieldCheck;

        return (
          <div
            key={index}
            className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 sm:p-4 shadow-2xs transition-all hover:border-emerald-300 hover:shadow-xs"
          >
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors"
              style={{
                backgroundColor: "var(--color-primary-50, #e6f7f0)",
                color: "var(--color-primary-800, #006b47)",
              }}
            >
              <IconComponent className="h-5 w-5" />
            </div>

            <div className="min-w-0">
              <div
                className="font-heading text-xs sm:text-sm font-bold truncate"
                style={{ color: "var(--color-text-primary, #0f172a)" }}
              >
                {item.title}
              </div>
              <div
                className="text-[11px] sm:text-xs truncate mt-0.5"
                style={{ color: "var(--color-text-secondary, #64748b)" }}
              >
                {item.subtitle}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default TrustBadges;

