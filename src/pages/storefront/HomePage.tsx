import React, { useRef, useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import {
  Sparkles,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Award,
  Clock,
  Star,
  CheckCircle2,
  HelpCircle,
  MessageCircle,
  Mail,
  Heart,
  TrendingUp,
  Flame,
  Check,
  ShoppingBag,
  Zap,
  Play,
  Instagram,
  ThumbsUp,
  Activity,
  Truck,
  RotateCcw,
  Eye,
  X,
  Volume2,
  VolumeX,
  ExternalLink,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SectionHeader } from "@/components/ui/SectionHeader";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/Accordion";
import { SEOHead } from "@/components/common/SEOHead";
import { TrustBar } from "@/components/cro/TrustBar";
import { ProductCard, ProductCardSkeleton } from "@/components/product/ProductCard";
import { CategoryCard, CategoryCardSkeleton } from "@/components/category/CategoryCard";
import { PriceDisplay } from "@/components/common/PriceDisplay";
import { StarRatingDisplay } from "@/components/common/StarRatingDisplay";
import { ImageWithFallback } from "@/components/common/ImageWithFallback";
import { CountdownTimer } from "@/components/common/CountdownTimer";
import { LiveViewers } from "@/components/common/LiveViewers";
import { WhatsAppBrandIcon } from "@/components/icons";
import { DEFAULT_CATEGORIES, DEFAULT_FEATURES } from "@/config/constants";
import {
  useFeaturedProducts,
  useNewArrivals,
  useProductById,
} from "@/hooks/useProducts";
import { useCategories } from "@/hooks/useCategories";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useLabel } from "@/hooks/useLabel";
import type {
  HomepageConfig,
  ReelsConfig,
  StoreInfo,
  CROConfig,
} from "@/types/storeSettings";
import {
  type ReelItem as AdminReelItem,
  DEFAULT_REELS,
} from "@/hooks/useAdminSettings";
import { useCart } from "@/context/CartContext";
import { formatPrice, cn } from "@/lib/utils";
import type { ProductListItem } from "@/types/product";
import type { CategoryWithProductCount } from "@/hooks/useCategories";

// ============================================================================
// DYNAMIC LUCIDE ICON RESOLVER
// ============================================================================

const ICON_MAP: Record<string, React.ElementType> = {
  truck: Truck,
  "shield-check": ShieldCheck,
  shield: ShieldCheck,
  "rotate-ccw": RotateCcw,
  rotate: RotateCcw,
  headphones: HelpCircle,
  "check-circle": CheckCircle2,
  "check-circle-2": CheckCircle2,
  check: Check,
  star: Star,
  award: Award,
  clock: Clock,
  sparkles: Sparkles,
  zap: Zap,
  flame: Flame,
  heart: Heart,
  activity: Activity,
  eye: Eye,
  "trending-up": TrendingUp,
  "shopping-bag": ShoppingBag,
  mail: Mail,
  "message-circle": MessageCircle,
};

function getDynamicIcon(iconName?: string): React.ElementType {
  if (!iconName) return CheckCircle2;
  const normalized = iconName.toLowerCase().trim().replace(/_/g, "-");
  return ICON_MAP[normalized] || CheckCircle2;
}

// ============================================================================
// CURATED FALLBACK DATA (Gracefully displayed when database configs are initializing)
// ============================================================================

const FALLBACK_FEATURED_PRODUCTS: ProductListItem[] = [
  {
    id: "prod-1",
    name: "CervicalPro™ Smart Neck Traction Device",
    slug: "cervicalpro-traction-device",
    short_description: "Doctor-certified three-way cervical spine decompression for instant relief.",
    base_price: 1499,
    compare_at_price: 3999,
    discount_percentage: 62,
    primary_image: "https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow1.jpg?v=1770526158",
    secondary_image: "https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow2.jpg?v=1770526159",
    category_id: "cervical-devices",
    category_name: "Cervical Devices",
    category_slug: "cervical-devices",
    stock_quantity: 48,
    is_in_stock: true,
    is_featured: true,
    sales_count: 5240,
    avg_rating: 4.9,
    review_count: 1420,
    tags: ["bestseller", "traction", "doctor-choice"],
    has_variants: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 10).toISOString(),
  },
  {
    id: "prod-2",
    name: "SpineAlign™ Ergonomic Memory Foam Lumbar Support",
    slug: "spinealign-lumbar-support",
    short_description: "Anatomical lumbar curve cushion engineered for all-day office comfort.",
    base_price: 1299,
    compare_at_price: 2499,
    discount_percentage: 48,
    primary_image: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=600&q=80",
    secondary_image: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=600&q=80",
    category_id: "lumbar-support",
    category_name: "Lumbar Support",
    category_slug: "lumbar-support",
    stock_quantity: 32,
    is_in_stock: true,
    is_featured: true,
    sales_count: 3180,
    avg_rating: 4.8,
    review_count: 890,
    tags: ["lumbar", "ergonomic", "office"],
    has_variants: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 12).toISOString(),
  },
  {
    id: "prod-3",
    name: "DeepRelief™ Percussion Muscle Massage Gun",
    slug: "deeprelief-massage-gun",
    short_description: "High-torque brushless motor delivering deep tissue relief in 6 speed levels.",
    base_price: 2499,
    compare_at_price: 4999,
    discount_percentage: 50,
    primary_image: "https://images.unsplash.com/photo-1519823551278-64ac92734fb1?w=600&q=80",
    secondary_image: null,
    category_id: "massage-tools",
    category_name: "Massage & Recovery",
    category_slug: "massage-tools",
    stock_quantity: 19,
    is_in_stock: true,
    is_featured: true,
    sales_count: 2490,
    avg_rating: 4.9,
    review_count: 640,
    tags: ["massage", "recovery", "bestseller"],
    has_variants: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 15).toISOString(),
  },
  {
    id: "prod-4",
    name: "TheraCurve™ Orthopedic Cervical Contour Pillow",
    slug: "theracurve-orthopedic-pillow",
    short_description: "Cooling gel memory foam pillow for optimal spinal alignment during sleep.",
    base_price: 1899,
    compare_at_price: 3499,
    discount_percentage: 45,
    primary_image: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=600&q=80",
    secondary_image: null,
    category_id: "ergonomic-pillows",
    category_name: "Ergonomic Pillows",
    category_slug: "ergonomic-pillows",
    stock_quantity: 26,
    is_in_stock: true,
    is_featured: true,
    sales_count: 4120,
    avg_rating: 4.9,
    review_count: 910,
    tags: ["pillow", "sleep", "cervical"],
    has_variants: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 18).toISOString(),
  },
  {
    id: "prod-5",
    name: "PosturePro™ Clavicle Support & Posture Corrector",
    slug: "posturepro-posture-corrector",
    short_description: "Breathable, adjustable upper back brace for slouch prevention.",
    base_price: 999,
    compare_at_price: 1999,
    discount_percentage: 50,
    primary_image: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=600&q=80",
    secondary_image: null,
    category_id: "posture-correctors",
    category_name: "Posture Correctors",
    category_slug: "posture-correctors",
    stock_quantity: 55,
    is_in_stock: true,
    is_featured: true,
    sales_count: 3890,
    avg_rating: 4.7,
    review_count: 520,
    tags: ["posture", "brace"],
    has_variants: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 20).toISOString(),
  },
  {
    id: "prod-6",
    name: "ThermaRoll™ Heated Vibrating Neck Roller",
    slug: "thermaroll-heated-neck-roller",
    short_description: "Infrared heat combined with dual rotating acupressure rollers.",
    base_price: 1699,
    compare_at_price: 2999,
    discount_percentage: 43,
    primary_image: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=600&q=80",
    secondary_image: null,
    category_id: "massage-tools",
    category_name: "Massage & Recovery",
    category_slug: "massage-tools",
    stock_quantity: 14,
    is_in_stock: true,
    is_featured: true,
    sales_count: 1450,
    avg_rating: 4.8,
    review_count: 340,
    tags: ["heated", "roller", "massage"],
    has_variants: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 22).toISOString(),
  },
];

const FALLBACK_NEW_ARRIVALS: ProductListItem[] = [
  {
    id: "new-1",
    name: "UltraPulse™ Micro-Current EMS Neck Massager",
    slug: "ultrapulse-ems-neck-massager",
    short_description: "Gentle electrical muscle stimulation with constant 42°C heating.",
    base_price: 2199,
    compare_at_price: 3999,
    discount_percentage: 45,
    primary_image: "https://images.unsplash.com/photo-1519823551278-64ac92734fb1?w=600&q=80",
    secondary_image: null,
    category_id: "massage-tools",
    category_name: "Massage & Recovery",
    category_slug: "massage-tools",
    stock_quantity: 25,
    is_in_stock: true,
    is_featured: false,
    sales_count: 340,
    avg_rating: 4.9,
    review_count: 84,
    tags: ["new", "ems", "microcurrent"],
    has_variants: false,
    created_at: new Date().toISOString(),
  },
  {
    id: "new-2",
    name: "ThermaHeat™ Infrared Lumbar Decompression Belt",
    slug: "thermaheat-infrared-lumbar-belt",
    short_description: "Pneumatic air column expansion paired with far-infrared soothing therapy.",
    base_price: 1799,
    compare_at_price: 3299,
    discount_percentage: 45,
    primary_image: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=600&q=80",
    secondary_image: null,
    category_id: "lumbar-support",
    category_name: "Lumbar Support",
    category_slug: "lumbar-support",
    stock_quantity: 30,
    is_in_stock: true,
    is_featured: false,
    sales_count: 220,
    avg_rating: 4.8,
    review_count: 62,
    tags: ["new", "infrared", "lumbar"],
    has_variants: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
  },
  {
    id: "new-3",
    name: "BioAir™ Inflatable Cervical Traction Collar Pro",
    slug: "bioair-cervical-traction-collar",
    short_description: "Triple-tiered pneumatic collar for customizable height stretching.",
    base_price: 1599,
    compare_at_price: 2999,
    discount_percentage: 46,
    primary_image: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=600&q=80",
    secondary_image: null,
    category_id: "cervical-devices",
    category_name: "Cervical Devices",
    category_slug: "cervical-devices",
    stock_quantity: 40,
    is_in_stock: true,
    is_featured: false,
    sales_count: 410,
    avg_rating: 4.9,
    review_count: 110,
    tags: ["new", "traction", "inflatable"],
    has_variants: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
  },
  {
    id: "new-4",
    name: "ZeroGravity™ Ergonomic Footrest Wedge",
    slug: "zerogravity-footrest-wedge",
    short_description: "Elevates lower extremities to reduce pelvic strain and promote circulation.",
    base_price: 1199,
    compare_at_price: 2199,
    discount_percentage: 45,
    primary_image: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=600&q=80",
    secondary_image: null,
    category_id: "wellness-accessories",
    category_name: "Wellness Accessories",
    category_slug: "wellness-accessories",
    stock_quantity: 20,
    is_in_stock: true,
    is_featured: false,
    sales_count: 180,
    avg_rating: 4.7,
    review_count: 45,
    tags: ["new", "ergonomic", "workstation"],
    has_variants: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 4).toISOString(),
  },
];

