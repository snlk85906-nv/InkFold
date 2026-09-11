import React from "react";
import { Link } from "react-router-dom";
import { RotateCcw, ShieldCheck, CheckCircle2, Clock, Mail, MessageCircle } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SEOHead } from "@/components/common/SEOHead";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { usePageContent } from "@/hooks/usePageContent";
import { SUPPORT_INFO } from "@/config/constants";
import { sanitizeHtml } from "@/utils/sanitize";

export const RefundPolicyPage: React.FC = () => {
  const { data: pageData } = usePageContent("refund-policy");

  return (
    <div className="min-h-screen bg-slate-50/60 pb-20 pt-4 sm:pt-6">
      <SEOHead
        title={pageData?.meta_title || "30-Day Money Back Guarantee & Return Policy | Cervical Pro"}
        description={
          pageData?.meta_description ||
          "Understand Cervical Pro's 30-day risk-free home trial, hassle-free returns, and full refund policy for all orthopedic wellness devices."
        }
        canonicalUrl="https://cervicalpro.com/refund-policy"
      />

      <Container className="max-w-4xl">
        {/* Breadcrumb Navigation */}
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Refund Policy", current: true },
          ]}
          className="mb-4 sm:mb-6"
        />

        {/* Header */}
        <div className="mb-8 border-b border-slate-200/80 pb-6">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 shadow-2xs mb-3">
            <RotateCcw className="h-5 w-5" />
          </div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900">
            {pageData?.title || "30-Day Money Back & Return Policy"}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Last Updated: June 2025 • Netrava Wellness Labs Pvt. Ltd. (Cervical Pro)
          </p>
        </div>

        {/* Dynamic Content or High-Quality Static Fallback */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-10 shadow-xs">
          {pageData?.body ? (
            <div
              className="prose prose-slate max-w-none prose-headings:font-heading prose-headings:font-bold prose-a:text-emerald-600"
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(pageData.body) }}
            />
          ) : (
            <div className="space-y-8 text-xs sm:text-sm text-slate-600 leading-relaxed">
              {/* Highlight Banner */}
              <div className="rounded-2xl bg-emerald-50/80 border border-emerald-100 p-6 flex flex-col sm:flex-row items-center gap-4 text-emerald-950">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-xs">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-heading text-base font-extrabold">The 30-Day Risk-Free Comfort Guarantee</h3>
                  <p className="text-xs text-emerald-800 mt-1 leading-relaxed">
                    We stand firmly behind the efficacy of our cervical traction and posture devices. Try your product daily for up to 30 days. If you do not experience noticeable spine decompression and pain relief, return it for a 100% refund.
                  </p>
                </div>
              </div>

              {/* Section 1 */}
              <div className="space-y-3">
                <h2 className="font-heading text-base sm:text-lg font-bold text-slate-900">
                  1. Return Eligibility Criteria
                </h2>
                <p>
                  To be eligible for our 30-day money-back guarantee, the return request must meet the following guidelines:
                </p>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>The return request must be initiated within <strong>30 calendar days</strong> from the date of confirmed delivery.</li>
                  <li>The product must be in functional condition with all original accessories, carrying bags, hand pumps, and documentation included.</li>
                  <li>Proof of purchase (Order Number or registered mobile number) must be provided.</li>
                </ul>
              </div>

              {/* Section 2 */}
              <div className="space-y-3">
                <h2 className="font-heading text-base sm:text-lg font-bold text-slate-900">
                  2. Step-by-Step Return Process
                </h2>
                <ol className="list-decimal pl-5 space-y-2">
                  <li>
                    <strong>Initiate Request:</strong> Email us at{" "}
                    <a href={`mailto:${SUPPORT_INFO.email}`} className="text-emerald-600 font-bold hover:underline">
                      {SUPPORT_INFO.email}
                    </a>{" "}
                    or WhatsApp us at{" "}
                    <a href={SUPPORT_INFO.whatsappUrl} className="text-emerald-600 font-bold hover:underline" target="_blank" rel="noopener noreferrer">
                      {SUPPORT_INFO.phone}
                    </a>{" "}
                    with your Order ID (e.g. <code>ORD-729415</code>) and reason for return.
                  </li>
                  <li>
                    <strong>Doorstep Pickup:</strong> Our team will arrange a reverse courier pickup from your delivery address via Delhivery or BlueDart at zero additional cost to you.
                  </li>
                  <li>
                    <strong>Inspection & Approval:</strong> Once received at our central warehouse, our technical team inspects the returned item within 24–48 hours.
                  </li>
                  <li>
                    <strong>Refund Issuance:</strong> Your full refund will be processed back to your original payment method within <strong>5 to 7 business days</strong>.
                  </li>
                </ol>
              </div>

              {/* Section 3 */}
              <div className="space-y-3">
                <h2 className="font-heading text-base sm:text-lg font-bold text-slate-900">
                  3. Cash on Delivery (COD) Refunds
                </h2>
                <p>
                  For orders paid via Cash on Delivery, our support team will provide a secure bank account or UPI link where your refund will be deposited directly via NEFT/IMPS upon receipt of the returned product.
                </p>
              </div>

              {/* Section 4 */}
              <div className="space-y-3">
                <h2 className="font-heading text-base sm:text-lg font-bold text-slate-900">
                  4. Replacements for Manufacturing Defects
                </h2>
                <p>
                  All Cervical Pro products come with a <strong>1-Year Manufacturing Defect Warranty</strong>. If your inflation pump, air valve, or seams experience any defect within 1 year, we will immediately send a brand-new replacement unit at no cost.
                </p>
              </div>
            </div>
          )}
        </div>
      </Container>
    </div>
  );
};

export default RefundPolicyPage;
