// Theme configuration for NETRAVA Landing Page

export const theme = {
  colors: {
    primary: "#6366f1",
    primaryDark: "#4f46e5",
    secondary: "#22c55e",
    accent: "#f59e0b",
    
    textPrimary: "#0f172a",
    textSecondary: "#64748b",
    textMuted: "#94a3b8",
    
    background: "#ffffff",
    backgroundSecondary: "#f8fafc",
    
    border: "#e2e8f0",
    
    success: "#22c55e",
    error: "#ef4444",
    warning: "#f59e0b",
    info: "#3b82f6",
  },
  
  typography: {
    fontFamilyPrimary: "'Inter', sans-serif",
    fontFamilyHeading: "'Montserrat', sans-serif",
    baseSize: "16px",
    lineHeight: 1.6,
  },
  
  spacing: {
    sectionPadding: "80px",
    containerMaxWidth: "1200px",
  },
  
  borderRadius: {
    sm: "8px",
    md: "12px",
    lg: "16px",
    xl: "24px",
    full: "9999px",
  },
  
  shadows: {
    sm: "0 1px 2px rgba(0, 0, 0, 0.05)",
    md: "0 4px 6px rgba(0, 0, 0, 0.07)",
    lg: "0 10px 15px rgba(0, 0, 0, 0.1)",
    xl: "0 20px 25px rgba(0, 0, 0, 0.15)",
  },
} as const;

export const announcements = [
  {
    id: "promo-1",
    text: "🔥 Flash Sale! Get 50% OFF today only",
    linkText: "Shop Now",
    linkUrl: "#product",
    backgroundGradient: ["#667eea", "#764ba2"],
    textColor: "#ffffff",
  },
  {
    id: "promo-2",
    text: "🚚 Free Shipping on All Orders",
    linkText: "Learn More",
    linkUrl: "#shipping",
    backgroundGradient: ["#11998e", "#38ef7d"],
    textColor: "#ffffff",
  },
  {
    id: "promo-3",
    text: "⭐ Rated 4.9/5 by 5000+ Customers",
    linkText: "See Reviews",
    linkUrl: "#reviews",
    backgroundGradient: ["#fc4a1a", "#f7b733"],
    textColor: "#ffffff",
  },
];

export const navigation = [
  { label: "Home", url: "#home" },
  { label: "Product", url: "#product" },
  { label: "Reviews", url: "#reviews" },
  { label: "FAQ", url: "#faq" },
  { label: "Contact", url: "#contact" },
];

export const socialLinks = [
  { platform: "facebook", url: "https://facebook.com/yourpage" },
  { platform: "instagram", url: "https://instagram.com/yourpage" },
  { platform: "twitter", url: "https://twitter.com/yourpage" },
  { platform: "youtube", url: "https://youtube.com/yourchannel" },
  { platform: "whatsapp", url: "https://wa.me/919876543210" },
];

// Product configuration
export const product = {
  category: "Home Essentials",
  title: "Deep Clean Shoe Washing Bag",
  subtitle: "Professional Shoe Care Made Simple",
  
  // Gallery images - using placeholder images
  images: [
    {
      url: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&h=800&fit=crop",
      thumbnail: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=150&h=150&fit=crop",
      alt: "Product Front View - Red Sneaker",
    },
    {
      url: "https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?w=800&h=800&fit=crop",
      thumbnail: "https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?w=150&h=150&fit=crop",
      alt: "Product Side View - White Sneaker",
    },
    {
      url: "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=800&h=800&fit=crop",
      thumbnail: "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=150&h=150&fit=crop",
      alt: "Product In Use - Multiple Colors",
    },
    {
      url: "https://images.unsplash.com/photo-1560769629-975ec94e6a86?w=800&h=800&fit=crop",
      thumbnail: "https://images.unsplash.com/photo-1560769629-975ec94e6a86?w=150&h=150&fit=crop",
      alt: "Product Details - Colorful Sneakers",
    },
  ],
  
  // Badges on gallery
  badges: [
    { text: "Best Seller", type: "primary", position: "top-left" },
    { text: "-50%", type: "discount", position: "top-right" },
  ],
  
  // Rating
  rating: {
    average: 4.9,
    count: 2847,
  },
  
  // Pricing
  pricing: {
    currency: "₹",
    currentPrice: 999,
    originalPrice: 1999,
  },
  
  // Variants
  variants: [
    {
      id: "single",
      name: "1x Bag",
      price: 999,
      originalPrice: 1999,
      badge: null,
      default: false,
    },
    {
      id: "double",
      name: "2x Bags",
      price: 1799,
      originalPrice: 3998,
      badge: "Most Popular",
      default: true,
    },
    {
      id: "family",
      name: "4x Bags",
      price: 2999,
      originalPrice: 7996,
      badge: "Best Value",
      default: false,
    },
  ],
  
  // Product features
  features: [
    { icon: "package", label: "Weight", value: "150g" },
    { icon: "shield", label: "Material", value: "Premium Polyester" },
    { icon: "award", label: "Suitable For", value: "All Shoe Types" },
    { icon: "truck", label: "Delivery", value: "3-5 Business Days" },
  ],
  
  // Stock
  stock: {
    quantity: 23,
    lowThreshold: 10,
    criticalThreshold: 5,
  },
  
  // Details sections
  details: [
    {
      id: "description",
      title: "Description",
      defaultOpen: true,
      content: "Our premium shoe washing bag is designed to protect your favorite footwear during machine washing. The durable polyester mesh ensures thorough cleaning while the padded interior prevents damage. Perfect for sneakers, canvas shoes, running shoes, and more.",
    },
    {
      id: "whats-included",
      title: "What's in the Box",
      defaultOpen: false,
      content: ["1x Shoe Washing Bag", "1x User Guide", "1x Premium Packaging"],
    },
    {
      id: "shipping",
      title: "Shipping & Returns",
      defaultOpen: false,
      content: "Free shipping on all orders across India. Standard delivery takes 3-5 business days for metro cities and 5-7 days for other areas. We offer a 30-day money-back guarantee if you're not completely satisfied with your purchase.",
    },
  ],
  
  // Safety warnings
  safetyWarnings: [
    "Not suitable for leather or suede shoes",
    "Use cold or lukewarm water only",
    "Air dry only - do not use dryer",
  ],
};