const FALLBACK_CATEGORIES: CategoryWithProductCount[] = [
  {
    id: "cat-1",
    name: "Cervical Devices",
    slug: "cervical-devices",
    description: "Traction stretchers, decompression collars & neck curves",
    image_url: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=800&q=80",
    parent_id: null,
    sort_order: 1,
    is_active: true,
    meta_title: "Cervical Devices",
    meta_description: "Shop doctor-approved cervical traction devices.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 8,
  },
  {
    id: "cat-2",
    name: "Posture Correctors",
    slug: "posture-correctors",
    description: "Clavicle braces, shoulder pull-backs & spinal aligners",
    image_url: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800&q=80",
    parent_id: null,
    sort_order: 2,
    is_active: true,
    meta_title: "Posture Correctors",
    meta_description: "Rebuild natural posture effortlessly.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 6,
  },
  {
    id: "cat-3",
    name: "Massage & Recovery",
    slug: "massage-tools",
    description: "Deep tissue guns, vibrating rollers & acupressure tools",
    image_url: "https://images.unsplash.com/photo-1519823551278-64ac92734fb1?w=800&q=80",
    parent_id: null,
    sort_order: 3,
    is_active: true,
    meta_title: "Massage Tools",
    meta_description: "Target trigger points and muscle knots.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 7,
  },
  {
    id: "cat-4",
    name: "Lumbar Support",
    slug: "lumbar-support",
    description: "Memory foam cushions, chair supports & waist belts",
    image_url: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800&q=80",
    parent_id: null,
    sort_order: 4,
    is_active: true,
    meta_title: "Lumbar Support",
    meta_description: "All-day back pain protection for desk workers.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 5,
  },
  {
    id: "cat-5",
    name: "Ergonomic Pillows",
    slug: "ergonomic-pillows",
    description: "Contour cervical pillows, cooling gel & side-sleeper aids",
    image_url: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=800&q=80",
    parent_id: null,
    sort_order: 5,
    is_active: true,
    meta_title: "Ergonomic Pillows",
    meta_description: "Restore cervical curvature while you sleep.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 6,
  },
  {
    id: "cat-6",
    name: "Wellness Accessories",
    slug: "wellness-accessories",
    description: "Hot/cold gel packs, trigger balls & stretching bands",
    image_url: "https://images.unsplash.com/photo-1518611012118-696072aa579a?w=800&q=80",
    parent_id: null,
    sort_order: 6,
    is_active: true,
    meta_title: "Wellness Accessories",
    meta_description: "Clinical accessories for full body wellness.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 9,
  },
];

const STORE_FAQS = [
  {
    id: "faq-1",
    question: "How quickly can I expect relief from neck, shoulder, or back stiffness?",
    answer:
      "Most users experience noticeable muscle decompression and pain relief within the first 10 to 15 minutes of use. For chronic stiffness and long-term posture correction, consistent daily usage for 14–21 days gently restores natural cervical spine curvature and strengthens supportive neck musculature.",
  },
  {
    id: "faq-2",
    question: "Are NETRAVA products doctor-recommended and clinically validated?",
    answer:
      "Yes. Every NETRAVA device is designed in consultation with orthopedic specialists, physical therapists, and chiropractors. Our designs leverage physiological traction angles and high-density medical grade memory foams to safely decompress vertebrae without harsh mechanical forces.",
  },
  {
    id: "faq-3",
    question: "How does the 30-Day Risk-Free Trial and return policy work?",
    answer:
      "We offer an unconditional 30-Day Risk-Free Trial on all orders. If you are not 100% satisfied with the pain relief or quality of your product, simply contact our support team via WhatsApp or email for an easy, hassle-free return and complete refund.",
  },
  {
    id: "faq-4",
    question: "What are the shipping options and delivery timelines across India?",
    answer:
      "We provide Free Express Courier Shipping on all prepaid orders across India (BlueDart, Delhivery, DTDC). Standard transit takes 2–4 business days for metro cities and 4–6 business days for the rest of India. Tracking numbers are dispatched via SMS & WhatsApp immediately upon dispatch.",
  },
  {
    id: "faq-5",
    question: "Can I use NETRAVA devices if I have pre-existing spinal conditions?",
    answer:
      "Our products are engineered for common issues like tech neck, muscle tension, cervical stiffness, and mild disc compression. However, if you have acute cervical fractures, recent spinal surgery, or severe osteoporosis, we always recommend consulting your personal orthopedic physician prior to initiating traction therapy.",
  },
  {
    id: "faq-6",
    question: "Do you offer Cash on Delivery (COD) and secure payment options?",
    answer:
      "Yes, Cash on Delivery is available across 25,000+ PIN codes in India. We also accept all major UPI apps (Google Pay, PhonePe, Paytm), credit/debit cards, and Net Banking with 256-bit bank-grade SSL encryption.",
  },
];

const CUSTOMER_REVIEWS = [
  {
    id: "rev-1",
    name: "Dr. Rajesh Kulkarni",
    role: "Physiotherapist & Spine Consultant",
    avatar: "https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=120&q=80",
    rating: 5,
    title: "Remarkable cervical traction at home",
    comment:
      "I frequently prescribe cervical traction to patients with chronic desk fatigue. NETRAVA gives them exact clinical-grade curvature support without needing expensive clinic visits.",
    date: "2 days ago",
    verified: true,
    product: "CervicalPro™ Traction Device",
    helpful: 84,
  },
  {
    id: "rev-2",
    name: "Ananya Deshmukh",
    role: "Software Architect",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&q=80",
    rating: 5,
    title: "Fixed 3 years of chronic screen neck!",
    comment:
      "Working 10 hours daily on dual monitors ruined my neck. 10 minutes on this device every evening after work melts the knot between my shoulder blades like magic. Truly life changing!",
    date: "5 days ago",
    verified: true,
    product: "CervicalPro™ Traction Device",
    helpful: 129,
  },
  {
    id: "rev-3",
    name: "Vikram Malhotra",
    role: "Fitness Trainer",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&q=80",
    rating: 5,
    title: "Best ergonomic investment I've made",
    comment:
      "The lumbar support cushion and the neck pillow together completely eliminated my lower back soreness during long drives and training sessions. Superb build quality.",
    date: "1 week ago",
    verified: true,
    product: "SpineAlign™ Lumbar Support",
    helpful: 67,
  },
];

const INSTAGRAM_REELS = [
  {
    id: "reel-1",
    title: "10-Minute Tech Neck Reset Routine",
    views: "184K",
    likes: "12.4K",
    thumbnail: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=600&h=1067&q=80",
    creator: "@dr.sneha_ortho",
    creatorRole: "Senior Orthopedic Physiotherapist",
    caption: "Stuck at a desk all day? Try this 3-step cervical traction reset routine to release trap tension and realign your neck curve in under 10 minutes! 🧘‍♀️✨",
    productName: "CervicalPro™ Traction Device (Pro Max)",
    productPrice: "₹1,499",
    videoUrl: "https://instagram.com",
    productUrl: "/products",
  },
  {
    id: "reel-2",
    title: "Unboxing NETRAVA Traction Pillow",
    views: "295K",
    likes: "21.8K",
    thumbnail: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=600&h=1067&q=80",
    creator: "@wellnesswitharjun",
    creatorRole: "Fitness & Mobility Coach",
    caption: "Finally unboxing the viral NETRAVA traction pillow! 📦 The ergonomic C-curve shape and acupressure nodes give instant relief right out of the box. 10/10 recommended! 🙌",
    productName: "CervicalPro™ Traction Pillow",
    productPrice: "₹999",
    videoUrl: "https://instagram.com",
    productUrl: "/products",
  },
  {
    id: "reel-3",
    title: "How to fix forward head posture in 14 days",
    views: "410K",
    likes: "34.1K",
    thumbnail: "https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=600&h=1067&q=80",
    creator: "@fitspine_india",
    creatorRole: "Posture & Spine Specialist",
    caption: "If your head sits 2 inches in front of your shoulders, that puts 30+ lbs of extra load on your cervical spine! Here is how 10 minutes of daily alignment reversed 3 years of slouching. 📐",
    productName: "SpineAlign™ Lumbar Support",
    productPrice: "₹1,299",
    videoUrl: "https://instagram.com",
    productUrl: "/products",
  },
  {
    id: "reel-4",
    title: "Deep tissue massage gun vs stiff shoulders",
    views: "152K",
    likes: "9.7K",
    thumbnail: "https://images.unsplash.com/photo-1519823551278-64ac92734fb1?auto=format&fit=crop&w=600&h=1067&q=80",
    creator: "@ortho_tips_daily",
    creatorRole: "Sports Rehabilitation Doctor",
    caption: "Demonstrating targeted percussion therapy on chronic shoulder & upper trap knots. Notice how myofascial trigger points immediately release stiffness and boost blood flow! 🎯",
    productName: "Deep Tissue Mini Massage Gun",
    productPrice: "₹2,199",
    videoUrl: "https://instagram.com",
    productUrl: "/products",
  },
];

interface NormalizedReel {
  id: string;
  title: string;
  views: string;
  likes: string;
  thumbnail: string;
  creator: string;
  creatorRole: string;
  caption: string;
  productName: string;
  productPrice?: string;
  videoUrl: string;
  productUrl: string;
}

// ============================================================================
// MAIN HOMEPAGE COMPONENT
// ============================================================================

