import React, { useState, useEffect, useRef } from 'react';
import { Icon } from './icons/Icon';
import { siteConfig } from '../config/siteConfig';
import { useBundle } from '../context/BundleContext';
import { useCart } from '../context/CartContext';
import { notifyStickyBuyBar } from '../hooks/useStickyBuyBar';
import { redirectToCheckout, getCachedProduct } from '../services/shopify';

interface StickyBarProps {
  variantId?: string;
  isLoading?: boolean;
}

export const StickyBar: React.FC<StickyBarProps> = ({ variantId, isLoading: pageLoading }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isBuyingNow, setIsBuyingNow] = useState(false);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);
  const bundle = useBundle();
  const cart = useCart();

  // Get prices from bundle context
  const currentPrice = bundle.totalPrice;
  const originalPrice = bundle.totalOriginalPrice;
  const savings = originalPrice - currentPrice;
  const discountPercent = bundle.savingsPercent;
  const selectedBundle = bundle.selectedBundle;

  useEffect(() => {
    const handleScroll = () => {
      // Show sticky bar when scrolled past product section
      const productSection = document.getElementById('product');
      if (productSection) {
        const rect = productSection.getBoundingClientRect();
        setIsVisible(rect.top < -200);
      } else {
        setIsVisible(window.scrollY > 600);
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    notifyStickyBuyBar({ visible: isVisible, height: 76 });
    return () => {
      notifyStickyBuyBar({ visible: false, height: 0 });
    };
  }, [isVisible]);

  const handleAddToCart = async () => {
    if (isAddingToCart || pageLoading) return;
    
    setIsAddingToCart(true);
    try {
      const shopifyProduct = getCachedProduct();
      const totalQuantity = selectedBundle.quantity;
      
      cart.addItem({
        product: {
          id: shopifyProduct?.id || 'cervicalpro-flagship',
          name: siteConfig.product.title,
          slug: 'cervicalpro-traction-device',
          base_price: bundle.pricePerItem || 1499,
          compare_at_price: bundle.shopifyCompareAtPrice || 3999,
          primary_image: siteConfig.product.images[0]?.url,
        },
        quantity: totalQuantity,
        imageUrl: siteConfig.product.images[0]?.url,
      });
    } catch (error) {
      console.error('Failed to add to cart:', error);
    } finally {
      setIsAddingToCart(false);
    }
  };

  const handleBuyNow = async () => {
    if (!variantId || isBuyingNow || pageLoading) return;
    
    setIsBuyingNow(true);
    try {
      await redirectToCheckout(variantId, selectedBundle.quantity);
    } catch (error) {
      console.error('Checkout failed:', error);
      setIsBuyingNow(false);
    }
  };

  if (!isVisible) return null;

  const isDisabled = pageLoading || !variantId;

  return (
    <>
      {/* Desktop Sticky Bar */}
      <div className="hidden md:block fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-[0_-4px_20px_rgba(0,0,0,0.1)] z-40 transform transition-transform duration-300">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between gap-4">
            {/* Product Info */}
            <div className="flex items-center gap-4">
              <img
                src={siteConfig.product.images[0].url}
                alt={siteConfig.product.title}
                className="w-12 h-12 object-cover rounded-lg"
              />
              <div>
                <h4 className="font-semibold text-gray-900 text-sm line-clamp-1">
                  {siteConfig.product.title}
                </h4>
                <div className="flex items-center gap-2 text-xs text-gray-600">
                  <span className="text-indigo-600 font-medium">{selectedBundle.name}</span>
                  <span className="text-gray-300">|</span>
                  <Icon name="truck" size={12} className="text-green-600" />
                  Free Shipping
                  <span className="text-gray-300">|</span>
                  <Icon name="shield" size={12} className="text-green-600" />
                  Secure Checkout
                </div>
              </div>
            </div>

            {/* Price & Actions */}
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="flex items-center gap-2">
                  <span className="text-xl font-bold text-indigo-600">
                    ₹{currentPrice.toLocaleString('en-IN')}
                  </span>
                  {savings > 0 && (
                    <span className="text-sm text-gray-400 line-through">
                      ₹{originalPrice.toLocaleString('en-IN')}
                    </span>
                  )}
                </div>
                {savings > 0 && (
                  <span className="text-xs text-green-600">
                    Save ₹{savings.toLocaleString('en-IN')} ({discountPercent}% OFF)
                  </span>
                )}
              </div>

              {/* Add to Cart Button */}
              <button
                onClick={handleAddToCart}
                disabled={isAddingToCart || isDisabled}
                className={`px-4 py-2.5 border-2 border-indigo-600 text-indigo-600 font-semibold rounded-lg hover:bg-indigo-50 transition-colors flex items-center gap-2 ${
                  isAddingToCart || isDisabled ? 'opacity-70' : ''
                }`}
              >
                {isAddingToCart ? (
                  <>
                    <div className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                    Adding...
                  </>
                ) : (
                  <>
                    <Icon name="cart" size={18} />
                    Add to Cart
                  </>
                )}
              </button>

              {/* Buy Now Button */}
              <button
                onClick={handleBuyNow}
                disabled={isBuyingNow || isDisabled}
                className={`px-6 py-2.5 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition-colors flex items-center gap-2 ${
                  isBuyingNow || isDisabled ? 'opacity-70' : ''
                }`}
              >
                {(isBuyingNow || pageLoading) ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    {pageLoading ? 'Loading...' : 'Processing...'}
                  </>
                ) : (
                  <>
                    <Icon name="zap" size={18} />
                    Buy Now
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-[0_-4px_20px_rgba(0,0,0,0.1)] z-40 pb-safe">
        <div className="px-3 py-2">
          <div className="flex items-center justify-between gap-2">
            {/* Price */}
            <div className="flex-shrink-0">
              <div className="flex items-center gap-1.5">
                <span className="text-lg font-bold text-indigo-600">
                  ₹{currentPrice.toLocaleString('en-IN')}
                </span>
                {savings > 0 && (
                  <span className="px-1 py-0.5 bg-red-100 text-red-600 text-[10px] font-semibold rounded">
                    {discountPercent}% OFF
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1 text-[10px] text-gray-500">
                <span className="text-indigo-600 font-medium">{selectedBundle.name}</span>
                <span className="mx-1">•</span>
                <Icon name="truck" size={10} className="text-green-600" />
                Free Shipping
              </div>
            </div>

            {/* Buttons */}
            <div className="flex items-center gap-2">
              {/* Add to Cart - Icon only on mobile */}
              <button
                onClick={handleAddToCart}
                disabled={isAddingToCart || isDisabled}
                className={`p-2.5 border-2 border-indigo-600 text-indigo-600 rounded-lg hover:bg-indigo-50 transition-colors ${
                  isAddingToCart || isDisabled ? 'opacity-70' : ''
                }`}
                aria-label="Add to Cart"
              >
                {isAddingToCart ? (
                  <div className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Icon name="cart" size={20} />
                )}
              </button>

              {/* Buy Now Button */}
              <button
                onClick={handleBuyNow}
                disabled={isBuyingNow || isDisabled}
                className={`flex-1 min-w-[120px] py-2.5 bg-indigo-600 text-white font-semibold text-sm rounded-lg hover:bg-indigo-700 transition-colors flex items-center justify-center gap-1.5 ${
                  isBuyingNow || isDisabled ? 'opacity-70' : ''
                }`}
              >
                {(isBuyingNow || pageLoading) ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    {pageLoading ? 'Loading...' : 'Processing...'}
                  </>
                ) : (
                  <>
                    <Icon name="zap" size={16} />
                    Buy Now
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default StickyBar;
