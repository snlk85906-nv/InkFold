import React from 'react';
import { PageLayout } from './PageLayout';
import { siteConfig } from '../../config/siteConfig';

interface TermsPageProps {
  onBack: () => void;
}

export const TermsPage: React.FC<TermsPageProps> = ({ onBack }) => {
  const lastUpdated = 'January 15, 2025';

  return (
    <PageLayout title="Terms of Service" subtitle={`Last updated: ${lastUpdated}`} icon="file-text" onBack={onBack}>
      <div className="bg-white rounded-2xl p-6 md:p-8">
        <div className="prose prose-gray max-w-none">
          <h2 className="text-xl font-bold text-gray-900 mb-4">1. Acceptance of Terms</h2>
          <p className="text-gray-600 mb-6">
            By accessing and using the {siteConfig.site.name} website and services, you agree to be bound by 
            these Terms of Service. If you do not agree to these terms, please do not use our website or 
            services.
          </p>

          <h2 className="text-xl font-bold text-gray-900 mb-4">2. Products and Services</h2>
          <p className="text-gray-600 mb-6">
            We offer shoe care products for sale through our website. All products are subject to availability. 
            We reserve the right to discontinue any product at any time. Prices are subject to change without 
            notice. We make every effort to display accurate product colors and images, but we cannot guarantee 
            that your device's display will accurately reflect the actual product.
          </p>

          <h2 className="text-xl font-bold text-gray-900 mb-4">3. Orders and Payment</h2>
          <p className="text-gray-600 mb-4">When you place an order, you agree that:</p>
          <ul className="list-disc list-inside text-gray-600 mb-6 space-y-2">
            <li>You are at least 18 years old or have parental consent</li>
            <li>All information provided is accurate and complete</li>
            <li>You authorize us to charge your payment method for the total order amount</li>
            <li>We reserve the right to refuse or cancel any order for any reason</li>
            <li>Order confirmation does not guarantee product availability</li>
          </ul>

          <h2 className="text-xl font-bold text-gray-900 mb-4">4. Pricing and Payment</h2>
          <p className="text-gray-600 mb-6">
            All prices are displayed in Indian Rupees (INR) and include applicable taxes. We accept payment 
            via credit cards, debit cards, UPI, and Cash on Delivery (where available). Payment must be 
            received in full before order shipment. In case of pricing errors, we reserve the right to 
            cancel the order and refund any payment made.
          </p>

          <h2 className="text-xl font-bold text-gray-900 mb-4">5. Shipping and Delivery</h2>
          <p className="text-gray-600 mb-6">
            We currently ship within India only. Delivery times are estimates and not guaranteed. We are 
            not responsible for delays caused by shipping carriers, weather, or other factors beyond our 
            control. Risk of loss passes to you upon delivery to the carrier. Please refer to our Shipping 
            Policy for detailed information.
          </p>

          <h2 className="text-xl font-bold text-gray-900 mb-4">6. Returns and Refunds</h2>
          <p className="text-gray-600 mb-6">
            We offer a 30-day return policy for unused products in original packaging. Refunds will be 
            processed to the original payment method within 5-10 business days after receiving the returned 
            item. Please refer to our Refund Policy for complete details on returns and refunds.
          </p>

          <h2 className="text-xl font-bold text-gray-900 mb-4">7. Product Usage</h2>
          <p className="text-gray-600 mb-6">
            Our products are designed for specific uses as described in product descriptions and care 
            instructions. We are not responsible for damage resulting from misuse or failure to follow 
            care instructions. Always test on an inconspicuous area first. Not all products are suitable 
            for all shoe materials.
          </p>

          <h2 className="text-xl font-bold text-gray-900 mb-4">8. Intellectual Property</h2>
          <p className="text-gray-600 mb-6">
            All content on this website, including text, graphics, logos, images, and software, is the 
            property of {siteConfig.site.name} or its content suppliers and is protected by intellectual 
            property laws. You may not reproduce, distribute, modify, or create derivative works without 
            our express written permission.
          </p>

          <h2 className="text-xl font-bold text-gray-900 mb-4">9. User Conduct</h2>
          <p className="text-gray-600 mb-4">You agree not to:</p>
          <ul className="list-disc list-inside text-gray-600 mb-6 space-y-2">
            <li>Use the website for any unlawful purpose</li>
            <li>Attempt to gain unauthorized access to our systems</li>
            <li>Transmit viruses or malicious code</li>
            <li>Collect user information without consent</li>
            <li>Interfere with the website's operation</li>
            <li>Post false, misleading, or defamatory content</li>
          </ul>

          <h2 className="text-xl font-bold text-gray-900 mb-4">10. Limitation of Liability</h2>
          <p className="text-gray-600 mb-6">
            To the fullest extent permitted by law, {siteConfig.site.name} shall not be liable for any 
            indirect, incidental, special, consequential, or punitive damages arising from your use of 
            our website or products. Our total liability shall not exceed the amount paid by you for the 
            product in question.
          </p>

          <h2 className="text-xl font-bold text-gray-900 mb-4">11. Indemnification</h2>
          <p className="text-gray-600 mb-6">
            You agree to indemnify and hold harmless {siteConfig.site.name}, its officers, directors, 
            employees, and agents from any claims, damages, losses, or expenses arising from your use of 
            the website or violation of these Terms.
          </p>

          <h2 className="text-xl font-bold text-gray-900 mb-4">12. Governing Law</h2>
          <p className="text-gray-600 mb-6">
            These Terms shall be governed by and construed in accordance with the laws of India. Any 
            disputes arising from these Terms shall be subject to the exclusive jurisdiction of the 
            courts in [City], India.
          </p>

          <h2 className="text-xl font-bold text-gray-900 mb-4">13. Changes to Terms</h2>
          <p className="text-gray-600 mb-6">
            We reserve the right to modify these Terms at any time. Changes will be effective immediately 
            upon posting. Your continued use of the website after changes are posted constitutes acceptance 
            of the modified Terms.
          </p>

          <h2 className="text-xl font-bold text-gray-900 mb-4">14. Contact Information</h2>
          <p className="text-gray-600 mb-4">
            For questions about these Terms of Service, please contact us:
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
