import React from 'react';
import { PageLayout } from './PageLayout';
import { siteConfig } from '../../config/siteConfig';

interface PrivacyPageProps {
  onBack: () => void;
}

export const PrivacyPage: React.FC<PrivacyPageProps> = ({ onBack }) => {
  const lastUpdated = 'January 15, 2025';

  return (
    <PageLayout title="Privacy Policy" subtitle={`Last updated: ${lastUpdated}`} icon="shield" onBack={onBack}>
      <div className="bg-white rounded-2xl p-6 md:p-8">
        <div className="prose prose-gray max-w-none">
          <h2 className="text-xl font-bold text-gray-900 mb-4">1. Introduction</h2>
          <p className="text-gray-600 mb-6">
            Welcome to {siteConfig.site.name}. We are committed to protecting your personal information and your 
            right to privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your 
            information when you visit our website or make a purchase from us.
          </p>

          <h2 className="text-xl font-bold text-gray-900 mb-4">2. Information We Collect</h2>
          <p className="text-gray-600 mb-4">We collect information that you provide directly to us, including:</p>
          <ul className="list-disc list-inside text-gray-600 mb-6 space-y-2">
            <li><strong>Personal Information:</strong> Name, email address, phone number, shipping address</li>
            <li><strong>Payment Information:</strong> Credit card details (processed securely through our payment provider)</li>
            <li><strong>Order Information:</strong> Products purchased, order history, delivery preferences</li>
            <li><strong>Communication Data:</strong> Messages sent through our contact form or customer support</li>
            <li><strong>Device Information:</strong> IP address, browser type, operating system (collected automatically)</li>
          </ul>

          <h2 className="text-xl font-bold text-gray-900 mb-4">3. How We Use Your Information</h2>
          <p className="text-gray-600 mb-4">We use the information we collect to:</p>
          <ul className="list-disc list-inside text-gray-600 mb-6 space-y-2">
            <li>Process and fulfill your orders</li>
            <li>Send order confirmations and shipping updates</li>
            <li>Respond to your questions and provide customer support</li>
            <li>Send promotional communications (with your consent)</li>
            <li>Improve our website and customer experience</li>
            <li>Prevent fraudulent transactions</li>
            <li>Comply with legal obligations</li>
          </ul>

          <h2 className="text-xl font-bold text-gray-900 mb-4">4. Information Sharing</h2>
          <p className="text-gray-600 mb-4">We may share your information with:</p>
          <ul className="list-disc list-inside text-gray-600 mb-6 space-y-2">
            <li><strong>Service Providers:</strong> Payment processors, shipping companies, email service providers</li>
            <li><strong>Business Partners:</strong> Third parties who help us operate our business</li>
            <li><strong>Legal Requirements:</strong> When required by law or to protect our rights</li>
          </ul>
          <p className="text-gray-600 mb-6">
            We do not sell, rent, or trade your personal information to third parties for marketing purposes.
          </p>

          <h2 className="text-xl font-bold text-gray-900 mb-4">5. Data Security</h2>
          <p className="text-gray-600 mb-6">
            We implement appropriate technical and organizational security measures to protect your personal 
            information, including SSL encryption for data transmission, secure servers, and regular security 
            audits. However, no method of transmission over the Internet is 100% secure, and we cannot 
            guarantee absolute security.
          </p>

          <h2 className="text-xl font-bold text-gray-900 mb-4">6. Cookies and Tracking</h2>
          <p className="text-gray-600 mb-6">
            We use cookies and similar tracking technologies to improve your browsing experience, analyze 
            website traffic, and personalize content. You can control cookie preferences through your 
            browser settings. Disabling cookies may affect website functionality.
          </p>

          <h2 className="text-xl font-bold text-gray-900 mb-4">7. Your Rights</h2>
          <p className="text-gray-600 mb-4">You have the right to:</p>
          <ul className="list-disc list-inside text-gray-600 mb-6 space-y-2">
            <li>Access your personal data</li>
            <li>Correct inaccurate information</li>
            <li>Request deletion of your data</li>
            <li>Opt-out of marketing communications</li>
            <li>Withdraw consent at any time</li>
          </ul>

          <h2 className="text-xl font-bold text-gray-900 mb-4">8. Data Retention</h2>
          <p className="text-gray-600 mb-6">
            We retain your personal information for as long as necessary to fulfill the purposes outlined 
            in this Privacy Policy, unless a longer retention period is required by law. Order information 
            is typically retained for 7 years for tax and legal purposes.
          </p>

          <h2 className="text-xl font-bold text-gray-900 mb-4">9. Children's Privacy</h2>
          <p className="text-gray-600 mb-6">
            Our website is not intended for children under 18 years of age. We do not knowingly collect 
            personal information from children. If you believe we have collected information from a child, 
            please contact us immediately.
          </p>

          <h2 className="text-xl font-bold text-gray-900 mb-4">10. Changes to This Policy</h2>
          <p className="text-gray-600 mb-6">
            We may update this Privacy Policy from time to time. Changes will be posted on this page with 
            an updated revision date. We encourage you to review this policy periodically.
          </p>

          <h2 className="text-xl font-bold text-gray-900 mb-4">11. Contact Us</h2>
          <p className="text-gray-600 mb-4">
            If you have questions about this Privacy Policy or our data practices, please contact us:
          </p>
          <ul className="list-none text-gray-600 space-y-2">
            <li><strong>Email:</strong> {siteConfig.site.contact.email}</li>
            <li><strong>Phone:</strong> {siteConfig.site.contact.phone}</li>
            <li><strong>Business Hours:</strong> {siteConfig.site.contact.hours}</li>
          </ul>
        </div>
      </div>
    </PageLayout>
  );
};
