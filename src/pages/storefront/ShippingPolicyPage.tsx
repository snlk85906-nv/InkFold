import React from "react";
import { Link } from "react-router-dom";
import { Truck, Clock, ShieldCheck, MapPin, AlertCircle, Phone, Sparkles } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SEOHead } from "@/components/common/SEOHead";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { usePageContent } from "@/hooks/usePageContent";
import { SUPPORT_INFO } from "@/config/constants";
import { sanitizeHtml } from "@/utils/sanitize";

export const ShippingPolicyPage: React.FC = () => {
  const { data: pageData } = usePageContent("shipping-policy");

  return (
    <div className="min-h-screen bg-slate-50/60 pb-20 pt-4 sm:pt-6">
      <SEOHead
        title={pageData?.meta_title || "Shipping & Delivery Policy | Cervical Pro"}
        description={
          pageData?.meta_description ||
          "Read Cervical Pro's comprehensive shipping timelines, free express delivery terms, and courier tracking details across India."
        }
        canonicalUrl="https://cervicalpro.com/shipping-policy"
      />

      <Container className="max-w-4xl">
        {/* Breadcrumb Navigation */}
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Shipping Policy", current: true },
          ]}
          className="mb-4 sm:mb-6"
        />

        {/* Header */}
        <div className="mb-8 border-b border-slate-200/80 pb-6">
          <div className="flex items-center gap-3.5 sm:gap-4">
            <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 shadow-2xs">
              <Truck className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <div>
              <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
                {pageData?.title || "Shipping & Express Delivery Policy"}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Last Updated: June 2025 • Netrava Wellness Labs Pvt. Ltd. (Cervical Pro)
              </p>
            </div>
          </div>
        </div>

        {/* Dynamic Content or High-Quality Static Fallback */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-10 shadow-xs">
          {pageData?.body ? (
            <div
              className="prose-storefront max-w-none"
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(pageData.body) }}
            />
          ) : (
            <div className="prose-storefront max-w-none">
              {/* Highlight Banner */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-2xl bg-emerald-50/80 border border-emerald-100 p-5 text-center not-prose mb-8">
                <div className="space-y-1">
                  <span className="font-heading text-base font-extrabold text-emerald-950 block">FREE Shipping</span>
                  <span className="text-xs text-emerald-800">On all orders above ₹999</span>
                </div>
                <div className="space-y-1 sm:border-x sm:border-emerald-200/80">
                  <span className="font-heading text-base font-extrabold text-emerald-950 block">24–48 Hours</span>
                  <span className="text-xs text-emerald-800">Fast order dispatch window</span>
                </div>
                <div className="space-y-1">
                  <span className="font-heading text-base font-extrabold text-emerald-950 block">Live Courier Tracking</span>
                  <span className="text-xs text-emerald-800">Instant SMS & Email updates</span>
                </div>
              </div>

              {/* Section 1 */}
              <h2>1. Order Processing & Dispatch Timelines</h2>
              <p>
                All confirmed orders placed on <strong>CervicalPro.com</strong> are carefully inspected, hygienically sealed, and dispatched from our primary fulfillment center in Mumbai within <strong>24 to 48 business hours</strong> (excluding Sundays and national holidays).
              </p>
              <p>
                Orders received before 12:00 PM IST on weekdays are typically processed and handed over to our courier partners on the same day for expedited transit.
              </p>

              {/* Section 2 */}
              <h2>2. Shipping Rates & Thresholds</h2>
              <ul>
                <li>
                  <strong>Free Express Shipping:</strong> Available on all orders with a net subtotal of <strong>₹999 or higher</strong> across all serviceable PIN codes in India.
                </li>
                <li>
                  <strong>Standard Flat Rate:</strong> A nominal shipping fee of <strong>₹99</strong> is applicable on orders under ₹999 to cover courier handling.
                </li>
              </ul>

              {/* Section 3 */}
              <h2>3. Estimated Delivery Times by Region</h2>
              <div className="overflow-x-auto not-prose my-6">
                <table className="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                  <thead className="bg-slate-100/80 text-slate-900 font-bold">
                    <tr>
                      <th className="p-3 border border-slate-200">Destination Region</th>
                      <th className="p-3 border border-slate-200">Estimated Transit Window</th>
                      <th className="p-3 border border-slate-200">Delivery Partner</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    <tr>
                      <td className="p-3 font-semibold text-slate-800 border border-slate-200">Metro Cities (Mumbai, Delhi-NCR, Bangalore, etc.)</td>
                      <td className="p-3 border border-slate-200">2 to 3 Business Days</td>
                      <td className="p-3 border border-slate-200">BlueDart / Delhivery Air</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-semibold text-slate-800 border border-slate-200">Tier 2 & Tier 3 Cities / Urban Centers</td>
                      <td className="p-3 border border-slate-200">3 to 5 Business Days</td>
                      <td className="p-3 border border-slate-200">Shiprocket / Delhivery Surface</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-semibold text-slate-800 border border-slate-200">North-East, J&K, Remote PIN Codes</td>
                      <td className="p-3 border border-slate-200">5 to 7 Business Days</td>
                      <td className="p-3 border border-slate-200">India Post Speed Post / DTDC</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Section 4 */}
              <h2>4. Live Tracking & Courier Updates</h2>
              <p>
                As soon as your shipment is scanned by the courier partner, an automated confirmation message containing your tracking link and AWB number will be sent via SMS and Email. You can also view live status updates at any time on our{" "}
                <Link to="/track">
                  Track Order Portal
                </Link>.
              </p>

              {/* Section 5 */}
              <h2>5. Damaged or Tampered Shipments</h2>
              <p>
                If you receive a package that appears visibly damaged or opened, please take photos immediately and refuse delivery or notify our support team within 24 hours at{" "}
                <a href={`mailto:${SUPPORT_INFO.email}`}>
                  {SUPPORT_INFO.email}
                </a>. We will immediately dispatch a priority replacement without delay.
              </p>
            </div>
          )}
        </div>
      </Container>
    </div>
  );
};

export default ShippingPolicyPage;
