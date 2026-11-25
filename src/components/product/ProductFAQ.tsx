import React from "react";
import { HelpCircle, MessageSquare } from "lucide-react";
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
          label="Stationery Care & FAQs"
          title={`Frequently Asked Questions${productName ? ` about ${productName}` : ""}`}
          subtitle="Everything you need to know about paper weight, refill compatibility, shipping, and returns."
          align="center"
          className="mb-8"
        />

        <div className="rounded-[var(--radius-card)] border border-slate-200/90 bg-white p-2 sm:p-6 shadow-xs">
          <Accordion type="single" defaultValue="faq-0">
            {faqList.map((faq, index) => (
              <AccordionItem key={index} value={`faq-${index}`} className="border-slate-100">
                <AccordionTrigger className="text-left font-heading text-sm sm:text-base font-bold text-[var(--color-text-primary)] hover:text-[var(--color-primary)] transition-colors py-4">
                  <div className="flex items-center gap-2.5 pr-4">
                    <HelpCircle className="h-4 w-4 shrink-0 text-[var(--color-primary)]" />
                    <span>{faq.question}</span>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="text-xs sm:text-sm text-[var(--color-text-secondary)] leading-relaxed pl-6.5 pr-2 pb-4">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </Container>
    </section>
  );
};

export default ProductFAQ;
