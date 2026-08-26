import React, { useState } from 'react';
import { Icon } from '../icons/Icon';
import { PageLayout } from './PageLayout';

interface TrackOrderPageProps {
  onBack: () => void;
}

type OrderStatus = 'placed' | 'processing' | 'shipped' | 'out-for-delivery' | 'delivered';

interface OrderData {
  orderNumber: string;
  status: OrderStatus;
  placedDate: string;
  estimatedDelivery: string;
  items: { name: string; quantity: number; price: number }[];
  timeline: { status: string; date: string; time: string; completed: boolean }[];
  trackingNumber?: string;
  carrier?: string;
}

export const TrackOrderPage: React.FC<TrackOrderPageProps> = ({ onBack }) => {
  const [searchValue, setSearchValue] = useState('');
  const [searchType, setSearchType] = useState<'order' | 'email' | 'phone'>('order');
  const [isSearching, setIsSearching] = useState(false);
  const [orderData, setOrderData] = useState<OrderData | null>(null);
  const [notFound, setNotFound] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchValue.trim()) return;

    setIsSearching(true);
    setNotFound(false);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Mock data for demo
    if (searchValue.toLowerCase().includes('12345') || searchValue.includes('@')) {
      setOrderData({
        orderNumber: '#ORD-12345',
        status: 'shipped',
        placedDate: 'January 15, 2025',
        estimatedDelivery: 'January 20-22, 2025',
        items: [
          { name: 'Premium Chenille Shoe Washing Bag', quantity: 2, price: 1799 },
        ],
        trackingNumber: 'SHIP123456789IN',
        carrier: 'BlueDart',
        timeline: [
          { status: 'Order Placed', date: 'Jan 15', time: '10:30 AM', completed: true },
          { status: 'Order Confirmed', date: 'Jan 15', time: '10:35 AM', completed: true },
          { status: 'Processing', date: 'Jan 16', time: '9:00 AM', completed: true },
          { status: 'Shipped', date: 'Jan 17', time: '2:30 PM', completed: true },
          { status: 'Out for Delivery', date: 'Jan 20', time: '-', completed: false },
          { status: 'Delivered', date: '-', time: '-', completed: false },
        ],
      });
    } else {
      setNotFound(true);
      setOrderData(null);
    }
    
    setIsSearching(false);
  };

  const getStatusColor = (status: OrderStatus) => {
    switch (status) {
      case 'placed':
        return 'bg-blue-100 text-blue-700';
      case 'processing':
        return 'bg-amber-100 text-amber-700';
      case 'shipped':
        return 'bg-purple-100 text-purple-700';
      case 'out-for-delivery':
        return 'bg-orange-100 text-orange-700';
      case 'delivered':
        return 'bg-green-100 text-green-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <PageLayout title="Track Order" subtitle="Check your order status" icon="box" onBack={onBack}>
      {/* Search Form */}
      <div className="bg-white rounded-2xl p-6 md:p-8 mb-8">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">Find Your Order</h2>
        
        {/* Search Type Tabs */}
        <div className="flex gap-2 mb-6">
          {[
            { id: 'order' as const, label: 'Order Number', icon: 'package' as const },
            { id: 'email' as const, label: 'Email', icon: 'mail' as const },
            { id: 'phone' as const, label: 'Phone', icon: 'phone' as const },
          ].map((type) => (
            <button
              key={type.id}
              onClick={() => setSearchType(type.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                searchType === type.id
                  ? 'bg-indigo-100 text-indigo-700'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <Icon name={type.icon} size={16} />
              <span className="hidden sm:inline">{type.label}</span>
            </button>
          ))}
        </div>

        <form onSubmit={handleSearch} className="flex gap-3">
          <div className="flex-1 relative">
            <Icon 
              name="search" 
              size={20} 
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" 
            />
            <input
              type={searchType === 'email' ? 'email' : 'text'}
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder={
                searchType === 'order' 
                  ? 'Enter order number (e.g., #ORD-12345)' 
                  : searchType === 'email'
                  ? 'Enter your email address'
                  : 'Enter your phone number'
              }
              className="w-full pl-12 pr-4 py-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <button
            type="submit"
            disabled={isSearching || !searchValue.trim()}
            className="px-8 py-4 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {isSearching ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Icon name="search" size={20} />
            )}
            <span className="hidden sm:inline">Track</span>
          </button>
        </form>

        {/* Not Found Message */}
        {notFound && (
          <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
            <Icon name="alert-triangle" size={20} className="text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-red-800">Order not found</p>
              <p className="text-sm text-red-600 mt-1">
                Please check your order number and try again. If you continue to have issues, 
                please <button className="underline">contact support</button>.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Order Details */}
      {orderData && (
        <div className="space-y-6">
          {/* Order Summary */}
          <div className="bg-white rounded-2xl p-6 md:p-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <h2 className="text-xl font-bold text-gray-900">{orderData.orderNumber}</h2>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium capitalize ${getStatusColor(orderData.status)}`}>
                    {orderData.status.replace('-', ' ')}
                  </span>
                </div>
                <p className="text-gray-500">Placed on {orderData.placedDate}</p>
              </div>
              
              <div className="flex items-center gap-3 px-4 py-3 bg-green-50 rounded-xl">
                <Icon name="truck" size={24} className="text-green-600" />
                <div>
                  <p className="text-sm text-green-700">Estimated Delivery</p>
                  <p className="font-semibold text-green-800">{orderData.estimatedDelivery}</p>
                </div>
              </div>
            </div>

            {/* Tracking Info */}
            {orderData.trackingNumber && (
              <div className="p-4 bg-gray-50 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
                <div>
                  <p className="text-sm text-gray-600">Tracking Number</p>
                  <p className="font-mono font-semibold text-gray-900">{orderData.trackingNumber}</p>
                  <p className="text-sm text-gray-500">via {orderData.carrier}</p>
                </div>
                <button className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors flex items-center gap-2">
                  <Icon name="external-link" size={16} />
                  Track on {orderData.carrier}
                </button>
              </div>
            )}

            {/* Timeline */}
            <h3 className="font-semibold text-gray-900 mb-4">Order Timeline</h3>
            <div className="relative">
              {orderData.timeline.map((step, index) => (
                <div key={index} className="flex gap-4 pb-6 last:pb-0">
                  <div className="flex flex-col items-center">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      step.completed 
                        ? 'bg-green-500' 
                        : 'bg-gray-200'
                    }`}>
                      {step.completed ? (
                        <Icon name="check" size={16} className="text-white" />
                      ) : (
                        <div className="w-2 h-2 bg-gray-400 rounded-full" />
                      )}
                    </div>
                    {index < orderData.timeline.length - 1 && (
                      <div className={`w-0.5 flex-1 mt-2 ${
                        step.completed ? 'bg-green-500' : 'bg-gray-200'
                      }`} />
                    )}
                  </div>
                  <div className="flex-1 pb-2">
                    <p className={`font-medium ${step.completed ? 'text-gray-900' : 'text-gray-400'}`}>
                      {step.status}
                    </p>
                    <p className={`text-sm ${step.completed ? 'text-gray-500' : 'text-gray-300'}`}>
                      {step.date} {step.time !== '-' && `• ${step.time}`}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Order Items */}
          <div className="bg-white rounded-2xl p-6 md:p-8">
            <h3 className="font-semibold text-gray-900 mb-4">Order Items</h3>
            <div className="space-y-4">
              {orderData.items.map((item, index) => (
                <div key={index} className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl">
                  <div className="w-16 h-16 bg-gray-200 rounded-lg" />
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">{item.name}</p>
                    <p className="text-sm text-gray-500">Qty: {item.quantity}</p>
                  </div>
                  <p className="font-semibold text-gray-900">₹{item.price.toLocaleString()}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Need Help */}
          <div className="bg-indigo-50 rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center">
                <Icon name="help-circle" size={24} className="text-indigo-600" />
              </div>
              <div>
                <p className="font-semibold text-gray-900">Need help with your order?</p>
                <p className="text-sm text-gray-600">Our support team is here to assist you</p>
              </div>
            </div>
            <button className="px-6 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors">
              Contact Support
            </button>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!orderData && !notFound && (
        <div className="text-center py-12">
          <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Icon name="box" size={40} className="text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Track your order</h3>
          <p className="text-gray-500 max-w-md mx-auto">
            Enter your order number, email, or phone number above to see the status of your order.
          </p>
        </div>
      )}
    </PageLayout>
  );
};
