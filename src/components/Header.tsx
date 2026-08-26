import { useState, useEffect } from 'react';
import { Icon } from './icons/Icon';
import { Container } from './ui/Container';
import { siteConfig } from '../config/siteConfig';
import { useCart } from '../context/CartContext';

export function Header() {
  const { header, site } = siteConfig;
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { itemCount, openCart } = useCart();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileMenuOpen]);

  return (
    <>
      <header
        className={`${header.sticky ? 'sticky top-0' : 'relative'} z-header transition-all duration-300 ${isScrolled
            ? 'bg-white/98 backdrop-blur-xl shadow-lg'
            : 'bg-white/95 backdrop-blur-md'
          }`}
      >
        <Container className="px-[15px]">
          <div className="flex items-center justify-between h-[64px] md:h-[72px]">
            {/* Logo */}
            <a href="#home" className="flex items-center gap-2 group">
              {site.logo.showIcon && (
                <div className="w-8 h-8 md:w-9 md:h-9 bg-gradient-to-br from-primary to-primary-dark rounded-lg flex items-center justify-center text-white shadow-md group-hover:shadow-lg transition-shadow">
                  <Icon name="eye-filled" size={18} className="text-white" />
                </div>
              )}
              <span className="text-lg md:text-xl font-extrabold tracking-tight text-gray-900 group-hover:text-primary transition-colors">
                {site.logo.text}
              </span>
            </a>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-8">
              {header.navigation.map((item) => (
                <a
                  key={item.url}
                  href={item.url}
                  className="text-sm font-medium text-gray-600 hover:text-primary transition-colors relative group"
                >
                  {item.label}
                  <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-primary transition-all group-hover:w-full" />
                </a>
              ))}
            </nav>

            {/* Actions */}
            <div className="flex items-center gap-2 md:gap-4">
              {/* Cart */}
              {header.showCart && (
                <button
                  onClick={openCart}
                  className="relative p-2 text-gray-600 hover:text-primary transition-colors"
                  aria-label="View cart"
                >
                  <Icon name="cart" size={22} />
                  {itemCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-primary text-white text-xs font-bold rounded-full flex items-center justify-center">
                      {itemCount}
                    </span>
                  )}
                </button>
              )}

              {/* Mobile Menu Toggle */}
              <button
                onClick={() => setIsMobileMenuOpen(true)}
                className="md:hidden p-2 text-gray-600 hover:text-primary transition-colors"
                aria-label="Open menu"
              >
                <Icon name="menu" size={24} />
              </button>
            </div>
          </div>
        </Container>
      </header>

      {/* Mobile Menu Overlay */}
      <div
        className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-mobile-menu-overlay transition-opacity duration-300 md:hidden ${isMobileMenuOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        onClick={() => setIsMobileMenuOpen(false)}
      />

      {/* Mobile Menu Slide Panel - Improved */}
      <div
        className={`fixed top-0 right-0 w-[85%] max-w-[320px] h-full bg-white z-mobile-menu transform transition-transform duration-300 ease-out md:hidden shadow-2xl ${isMobileMenuOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b bg-gradient-to-r from-primary/5 to-transparent">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-primary to-primary-dark rounded-lg flex items-center justify-center text-white">
                <Icon name="eye-filled" size={16} className="text-white" />
              </div>
              <span className="text-lg font-bold text-gray-900">{site.logo.text}</span>
            </div>
            <button
              onClick={() => setIsMobileMenuOpen(false)}
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors"
              aria-label="Close menu"
            >
              <Icon name="x" size={22} />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto py-2">
            {header.navigation.map((item, index) => (
              <a
                key={item.url}
                href={item.url}
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center justify-between px-5 py-3.5 text-gray-700 hover:bg-primary/5 hover:text-primary transition-colors border-b border-gray-50"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <span className="font-medium">{item.label}</span>
                <Icon name="chevron-right" size={16} className="text-gray-400" />
              </a>
            ))}

            {/* Additional quick links */}
            <div className="mt-4 px-5">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                Quick Links
              </p>
              <a
                href="#track"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-3 py-2.5 text-sm text-gray-600 hover:text-primary"
              >
                <Icon name="package" size={16} />
                Track Order
              </a>
              <a
                href="#shipping"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-3 py-2.5 text-sm text-gray-600 hover:text-primary"
              >
                <Icon name="truck" size={16} />
                Shipping Info
              </a>
              <a
                href="#refund"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-3 py-2.5 text-sm text-gray-600 hover:text-primary"
              >
                <Icon name="refresh" size={16} />
                Returns & Refunds
              </a>
            </div>
          </nav>

          {/* Contact Info */}
          {header.mobileMenu.showContact && (
            <div className="p-4 border-t bg-gray-50">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                Need Help?
              </p>
              <a
                href={`mailto:${site.contact.email}`}
                className="flex items-center gap-3 text-sm text-gray-600 hover:text-primary mb-2 py-1"
              >
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                  <Icon name="mail" size={14} className="text-primary" />
                </div>
                <span className="truncate">{site.contact.email}</span>
              </a>
              <a
                href={`tel:${site.contact.phone}`}
                className="flex items-center gap-3 text-sm text-gray-600 hover:text-primary py-1"
              >
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                  <Icon name="phone" size={14} className="text-primary" />
                </div>
                {site.contact.phone}
              </a>
              <a
                href={`https://wa.me/${site.contact.whatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 text-sm text-gray-600 hover:text-green-600 mt-2 py-1"
              >
                <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
                  <Icon name="whatsapp" size={14} className="text-green-600" />
                </div>
                WhatsApp Support
              </a>
            </div>
          )}

          {/* Social Links */}
          {header.mobileMenu.showSocial && (
            <div className="p-4 border-t">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                Follow Us
              </p>
              <div className="flex gap-3">
                {Object.entries(site.social).map(([platform, url]) => (
                  <a
                    key={platform}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 hover:bg-primary hover:text-white transition-all hover:scale-110"
                  >
                    <Icon name={platform as any} size={18} />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
