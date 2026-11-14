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
    question: "How long should I use this device each day?",
    answer:
      "We recommend starting with 10 to 15 minutes per session, once or twice daily. As your cervical spine and neck muscles acclimate to gentle decompression, you may increase to 20-minute sessions.",
  },
  {
    question: "Is this safe to use if I have chronic herniated discs or arthritis?",
    answer:
      "Yes! Our orthopedic devices are physician-engineered specifically to relieve pressure from pinched nerves, cervical disc herniation, and spinal stenosis. However, if you recently had cervical spine surgery or acute trauma, consult your physician before starting.",
  },
  {
    question: "How quickly can I expect to feel neck pain relief?",
    answer:
      "Most customers experience noticeable tension release and postural improvement within the first 10-15 minutes of their very first session. For lasting structural benefits and posture realignment, consistent daily use over 14–21 days is recommended.",
  },
  {
    question: "What is the 30-Day Risk-Free Trial policy?",
    answer:
      "Try your Cervical Pro device at home for a full 30 days. If you don't feel a significant reduction in neck discomfort, stiffness, or headaches, contact our customer support team for an effortless return and 100% refund.",
  },
  {
    question: "How do I clean and maintain the device?",
    answer:
      "Wipe the surface with a damp cloth and mild antibacterial soap. Do not submerge electronic units in water. Let it air dry completely in a cool, ventilated area before storage.",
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
          label="Answers & Clinical Guidance"
          title={`Frequently Asked Questions${productName ? ` about ${productName}` : ""}`}
          subtitle="Everything you need to know about safety, usage, clinical benefits, and our risk-free trial."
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
