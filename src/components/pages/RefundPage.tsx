import React from 'react';
import { Icon } from '../icons/Icon';
import { PageLayout } from './PageLayout';

interface RefundPageProps {
  onBack: () => void;
}

export const RefundPage: React.FC<RefundPageProps> = ({ onBack }) => {
  const refundSteps = [
    { step: 1, title: 'Initiate Return', description: 'Contact our support team or use the return form within 30 days of delivery' },
    { step: 2, title: 'Pack the Item', description: 'Pack the product in its original packaging with all accessories' },
    { step: 3, title: 'Schedule Pickup', description: 'We\'ll arrange a free pickup from your address' },
    { step: 4, title: 'Receive Refund', description: 'Get your refund within 5-7 business days after we receive the item' },
  ];

  return (
    <PageLayout title="Returns & Refunds" subtitle="Our hassle-free return policy" icon="refresh" onBack={onBack}>
      {/* Guarantee Banner */}
      <div className="bg-gradient-to-r from-green-500 to-emerald-600 rounded-2xl p-6 md:p-8 mb-8 text-white">
        <div className="flex flex-col md:flex-row items-center gap-6">
          <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
            <Icon name="shield" size={40} className="text-white" />
          </div>
          <div className="text-center md:text-left">
            <h2 className="text-2xl font-bold mb-2">30-Day Money Back Guarantee</h2>
            <p className="text-green-100">
              Not satisfied with your purchase? No worries! Return it within 30 days for a full refund. 
              No questions asked, no hassle involved.
            </p>
          </div>
        </div>
      </div>

      {/* Return Process */}
      <div className="bg-white rounded-2xl p-6 md:p-8 mb-8">
        <h2 className="text-xl font-bold text-gray-900 mb-6">How to Return</h2>
        
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {refundSteps.map((item) => (
            <div key={item.step} className="relative">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 bg-indigo-600 text-white rounded-full flex items-center justify-center font-bold">
                  {item.step}
                </div>
                {item.step < 4 && (
                  <div className="hidden lg:block flex-1 h-0.5 bg-indigo-200" />
                )}
              </div>
              <h3 className="font-semibold text-gray-900 mb-1">{item.title}</h3>
              <p className="text-sm text-gray-600">{item.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Policy Details */}
      <div className="bg-white rounded-2xl p-6 md:p-8 mb-8">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Refund Policy Details</h2>
        
        <div className="space-y-6">
          <div>
            <h3 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
              <Icon name="check-circle" size={18} className="text-green-500" />
              Eligible for Return
            </h3>
            <ul className="text-gray-600 space-y-2 ml-6">
              <li>• Products returned within 30 days of delivery</li>
              <li>• Items in original, unused condition with tags attached</li>
              <li>• Products with manufacturing defects</li>
              <li>• Wrong items delivered</li>
              <li>• Damaged products (with photo evidence)</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
              <Icon name="x" size={18} className="text-red-500" />
              Not Eligible for Return
            </h3>
            <ul className="text-gray-600 space-y-2 ml-6">
              <li>• Products returned after 30 days</li>
              <li>• Items that have been used or washed</li>
              <li>• Products without original packaging</li>
              <li>• Items damaged due to misuse</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
              <Icon name="clock" size={18} className="text-indigo-500" />
              Refund Timeline
            </h3>
            <div className="bg-gray-50 rounded-xl p-4 ml-6">
              <table className="w-full text-sm">
                <tbody>
                  <tr className="border-b border-gray-200">
                    <td className="py-2 text-gray-600">Inspection</td>
                    <td className="py-2 text-gray-900 font-medium text-right">1-2 business days</td>
                  </tr>
                  <tr className="border-b border-gray-200">
                    <td className="py-2 text-gray-600">Refund Processing</td>
                    <td className="py-2 text-gray-900 font-medium text-right">2-3 business days</td>
                  </tr>
                  <tr className="border-b border-gray-200">
                    <td className="py-2 text-gray-600">Bank Credit (UPI/Cards)</td>
                    <td className="py-2 text-gray-900 font-medium text-right">3-5 business days</td>
                  </tr>
                  <tr>
                    <td className="py-2 text-gray-900 font-semibold">Total Time</td>
                    <td className="py-2 text-indigo-600 font-bold text-right">5-10 business days</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
              <Icon name="credit-card" size={18} className="text-purple-500" />
              Refund Methods
            </h3>
            <ul className="text-gray-600 space-y-2 ml-6">
              <li>• <strong>Original Payment Method:</strong> Refund to the card/UPI used for purchase</li>
              <li>• <strong>Bank Transfer:</strong> Direct transfer to your bank account</li>
              <li>• <strong>Store Credit:</strong> Instant credit for future purchases (optional)</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Exchange Option */}
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 md:p-8 mb-8">
        <div className="flex flex-col md:flex-row items-start gap-4">
          <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center flex-shrink-0">
            <Icon name="refresh" size={24} className="text-amber-600" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 mb-2">Prefer an Exchange?</h3>
            <p className="text-gray-600 mb-4">
              If you received a defective product or wrong size, we can arrange for a free exchange instead of a refund. 
              Contact our support team to initiate an exchange request.
            </p>
            <button className="px-4 py-2 bg-amber-600 text-white font-medium rounded-lg hover:bg-amber-700 transition-colors">
              Request Exchange
            </button>
          </div>
        </div>
      </div>

      {/* Contact CTA */}
      <div className="bg-white rounded-2xl p-6 md:p-8 text-center">
        <h2 className="text-xl font-bold text-gray-900 mb-2">Need to Initiate a Return?</h2>
        <p className="text-gray-600 mb-6">
          Contact our support team and we'll guide you through the process.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button className="px-6 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2">
            <Icon name="mail" size={20} />
            Email Support
          </button>
          <button className="px-6 py-3 bg-green-600 text-white font-semibold rounded-xl hover:bg-green-700 transition-colors flex items-center justify-center gap-2">
            <Icon name="whatsapp" size={20} />
            WhatsApp Support
          </button>
        </div>
      </div>
    </PageLayout>
  );
};