export function HomePage() {
  const navigate = useNavigate();
  const { addItem, openCart } = useCart();

  // 1. UI Labels via useLabel hook
  const labelBestseller = useLabel("bestseller_badge") || "Bestseller";
  const labelNewBadge = useLabel("new_badge") || "New";
  const labelShop = useLabel("nav_shop") || "Shop";
  const labelCategories = useLabel("nav_categories") || "Categories";
  const labelContact = useLabel("nav_contact") || "Contact";
  const labelBuyNow = useLabel("buy_now") || "Buy Now";
  const labelAddedToCart = useLabel("added_to_cart") || "Added to cart!";
  const labelFreeShipping = useLabel("free_shipping_badge") || "Free Shipping";
  const labelReviewsTab = useLabel("reviews_tab") || "Reviews";
  const labelCod = useLabel("cod_label") || "Cash on Delivery";

  // 2. Supabase Store Settings (Prompt 17 requirement: useStoreSettings)
  const { data: homepageConfig } = useStoreSettings<HomepageConfig>("homepage_config");
  const { data: reelsConfig } = useStoreSettings<ReelsConfig>("reels_config");
  const { data: storeInfo } = useStoreSettings<StoreInfo>("store_info");
  const { data: croConfig } = useStoreSettings<CROConfig>("cro_config");

  // 3. Dynamic Products & Categories queries
  const { data: featuredData, isLoading: isFeaturedLoading } = useFeaturedProducts(8);
  const { data: newArrivalsData, isLoading: isNewArrivalsLoading } = useNewArrivals(8);
  const { data: categoriesData, isLoading: isCategoriesLoading } = useCategories();

  // 4. Spotlight Product resolution from Supabase
  const spotlightId =
    homepageConfig?.spotlight_product?.product_id ||
    (homepageConfig as any)?.spotlight_product_id;
  const { data: spotlightProduct } = useProductById(spotlightId || undefined);

  // Dynamic data resolutions with strict state machine (No dummy mock flash on load)
  const featuredProducts = featuredData && featuredData.length > 0 ? featuredData : [];
  const newArrivals = newArrivalsData && newArrivalsData.length > 0 ? newArrivalsData : [];
  const categories = categoriesData && categoriesData.length > 0 ? categoriesData : [];

  // Active Spotlight Product: Admin selected -> First featured product from DB -> null during cold start
  const activeSpotlight = spotlightProduct || (featuredProducts.length > 0 ? {
    id: featuredProducts[0].id,
    name: featuredProducts[0].name,
    slug: featuredProducts[0].slug,
    base_price: featuredProducts[0].base_price,
    compare_at_price: featuredProducts[0].compare_at_price || Math.round(featuredProducts[0].base_price * 1.8),
    primary_image: featuredProducts[0].primary_image,
    gallery_images: [
      featuredProducts[0].primary_image,
      featuredProducts[0].secondary_image || featuredProducts[0].primary_image,
    ].filter(Boolean) as string[],
    description: featuredProducts[0].short_description || "Doctor-certified three-way cervical spine decompression for instant relief.",
    avg_rating: featuredProducts[0].avg_rating,
    review_count: featuredProducts[0].review_count,
  } : null);

  const [activeSpotlightIndex, setActiveSpotlightIndex] = useState<number>(0);
  const [activeSpotlightImage, setActiveSpotlightImage] = useState<string>(
    activeSpotlight?.gallery_images?.[0] || activeSpotlight?.primary_image || ""
  );

  React.useEffect(() => {
    if (activeSpotlight) {
      setActiveSpotlightIndex(0);
      setActiveSpotlightImage(
        activeSpotlight.gallery_images?.[0] || activeSpotlight.primary_image || ""
      );
    }
  }, [activeSpotlight?.id, activeSpotlight?.primary_image]);

  // Spotlight Product Bundles configuration & state
  const configuredBundles = homepageConfig?.spotlight_product?.bundles;
  const hasCustomBundles = Boolean(configuredBundles && configuredBundles.length > 0);

  const [selectedBundleQuantity, setSelectedBundleQuantity] = useState<number>(1);
  const [selectedBundleId, setSelectedBundleId] = useState<string>("");
  const [spotlightAdded, setSpotlightAdded] = useState<boolean>(false);

  useEffect(() => {
    if (configuredBundles && configuredBundles.length > 0) {
      const defaultBundle = configuredBundles.find((b) => b.is_default) || configuredBundles[0];
      setSelectedBundleId(defaultBundle.id);
    }
  }, [configuredBundles]);

  const activeCustomBundle = useMemo(() => {
    if (!hasCustomBundles || !configuredBundles) return null;
    return configuredBundles.find((b) => b.id === selectedBundleId) || configuredBundles[0];
  }, [hasCustomBundles, configuredBundles, selectedBundleId]);

  const handleSpotlightAddToCart = () => {
    if (!activeSpotlight) return;

    if (hasCustomBundles && activeCustomBundle) {
      const bundleQty = activeCustomBundle.quantity || 1;
      const unitBase = Math.round(activeCustomBundle.price / bundleQty);
      const unitCompare = Math.round(
        (activeCustomBundle.compare_at_price || activeCustomBundle.price) / bundleQty
      );
      addItem({
        product: {
          id: activeSpotlight.id,
          name: `${activeSpotlight.name} (${activeCustomBundle.name})`,
          slug: activeSpotlight.slug,
          base_price: unitBase,
          compare_at_price: unitCompare,
          primary_image: activeSpotlight.primary_image,
        },
        quantity: bundleQty,
        imageUrl: activeSpotlight.primary_image,
      });
    } else {
      let unitPrice = activeSpotlight.base_price;
      if (selectedBundleQuantity === 2) unitPrice = Math.round(unitPrice * 0.9);
      if (selectedBundleQuantity === 3) unitPrice = Math.round(unitPrice * 0.8);

      addItem({
        product: {
          id: activeSpotlight.id,
          name: `${activeSpotlight.name} (${selectedBundleQuantity} Pack)`,
          slug: activeSpotlight.slug,
          base_price: unitPrice,
          compare_at_price: activeSpotlight.compare_at_price,
          primary_image: activeSpotlight.primary_image,
        },
        quantity: selectedBundleQuantity,
        imageUrl: activeSpotlight.primary_image,
      });
    }

    setSpotlightAdded(true);
    openCart();
    setTimeout(() => setSpotlightAdded(false), 2000);
  };

  // Scroll Row References
  const featuredRowRef = useRef<HTMLDivElement>(null);
  const newArrivalsRowRef = useRef<HTMLDivElement>(null);

  const scrollRow = (ref: React.RefObject<HTMLDivElement | null>, direction: "left" | "right") => {
    if (ref.current) {
      const scrollAmount = window.innerWidth < 640 ? 280 : 360;
      ref.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  // Dynamic Reels normalization from Supabase reels_config
  const rawReels = useMemo(() => {
    if (reelsConfig?.items && reelsConfig.items.length > 0) return reelsConfig.items;
    if ((reelsConfig as any)?.reels && (reelsConfig as any).reels.length > 0) return (reelsConfig as any).reels;
    return DEFAULT_REELS;
  }, [reelsConfig]);

  const reelsList: NormalizedReel[] = useMemo(() => {
    return rawReels
      .filter((r: any) => r.enabled !== false)
      .map((r: any, idx: number) => ({
        id: r.id || `reel-${idx}`,
        title: r.title || r.caption || "10-Minute Tech Neck Reset Routine",
        views: typeof r.views_count === "number" ? `${Math.round(r.views_count / 1000)}K` : (r.views || r.views_count || "180K"),
        likes: typeof r.likes_count === "number" ? `${(r.likes_count / 1000).toFixed(1)}K` : (r.likes || r.likes_count || "14.2K"),
        thumbnail: r.thumbnail_url || r.thumbnail || "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=600&h=1067&q=80",
        creator: r.creator_handle || r.creator || r.creator_name || "@netrava",
        creatorRole: r.creator_role || r.creatorRole || "Orthopedic Physiotherapist",
        caption: r.caption || r.title || "Experience natural cervical curvature and posture alignment in 10 minutes a day.",
        productName: r.product_name || r.productName || "CervicalPro™ Traction Device",
        productPrice: r.product_price || r.productPrice || "₹1,499",
        videoUrl: r.video_url || r.videoUrl || "https://instagram.com",
        productUrl: r.product_link || r.productUrl || "/products",
      }));
  }, [rawReels]);

  // Instagram Reel Interactive Modal State
  const [activeReel, setActiveReel] = useState<NormalizedReel | null>(null);
  const [isReelPlaying, setIsReelPlaying] = useState<boolean>(true);
  const [isReelMuted, setIsReelMuted] = useState<boolean>(true);
  const [likedReels, setLikedReels] = useState<Record<string, boolean>>({});
  const [reelHeartAnim, setReelHeartAnim] = useState<boolean>(false);

  const toggleReelLike = (reelId: string) => {
    setLikedReels((prev) => {
      const isLiked = !prev[reelId];
      if (isLiked) {
        setReelHeartAnim(true);
        setTimeout(() => setReelHeartAnim(false), 800);
      }
      return { ...prev, [reelId]: isLiked };
    });
  };

  const handleNextReel = () => {
    if (!activeReel || reelsList.length === 0) return;
    const idx = reelsList.findIndex((r) => r.id === activeReel.id);
    const nextIdx = (idx + 1) % reelsList.length;
    setActiveReel(reelsList[nextIdx]);
    setIsReelPlaying(true);
  };

  const handlePrevReel = () => {
    if (!activeReel || reelsList.length === 0) return;
    const idx = reelsList.findIndex((r) => r.id === activeReel.id);
    const prevIdx = (idx - 1 + reelsList.length) % reelsList.length;
    setActiveReel(reelsList[prevIdx]);
    setIsReelPlaying(true);
  };

  useEffect(() => {
    if (activeReel) {
      const prevBodyOverflow = document.body.style.overflow;
      const prevHtmlOverflow = document.documentElement.style.overflow;

      document.body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";
      document.body.classList.add("modal-open");
      document.documentElement.classList.add("modal-open");
      document.body.setAttribute("data-modal-open", "true");

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") setActiveReel(null);
        if (e.key === "ArrowRight") handleNextReel();
        if (e.key === "ArrowLeft") handlePrevReel();
      };
      window.addEventListener("keydown", handleKeyDown);

      return () => {
        document.body.style.overflow = prevBodyOverflow;
        document.documentElement.style.overflow = prevHtmlOverflow;
        document.body.classList.remove("modal-open");
        document.documentElement.classList.remove("modal-open");
        document.body.removeAttribute("data-modal-open");
        window.removeEventListener("keydown", handleKeyDown);
      };
    }
  }, [activeReel]);

  // Helper to render dynamic headline with highlight text styled using var(--color-primary)
  const renderHeroHeadline = () => {
    const hero = homepageConfig?.hero;
    if (hero?.headline) {
      const headline = hero.headline;
      const highlight = hero.headline_highlight_text?.trim();
      if (highlight && headline.toLowerCase().includes(highlight.toLowerCase())) {
        const idx = headline.toLowerCase().indexOf(highlight.toLowerCase());
        const before = headline.slice(0, idx);
        const matched = headline.slice(idx, idx + highlight.length);
        const after = headline.slice(idx + highlight.length);
        return (
          <>
            {before}
            <span
              className="bg-clip-text text-transparent font-extrabold"
              style={{
                backgroundImage: `linear-gradient(to right, var(--color-primary), #5eead4, var(--color-primary-light))`,
                color: "var(--color-primary)",
              }}
            >
              {matched}
            </span>
            {after}
          </>
        );
      }
      return headline;
    }
    return (
      <>
        Complete Spine & <br className="hidden sm:inline" />
        <span
          className="bg-clip-text text-transparent font-extrabold"
          style={{
            backgroundImage: `linear-gradient(to right, var(--color-primary), #5eead4, var(--color-primary-light))`,
            color: "var(--color-primary)",
          }}
        >
          Wellness Solutions
        </span>
      </>
    );
  };

  // Helper for CTA styling
  const getPrimaryCtaClasses = (style?: string) => {
    if (style === "gradient") {
      return "bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-primary-dark)] text-slate-950 shadow-lg hover:brightness-110";
    }
    if (style === "outline") {
      return "border-2 border-[var(--color-primary)] text-[var(--color-primary)] bg-transparent hover:bg-[var(--color-primary)]/10";
    }
    return "bg-[var(--color-primary)] text-slate-950 shadow-lg hover:bg-[var(--color-primary-hover)]";
  };

  const getSecondaryCtaClasses = (style?: string) => {
    if (style === "text") {
      return "text-white hover:text-[var(--color-primary)] underline underline-offset-4 bg-transparent";
    }
    if (style === "solid") {
      return "bg-slate-800 text-white hover:bg-slate-700 border border-slate-700";
    }
    return "border border-slate-700 bg-slate-800/80 text-white backdrop-blur-md hover:bg-slate-700 hover:border-slate-600";
  };

  // ============================================================================
  // SECTION RENDERERS (Driven strictly by Supabase configs & order)
  // ============================================================================

  // 1. HERO SECTION
  const renderHeroSection = () => {
    const hero = homepageConfig?.hero;
    const layout = hero?.layout || (hero?.background_video_url ? "video" : "split");
    const isCentered = layout === "centered";
    const isFullwidth = layout === "fullwidth";
    const overlayOpacity = hero?.overlay_opacity ?? (hero?.background_video_url || hero?.background_image_url ? 0.65 : 0.25);

    return (
      <section
        key="hero"
        className="relative overflow-hidden bg-gradient-to-br from-[var(--color-bg-dark)] via-slate-900 to-[var(--color-primary-dark)] text-white pt-10 pb-16 sm:pt-16 sm:pb-24 lg:pt-20 lg:pb-28"
      >
        {/* Dynamic Background Video or Image if configured */}
        {hero?.background_video_url ? (
          <video
            autoPlay
            loop
            muted
            playsInline
            className="absolute inset-0 h-full w-full object-cover pointer-events-none"
            src={hero.background_video_url}
          />
        ) : hero?.background_image_url ? (
          <img
            src={hero.background_image_url}
            alt="Hero Background"
            className="absolute inset-0 h-full w-full object-cover pointer-events-none"
          />
        ) : null}

        {/* Dynamic Dark Backdrop Overlay with opacity from config */}
        <div
          className="absolute inset-0 bg-slate-950 pointer-events-none transition-opacity duration-300"
          style={{ opacity: overlayOpacity }}
        />

        {/* Ambient Gradient Meshes */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-32 -left-32 h-96 w-96 rounded-full bg-[var(--color-primary)]/15 blur-3xl" />
          <div className="absolute top-1/3 -right-32 h-[450px] w-[450px] rounded-full bg-teal-500/10 blur-3xl" />
          <div className="absolute -bottom-24 left-1/4 h-80 w-80 rounded-full bg-[var(--color-primary-dark)]/15 blur-3xl" />
          <div
            className="absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage: `radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 1px)`,
              backgroundSize: "28px 28px",
            }}
          />
        </div>

        <Container className="relative z-10">
          <div
            className={cn(
              "grid items-center gap-10 lg:gap-12",
              isCentered || isFullwidth
                ? "grid-cols-1 text-center"
                : "grid-cols-1 lg:grid-cols-12"
            )}
          >
            {/* Content Column */}
            <div
              className={cn(
                isCentered
                  ? "max-w-3xl mx-auto text-center"
                  : isFullwidth
                  ? "max-w-4xl mx-auto text-center lg:text-left"
                  : "text-center lg:col-span-7 lg:text-left"
              )}
            >
              {/* Doctor Recommended / Badge Pill */}
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 px-3.5 py-1.5 backdrop-blur-md mb-6">
                <ShieldCheck className="h-4 w-4 text-[var(--color-primary)]" />
                <span className="text-xs sm:text-sm font-semibold text-emerald-300">
                  {hero?.badge_text || "Doctor-Recommended Orthopedic Care"}
                </span>
              </div>

              {/* Main Headline */}
              <h1 className="font-heading text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.12]">
                {renderHeroHeadline()}
              </h1>

              {/* Subheadline */}
              <p className="mt-4 sm:mt-6 text-base sm:text-lg md:text-xl text-slate-300 max-w-2xl mx-auto lg:mx-0 leading-relaxed font-normal">
                {hero?.subheadline ||
                  "Doctor-recommended orthopedic products for pain-free living. Relieve neck stiffness, restore healthy posture, and decompress your spine in just 10 minutes a day."}
              </p>

              {/* Dynamic CTAs */}
              <div
                className={cn(
                  "mt-8 sm:mt-10 flex flex-col sm:flex-row items-center gap-4",
                  isCentered ? "justify-center" : "justify-center lg:justify-start"
                )}
              >
                <Link
                  to={hero?.primary_cta?.link || "/products"}
                  className={cn(
                    "w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-[var(--radius-button)] px-7 py-4 text-base font-bold transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]",
                    getPrimaryCtaClasses(hero?.primary_cta?.style)
                  )}
                >
                  <ShoppingBag className="h-5 w-5" />
                  <span>{hero?.primary_cta?.text || `${labelShop} ${labelBestseller}`}</span>
                </Link>

                <a
                  href={hero?.secondary_cta?.link || "#categories"}
                  className={cn(
                    "w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-[var(--radius-button)] px-7 py-4 text-base font-semibold transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]",
                    getSecondaryCtaClasses(hero?.secondary_cta?.style)
                  )}
                >
                  <span>{hero?.secondary_cta?.text || `Explore ${labelCategories}`}</span>
                  <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-1" />
                </a>
              </div>

              {/* Dynamic Hero Countdown Timer */}
              <div
                className={cn(
                  "mt-6 flex",
                  isCentered ? "justify-center" : "justify-center lg:justify-start"
                )}
              >
                <CountdownTimer position="hero" />
              </div>

              {/* Trust Indicators / Stats Bar */}
              {hero?.trust_indicators && hero.trust_indicators.length > 0 ? (
                <div
                  className={cn(
                    "mt-10 sm:mt-12 pt-8 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-3 gap-4 max-w-xl",
                    isCentered ? "mx-auto justify-items-center" : "mx-auto lg:mx-0"
                  )}
                >
                  {hero.trust_indicators.map((ind, i) => {
                    const IconComp = getDynamicIcon(ind.icon);
                    return (
                      <div key={i} className="flex items-center gap-2.5 text-left">
                        <div
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-button)]"
                          style={{
                            backgroundColor: "rgba(0, 182, 122, 0.15)",
                            color: "var(--color-primary)",
                          }}
                        >
                          <IconComp className="h-4 w-4" />
                        </div>
                        <span className="text-xs sm:text-sm font-semibold text-slate-200">
                          {ind.text}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div
                  className={cn(
                    "mt-10 sm:mt-12 pt-8 border-t border-slate-800/80 grid grid-cols-3 gap-2 sm:gap-4 max-w-lg",
                    isCentered ? "mx-auto" : "mx-auto lg:mx-0"
                  )}
                >
                  <div className="text-center lg:text-left">
                    <div className="font-heading text-xl sm:text-2xl font-bold text-white">5,000+</div>
                    <div className="text-xs sm:text-sm text-[var(--color-text-muted)] font-medium">Happy Customers</div>
                  </div>
                  <div className="text-center lg:text-left border-x border-slate-800 px-2 sm:px-4">
                    <div
                      className="font-heading text-xl sm:text-2xl font-bold flex items-center justify-center lg:justify-start gap-1"
                      style={{ color: "var(--color-primary)" }}
                    >
                      <span>4.9/5</span>
                      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    </div>
                    <div className="text-xs sm:text-sm text-[var(--color-text-muted)] font-medium">Average Rating</div>
                  </div>
                  <div className="text-center lg:text-left">
                    <div className="font-heading text-xl sm:text-2xl font-bold text-white">7-Day</div>
                    <div className="text-xs sm:text-sm text-[var(--color-text-muted)] font-medium">Risk-Free Trial</div>
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Hero Product Showcase (Rendered in Split and Video layouts) */}
            {!isCentered && !isFullwidth && (
              <div className="lg:col-span-5 relative mt-4 lg:mt-0 flex justify-center">
                <div className="relative w-full max-w-[420px] lg:max-w-none">
                  {/* Glowing Aura Effect */}
                  <div className="absolute inset-0 bg-gradient-to-tr from-emerald-500/30 to-teal-500/20 rounded-3xl blur-2xl transform scale-95" />

                  {/* Hero Showcase Card */}
                  <div className="relative rounded-3xl border border-white/15 bg-gradient-to-b from-[var(--color-bg-dark-secondary)]/90 to-[var(--color-bg-dark)]/90 p-4 sm:p-5 shadow-2xl backdrop-blur-xl">
                    {activeSpotlight ? (
                      <>
                        <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-slate-800">
                          <ImageWithFallback
                            src={activeSpotlight.primary_image}
                            alt={activeSpotlight.name}
                            className="h-full w-full object-cover"
                            loading="eager"
                          />
                          <div className="absolute top-3 left-3">
                            <span
                              className="rounded-[var(--radius-badge)] px-3 py-1 text-xs font-bold uppercase tracking-wider text-slate-950 shadow-md"
                              style={{ backgroundColor: "var(--color-primary)" }}
                            >
                              Flagship SKU
                            </span>
                          </div>
                        </div>

                        {/* Showcase Meta Info */}
                        <div className="mt-4 flex items-center justify-between text-left">
                          <div>
                            <h4 className="font-heading text-base sm:text-lg font-bold text-white">
                              {activeSpotlight.name}
                            </h4>
                            <p className="text-xs text-[var(--color-text-muted)]">Triple-Angle Spinal Decompression</p>
                          </div>
                          <div className="text-right">
                            <div
                              className="font-heading text-lg sm:text-xl font-bold"
                              style={{ color: "var(--color-primary)" }}
                            >
                              {formatPrice(activeSpotlight.base_price)}
                            </div>
                            {activeSpotlight.compare_at_price && (
                              <div className="text-xs text-[var(--color-text-muted)] line-through">
                                {formatPrice(activeSpotlight.compare_at_price)}
                              </div>
                            )}
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="relative aspect-square w-full rounded-2xl bg-slate-800/80 animate-pulse flex flex-col justify-end p-4">
                        <div className="h-4 w-3/4 bg-slate-700 rounded-sm mb-2" />
                        <div className="h-3 w-1/2 bg-slate-700/60 rounded-sm" />
                      </div>
                    )}
                  </div>

                  {/* Floating Micro-Badge Top Right */}
                  <div className="absolute -top-4 -right-2 sm:-right-4 rounded-xl border border-white/20 bg-[var(--color-bg-dark-secondary)]/90 p-3 shadow-xl backdrop-blur-md flex items-center gap-2.5 hidden sm:flex">
                    <div
                      className="flex h-9 w-9 items-center justify-center rounded-lg"
                      style={{
                        backgroundColor: "rgba(0, 182, 122, 0.2)",
                        color: "var(--color-primary)",
                      }}
                    >
                      <Clock className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white">10 Mins / Day</div>
                      <div className="text-[10px] text-[var(--color-text-muted)]">Rapid Pain Relief</div>
                    </div>
                  </div>

                  {/* Floating Micro-Badge Bottom Left */}
                  <div className="absolute -bottom-4 -left-2 sm:-left-4 rounded-xl border border-white/20 bg-[var(--color-bg-dark-secondary)]/90 p-3 shadow-xl backdrop-blur-md flex items-center gap-2.5 hidden sm:flex">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/20 text-amber-400">
                      <Award className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white">Physician Certified</div>
                      <div className="text-[10px] text-[var(--color-text-muted)]">100% Medical Grade</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </Container>
      </section>
    );
  };

  // 2. TRUST BAR SECTION
  const renderTrustBarSection = () => {
    if (homepageConfig?.trust_bar?.enabled === false) return null;
    return (
      <section key="trust_bar" className="py-6 sm:py-8 -mt-6 sm:-mt-8 relative z-20">
        <Container>
          <TrustBar />
        </Container>
      </section>
    );
  };

  // 3. FEATURED PRODUCTS (BEST SELLERS) SECTION
  const renderFeaturedSection = () => {
    return (
      <section key="featured_products" className="py-12 sm:py-16 lg:py-20">
        <Container>
          <div className="flex items-center justify-between mb-8">
            <SectionHeader
              label={labelBestseller}
              title="Doctor-Approved Top Picks"
              subtitle="Physician-validated cervical traction, lumbar alignment, and muscle therapy products."
              align="left"
              className="mb-0"
              viewAllLink={{
                href: "/products",
                text: `${labelShop} All`,
              }}
            />

            {/* Scroll Buttons */}
            <div className="hidden sm:flex items-center gap-2 shrink-0">
              <button
                onClick={() => scrollRow(featuredRowRef, "left")}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-2xs transition-all hover:bg-[var(--color-primary-light)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary-dark)] cursor-pointer"
                aria-label="Scroll best sellers left"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                onClick={() => scrollRow(featuredRowRef, "right")}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-2xs transition-all hover:bg-[var(--color-primary-light)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary-dark)] cursor-pointer"
                aria-label="Scroll best sellers right"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Horizontal Scrollable Product Row */}
          <div
            ref={featuredRowRef}
            className="flex gap-4 sm:gap-6 overflow-x-auto pb-4 pt-1 scrollbar-none snap-x snap-mandatory -mx-4 px-4 sm:mx-0 sm:px-0"
          >
            {isFeaturedLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="w-[260px] sm:w-[280px] md:w-[300px] shrink-0 snap-start">
                  <ProductCardSkeleton />
                </div>
              ))
            ) : (
              featuredProducts.map((product) => (
                <div
                  key={product.id}
                  className="w-[260px] sm:w-[280px] md:w-[300px] shrink-0 snap-start flex flex-col"
                >
                  <ProductCard product={product} />
                </div>
              ))
            )}
          </div>
        </Container>
      </section>
    );
  };

  // 4. CATEGORIES SECTION
  const renderCategoriesSection = () => {
    return (
      <section
        id="categories"
        key="categories"
        className="py-12 sm:py-16 lg:py-20 bg-[var(--color-bg-tertiary)]/70 border-y border-slate-200/60"
      >
        <Container>
          <SectionHeader
            label={labelCategories}
            title="Targeted Orthopedic Solutions"
            subtitle="Explore clinically calibrated products engineered for every joint, muscle, and posture need."
            align="center"
          />

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-6">
            {isCategoriesLoading
              ? Array.from({ length: 6 }).map((_, i) => (
                  <CategoryCardSkeleton key={i} />
                ))
              : categories.slice(0, 6).map((cat: any) => (
                  <CategoryCard key={cat.id} category={cat} />
                ))}
          </div>

          <div className="mt-10 text-center">
            <Link
              to="/products"
              className="inline-flex items-center gap-2 rounded-[var(--radius-button)] border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-slate-800 shadow-2xs transition-all hover:bg-[var(--color-bg-secondary)] hover:border-slate-400 active:scale-98"
            >
              <span>Explore All {labelCategories} & Collections</span>
              <ArrowRight className="h-4 w-4 text-[var(--color-text-secondary)]" />
            </Link>
          </div>
        </Container>
      </section>
    );
  };

  // 5. SPOTLIGHT PRODUCT SECTION
  const renderSpotlightSection = () => {
    const spotlightConfig = homepageConfig?.spotlight_product;
    if (spotlightConfig?.enabled === false) return null;

    if (!activeSpotlight) {
      return (
        <section key="spotlight" className="py-8 sm:py-16 lg:py-20 bg-white">
          <Container>
            <div className="rounded-2xl sm:rounded-3xl border border-slate-200 bg-slate-50/70 p-4 sm:p-8 lg:p-12 animate-pulse">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-6 aspect-square rounded-2xl bg-slate-200" />
                <div className="lg:col-span-6 space-y-4 pt-4">
                  <div className="h-4 w-32 bg-slate-200 rounded-sm" />
                  <div className="h-8 w-3/4 bg-slate-300 rounded-sm" />
                  <div className="h-16 w-full bg-slate-200 rounded-sm" />
                  <div className="h-12 w-48 bg-slate-200 rounded-sm" />
                  <div className="h-14 w-full bg-slate-300 rounded-xl" />
                </div>
              </div>
            </div>
          </Container>
        </section>
      );
    }

    const spotlightTitle = spotlightConfig?.section_title || "Clinically Proven Cervical Relief";
    const spotlightSubtitle = spotlightConfig?.section_subtitle || "Experience therapeutic grade neck decompression at home";
    const showCountdown = spotlightConfig?.show_countdown !== false;
    const showBundleSelector = spotlightConfig?.show_bundle_selector !== false;

    return (
      <section key="spotlight" className="py-8 sm:py-16 lg:py-20 bg-white">
        <Container>
          <div className="rounded-2xl sm:rounded-3xl border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-primary-light)]/40 via-white to-[var(--color-bg-secondary)] p-3.5 xs:p-5 sm:p-8 lg:p-12 shadow-sm">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 lg:gap-12 items-start">
              {/* Column Left: Gallery Showcase with Thumbnails */}
              <div className="lg:col-span-6 space-y-2.5 sm:space-y-4">
                {/* Main Large Image Container with Smooth Crossfade */}
                <div className="relative aspect-square w-full overflow-hidden rounded-xl sm:rounded-2xl bg-white border border-slate-200/80 shadow-xs group">
                  {(activeSpotlight.gallery_images?.length > 0
                    ? activeSpotlight.gallery_images.slice(0, 4)
                    : [activeSpotlight.primary_image]
                  ).map((imgUrl, idx) => {
                    const isActive = activeSpotlightIndex === idx;
                    return (
                      <div
                        key={idx}
                        className={cn(
                          "absolute inset-0 h-full w-full transition-all duration-500 ease-out will-change-transform will-change-opacity",
                          isActive
                            ? "opacity-100 z-10 scale-100 pointer-events-auto"
                            : "opacity-0 z-0 scale-[1.02] pointer-events-none"
                        )}
                      >
                        <ImageWithFallback
                          src={imgUrl}
                          alt={`${activeSpotlight.name} view ${idx + 1}`}
                          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                          containerClassName="h-full w-full"
                          loading="eager"
                        />
                      </div>
                    );
                  })}
                  <div className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 z-20 flex flex-col gap-1 sm:gap-1.5 pointer-events-none">
                    <span
                      className="rounded-full px-2 sm:px-3 py-0.5 sm:py-1 text-[10px] sm:text-xs font-bold text-white shadow-xs"
                      style={{ backgroundColor: "var(--color-primary)" }}
                    >
                      Flagship Solution
                    </span>
                    <span className="rounded-full bg-red-600 px-2 sm:px-2.5 py-0.5 text-[9px] sm:text-[11px] font-extrabold text-white shadow-xs">
                      -62% OFF TODAY
                    </span>
                  </div>
                </div>

                {/* Thumbnails */}
                <div className="grid grid-cols-4 gap-1.5 sm:gap-3">
                  {(activeSpotlight.gallery_images?.length > 0
                    ? activeSpotlight.gallery_images.slice(0, 4)
                    : [activeSpotlight.primary_image]
                  ).map((imgUrl, idx) => {
                    const isSelected = activeSpotlightIndex === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setActiveSpotlightIndex(idx);
                          setActiveSpotlightImage(imgUrl);
                        }}
                        className={cn(
                          "relative aspect-square overflow-hidden rounded-lg sm:rounded-xl border-2 transition-all duration-300 ease-out cursor-pointer",
                          isSelected
                            ? "border-[var(--color-primary)] shadow-sm ring-2 ring-[var(--color-primary)]/20 scale-[1.02] opacity-100"
                            : "border-slate-200 opacity-60 hover:opacity-100 hover:border-slate-300 hover:scale-[1.01]"
                        )}
                      >
                        <ImageWithFallback
                          src={imgUrl}
                          alt={`View ${idx + 1}`}
                          className="h-full w-full object-cover"
                          containerClassName="h-full w-full"
                          loading="eager"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Column Right: High-Converting Buy Box */}
              <div className="lg:col-span-6 space-y-3.5 sm:space-y-5">
                {/* Live Viewers & Rating */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/70">
                  <LiveViewers />
                  <StarRatingDisplay
                    rating={activeSpotlight.avg_rating}
                    reviewCount={activeSpotlight.review_count}
                    size="sm"
                  />
                </div>

                {/* Title & Description */}
                <div>
                  <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)] block">
                    {spotlightTitle}
                  </span>
                  <h2 className="font-heading text-lg xs:text-xl sm:text-2xl lg:text-3xl font-bold sm:font-extrabold text-[var(--color-text-primary)] leading-snug sm:leading-tight mt-0.5">
                    {activeSpotlight.name}
                  </h2>
                  <p className="mt-1.5 text-xs sm:text-sm lg:text-base text-[var(--color-text-secondary)] leading-relaxed font-normal">
                    {spotlightSubtitle ||
                      (activeSpotlight as any).short_description ||
                      activeSpotlight.description?.replace(/<[^>]*>?/gm, "")}
                  </p>
                </div>

                {/* Countdown Urgency Timer (if configured) */}
                {showCountdown && (
                  <div className="flex items-center justify-start">
                    <CountdownTimer
                      targetDate={spotlightConfig?.countdown_end_date}
                      position="product"
                      className="w-fit"
                    />
                  </div>
                )}

                {/* Pricing Display */}
                <div className="rounded-[var(--radius-card)] border border-slate-200/80 bg-white p-3 sm:p-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[10px] sm:text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider block truncate">
                        Special Promotional Price
                      </span>
                      <PriceDisplay
                        price={
                          activeCustomBundle
                            ? activeCustomBundle.price
                            : selectedBundleQuantity === 1
                            ? activeSpotlight.base_price
                            : selectedBundleQuantity === 2
                            ? Math.round(activeSpotlight.base_price * 0.9 * 2)
                            : Math.round(activeSpotlight.base_price * 0.8 * 3)
                        }
                        compareAtPrice={
                          activeCustomBundle
                            ? activeCustomBundle.compare_at_price
                            : activeSpotlight.compare_at_price
                            ? activeSpotlight.compare_at_price * selectedBundleQuantity
                            : null
                        }
                        size="md"
                        className="mt-0.5"
                      />
                    </div>
                    <span className="rounded-md bg-[var(--color-primary-light)] border border-[var(--color-primary)]/30 px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-xs font-bold text-[var(--color-primary-dark)] shrink-0 whitespace-nowrap">
                      In Stock (Ready to Ship)
                    </span>
                  </div>

                  {/* Bundle Selector Chips */}
                  {showBundleSelector && (
                    <div className="mt-3 pt-3 sm:mt-4 sm:pt-4 border-t border-slate-100">
                      <label className="text-[10px] sm:text-xs font-bold text-[var(--color-text-primary)] uppercase tracking-wider block mb-2">
                        Choose Your Bundle Savings:
                      </label>
                      {hasCustomBundles && configuredBundles ? (
                        <div
                          className={cn(
                            "grid gap-1.5 sm:gap-2",
                            configuredBundles.length === 2 ? "grid-cols-2" : "grid-cols-3"
                          )}
                        >
                          {configuredBundles.map((b) => {
                            const isSelected = selectedBundleId === b.id;
                            return (
                              <button
                                key={b.id}
                                type="button"
                                onClick={() => setSelectedBundleId(b.id)}
                                className={cn(
                                  "relative flex flex-col items-center justify-center p-1.5 xs:p-2 sm:p-2.5 rounded-lg sm:rounded-xl border text-center transition-all cursor-pointer",
                                  isSelected
                                    ? "border-[var(--color-primary)] bg-[var(--color-primary-light)]/80 font-bold text-[var(--color-primary-dark)] ring-2 ring-[var(--color-primary)]/20"
                                    : "border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700"
                                )}
                              >
                                {b.badge && (
                                  <span className="absolute -top-2 rounded-full bg-[var(--color-primary)] px-1 xs:px-1.5 py-0.2 text-[8px] xs:text-[9px] font-extrabold text-white whitespace-nowrap">
                                    {b.badge}
                                  </span>
                                )}
                                <span className="text-[11px] xs:text-xs font-bold">{b.name}</span>
                                <span className="text-[9px] xs:text-[10px] sm:text-[11px] text-[var(--color-text-secondary)]">
                                  {formatPrice(b.price)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                          {/* 1 Pack */}
                          <button
                            type="button"
                            onClick={() => setSelectedBundleQuantity(1)}
                            className={cn(
                              "flex flex-col items-center justify-center p-1.5 xs:p-2 sm:p-2.5 rounded-lg sm:rounded-xl border text-center transition-all cursor-pointer",
                              selectedBundleQuantity === 1
                                ? "border-[var(--color-primary)] bg-[var(--color-primary-light)]/80 font-bold text-[var(--color-primary-dark)] ring-2 ring-[var(--color-primary)]/20"
                                : "border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700"
                            )}
                          >
                            <span className="text-[11px] xs:text-xs font-bold">1 Unit</span>
                            <span className="text-[9px] xs:text-[10px] sm:text-[11px] text-[var(--color-text-secondary)]">
                              {formatPrice(activeSpotlight.base_price)}
                            </span>
                          </button>

                          {/* 2 Pack */}
                          <button
                            type="button"
                            onClick={() => setSelectedBundleQuantity(2)}
                            className={cn(
                              "relative flex flex-col items-center justify-center p-1.5 xs:p-2 sm:p-2.5 rounded-lg sm:rounded-xl border text-center transition-all cursor-pointer",
                              selectedBundleQuantity === 2
                                ? "border-[var(--color-primary)] bg-[var(--color-primary-light)]/80 font-bold text-[var(--color-primary-dark)] ring-2 ring-[var(--color-primary)]/20"
                                : "border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700"
                            )}
                          >
                            <span className="absolute -top-2 rounded-full bg-[var(--color-primary)] px-1 xs:px-1.5 py-0.2 text-[8px] xs:text-[9px] font-extrabold text-white whitespace-nowrap">
                              SAVE 10%
                            </span>
                            <span className="text-[11px] xs:text-xs font-bold">2 Units</span>
                            <span className="text-[9px] xs:text-[10px] sm:text-[11px] text-[var(--color-text-secondary)]">
                              {formatPrice(Math.round(activeSpotlight.base_price * 0.9 * 2))}
                            </span>
                          </button>

                          {/* 3 Pack */}
                          <button
                            type="button"
                            onClick={() => setSelectedBundleQuantity(3)}
                            className={cn(
                              "relative flex flex-col items-center justify-center p-1.5 xs:p-2 sm:p-2.5 rounded-lg sm:rounded-xl border text-center transition-all cursor-pointer",
                              selectedBundleQuantity === 3
                                ? "border-[var(--color-primary)] bg-[var(--color-primary-light)]/80 font-bold text-[var(--color-primary-dark)] ring-2 ring-[var(--color-primary)]/20"
                                : "border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700"
                            )}
                          >
                            <span className="absolute -top-2 rounded-full bg-amber-600 px-1 xs:px-1.5 py-0.2 text-[8px] xs:text-[9px] font-extrabold text-white whitespace-nowrap">
                              <span className="hidden xs:inline">BEST </span>20% OFF
                            </span>
                            <span className="text-[11px] xs:text-xs font-bold">3 Units</span>
                            <span className="text-[9px] xs:text-[10px] sm:text-[11px] text-[var(--color-text-secondary)]">
                              {formatPrice(Math.round(activeSpotlight.base_price * 0.8 * 3))}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Primary Add to Cart Action */}
                <button
                  type="button"
                  onClick={handleSpotlightAddToCart}
                  className={cn(
                    "flex w-full items-center justify-center gap-2 rounded-[var(--radius-button)] py-3 xs:py-3.5 sm:py-4 px-3 text-xs xs:text-sm sm:text-base font-bold text-white shadow-lg transition-all duration-300 active:scale-[0.98] cursor-pointer",
                    spotlightAdded
                      ? "bg-[var(--color-primary-dark)]"
                      : "bg-[var(--color-bg-dark)] hover:bg-[var(--color-primary)] hover:shadow-[var(--color-primary)]/30"
                  )}
                >
                  {spotlightAdded ? (
                    <>
                      <Check className="h-4 w-4 sm:h-5 sm:w-5 text-white animate-scale-in" />
                      <span>{labelAddedToCart}</span>
                    </>
                  ) : (
                    <>
                      <Zap className="h-4 w-4 sm:h-5 sm:w-5 text-amber-400 fill-amber-400 shrink-0" />
                      <span className="truncate">
                        {labelBuyNow} (
                        {hasCustomBundles && activeCustomBundle
                          ? activeCustomBundle.name
                          : `${selectedBundleQuantity} ${
                              selectedBundleQuantity === 1 ? "Unit" : "Units"
                            }`}
                        )
                      </span>
                    </>
                  )}
                </button>

                {/* Guarantees List */}
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2 pt-1 sm:pt-2 text-center text-[10px] sm:text-xs text-slate-600">
                  <div className="flex flex-col items-center gap-0.5 sm:gap-1">
                    <Truck className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[var(--color-primary)]" />
                    <span>{labelFreeShipping}</span>
                  </div>
                  <div className="flex flex-col items-center gap-0.5 sm:gap-1">
                    <RotateCcw className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[var(--color-primary)]" />
                    <span>30-Day Returns</span>
                  </div>
                  <div className="flex flex-col items-center gap-0.5 sm:gap-1">
                    <ShieldCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[var(--color-primary)]" />
                    <span>{labelCod}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>
    );
  };

  // 6. NEW ARRIVALS SECTION
  const renderNewArrivalsSection = () => {
    return (
      <section key="new_arrivals" className="py-12 sm:py-16 lg:py-20 bg-[var(--color-bg-secondary)]/70 border-t border-slate-200/60">
        <Container>
          <div className="flex items-center justify-between mb-8">
            <SectionHeader
              label={labelNewBadge}
              title="New Arrivals"
              subtitle="Discover our newest innovations in micro-current therapy, decompression collars, and posture alignment."
              align="left"
              className="mb-0"
              viewAllLink={{
                href: "/products?sort=newest",
                text: `View All ${labelNewBadge}`,
              }}
            />

            {/* Scroll Buttons */}
            <div className="hidden sm:flex items-center gap-2 shrink-0">
              <button
                onClick={() => scrollRow(newArrivalsRowRef, "left")}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-2xs transition-all hover:bg-[var(--color-primary-light)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary-dark)] cursor-pointer"
                aria-label="Scroll new arrivals left"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                onClick={() => scrollRow(newArrivalsRowRef, "right")}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-2xs transition-all hover:bg-[var(--color-primary-light)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary-dark)] cursor-pointer"
                aria-label="Scroll new arrivals right"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* New Arrivals Scrollable Container */}
          <div
            ref={newArrivalsRowRef}
            className="flex gap-4 sm:gap-6 overflow-x-auto pb-4 pt-1 scrollbar-none snap-x snap-mandatory -mx-4 px-4 sm:mx-0 sm:px-0"
          >
            {isNewArrivalsLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="w-[260px] sm:w-[280px] md:w-[300px] shrink-0 snap-start">
                  <ProductCardSkeleton />
                </div>
              ))
            ) : (
              newArrivals.map((product) => (
                <div
                  key={product.id}
                  className="w-[260px] sm:w-[280px] md:w-[300px] shrink-0 snap-start flex flex-col"
                >
                  <ProductCard product={product} />
                </div>
              ))
            )}
          </div>
        </Container>
      </section>
    );
  };

  // 7. INSTAGRAM REELS SECTION
  const renderReelsSection = () => {
    const isReelsEnabled = reelsConfig?.enabled !== false;
    if (!isReelsEnabled || reelsList.length === 0) return null;

    const sectionTitle = reelsConfig?.section_title || "Real Relief. Real People.";
    const sectionSubtitle =
      reelsConfig?.section_subtitle ||
      "Watch how physical therapists, fitness trainers, and desk workers relieve pain with NETRAVA.";
    const instagramHandle =
      storeInfo?.social_links?.instagram
        ? `@${storeInfo.social_links.instagram.split("/").filter(Boolean).pop()}`
        : "@NETRAVA";
    const instagramUrl = storeInfo?.social_links?.instagram || "https://instagram.com";

    return (
      <section key="reels" className="py-12 sm:py-16 lg:py-20 bg-[var(--color-bg-secondary)]/60 border-y border-slate-100">
        <Container>
          <SectionHeader
            label={`${instagramHandle} On Instagram`}
            title={sectionTitle}
            subtitle={sectionSubtitle}
            align="center"
          />

          {/* Responsive Grid: 2 columns on mobile/tablet, 4 columns on desktop */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 md:gap-6">
            {reelsList.map((reel) => (
              <div
                key={reel.id}
                onClick={() => {
                  setActiveReel(reel);
                  setIsReelPlaying(true);
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveReel(reel);
                    setIsReelPlaying(true);
                  }
                }}
                className="group relative aspect-[9/16] w-full overflow-hidden rounded-xl sm:rounded-2xl bg-slate-950 shadow-sm sm:shadow-md transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl cursor-pointer ring-1 ring-slate-900/10 select-none focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
              >
                {/* 1. Full-bleed Background Image */}
                <ImageWithFallback
                  src={reel.thumbnail}
                  alt={reel.title}
                  aspectRatio="9/16"
                  containerClassName="absolute inset-0 h-full w-full z-0"
                  className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />

                {/* 2. Top-to-Bottom Subtle Dark Vignette */}
                <div className="absolute inset-x-0 top-0 h-16 sm:h-24 bg-gradient-to-b from-black/75 via-black/20 to-transparent pointer-events-none z-10" />

                {/* 3. Top Instagram Creator Badge */}
                <div className="absolute top-2 left-2 sm:top-3 sm:left-3 z-20 flex items-center gap-1 sm:gap-1.5 rounded-full bg-black/70 backdrop-blur-md px-2 py-0.5 sm:px-2.5 sm:py-1 text-[9px] sm:text-xs font-medium sm:font-semibold text-white border border-white/15 shadow-sm max-w-[85%]">
                  <Instagram className="h-2.5 w-2.5 sm:h-3.5 sm:w-3.5 text-pink-400 shrink-0" />
                  <span className="truncate text-white">{reel.creator}</span>
                </div>

                {/* 4. Center Play Button Overlay */}
                <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
                  <div
                    className="flex h-8 w-8 sm:h-11 sm:w-11 md:h-12 md:w-12 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-md shadow-xl border border-white/25 transition-all duration-300 group-hover:scale-115 group-hover:bg-[var(--color-primary)] group-hover:border-emerald-400"
                  >
                    <Play className="h-3.5 w-3.5 sm:h-5 sm:w-5 fill-white text-white ml-0.5" />
                  </div>
                </div>

                {/* 5. Bottom Gradient Container for Title & Stats */}
                <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/95 via-black/70 via-50% to-transparent p-2.5 sm:p-3.5 md:p-4 pt-8 sm:pt-12 text-white pointer-events-none">
                  <h4 className="font-heading text-[11px] sm:text-xs md:text-sm font-semibold sm:font-bold text-white line-clamp-2 leading-tight sm:leading-snug drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                    {reel.title}
                  </h4>
                  <div className="mt-1 sm:mt-1.5 flex items-center gap-1.5 sm:gap-2.5 text-[9px] sm:text-[11px] md:text-xs text-slate-200 font-medium drop-shadow-sm">
                    <span className="flex items-center gap-0.5 sm:gap-1 text-slate-200">
                      <Eye className="h-2.5 w-2.5 sm:h-3.5 sm:w-3.5 text-slate-300 shrink-0" />
                      {reel.views}
                    </span>
                    <span className="text-slate-400">•</span>
                    <span className="flex items-center gap-0.5 sm:gap-1 text-slate-200">
                      <Heart
                        className={cn(
                          "h-2.5 w-2.5 sm:h-3.5 sm:w-3.5 shrink-0",
                          likedReels[reel.id]
                            ? "text-rose-500 fill-rose-500"
                            : "text-pink-400 fill-pink-400"
                        )}
                      />
                      {reel.likes}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 sm:mt-10 text-center">
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-700 hover:text-[var(--color-primary)] transition-colors px-4 py-2 rounded-full border border-slate-200 bg-white hover:border-[var(--color-primary)]/30 hover:bg-[var(--color-primary-light)]/50 shadow-sm"
            >
              <Instagram className="h-4 w-4 text-pink-500" />
              <span>Follow {instagramHandle} on Instagram for daily spine health tips →</span>
            </a>
          </div>
        </Container>
      </section>
    );
  };

  // 8. TESTIMONIALS SECTION
  const renderTestimonialsSection = () => {
    const testimonialsConfig = homepageConfig?.testimonials;
    if (testimonialsConfig?.enabled === false) return null;

    const sectionTitle = testimonialsConfig?.section_title || "Trusted by 5,000+ Pain-Free Customers";
    const sectionSubtitle =
      testimonialsConfig?.section_subtitle ||
      "Read authentic feedback from everyday desk workers, fitness athletes, and orthopedic doctors.";

    const dbItems = testimonialsConfig?.items;
    const testimonialsList =
      dbItems && dbItems.length > 0
        ? dbItems.map((item, idx) => ({
            id: item.id || `rev-${idx}`,
            name: item.name,
            role: item.location || "Verified Buyer",
            avatar: item.avatar_url || "https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=120&q=80",
            rating: item.rating || 5,
            title: "Remarkable cervical traction at home",
            comment: item.text,
            date: item.date || "Recent",
            verified: item.verified !== false,
            product: item.product_name || "CervicalPro™ Traction Device",
            helpful: 42 + idx * 15,
          }))
        : CUSTOMER_REVIEWS;

    return (
      <section key="testimonials" className="py-12 sm:py-16 lg:py-20 bg-[var(--color-bg-dark)] text-white">
        <Container>
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider mb-3"
              style={{ color: "var(--color-primary)" }}
            >
              {labelReviewsTab}
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight">
              {sectionTitle}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-400">
              {sectionSubtitle}
            </p>
          </div>

          {/* Aggregate Stats Box */}
          <div className="mb-10 max-w-4xl mx-auto rounded-[var(--radius-card)] border border-slate-800 bg-[var(--color-bg-dark-secondary)]/60 p-6 sm:p-8 backdrop-blur-md">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center text-center md:text-left">
              {/* Star Rating Overview */}
              <div className="space-y-1 md:border-r md:border-slate-800 md:pr-6">
                <div className="font-heading text-4xl sm:text-5xl font-black text-white">4.9</div>
                <div className="flex justify-center md:justify-start gap-1 py-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-5 w-5 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <div className="text-xs text-slate-400">Based on 5,420+ verified patient ratings</div>
              </div>

              {/* Rating Bars */}
              <div className="space-y-1.5 md:col-span-2 text-xs">
                <div className="flex items-center gap-3">
                  <span className="w-12 text-slate-400">5 Star</span>
                  <div className="flex-1 h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: "94%", backgroundColor: "var(--color-primary)" }}
                    />
                  </div>
                  <span className="w-10 text-right text-slate-300 font-semibold">94%</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="w-12 text-slate-400">4 Star</span>
                  <div className="flex-1 h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: "5%", backgroundColor: "var(--color-primary)" }}
                    />
                  </div>
                  <span className="w-10 text-right text-slate-300 font-semibold">5%</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="w-12 text-slate-400">3 Star</span>
                  <div className="flex-1 h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div className="h-full bg-[var(--color-accent)] rounded-full" style={{ width: "1%" }} />
                  </div>
                  <span className="w-10 text-right text-slate-300 font-semibold">1%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Testimonial Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonialsList.map((rev) => (
              <div
                key={rev.id}
                className="flex flex-col justify-between rounded-[var(--radius-card)] border border-slate-800 bg-[var(--color-bg-dark-secondary)] p-5 sm:p-6 shadow-sm transition-all hover:border-slate-700"
              >
                <div>
                  {/* Rating & Verified Tag */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex gap-0.5">
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    {rev.verified && (
                      <span
                        className="inline-flex items-center gap-1 text-[11px] font-semibold"
                        style={{ color: "var(--color-primary)" }}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Verified Buyer</span>
                      </span>
                    )}
                  </div>

                  {/* Review Title & Body */}
                  <h4 className="font-heading text-base font-bold text-white mb-2">
                    "{rev.title}"
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-normal">
                    {rev.comment}
                  </p>
                </div>

                {/* Reviewer Details */}
                <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full border border-slate-700 bg-slate-800 flex items-center justify-center">
                      <ImageWithFallback
                        src={rev.avatar}
                        alt={rev.name}
                        className="h-full w-full object-cover"
                        containerClassName="h-full w-full"
                        fallbackIcon={
                          <span
                            className="text-xs font-bold"
                            style={{ color: "var(--color-primary)" }}
                          >
                            {rev.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
                          </span>
                        }
                      />
                    </div>
                    <div>
                      <div className="text-xs sm:text-sm font-bold text-white">{rev.name}</div>
                      <div className="text-[11px] text-slate-400">{rev.role}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-slate-500">
                    <ThumbsUp className="h-3 w-3" />
                    <span>{rev.helpful}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>
    );
  };

  // 9. FAQ SECTION
  const renderFaqSection = () => {
    const faqConfig = homepageConfig?.faq;
    if (faqConfig?.enabled === false) return null;

    const sectionTitle = faqConfig?.section_title || "Frequently Asked Questions";
    const sectionSubtitle =
      faqConfig?.section_subtitle ||
      "Everything you need to know about clinical spine care, usage instructions, shipping, and guarantees.";

    const dbFaqs = faqConfig?.items;
    const faqsList =
      dbFaqs && dbFaqs.length > 0
        ? [...dbFaqs]
            .sort((a, b) => (a.order || 0) - (b.order || 0))
            .map((item, idx) => ({
              id: `faq-${idx}`,
              question: item.question,
              answer: item.answer,
            }))
        : STORE_FAQS;

    const whatsappNumber = storeInfo?.whatsapp_number || "919876543210";
    const prefilledMessage =
      storeInfo?.whatsapp_prefilled_message || "Hi, I have a question about NETRAVA products.";
    const whatsappLink = `https://wa.me/${whatsappNumber.replace(/\D/g, "")}?text=${encodeURIComponent(
      prefilledMessage
    )}`;

    return (
      <section key="faq" className="py-12 sm:py-16 lg:py-20 bg-[var(--color-bg-secondary)]">
        <Container size="narrow">
          <SectionHeader
            label="Got Questions?"
            title={sectionTitle}
            subtitle={sectionSubtitle}
            align="center"
          />

          {/* Accordion Component */}
          <div className="rounded-[var(--radius-card)] border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
            <Accordion type="single" defaultValue="faq-0">
              {faqsList.map((faq) => (
                <AccordionItem key={faq.id} value={faq.id}>
                  <AccordionTrigger
                    className="text-left font-heading font-bold text-[var(--color-text-primary)] transition-colors"
                  >
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-[var(--color-text-secondary)] text-sm leading-relaxed pt-1 pb-4 font-normal">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>

          {/* Direct Support CTA Box */}
          <div className="mt-10 rounded-[var(--radius-card)] border border-[var(--color-primary)]/30 bg-gradient-to-r from-[var(--color-primary-light)] via-teal-50/50 to-[var(--color-primary-light)] p-6 text-center">
            <h3 className="font-heading text-lg font-bold text-[var(--color-text-primary)]">
              Still Have Questions or Need Medical Advice?
            </h3>
            <p className="mt-1.5 text-xs sm:text-sm text-[var(--color-text-secondary)] max-w-lg mx-auto">
              Our orthopedic support staff and clinical consultants are available 24/7 via WhatsApp and email to assist you with customized recommendations.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 rounded-[var(--radius-button)] bg-[var(--color-bg-dark)] px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition-all hover:bg-slate-800"
              >
                <Mail className="h-4 w-4 text-slate-400" />
                <span>{labelContact}</span>
              </Link>
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-[var(--radius-button)] bg-[#25D366] px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition-all hover:bg-[#20ba59] active:scale-[0.98]"
              >
                <WhatsAppBrandIcon size={18} className="fill-white shrink-0" />
                <span>Chat on WhatsApp</span>
              </a>
            </div>
          </div>
        </Container>
      </section>
    );
  };

  // Map of available sections by section key
  const sectionMap: Record<string, () => React.ReactNode> = {
    hero: renderHeroSection,
    trust_bar: renderTrustBarSection,
    trust_badges: renderTrustBarSection,
    trustbar: renderTrustBarSection,
    featured: renderFeaturedSection,
    featured_products: renderFeaturedSection,
    bestsellers: renderFeaturedSection,
    categories: renderCategoriesSection,
    category_grid: renderCategoriesSection,
    shop_by_category: renderCategoriesSection,
    spotlight: renderSpotlightSection,
    spotlight_product: renderSpotlightSection,
    new_arrivals: renderNewArrivalsSection,
    newarrivals: renderNewArrivalsSection,
    reels: renderReelsSection,
    instagram_reels: renderReelsSection,
    testimonials: renderTestimonialsSection,
    reviews: renderTestimonialsSection,
    customer_reviews: renderTestimonialsSection,
    faq: renderFaqSection,
    faqs: renderFaqSection,
  };

  // 10. Dynamic Sections Order (Prompt 17 requirement: Read homepageConfig?.sections_order)
  const defaultSectionsOrder = [
    "hero",
    "trust_bar",
    "featured_products",
    "categories",
    "spotlight",
    "new_arrivals",
    "reels",
    "testimonials",
    "faq",
  ];

  const configuredOrder = homepageConfig?.sections_order;
  const sectionsToRender = useMemo(() => {
    if (configuredOrder && Array.isArray(configuredOrder) && configuredOrder.length > 0) {
      return configuredOrder;
    }
    return defaultSectionsOrder;
  }, [configuredOrder]);

  return (
    <div className="flex flex-col min-h-screen bg-slate-50/50">
      {/* SEO Head Integration */}
      <SEOHead
        title={storeInfo?.store_name ? `${storeInfo.store_name} | Orthopedic Spine & Neck Wellness` : "Orthopedic Spine & Neck Wellness"}
        description="Doctor-recommended orthopedic products for pain-free living. Explore cervical traction pillows, posture correctors, memory foam lumbar supports, and massage recovery tools."
        canonicalPath="/"
        keywords={[
          "cervical traction device",
          "neck pain relief india",
          "posture corrector",
          "orthopedic pillow",
          "lumbar support cushion",
          "spine alignment stretcher",
        ]}
      />

      {/* Dynamic Sections in Specified Order */}
      {sectionsToRender.map((secKey, idx) => {
        const normalized = secKey.toLowerCase().trim().replace(/-/g, "_");
        const renderer = sectionMap[normalized];
        if (!renderer) return null;
        return <React.Fragment key={`${normalized}-${idx}`}>{renderer()}</React.Fragment>;
      })}

      {/* =================================================================== */}
      {/* INTERACTIVE INSTAGRAM REEL MODAL (100% Mobile Responsive) */}
      {/* =================================================================== */}
      {activeReel && typeof document !== "undefined" && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeReel.title}
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/95 backdrop-blur-md p-0 sm:p-4 md:p-6 w-screen h-[100dvh] overflow-hidden overscroll-none animate-in fade-in duration-200 select-none touch-none"
          onClick={() => setActiveReel(null)}
        >
          {/* Modal Box */}
          <div
            className="relative flex flex-col md:flex-row w-full h-[100dvh] sm:h-[88vh] sm:max-h-[780px] sm:max-w-md md:max-w-4xl bg-black md:bg-slate-900 text-white sm:rounded-3xl overflow-hidden shadow-2xl md:border md:border-slate-800 touch-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Previous Reel Button (Desktop) */}
            <button
              onClick={handlePrevReel}
              className="hidden md:flex absolute left-3 top-1/2 -translate-y-1/2 z-30 h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white hover:bg-[var(--color-primary)] transition-all backdrop-blur-md border border-white/20 shadow-xl cursor-pointer"
              aria-label="Previous reel"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>

            {/* Next Reel Button (Desktop) */}
            <button
              onClick={handleNextReel}
              className="hidden md:flex absolute right-3 top-1/2 -translate-y-1/2 z-30 h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white hover:bg-[var(--color-primary)] transition-all backdrop-blur-md border border-white/20 shadow-xl cursor-pointer"
              aria-label="Next reel"
            >
              <ChevronRight className="h-6 w-6" />
            </button>

            {/* Video Player Container */}
            <div
              className="relative w-full h-full md:w-[380px] md:h-full shrink-0 bg-black cursor-pointer overflow-hidden select-none flex flex-col justify-between"
              onClick={() => setIsReelPlaying(!isReelPlaying)}
              onDoubleClick={() => toggleReelLike(activeReel.id)}
            >
              {/* Background Video or Image Cover */}
              {activeReel.videoUrl.endsWith(".mp4") || activeReel.videoUrl.endsWith(".webm") ? (
                <video
                  src={activeReel.videoUrl}
                  autoPlay
                  loop
                  muted={isReelMuted}
                  playsInline
                  className="h-full w-full object-cover"
                />
              ) : (
                <ImageWithFallback
                  src={activeReel.thumbnail}
                  alt={activeReel.title}
                  aspectRatio="9/16"
                  containerClassName="absolute inset-0 h-full w-full z-0"
                  className={cn(
                    "h-full w-full object-cover transition-transform duration-1000",
                    isReelPlaying ? "scale-105" : "scale-100"
                  )}
                />
              )}

              {/* Vignette Gradients */}
              <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/85 via-black/40 to-transparent pointer-events-none z-10" />
              <div className="absolute inset-x-0 bottom-0 h-80 bg-gradient-to-t from-black via-black/80 via-55% to-transparent pointer-events-none z-10" />

              {/* Top Bar (Progress Bar + Header + Close Button) */}
              <div className="relative z-20 pt-3 px-3 sm:pt-4 sm:px-4">
                <div className="h-1 w-full bg-white/30 rounded-full overflow-hidden mb-3">
                  <div
                    className={cn(
                      "h-full bg-white rounded-full",
                      isReelPlaying ? "w-full transition-all duration-[6000ms] ease-linear" : "w-1/2"
                    )}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 p-0.5">
                      <div className="flex h-full w-full items-center justify-center rounded-full bg-black">
                        <Instagram className="h-4 w-4 text-white" />
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center gap-1">
                        <span className="text-xs font-bold text-white drop-shadow-md">{activeReel.creator}</span>
                        <CheckCircle2 className="h-3 w-3 text-blue-400 fill-blue-400" />
                      </div>
                      <span className="text-[10px] text-slate-200 block drop-shadow-sm">{activeReel.creatorRole}</span>
                    </div>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveReel(null);
                    }}
                    className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/90 hover:scale-105 transition-all backdrop-blur-md border border-white/20 shadow-lg cursor-pointer"
                    aria-label="Close modal"
                  >
                    <X className="h-4 w-4 sm:h-5 sm:w-5" />
                  </button>
                </div>
              </div>

              {/* Center Play/Pause & Heart Burst */}
              {reelHeartAnim && (
                <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none animate-ping">
                  <Heart className="h-24 w-24 text-rose-500 fill-rose-500 drop-shadow-2xl" />
                </div>
              )}

              {!isReelPlaying && (
                <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/40 pointer-events-none">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/30 backdrop-blur-md text-white">
                    <Play className="h-8 w-8 fill-current ml-1" />
                  </div>
                </div>
              )}

              {/* Right Floating Actions (Mobile Only) */}
              <div className="absolute right-3 bottom-28 z-20 flex md:hidden flex-col items-center gap-3">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleReelLike(activeReel.id);
                  }}
                  className="flex flex-col items-center gap-1 group cursor-pointer"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-black/60 backdrop-blur-md text-white border border-white/20 shadow-lg transition-transform active:scale-125">
                    <Heart
                      className={cn(
                        "h-5 w-5",
                        likedReels[activeReel.id]
                          ? "text-rose-500 fill-rose-500"
                          : "text-white"
                      )}
                    />
                  </div>
                  <span className="text-[10px] font-bold text-white drop-shadow-md">
                    {likedReels[activeReel.id] ? "Liked" : activeReel.likes}
                  </span>
                </button>

                <div className="flex flex-col items-center gap-1">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-black/60 backdrop-blur-md text-white border border-white/20 shadow-lg">
                    <Eye className="h-5 w-5 text-slate-200" />
                  </div>
                  <span className="text-[10px] font-bold text-white drop-shadow-md">{activeReel.views}</span>
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsReelMuted(!isReelMuted);
                  }}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-black/60 backdrop-blur-md text-white border border-white/20 shadow-lg cursor-pointer"
                  aria-label={isReelMuted ? "Unmute" : "Mute"}
                >
                  {isReelMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
              </div>

              {/* Bottom Overlay (Mobile View: Caption & Featured Product Bar) */}
              <div className="relative z-20 pb-4 px-3 sm:pb-4 sm:px-4 md:hidden pointer-events-none">
                <div className="pr-14">
                  <h3 className="text-xs sm:text-sm font-bold text-white leading-snug drop-shadow-md line-clamp-2">
                    {activeReel.title}
                  </h3>
                  <p className="mt-1 text-[11px] text-slate-200 leading-tight line-clamp-2 drop-shadow-sm font-normal">
                    {activeReel.caption}
                  </p>
                </div>

                {/* Floating Product Card & Quick Buy CTA */}
                <div className="mt-2.5 flex items-center justify-between bg-black/80 backdrop-blur-md p-2 rounded-xl border border-white/20 shadow-2xl pointer-events-auto">
                  <div className="flex items-center gap-2 min-w-0 pr-2">
                    <div className="h-9 w-9 rounded-lg bg-slate-800 overflow-hidden shrink-0 border border-white/10">
                      <img
                        src={activeReel.thumbnail}
                        alt={activeReel.productName}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-[11px] font-bold text-white truncate">
                        {activeReel.productName}
                      </h4>
                      <span
                        className="text-[11px] font-extrabold"
                        style={{ color: "var(--color-primary)" }}
                      >
                        {activeReel.productPrice}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setActiveReel(null);
                      navigate(activeReel.productUrl || "/products");
                    }}
                    className="px-3 py-1.5 text-[11px] font-bold text-slate-950 rounded-lg transition-colors whitespace-nowrap shadow-md shrink-0 cursor-pointer"
                    style={{ backgroundColor: "var(--color-primary)" }}
                  >
                    Shop Now
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column (Desktop Sidebar View) */}
            <div className="hidden md:flex flex-col flex-1 p-6 bg-slate-900 justify-between overflow-y-auto">
              <div>
                {/* Creator Header */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 p-0.5">
                      <div className="flex h-full w-full items-center justify-center rounded-full bg-slate-900">
                        <Instagram className="h-5 w-5 text-white" />
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-sm text-white">{activeReel.creator}</span>
                        <CheckCircle2 className="h-3.5 w-3.5 text-blue-400 fill-blue-400" />
                      </div>
                      <span className="text-xs text-slate-400">{activeReel.creatorRole}</span>
                    </div>
                  </div>
                  <a
                    href={activeReel.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1 text-xs font-semibold text-pink-400 bg-pink-500/10 hover:bg-pink-500/20 rounded-full border border-pink-500/20 transition-colors"
                  >
                    Follow
                  </a>
                </div>

                {/* Reel Caption */}
                <div className="mt-4">
                  <h3 className="font-heading text-lg font-bold text-white leading-snug">
                    {activeReel.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                    {activeReel.caption}
                  </p>
                </div>

                {/* Social Stats Row */}
                <div className="mt-4 flex items-center gap-4 py-3 border-y border-slate-800 text-xs text-slate-300">
                  <button
                    onClick={() => toggleReelLike(activeReel.id)}
                    className="flex items-center gap-1.5 hover:text-rose-400 transition-colors cursor-pointer"
                  >
                    <Heart
                      className={cn(
                        "h-4 w-4 transition-transform active:scale-125",
                        likedReels[activeReel.id]
                          ? "text-rose-500 fill-rose-500"
                          : "text-slate-400 hover:text-rose-400"
                      )}
                    />
                    <span className="font-semibold text-white">
                      {likedReels[activeReel.id] ? "Liked!" : activeReel.likes}
                    </span>
                  </button>
                  <div className="flex items-center gap-1.5">
                    <Eye className="h-4 w-4 text-slate-400" />
                    <span>{activeReel.views} Views</span>
                  </div>
                </div>
              </div>

              {/* Featured Product Card Banner & Quick Buy CTA */}
              <div className="mt-4 pt-3 border-t border-slate-800">
                <div className="flex items-center justify-between bg-slate-800/80 p-3 rounded-xl border border-slate-700/60 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-lg bg-slate-700 overflow-hidden shrink-0">
                      <img
                        src={activeReel.thumbnail}
                        alt={activeReel.productName}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div>
                      <span
                        className="text-[10px] uppercase font-bold tracking-wider block"
                        style={{ color: "var(--color-primary)" }}
                      >
                        Featured In This Video
                      </span>
                      <h4 className="text-sm font-bold text-white line-clamp-1">
                        {activeReel.productName}
                      </h4>
                      <span
                        className="text-xs font-extrabold"
                        style={{ color: "var(--color-primary)" }}
                      >
                        {activeReel.productPrice}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setActiveReel(null);
                      navigate(activeReel.productUrl || "/products");
                    }}
                    className="px-3.5 py-2 text-xs font-bold text-slate-950 rounded-lg transition-colors whitespace-nowrap cursor-pointer hover:brightness-105"
                    style={{ backgroundColor: "var(--color-primary)" }}
                  >
                    Shop Now
                  </button>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span className="flex items-center gap-1">
                    <ShieldCheck
                      className="h-3.5 w-3.5"
                      style={{ color: "var(--color-primary)" }}
                    />
                    Doctor Certified • 30-Day Money Back
                  </span>
                  <a
                    href={activeReel.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-pink-400 hover:underline"
                  >
                    <Instagram className="h-3 w-3" />
                    <span>Instagram</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

export default HomePage;
