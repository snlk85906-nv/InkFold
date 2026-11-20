import React from "react";
import {
  CheckCircle2,
  ShieldCheck,
  Truck,
  Package,
  RotateCcw,
  Sparkles,
  Star,
  Heart,
  Clock,
  Zap,
  Award,
  Info,
  FileText,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/Tabs";
import type {
  ProductDetail,
  ProductDescriptionTab,
  TabFeatureCard,
} from "@/types/product";
import { getDefaultProductTabs } from "@/types/product";
import { cn } from "@/lib/utils";
import { sanitizeHtml } from "@/utils/sanitize";

export interface ProductDescriptionTabsProps {
  product: ProductDetail;
  categoryName?: string;
  tabs?: ProductDescriptionTab[];
  className?: string;
}

// Icon mapper for dynamic icons configured in admin
function renderTabIcon(iconName?: string, className = "h-5 w-5") {
  switch (iconName) {
    case "truck":
      return <Truck className={cn(className, "text-[var(--color-primary)]")} />;
    case "package":
      return <Package className={cn(className, "text-indigo-600")} />;
    case "shield":
      return <ShieldCheck className={cn(className, "text-blue-600")} />;
    case "rotate-ccw":
      return <RotateCcw className={cn(className, "text-[var(--color-primary-dark)]")} />;
    case "sparkles":
      return <Sparkles className={cn(className, "text-[var(--color-accent)]")} />;
    case "star":
      return <Star className={cn(className, "text-[var(--color-accent)]")} />;
    case "heart":
      return <Heart className={cn(className, "text-rose-500")} />;
    case "clock":
      return <Clock className={cn(className, "text-blue-500")} />;
    case "zap":
      return <Zap className={cn(className, "text-[var(--color-accent)]")} />;
    case "award":
      return <Award className={cn(className, "text-indigo-600")} />;
    case "info":
      return <Info className={cn(className, "text-slate-600")} />;
    default:
      return <ShieldCheck className={cn(className, "text-[var(--color-primary)]")} />;
  }
}

export const ProductDescriptionTabs: React.FC<ProductDescriptionTabsProps> = ({
  product,
  categoryName = "Massage & Recovery",
  tabs,
  className,
}) => {
  // Load provided tabs or generate default 4 tabs
  const rawTabs =
    tabs && Array.isArray(tabs) && tabs.length > 0
      ? tabs
      : product.description_tabs &&
        Array.isArray(product.description_tabs) &&
        product.description_tabs.length > 0
      ? product.description_tabs
      : getDefaultProductTabs(product, categoryName);

  // Filter only active tabs and sort by sort_order
  const activeTabs = rawTabs
    .filter((t) => t.is_active !== false)
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

  if (activeTabs.length === 0) {
    return null;
  }

  const defaultTabId = activeTabs[0].id;

  return (
    <section className={cn("py-10 sm:py-16 bg-white border-t border-slate-200/80", className)}>
      <Container>
        <Tabs defaultValue={defaultTabId} variant="underline" className="space-y-6 sm:space-y-8">
          {/* Tabs Navigation (Responsive scrollable tab bar on mobile) */}
          <div>
            <TabsList
              variant="underline"
              className="overflow-x-auto scrollbar-none flex-nowrap gap-2 sm:gap-6 pb-0 -mx-4 px-4 sm:mx-0 sm:px-0 w-full"
            >
              {activeTabs.map((tab) => (
                <TabsTrigger
                  key={tab.id}
                  value={tab.id}
                  variant="underline"
                  className="px-2 sm:px-3 text-xs sm:text-sm md:text-base font-semibold shrink-0 whitespace-nowrap"
                >
                  {tab.title}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          {/* Dynamic Tab Contents */}
          {activeTabs.map((tab) => (
            <TabsContent key={tab.id} value={tab.id} className="animate-fade-in">
              {/* ── 1. RICH LAYOUT (Description & Benefits) ── */}
              {tab.layout_type === "rich_layout" && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
                  <div className="lg:col-span-7 space-y-4 text-slate-700 leading-relaxed text-xs sm:text-sm md:text-base">
                    {tab.heading && (
                      <h3 className="font-heading text-lg sm:text-xl font-bold text-[var(--color-text-primary)]">
                        {tab.heading}
                      </h3>
                    )}

                    {tab.content ? (
                      <div
                        className="prose prose-slate max-w-none text-slate-700 space-y-3 text-xs sm:text-sm md:text-base"
                        dangerouslySetInnerHTML={{ __html: sanitizeHtml(tab.content) }}
                      />
                    ) : product.description ? (
                      <div
                        className="prose prose-slate max-w-none text-slate-700 space-y-3 text-xs sm:text-sm md:text-base"
                        dangerouslySetInnerHTML={{ __html: sanitizeHtml(product.description) }}
                      />
                    ) : (
                      <p>{product.short_description}</p>
                    )}

                    {/* Benefit Highlight Badges */}
                    {tab.badge_items && tab.badge_items.length > 0 && (
                      <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                        {tab.badge_items.map((badge: string, idx: number) => (
                          <div
                            key={idx}
                            className="flex items-center gap-2 rounded-[var(--radius-card)] bg-[var(--color-primary-light)]/60 p-2.5 sm:p-3 border border-[var(--color-primary)]/20 text-xs font-semibold text-[var(--color-primary-dark)]"
                          >
                            <CheckCircle2 className="h-4 w-4 text-[var(--color-primary)] shrink-0" />
                            <span>{badge}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Side Card (e.g. Physician Quality Tested) */}
                  {tab.side_card && tab.side_card.title && (
                    <div className="lg:col-span-5 rounded-[var(--radius-card)] overflow-hidden border border-slate-200 shadow-sm bg-[var(--color-bg-secondary)] p-5 sm:p-6 text-center">
                      <div className="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl bg-[var(--color-primary-light)] text-[var(--color-primary-dark)] mx-auto mb-3 sm:mb-4">
                        {renderTabIcon(tab.side_card.icon, "h-7 w-7 sm:h-8 sm:w-8")}
                      </div>
                      <h4 className="font-heading text-base sm:text-lg font-bold text-[var(--color-text-primary)] mb-1">
                        {tab.side_card.title}
                      </h4>
                      <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                        {tab.side_card.description}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* ── 2. TECHNICAL SPECS TABLE ── */}
              {tab.layout_type === "specs_table" && (
                <div className="w-full max-w-3xl overflow-x-auto rounded-[var(--radius-card)] border border-slate-200 shadow-2xs">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <tbody className="divide-y divide-slate-200">
                      {(tab.specs_items && tab.specs_items.length > 0
                        ? tab.specs_items
                        : [
                            { label: "SKU Model", value: product.sku || "CP-ROLL-06" },
                            {
                               label: "Material Composition",
                              value: "Hypoallergenic Medical-Grade Velour & Memory Latex",
                            },
                            { label: "Recommended Usage", value: "10–15 minutes, 1–2 times daily" },
                            { label: "Category", value: categoryName },
                            {
                              label: "Warranty",
                              value: "1-Year Full Manufacturer Replacement Guarantee",
                            },
                            {
                              label: "In the Box",
                              value: "1x Device, User Manual, Quick-Start Posture Chart",
                            },
                          ]
                      ).map((row: { label: string; value: string }, idx: number) => (
                        <tr key={idx} className={idx % 2 === 0 ? "bg-[var(--color-bg-secondary)]/70" : "bg-white"}>
                          <td className="py-2.5 px-3 sm:py-3 sm:px-4 font-bold text-[var(--color-text-primary)] w-1/3 min-w-[120px]">
                            {row.label}
                          </td>
                          <td className="py-2.5 px-3 sm:py-3 sm:px-4 text-slate-700">
                            {row.value}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* ── 3. FEATURE / SHIPPING CARDS ── */}
              {tab.layout_type === "feature_cards" && (
                <div className="space-y-4 text-slate-700 text-xs sm:text-sm leading-relaxed max-w-3xl">
                  {tab.feature_cards && tab.feature_cards.length > 0 && (
                    <div
                      className={cn(
                        "grid grid-cols-1 gap-3 sm:gap-4 pb-3 sm:pb-4",
                        tab.feature_cards.length === 2 && "sm:grid-cols-2",
                        tab.feature_cards.length >= 3 && "sm:grid-cols-3"
                      )}
                    >
                      {tab.feature_cards.map((card: TabFeatureCard, idx: number) => (
                        <div
                          key={idx}
                          className="p-3.5 sm:p-4 rounded-[var(--radius-card)] bg-[var(--color-bg-secondary)] border border-slate-200/80"
                        >
                          <div className="mb-1.5 sm:mb-2">
                            {renderTabIcon(card.icon, "h-5 w-5 sm:h-6 sm:w-6")}
                          </div>
                          <div className="font-bold text-[var(--color-text-primary)] text-xs sm:text-sm">
                            {card.title}
                          </div>
                          <div className="text-[11px] sm:text-xs text-[var(--color-text-secondary)] mt-0.5 sm:mt-1">
                            {card.description}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {tab.content && (
                    <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] leading-relaxed">
                      {tab.content}
                    </p>
                  )}
                </div>
              )}

              {/* ── 4. CALLOUT / RISK-FREE TRIAL BANNER ── */}
              {tab.layout_type === "callout_box" && (
                <div className="space-y-4 text-slate-700 text-xs sm:text-sm leading-relaxed max-w-3xl">
                  <div className="p-4 sm:p-5 rounded-[var(--radius-card)] bg-[var(--color-primary-light)] border border-[var(--color-primary)]/30 space-y-1.5 sm:space-y-2">
                    <div className="flex items-center gap-2 text-[var(--color-primary-dark)] font-bold text-sm sm:text-base">
                      {renderTabIcon(tab.side_card?.icon || "rotate-ccw", "h-4 w-4 sm:h-5 sm:w-5")}
                      <span>
                        {tab.side_card?.title || tab.title || "100% Risk-Free 30-Day In-Home Trial"}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[var(--color-primary-dark)] leading-relaxed">
                      {tab.side_card?.description ||
                        tab.content ||
                        "We are confident you will experience profound neck comfort. Try your product for a full 30 days. If you're not completely pain-free and delighted, contact our support team for an effortless return and 100% refund."}
                    </p>
                  </div>
                </div>
              )}

              {/* ── 5. CUSTOM RICH TEXT / HTML ── */}
              {tab.layout_type === "custom_html" && (
                <div className="space-y-4 text-slate-700 text-xs sm:text-sm leading-relaxed max-w-3xl">
                  {tab.heading && (
                    <h3 className="font-heading text-lg sm:text-xl font-bold text-[var(--color-text-primary)]">
                      {tab.heading}
                    </h3>
                  )}
                  {tab.content && (
                    <div
                      className="prose prose-slate max-w-none text-slate-700 space-y-3 text-xs sm:text-sm md:text-base"
                      dangerouslySetInnerHTML={{ __html: sanitizeHtml(tab.content) }}
                    />
                  )}
                </div>
              )}
            </TabsContent>
          ))}
        </Tabs>
      </Container>
    </section>
  );
};
