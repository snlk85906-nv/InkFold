import React from 'react';
import { Icon } from '../icons/Icon';
import { PageLayout } from './PageLayout';

interface ShippingPageProps {
  onBack: () => void;
}

export const ShippingPage: React.FC<ShippingPageProps> = ({ onBack }) => {
  const shippingZones = [
    { zone: 'Metro Cities', cities: 'Mumbai, Delhi, Bangalore, Chennai, Hyderabad, Kolkata', time: '3-5 days', cost: 'Free' },
    { zone: 'Tier 1 Cities', cities: 'Pune, Ahmedabad, Jaipur, Lucknow, Chandigarh', time: '4-6 days', cost: 'Free' },
    { zone: 'Tier 2 Cities', cities: 'All other major cities', time: '5-7 days', cost: 'Free' },
    { zone: 'Remote Areas', cities: 'Rural and remote locations', time: '7-10 days', cost: 'Free' },
  ];

  const shippingHighlights = [
    { icon: 'truck' as const, title: 'Free Shipping', description: 'On all orders, no minimum purchase required' },
    { icon: 'package' as const, title: 'Secure Packaging', description: 'Every order is carefully packed to prevent damage' },
    { icon: 'shield' as const, title: 'Insured Delivery', description: 'All shipments are insured against loss or damage' },
    { icon: 'clock' as const, title: 'Real-time Tracking', description: 'Track your order every step of the way' },
  ];

  return (
    <PageLayout title="Shipping Information" subtitle="Delivery details and policies" icon="truck" onBack={onBack}>
      {/* Highlights */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {shippingHighlights.map((item, index) => (
          <div key={index} className="bg-white rounded-xl p-5 text-center">
            <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center mx-auto mb-3">
              <Icon name={item.icon} size={24} className="text-indigo-600" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-1">{item.title}</h3>
            <p className="text-sm text-gray-600">{item.description}</p>
          </div>
        ))}
      </div>

      {/* Delivery Times Table */}
      <div className="bg-white rounded-2xl p-6 md:p-8 mb-8">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Delivery Times by Region</h2>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-semibold text-gray-900">Zone</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-900">Coverage</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-900">Delivery Time</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-900">Cost</th>
              </tr>
            </thead>
            <tbody>
              {shippingZones.map((zone, index) => (
                <tr key={index} className="border-b border-gray-100 last:border-0">
                  <td className="py-4 px-4">
                    <span className="font-medium text-gray-900">{zone.zone}</span>
                  </td>
                  <td className="py-4 px-4">
                    <span className="text-gray-600 text-sm">{zone.cities}</span>
                  </td>
                  <td className="py-4 px-4">
                    <span className="inline-flex items-center gap-1 text-gray-900">
                      <Icon name="clock" size={14} className="text-gray-400" />
                      {zone.time}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-700 text-sm font-medium rounded">
                      {zone.cost}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* FAQ Section */}
      <div className="bg-white rounded-2xl p-6 md:p-8 mb-8">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Shipping FAQ</h2>
        
        <div className="space-y-6">
          <div>
            <h3 className="font-semibold text-gray-900 mb-2">How do I track my order?</h3>
            <p className="text-gray-600">
              Once your order ships, you'll receive an email with a tracking number. You can also track your order 
              using our Track Order page by entering your order number or email address.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 mb-2">What are the delivery hours?</h3>
            <p className="text-gray-600">
              Deliveries are typically made between 9 AM and 8 PM on business days. Our delivery partners may 
              contact you before delivery to confirm availability.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 mb-2">What if I'm not home during delivery?</h3>
            <p className="text-gray-600">
              If you're not available, the delivery partner will attempt delivery the next business day. After 
              3 failed attempts, the package will be returned to our warehouse and a refund will be initiated.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 mb-2">Do you ship internationally?</h3>
            <p className="text-gray-600">
              Currently, we only ship within India. We're working on expanding our delivery network to serve 
              customers internationally. Stay tuned for updates!
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 mb-2">Can I change my delivery address after ordering?</h3>
            <p className="text-gray-600">
              Address changes are possible before the order is shipped. Please contact our support team immediately 
              if you need to update your delivery address.
            </p>
          </div>
        </div>
      </div>

      {/* Contact CTA */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl p-6 md:p-8 text-center text-white">
        <h2 className="text-xl font-bold mb-2">Have Questions About Shipping?</h2>
        <p className="text-indigo-100 mb-6">Our support team is here to help you with any shipping inquiries.</p>
        <button 
          onClick={() => window.location.hash = '#contact'}
          className="px-6 py-3 bg-white text-indigo-600 font-semibold rounded-xl hover:bg-indigo-50 transition-colors"
        >
          Contact Support
        </button>
      </div>
    </PageLayout>
  );
};
