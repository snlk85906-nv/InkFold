import { useState, useEffect } from 'react';
import { Icon, IconName } from './icons/Icon';
import { Container } from './ui/Container';
import { Button } from './ui/Button';
import { siteConfig } from '../config/siteConfig';
import { fetchProduct, ShopifyProduct, shopifyConfig } from '../services/shopify';

export function HeroSection() {
  const { hero, product } = siteConfig;
  const [imageLoaded, setImageLoaded] = useState(false);
  const [shopifyProduct, setShopifyProduct] = useState<ShopifyProduct | null>(null);

  // Fetch Shopify product for hero image and description
  useEffect(() => {
    async function loadProduct() {
      if (shopifyConfig.enabled) {
        try {
          const productData = await fetchProduct();
          if (productData) {
            setShopifyProduct(productData);
          }
        } catch (err) {
          console.error('Failed to load Shopify product for hero:', err);
        }
      }
    }
    loadProduct();
  }, []);

  // Get price from product config (or Shopify if available)
  const currentPrice = shopifyProduct?.variants[0]?.price?.amount
    ? parseFloat(shopifyProduct.variants[0].price.amount)
    : product.pricing.currentPrice;
  const originalPrice = shopifyProduct?.variants[0]?.compareAtPrice?.amount
    ? parseFloat(shopifyProduct.variants[0].compareAtPrice.amount)
    : product.pricing.originalPrice;
  const discount = originalPrice > currentPrice
    ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
    : 0;

  // Get hero image (Shopify first, then fallback)
  const heroImage = shopifyProduct?.images?.[0]?.url || hero.image.src;
  const heroImageAlt = shopifyProduct?.images?.[0]?.altText || hero.image.alt;

  // Get product description from Shopify
  const productDescription = shopifyProduct?.description || hero.subtitle;

  return (
    <section id="home" className="relative min-h-screen flex items-center overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-50 to-slate-100">
        {/* Dot Pattern */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, #000 1px, transparent 1px)`,
            backgroundSize: '24px 24px',
          }}
        />

        {/* Floating Shapes */}
        <div className="absolute top-20 right-20 w-64 h-64 bg-indigo-500/5 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-20 left-20 w-96 h-96 bg-green-500/5 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/2 left-1/3 w-48 h-48 bg-amber-500/5 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }} />
      </div>

      <Container className="relative z-10 py-16 md:py-20 lg:py-0 px-[15px]">
        <div className="grid lg:grid-cols-2 gap-8 md:gap-12 lg:gap-16 items-center">
          {/* Content */}
          <div className="order-2 lg:order-1 text-center lg:text-left">
            {/* Badge */}
            {hero.badge && (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 md:px-4 md:py-2 bg-gradient-to-r from-indigo-100 to-green-100 rounded-full mb-4 md:mb-6 animate-fade-in">
                <span className="text-base md:text-lg">{hero.badge.icon}</span>
                <span className="text-xs md:text-sm font-semibold text-indigo-600">{hero.badge.text}</span>
              </div>
            )}

            {/* Title */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold text-gray-900 leading-tight mb-4 md:mb-6">
              {hero.title.line1}{' '}
              <span className="bg-gradient-to-r from-indigo-500 to-green-500 bg-clip-text text-transparent">
                {hero.title.highlight}
              </span>
              <br />
              {hero.title.line2}
            </h1>

            {/* Subtitle / Product Description from Shopify */}
            <p className="text-sm md:text-base lg:text-lg text-gray-600 mb-4 md:mb-6 max-w-lg mx-auto lg:mx-0 line-clamp-3">
              {productDescription}
            </p>

            {/* Features */}
            {hero.features && hero.features.length > 0 && (
              <div className="flex flex-wrap justify-center lg:justify-start gap-2 md:gap-4 mb-6 md:mb-8">
                {hero.features.map((feature, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-1.5 md:gap-2 text-xs md:text-sm text-gray-700"
                  >
                    <div className="w-4 h-4 md:w-5 md:h-5 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                      <Icon name="check" size={10} className="text-green-600" />
                    </div>
                    <span>{feature}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Pricing */}
            <div className="flex items-center justify-center lg:justify-start gap-2 md:gap-4 mb-6 md:mb-8">
              <span className="text-2xl md:text-3xl font-bold text-indigo-600">
                {product.pricing.currency}{currentPrice.toLocaleString()}
              </span>
              {originalPrice > currentPrice && (
                <>
                  <span className="text-base md:text-lg text-gray-400 line-through">
                    {product.pricing.currency}{originalPrice.toLocaleString()}
                  </span>
                  <span className="px-1.5 py-0.5 md:px-2 md:py-1 bg-red-100 text-red-600 text-xs md:text-sm font-semibold rounded">
                    {discount}% OFF
                  </span>
                </>
              )}
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 md:gap-4 mb-8 md:mb-10">
              <Button
                variant="primary"
                size="lg"
                href={hero.cta.primary.url}
                icon={hero.cta.primary.icon}
                className="w-full sm:w-auto min-w-[160px] md:min-w-[180px] shadow-lg shadow-indigo-500/30 hover:shadow-xl hover:shadow-indigo-500/40 text-sm md:text-base"
              >
                {hero.cta.primary.text}
              </Button>


            </div>

            {/* Stats - Beautified with icons and better styling */}
            {hero.stats && hero.stats.length > 0 && (
              <div className="grid grid-cols-3 gap-3 md:gap-6 pt-6 border-t border-gray-200">
                {hero.stats.map((stat, index) => {
                  const statIcons: IconName[] = ['user', 'star-filled', 'shield'];
                  const statColors = ['bg-indigo-100 text-indigo-600', 'bg-amber-100 text-amber-600', 'bg-green-100 text-green-600'];
                  const iconIndex = index % statIcons.length;
                  const colorIndex = index % statColors.length;
                  return (
                    <div key={index} className="text-center flex flex-col items-center gap-2">
                      <div className={`w-10 h-10 md:w-12 md:h-12 rounded-xl ${statColors[colorIndex]} flex items-center justify-center`}>
                        <Icon name={statIcons[iconIndex]} size={18} />
                      </div>
                      <div>
                        <div className="text-lg md:text-2xl font-bold text-gray-900">{stat.value}</div>
                        <div className="text-[10px] md:text-xs text-gray-500">{stat.label}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Image */}
          <div className="order-1 lg:order-2 relative">
            <div className="relative aspect-square max-w-[280px] md:max-w-lg mx-auto">
              {/* Glow Effect */}
              <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/20 to-green-500/20 rounded-2xl md:rounded-3xl blur-3xl scale-90" />

              {/* Image Container */}
              <div className="relative rounded-2xl md:rounded-3xl overflow-hidden bg-white shadow-2xl">
                {!imageLoaded && (
                  <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
                    <div className="w-10 h-10 md:w-12 md:h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                  </div>
                )}
                <img
                  src={heroImage}
                  alt={heroImageAlt}
                  className={`w-full h-full object-cover transition-opacity duration-500 ${imageLoaded ? 'opacity-100' : 'opacity-0'
                    }`}
                  onLoad={() => setImageLoaded(true)}
                />
              </div>

              {/* Floating Badges - Hidden on small mobile */}
              {hero.floatingBadges && hero.floatingBadges.map((badge, index) => (
                <div
                  key={index}
                  className={`absolute hidden sm:flex ${badge.position === 'top-right' ? '-top-2 -right-2 md:-top-4 md:-right-4' : '-bottom-2 -left-2 md:-bottom-4 md:-left-4'
                    } bg-white rounded-lg md:rounded-xl shadow-lg p-2 md:p-3 items-center gap-2 md:gap-3 animate-float`}
                  style={{ animationDelay: `${index * 0.5}s` }}
                >
                  <div className={`w-8 h-8 md:w-10 md:h-10 rounded-lg flex items-center justify-center ${index === 0 ? 'bg-blue-100 text-blue-600' : 'bg-amber-100 text-amber-600'
                    }`}>
                    <Icon name={badge.icon as IconName} size={16} />
                  </div>
                  <div>
                    <div className="text-xs md:text-sm font-semibold text-gray-900">{badge.title}</div>
                    <div className="text-[10px] md:text-xs text-gray-500">{badge.subtitle}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Container>

      {/* Scroll Indicator - Hidden on mobile */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 hidden md:flex flex-col items-center gap-2 animate-bounce">
        <span className="text-xs text-gray-400 uppercase tracking-widest">Scroll</span>
        <Icon name="chevron-down" size={20} className="text-gray-400" />
      </div>
    </section>
  );
}
