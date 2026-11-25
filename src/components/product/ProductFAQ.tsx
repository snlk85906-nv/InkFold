import React from "react";
import { Container } from "@/components/ui/Container";
import { SectionHeader } from "@/components/ui/SectionHeader";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/Accordion";
import { cn } from "@/lib/utils";
import type { ProductFaq } from "@/types/database";

export interface ProductFAQProps {
  faqs?: ProductFaq[];
  productName?: string;
  className?: string;
}

const DEFAULT_PRODUCT_FAQS: { question: string; answer: string }[] = [
  {
    question: "Does ink bleed through or ghost on this paper?",
    answer:
      "Our journals feature ultra-thick 160 GSM bamboo paper engineered for zero bleed-through and zero ghosting, even with wet fountain pen nibs, archival rollerballs, and watercolor washes.",
  },
  {
    question: "Are pens and cartridges easily refillable?",
    answer:
      "Yes! Our fountain pens come with a standard international piston converter and accept universal cartridges. Gel pens and rollerballs use standard Japanese 0.5mm archival refill cartridges.",
  },
  {
    question: "What ruling styles and formats are available?",
    answer:
      "We offer 5mm dot grid (ideal for bullet journaling and schematics), 7mm college ruled (for structured note-taking), and completely blank unruled pages for sketching.",
  },
  {
    question: "Can I order in bulk for schools, studios, or corporate gifting?",
    answer:
      "Absolutely. We offer custom curation, bulk quantity discounts, and corporate packaging. Contact us via our support page or WhatsApp with your requirements.",
  },
  {
    question: "What is your shipping and return policy?",
    answer:
      "We offer free shipping on all orders above ₹499 across India. If you are not completely satisfied, return unused stationery in its original packaging within 7 days for a full refund.",
  },
];

export const ProductFAQ: React.FC<ProductFAQProps> = ({
  faqs = [],
  productName,
  className,
}) => {
  const faqList =
    faqs && faqs.length > 0
      ? faqs.map((f) => ({ question: f.question, answer: f.answer }))
      : DEFAULT_PRODUCT_FAQS;

  if (faqList.length === 0) return null;

  return (
    <section
      aria-label="Frequently Asked Questions"
      className={cn("py-12 sm:py-16 bg-white border-t border-slate-200/80", className)}
    >
      <Container size="narrow">
        <SectionHeader
          eyebrow="Support & Answers"
          title="Frequently Asked Questions"
          subtitle="Everything you need to know about usage, care, shipping, and returns."
          align="center"
          className="mb-8 sm:mb-10"
        />

        <Accordion
          type="single"
          defaultValue="faq-0"
          className="divide-y-0 border-y-0 space-y-3"
        >
          {faqList.map((faq, index) => (
            <AccordionItem
              key={index}
              value={`faq-${index}`}
              className="rounded-2xl border border-[var(--color-border,#E8E6DD)] bg-white px-4 sm:px-6 py-0.5 shadow-2xs transition-all duration-200 hover:border-[var(--color-primary,#4F46E5)]/40 hover:shadow-xs has-[button[aria-expanded=true]]:border-[var(--color-primary,#4F46E5)]/50 has-[button[aria-expanded=true]]:bg-[var(--color-paper,#FAF9F5)]/70 has-[button[aria-expanded=true]]:shadow-sm"
            >
              <AccordionTrigger className="font-heading text-sm sm:text-base font-bold text-[var(--color-text-primary)] py-4">
                <div className="flex items-center gap-3 pr-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--color-primary,#4F46E5)]/10 text-[11px] font-extrabold text-[var(--color-primary,#4F46E5)] transition-colors group-aria-expanded:bg-[var(--color-primary,#4F46E5)] group-aria-expanded:text-white">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="leading-snug">{faq.question}</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pl-10 pr-2 pb-1">
                <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] leading-relaxed">
                  {faq.answer}
                </p>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Container>
    </section>
  );
};

export default ProductFAQ;
