import React from "react";
import { Link } from "react-router-dom";
import { FileText, ShieldAlert, Scale, CheckCircle2 } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SEOHead } from "@/components/common/SEOHead";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { usePageContent } from "@/hooks/usePageContent";
import { SUPPORT_INFO } from "@/config/constants";
import { sanitizeHtml } from "@/utils/sanitize";

export const TermsPage: React.FC = () => {
  const { data: pageData } = usePageContent("terms");

  return (
    <div className="min-h-screen bg-slate-50/60 pb-20 pt-4 sm:pt-6">
      <SEOHead
        title={pageData?.meta_title || "Terms & Conditions of Service | Cervical Pro"}
        description={
          pageData?.meta_description ||
          "Read Cervical Pro's terms of service, medical wellness disclaimers, pricing policies, and customer service conditions."
        }
        canonicalUrl="https://cervicalpro.com/terms"
      />

      <Container className="max-w-4xl">
        {/* Breadcrumb Navigation */}
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Terms & Conditions", current: true },
          ]}
          className="mb-4 sm:mb-6"
        />

        {/* Header */}
        <div className="mb-8 border-b border-slate-200/80 pb-6">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 shadow-2xs mb-3">
            <FileText className="h-5 w-5" />
          </div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900">
            {pageData?.title || "Terms & Conditions of Service"}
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
              <p>
                Welcome to <strong>Cervical Pro</strong>. By accessing our website, creating an account, or placing an order, you agree to be bound by the following Terms & Conditions.
              </p>

              {/* Medical Disclaimer Callout */}
              <div className="rounded-2xl bg-amber-50/90 border border-amber-200/80 p-5 space-y-2 text-amber-950">
                <div className="flex items-center gap-2 font-bold text-amber-900">
                  <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0" />
                  <span>Important Orthopedic & Wellness Disclaimer</span>
                </div>
                <p className="text-xs text-amber-900/90 leading-relaxed">
                  Cervical Pro products are supportive physical wellness devices designed for at-home cervical traction, muscle relaxation, and posture alignment. They are not intended to diagnose, cure, or substitute professional medical treatment or surgery. If you have active cervical spine fractures, recent spinal surgery, or severe acute trauma, please consult your orthopedic physician before use.
                </p>
              </div>

              {/* Section 1 */}
              <div className="space-y-3">
                <h2 className="font-heading text-base sm:text-lg font-bold text-slate-900">
                  1. Product Pricing & Taxes
                </h2>
                <p>
                  All product prices listed on the storefront are denominated in <strong>Indian Rupees (INR)</strong> and are inclusive of all statutory Central and State Goods & Services Tax (GST). We reserve the right to modify promotional pricing or discount codes at any time without prior notice.
                </p>
              </div>

              {/* Section 2 */}
              <div className="space-y-3">
                <h2 className="font-heading text-base sm:text-lg font-bold text-slate-900">
                  2. Order Acceptance & Right of Cancellation
                </h2>
                <p>
                  Receipt of an order confirmation number does not constitute a legal contract of sale until the product is dispatched from our fulfillment facility. In the rare event of inventory inaccuracy or courier non-serviceability, we reserve the right to cancel the order and issue an immediate 100% refund.
                </p>
              </div>

              {/* Section 3 */}
              <div className="space-y-3">
                <h2 className="font-heading text-base sm:text-lg font-bold text-slate-900">
                  3. Intellectual Property Rights
                </h2>
                <p>
                  All logos, product photography, trademarks, descriptive copy, and graphic assets displayed on this website are the proprietary property of <strong>Netrava Wellness Labs Pvt. Ltd.</strong> Unauthorized reproduction or distribution is strictly prohibited.
                </p>
              </div>

              {/* Section 4 */}
              <div className="space-y-3">
                <h2 className="font-heading text-base sm:text-lg font-bold text-slate-900">
                  4. Governing Law & Jurisdiction
                </h2>
                <p>
                  These Terms of Service are governed by and construed in accordance with the laws of the Republic of India. Any disputes arising out of or related to website transactions shall be subject to the exclusive jurisdiction of the courts in <strong>Mumbai, Maharashtra, India</strong>.
                </p>
              </div>
            </div>
          )}
        </div>
      </Container>
    </div>
  );
};

export default TermsPage;
