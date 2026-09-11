import React from "react";
import { Link } from "react-router-dom";
import { Lock, ShieldCheck, Eye, Database, Mail } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SEOHead } from "@/components/common/SEOHead";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { usePageContent } from "@/hooks/usePageContent";
import { SUPPORT_INFO } from "@/config/constants";
import { sanitizeHtml } from "@/utils/sanitize";

export const PrivacyPolicyPage: React.FC = () => {
  const { data: pageData } = usePageContent("privacy-policy");

  return (
    <div className="min-h-screen bg-slate-50/60 pb-20 pt-4 sm:pt-6">
      <SEOHead
        title={pageData?.meta_title || "Privacy & Data Protection Policy | Cervical Pro"}
        description={
          pageData?.meta_description ||
          "Read how Cervical Pro protects your personal information, encrypts checkout transactions, and respects customer privacy."
        }
        canonicalUrl="https://cervicalpro.com/privacy-policy"
      />

      <Container className="max-w-4xl">
        {/* Breadcrumb Navigation */}
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Privacy Policy", current: true },
          ]}
          className="mb-4 sm:mb-6"
        />

        {/* Header */}
        <div className="mb-8 border-b border-slate-200/80 pb-6">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 shadow-2xs mb-3">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900">
            {pageData?.title || "Privacy & Data Protection Policy"}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Last Updated: June 2025 • Compliant with Information Technology Act & DPDP Act India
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
                At <strong>Cervical Pro</strong> (operated by Netrava Wellness Labs Pvt. Ltd.), we take your personal data privacy seriously. This Privacy Policy outlines how we collect, process, and safeguard your personal details when you browse or make purchases on our platform.
              </p>

              {/* Section 1 */}
              <div className="space-y-3">
                <h2 className="font-heading text-base sm:text-lg font-bold text-slate-900">
                  1. Information We Collect
                </h2>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li><strong>Contact Details:</strong> Full name, email address, mobile phone number, and delivery address provided during checkout or account registration.</li>
                  <li><strong>Order Information:</strong> Products purchased, quantities, pricing, invoice records, and shipping tracking updates.</li>
                  <li><strong>Payment Security:</strong> Payment information is processed through RBI-compliant, PCI-DSS Level 1 certified gateways (Razorpay). We never store raw debit/credit card numbers or UPI PINs on our servers.</li>
                  <li><strong>Device & Browsing Data:</strong> IP addresses, browser types, and anonymized user behavior for site optimization and security monitoring.</li>
                </ul>
              </div>

              {/* Section 2 */}
              <div className="space-y-3">
                <h2 className="font-heading text-base sm:text-lg font-bold text-slate-900">
                  2. How We Use Your Information
                </h2>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>To fulfill, pack, and deliver your orthopedic orders via courier partners.</li>
                  <li>To send real-time SMS, WhatsApp, and email order tracking notifications.</li>
                  <li>To process refunds, warranty replacements, and customer support inquiries.</li>
                  <li>To prevent fraud and maintain the technical security of our storefront.</li>
                </ul>
              </div>

              {/* Section 3 */}
              <div className="space-y-3">
                <h2 className="font-heading text-base sm:text-lg font-bold text-slate-900">
                  3. Data Sharing & Third-Party Partners
                </h2>
                <p>
                  We do not sell, rent, or trade your personal data with third-party advertisers. We only share required delivery details with trusted logistics partners (e.g. BlueDart, Delhivery) strictly to facilitate doorstep package delivery.
                </p>
              </div>

              {/* Section 4 */}
              <div className="space-y-3">
                <h2 className="font-heading text-base sm:text-lg font-bold text-slate-900">
                  4. Data Rights & Grievance Redressal
                </h2>
                <p>
                  You have the right to request access to, correction of, or complete deletion of your personal data from our systems. For any privacy requests or grievance queries, contact our Data Protection Officer at:
                </p>
                <div className="rounded-xl bg-slate-50 p-4 border border-slate-100 font-medium text-xs text-slate-800 space-y-1">
                  <p><strong>Grievance Officer:</strong> Privacy Compliance Cell</p>
                  <p><strong>Email:</strong> {SUPPORT_INFO.email}</p>
                  <p><strong>Address:</strong> {SUPPORT_INFO.address}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </Container>
    </div>
  );
};

export default PrivacyPolicyPage;
