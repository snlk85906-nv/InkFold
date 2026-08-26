import React, { useRef, useState } from "react";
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
import { CountdownTimer } from "@/components/product/CountdownTimer";
import { LiveViewers } from "@/components/product/LiveViewers";
import {
  useFeaturedProducts,
  useNewArrivals,
  useProductById,
} from "@/hooks/useProducts";
import { useCategories } from "@/hooks/useCategories";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useCart } from "@/context/CartContext";
import { formatPrice, cn } from "@/lib/utils";
import type { ProductListItem } from "@/types/product";
import type { CategoryWithProductCount } from "@/hooks/useCategories";

// ============================================================================
// CURATED FALLBACK DATA (Gracefully displayed when database is initializing)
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
    question: "Are Cervical Pro products doctor-recommended and clinically validated?",
    answer:
      "Yes. Every Cervical Pro device is designed in consultation with orthopedic specialists, physical therapists, and chiropractors. Our designs leverage physiological traction angles and high-density medical grade memory foams to safely decompress vertebrae without harsh mechanical forces.",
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
    question: "Can I use Cervical Pro devices if I have pre-existing spinal conditions?",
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
      "I frequently prescribe cervical traction to patients with chronic desk fatigue. Cervical Pro gives them exact clinical-grade curvature support without needing expensive clinic visits.",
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
    thumbnail: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=400&q=80",
    creator: "@dr.sneha_ortho",
  },
  {
    id: "reel-2",
    title: "Unboxing Cervical Pro Traction Pillow",
    views: "295K",
    likes: "21.8K",
    thumbnail: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=400&q=80",
    creator: "@wellnesswitharjun",
  },
  {
    id: "reel-3",
    title: "How to fix forward head posture in 14 days",
    views: "410K",
    likes: "34.1K",
    thumbnail: "https://images.unsplash.com/photo-1518611012118-696072aa579a?w=400&q=80",
    creator: "@fitspine_india",
  },
  {
    id: "reel-4",
    title: "Deep tissue massage gun vs stiff shoulders",
    views: "152K",
    likes: "9.7K",
    thumbnail: "https://images.unsplash.com/photo-1519823551278-64ac92734fb1?w=400&q=80",
    creator: "@ortho_tips_daily",
  },
];

// ============================================================================
// MAIN HOMEPAGE COMPONENT
// ============================================================================

export function HomePage() {
  const navigate = useNavigate();
  const { addItem, openCart } = useCart();

  // 1. Data Fetching via TanStack Query Hooks
  const { data: featuredData, isLoading: isFeaturedLoading } = useFeaturedProducts(8);
  const { data: newArrivalsData, isLoading: isNewArrivalsLoading } = useNewArrivals(8);
  const { data: categoriesData, isLoading: isCategoriesLoading } = useCategories();
  const { data: homepageConfig } = useStoreSettings<{ spotlight_product_id?: string | null }>("homepage_config");
  const spotlightId = homepageConfig?.spotlight_product_id;
  const { data: spotlightProduct } = useProductById(spotlightId || undefined);

  // Resolved datasets with graceful fallbacks
  const featuredProducts =
    featuredData && featuredData.length > 0 ? featuredData : FALLBACK_FEATURED_PRODUCTS;
  const newArrivals =
    newArrivalsData && newArrivalsData.length > 0 ? newArrivalsData : FALLBACK_NEW_ARRIVALS;
  const categories =
    categoriesData && categoriesData.length > 0 ? categoriesData : FALLBACK_CATEGORIES;

  // Scroll Row Handlers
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

  // Spotlight Product Local State (1 Pack / 2 Pack / 3 Pack selection)
  const [selectedBundleQuantity, setSelectedBundleQuantity] = useState<number>(1);
  const [spotlightAdded, setSpotlightAdded] = useState<boolean>(false);

  // Active Spotlight Product: Admin selected -> First featured product from DB -> Static Fallback
  const activeSpotlight = spotlightProduct || (featuredProducts && featuredProducts.length > 0 ? {
    id: featuredProducts[0].id,
    name: featuredProducts[0].name,
    slug: featuredProducts[0].slug,
    base_price: featuredProducts[0].base_price,
    compare_at_price: featuredProducts[0].compare_at_price || Math.round(featuredProducts[0].base_price * 1.8),
    primary_image: featuredProducts[0].primary_image,
    gallery_images: [
      featuredProducts[0].primary_image,
      featuredProducts[0].secondary_image || featuredProducts[0].primary_image,
    ].filter(Boolean),
    description: featuredProducts[0].short_description || "Doctor-certified three-way cervical spine decompression for instant relief.",
    avg_rating: featuredProducts[0].avg_rating,
    review_count: featuredProducts[0].review_count,
  } : {
    id: "flagship-cervicalpro",
    name: "CervicalPro™ Smart Cervical Neck Reliever",
    slug: "cervicalpro-traction-device",
    base_price: 1499,
    compare_at_price: 3999,
    primary_image: "https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow1.jpg?v=1770526158",
    gallery_images: [
      "https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow1.jpg?v=1770526158",
      "https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow2.jpg?v=1770526159",
    ],
    description: "Clinically engineered cervical traction tool that naturally restores spine alignment, releases pinched nerves, and melts away tension in 10 minutes a day.",
    avg_rating: 4.9,
    review_count: 1420,
  });

  const [activeSpotlightImage, setActiveSpotlightImage] = useState<string>(
    activeSpotlight.gallery_images[0] || activeSpotlight.primary_image || ""
  );

  // Sync spotlight image when active product changes
  React.useEffect(() => {
    if (activeSpotlight) {
      setActiveSpotlightImage(
        activeSpotlight.gallery_images?.[0] || activeSpotlight.primary_image || ""
      );
    }
  }, [activeSpotlight?.id, activeSpotlight?.primary_image]);


  const handleSpotlightAddToCart = () => {
    let unitPrice = activeSpotlight.base_price;
    // Bundle discount calculations
    if (selectedBundleQuantity === 2) unitPrice = Math.round(unitPrice * 0.9); // 10% extra
    if (selectedBundleQuantity === 3) unitPrice = Math.round(unitPrice * 0.8); // 20% extra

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

    setSpotlightAdded(true);
    openCart();
    setTimeout(() => setSpotlightAdded(false), 2000);
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50/50">
      {/* SEO Head Integration */}
      <SEOHead
        title="Complete Spine & Wellness Solutions"
        description="Doctor-recommended orthopedic products for pain-free living. Explore cervical traction pillows, posture correctors, memory foam lumbar supports, and massage recovery tools."
        keywords={[
          "cervical traction device",
          "neck pain relief india",
          "posture corrector",
          "orthopedic pillow",
          "lumbar support cushion",
          "spine alignment stretcher",
        ]}
      />

      {/* ========================================================================= */}
      {/* 1. HERO SECTION (Full-Width with Gradient & High Conversion Elements) */}
      {/* ========================================================================= */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 text-white pt-10 pb-16 sm:pt-16 sm:pb-24 lg:pt-20 lg:pb-28">
        {/* Subtle Ambient Background Gradients & Noise Mesh */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-32 -left-32 h-96 w-96 rounded-full bg-emerald-500/15 blur-3xl" />
          <div className="absolute top-1/3 -right-32 h-[450px] w-[450px] rounded-full bg-teal-500/10 blur-3xl" />
          <div className="absolute -bottom-24 left-1/4 h-80 w-80 rounded-full bg-emerald-600/15 blur-3xl" />
          <div
            className="absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage: `radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 1px)`,
              backgroundSize: "28px 28px",
            }}
          />
        </div>

        <Container className="relative z-10">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Column: Headline, Copy, CTAs, and Trust Stats */}
            <div className="text-center lg:col-span-7 lg:text-left">
              {/* Doctor Recommended Pill */}
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 backdrop-blur-md mb-6">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <span className="text-xs sm:text-sm font-semibold text-emerald-300">
                  Doctor-Recommended Orthopedic Care
                </span>
              </div>

              {/* Main Headline */}
              <h1 className="font-heading text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.12]">
                Complete Spine & <br className="hidden sm:inline" />
                <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-200 bg-clip-text text-transparent">
                  Wellness Solutions
                </span>
              </h1>

              {/* Subheadline */}
              <p className="mt-4 sm:mt-6 text-base sm:text-lg md:text-xl text-slate-300 max-w-2xl mx-auto lg:mx-0 leading-relaxed font-normal">
                Doctor-recommended orthopedic products for pain-free living. Relieve neck stiffness, restore healthy posture, and decompress your spine in just 10 minutes a day.
              </p>

              {/* Two CTA Buttons */}
              <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
                <Link
                  to="/products"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-7 py-4 text-base font-bold text-slate-950 shadow-lg shadow-emerald-500/25 transition-all duration-300 hover:bg-emerald-400 hover:scale-[1.02] hover:shadow-emerald-500/40 active:scale-[0.98]"
                >
                  <ShoppingBag className="h-5 w-5" />
                  <span>Shop Best Sellers</span>
                </Link>

                <a
                  href="#categories"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-7 py-4 text-base font-semibold text-white backdrop-blur-md transition-all duration-300 hover:bg-slate-700 hover:border-slate-600 hover:scale-[1.02] active:scale-[0.98]"
                >
                  <span>Explore Categories</span>
                  <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-1" />
                </a>
              </div>

              {/* Trust Stats Bar */}
              <div className="mt-10 sm:mt-12 pt-8 border-t border-slate-800/80 grid grid-cols-3 gap-2 sm:gap-4 max-w-lg mx-auto lg:mx-0">
                <div className="text-center lg:text-left">
                  <div className="font-heading text-xl sm:text-2xl font-bold text-white">5,000+</div>
                  <div className="text-xs sm:text-sm text-slate-400 font-medium">Happy Customers</div>
                </div>
                <div className="text-center lg:text-left border-x border-slate-800 px-2 sm:px-4">
                  <div className="font-heading text-xl sm:text-2xl font-bold text-emerald-400 flex items-center justify-center lg:justify-start gap-1">
                    <span>4.9/5</span>
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  </div>
                  <div className="text-xs sm:text-sm text-slate-400 font-medium">Average Rating</div>
                </div>
                <div className="text-center lg:text-left">
                  <div className="font-heading text-xl sm:text-2xl font-bold text-white">7-Day</div>
                  <div className="text-xs sm:text-sm text-slate-400 font-medium">Risk-Free Trial</div>
                </div>
              </div>
            </div>

            {/* Right Column: Hero Product Showcase Image & Floating Cards */}
            <div className="lg:col-span-5 relative mt-4 lg:mt-0 flex justify-center">
              <div className="relative w-full max-w-[420px] lg:max-w-none">
                {/* Glowing Aura Effect */}
                <div className="absolute inset-0 bg-gradient-to-tr from-emerald-500/30 to-teal-500/20 rounded-3xl blur-2xl transform scale-95" />

                {/* Hero Showcase Card */}
                <div className="relative rounded-3xl border border-white/15 bg-gradient-to-b from-slate-900/90 to-slate-950/90 p-4 sm:p-5 shadow-2xl backdrop-blur-xl">
                  <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-slate-800">
                    <ImageWithFallback
                      src="https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow1.jpg?v=1770526158"
                      alt="CervicalPro Flagship Traction Device"
                      className="h-full w-full object-cover"
                      loading="eager"
                    />
                    {/* Badge */}
                    <div className="absolute top-3 left-3">
                      <span className="rounded-full bg-emerald-500 px-3 py-1 text-xs font-bold uppercase tracking-wider text-slate-950 shadow-md">
                        Flagship SKU
                      </span>
                    </div>
                  </div>

                  {/* Showcase Meta Info */}
                  <div className="mt-4 flex items-center justify-between text-left">
                    <div>
                      <h4 className="font-heading text-base sm:text-lg font-bold text-white">
                        CervicalPro™ Traction Device
                      </h4>
                      <p className="text-xs text-slate-400">Triple-Angle Spinal Decompression</p>
                    </div>
                    <div className="text-right">
                      <div className="font-heading text-lg sm:text-xl font-bold text-emerald-400">₹1,499</div>
                      <div className="text-xs text-slate-400 line-through">₹3,999</div>
                    </div>
                  </div>
                </div>

                {/* Floating Micro-Badge Top Right */}
                <div className="absolute -top-4 -right-2 sm:-right-4 rounded-xl border border-white/20 bg-slate-900/90 p-3 shadow-xl backdrop-blur-md flex items-center gap-2.5 animate-bounce-subtle hidden sm:flex">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-400">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white">10 Mins / Day</div>
                    <div className="text-[10px] text-slate-400">Rapid Pain Relief</div>
                  </div>
                </div>

                {/* Floating Micro-Badge Bottom Left */}
                <div className="absolute -bottom-4 -left-2 sm:-left-4 rounded-xl border border-white/20 bg-slate-900/90 p-3 shadow-xl backdrop-blur-md flex items-center gap-2.5 hidden sm:flex">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/20 text-amber-400">
                    <Award className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white">Physician Certified</div>
                    <div className="text-[10px] text-slate-400">100% Medical Grade</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* ========================================================================= */}
      {/* 2. TRUST BAR (4-Pillar Grid from CRO System) */}
      {/* ========================================================================= */}
      <section className="py-6 sm:py-8 -mt-6 sm:-mt-8 relative z-20">
        <Container>
          <TrustBar className="shadow-lg bg-white" />
        </Container>
      </section>

      {/* ========================================================================= */}
      {/* 3. FEATURED PRODUCTS SECTION (Best Sellers Horizontal Scroll Row) */}
      {/* ========================================================================= */}
      <section className="py-12 sm:py-16 lg:py-20">
        <Container>
          <div className="flex items-center justify-between mb-8">
            <SectionHeader
              label="Best Sellers"
              title="Doctor-Approved Top Picks"
              subtitle="Physician-validated cervical traction, lumbar alignment, and muscle therapy products."
              align="left"
              className="mb-0"
              viewAllLink={{
                href: "/products",
                text: "View All Products",
              }}
            />

            {/* Scroll Buttons */}
            <div className="hidden sm:flex items-center gap-2 shrink-0">
              <button
                onClick={() => scrollRow(featuredRowRef, "left")}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-2xs transition-all hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-700"
                aria-label="Scroll best sellers left"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                onClick={() => scrollRow(featuredRowRef, "right")}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-2xs transition-all hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-700"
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

      {/* ========================================================================= */}
      {/* 4. SHOP BY CATEGORY SECTION (2×3 Category Card Grid) */}
      {/* ========================================================================= */}
      <section id="categories" className="py-12 sm:py-16 lg:py-20 bg-slate-100/70 border-y border-slate-200/60">
        <Container>
          <SectionHeader
            label="Shop By Category"
            title="Targeted Orthopedic Solutions"
            subtitle="Explore clinically calibrated products engineered for every joint, muscle, and posture need."
            align="center"
          />

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-6">
            {isCategoriesLoading
              ? Array.from({ length: 6 }).map((_, i) => (
                  <CategoryCardSkeleton key={i} />
                ))
              : categories.slice(0, 6).map((cat) => (
                  <CategoryCard key={cat.id} category={cat} />
                ))}
          </div>

          <div className="mt-10 text-center">
            <Link
              to="/products"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-slate-800 shadow-2xs transition-all hover:bg-slate-50 hover:border-slate-400 active:scale-98"
            >
              <span>Explore All Categories & Collections</span>
              <ArrowRight className="h-4 w-4 text-slate-500" />
            </Link>
          </div>
        </Container>
      </section>

      {/* ========================================================================= */}
      {/* 5. SPOTLIGHT PRODUCT SECTION (Flagship Showcase Buy Box) */}
      {/* ========================================================================= */}
      <section className="py-12 sm:py-16 lg:py-20 bg-white">
        <Container>
          <div className="rounded-3xl border border-emerald-100 bg-gradient-to-br from-emerald-50/40 via-white to-slate-50 p-6 sm:p-8 lg:p-12 shadow-sm">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              {/* Column Left: Gallery Showcase with Thumbnails */}
              <div className="lg:col-span-6 space-y-4">
                {/* Main Large Image */}
                <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-white border border-slate-200/80 shadow-xs group">
                  <ImageWithFallback
                    src={activeSpotlightImage}
                    alt={activeSpotlight.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute top-3 left-3 flex flex-col gap-1.5">
                    <span className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white shadow-xs">
                      Flagship Solution
                    </span>
                    <span className="rounded-full bg-red-600 px-2.5 py-0.5 text-[11px] font-extrabold text-white shadow-xs">
                      -62% OFF TODAY
                    </span>
                  </div>
                </div>

                {/* Thumbnails */}
                <div className="grid grid-cols-4 gap-2 sm:gap-3">
                  {activeSpotlight.gallery_images.slice(0, 4).map((imgUrl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveSpotlightImage(imgUrl)}
                      className={cn(
                        "relative aspect-square overflow-hidden rounded-xl border-2 transition-all",
                        activeSpotlightImage === imgUrl
                          ? "border-emerald-500 shadow-sm ring-2 ring-emerald-500/20"
                          : "border-slate-200 opacity-70 hover:opacity-100"
                      )}
                    >
                      <img src={imgUrl} alt={`View ${idx + 1}`} className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Column Right: High-Converting Buy Box */}
              <div className="lg:col-span-6 space-y-5">
                {/* Live Viewers & Rating */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-200/70">
                  <LiveViewers />
                  <StarRatingDisplay
                    rating={activeSpotlight.avg_rating}
                    reviewCount={activeSpotlight.review_count}
                    size="sm"
                  />
                </div>

                {/* Title & Description */}
                <div>
                  <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
                    {activeSpotlight.name}
                  </h2>
                  <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed font-normal">
                    {(activeSpotlight as any).short_description ||
                      activeSpotlight.description?.replace(/<[^>]*>?/gm, "")}
                  </p>
                </div>

                {/* Countdown Urgency Timer */}
                <CountdownTimer />

                {/* Pricing Display */}
                <div className="rounded-2xl border border-slate-200/80 bg-white p-4">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                        Special Promotional Price
                      </span>
                      <PriceDisplay
                        price={
                          selectedBundleQuantity === 1
                            ? activeSpotlight.base_price
                            : selectedBundleQuantity === 2
                            ? Math.round(activeSpotlight.base_price * 0.9 * 2)
                            : Math.round(activeSpotlight.base_price * 0.8 * 3)
                        }
                        compareAtPrice={
                          activeSpotlight.compare_at_price
                            ? activeSpotlight.compare_at_price * selectedBundleQuantity
                            : null
                        }
                        size="lg"
                      />
                    </div>
                    <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-bold text-emerald-700">
                      In Stock (Ready to Ship)
                    </span>
                  </div>

                  {/* Bundle Selector Chips */}
                  <div className="mt-4 pt-4 border-t border-slate-100">
                    <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block mb-2">
                      Choose Your Bundle Savings:
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {/* 1 Pack */}
                      <button
                        type="button"
                        onClick={() => setSelectedBundleQuantity(1)}
                        className={cn(
                          "flex flex-col items-center justify-center p-2.5 rounded-xl border text-center transition-all cursor-pointer",
                          selectedBundleQuantity === 1
                            ? "border-emerald-600 bg-emerald-50/80 font-bold text-emerald-950 ring-2 ring-emerald-500/20"
                            : "border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700"
                        )}
                      >
                        <span className="text-xs font-bold">1 Unit</span>
                        <span className="text-[11px] text-slate-500">{formatPrice(1499)}</span>
                      </button>

                      {/* 2 Pack */}
                      <button
                        type="button"
                        onClick={() => setSelectedBundleQuantity(2)}
                        className={cn(
                          "relative flex flex-col items-center justify-center p-2.5 rounded-xl border text-center transition-all cursor-pointer",
                          selectedBundleQuantity === 2
                            ? "border-emerald-600 bg-emerald-50/80 font-bold text-emerald-950 ring-2 ring-emerald-500/20"
                            : "border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700"
                        )}
                      >
                        <span className="absolute -top-2 rounded-full bg-emerald-600 px-1.5 py-0.2 text-[9px] font-extrabold text-white">
                          SAVE 10%
                        </span>
                        <span className="text-xs font-bold">2 Units</span>
                        <span className="text-[11px] text-slate-500">{formatPrice(2698)}</span>
                      </button>

                      {/* 3 Pack */}
                      <button
                        type="button"
                        onClick={() => setSelectedBundleQuantity(3)}
                        className={cn(
                          "relative flex flex-col items-center justify-center p-2.5 rounded-xl border text-center transition-all cursor-pointer",
                          selectedBundleQuantity === 3
                            ? "border-emerald-600 bg-emerald-50/80 font-bold text-emerald-950 ring-2 ring-emerald-500/20"
                            : "border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700"
                        )}
                      >
                        <span className="absolute -top-2 rounded-full bg-amber-600 px-1.5 py-0.2 text-[9px] font-extrabold text-white">
                          BEST VALUE (20% OFF)
                        </span>
                        <span className="text-xs font-bold">3 Units</span>
                        <span className="text-[11px] text-slate-500">{formatPrice(3597)}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Primary Add to Cart Action */}
                <button
                  type="button"
                  onClick={handleSpotlightAddToCart}
                  className={cn(
                    "flex w-full items-center justify-center gap-2 rounded-xl py-4 text-base font-bold text-white shadow-lg transition-all duration-300 active:scale-[0.98]",
                    spotlightAdded
                      ? "bg-emerald-700"
                      : "bg-slate-950 hover:bg-emerald-600 hover:shadow-emerald-600/30"
                  )}
                >
                  {spotlightAdded ? (
                    <>
                      <Check className="h-5 w-5 text-white animate-scale-in" />
                      <span>Added to Cart!</span>
                    </>
                  ) : (
                    <>
                      <Zap className="h-5 w-5 text-amber-400 fill-amber-400" />
                      <span>
                        Claim Spotlight Deal ({selectedBundleQuantity} {selectedBundleQuantity === 1 ? "Unit" : "Units"})
                      </span>
                    </>
                  )}
                </button>

                {/* Guarantees List */}
                <div className="grid grid-cols-3 gap-2 pt-2 text-center text-xs text-slate-600">
                  <div className="flex flex-col items-center gap-1">
                    <Truck className="h-4 w-4 text-emerald-600" />
                    <span>Free Shipping</span>
                  </div>
                  <div className="flex flex-col items-center gap-1">
                    <RotateCcw className="h-4 w-4 text-emerald-600" />
                    <span>30-Day Returns</span>
                  </div>
                  <div className="flex flex-col items-center gap-1">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    <span>COD Available</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* ========================================================================= */}
      {/* 6. NEW ARRIVALS SECTION (Horizontal Scroll Row) */}
      {/* ========================================================================= */}
      <section className="py-12 sm:py-16 lg:py-20 bg-slate-50/70 border-t border-slate-200/60">
        <Container>
          <div className="flex items-center justify-between mb-8">
            <SectionHeader
              label="Latest Releases"
              title="New Arrivals"
              subtitle="Discover our newest innovations in micro-current therapy, decompression collars, and posture alignment."
              align="left"
              className="mb-0"
              viewAllLink={{
                href: "/products?sort=newest",
                text: "View All New Arrivals",
              }}
            />

            {/* Scroll Buttons */}
            <div className="hidden sm:flex items-center gap-2 shrink-0">
              <button
                onClick={() => scrollRow(newArrivalsRowRef, "left")}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-2xs transition-all hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-700"
                aria-label="Scroll new arrivals left"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                onClick={() => scrollRow(newArrivalsRowRef, "right")}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-2xs transition-all hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-700"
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

      {/* ========================================================================= */}
      {/* 7. INSTAGRAM REELS SECTION (Social Proof & Video Demonstrations) */}
      {/* ========================================================================= */}
      <section className="py-12 sm:py-16 lg:py-20 bg-white">
        <Container>
          <SectionHeader
            label="@CervicalPro On Instagram"
            title="Real Relief. Real People."
            subtitle="Watch how physical therapists, fitness trainers, and desk workers relieve pain with Cervical Pro."
            align="center"
          />

          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {INSTAGRAM_REELS.map((reel) => (
              <div
                key={reel.id}
                className="group relative aspect-[9/16] overflow-hidden rounded-2xl bg-slate-900 shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl cursor-pointer"
              >
                {/* Background Image */}
                <ImageWithFallback
                  src={reel.thumbnail}
                  alt={reel.title}
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-90"
                />

                {/* Dark Vignette Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />

                {/* Center Play Button Overlay */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/30 text-white backdrop-blur-md transition-transform duration-300 group-hover:scale-115 group-hover:bg-emerald-500">
                    <Play className="h-5 w-5 fill-current ml-0.5" />
                  </div>
                </div>

                {/* Top Instagram Handle */}
                <div className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full bg-black/40 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-md">
                  <Instagram className="h-3.5 w-3.5 text-pink-400" />
                  <span>{reel.creator}</span>
                </div>

                {/* Bottom Reel Caption & Stats */}
                <div className="absolute bottom-3 left-3 right-3 text-white">
                  <h4 className="font-heading text-xs sm:text-sm font-bold line-clamp-2 leading-snug">
                    {reel.title}
                  </h4>
                  <div className="mt-1.5 flex items-center gap-3 text-[11px] text-slate-300">
                    <span>{reel.views} Views</span>
                    <span>•</span>
                    <span>{reel.likes} Likes</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 text-center">
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm font-bold text-slate-700 hover:text-emerald-600 transition-colors"
            >
              <Instagram className="h-4 w-4 text-pink-500" />
              <span>Follow @CervicalPro on Instagram for daily spine health tips →</span>
            </a>
          </div>
        </Container>
      </section>

      {/* ========================================================================= */}
      {/* 8. CUSTOMER REVIEWS SECTION (Aggregate Review Display) */}
      {/* ========================================================================= */}
      <section className="py-12 sm:py-16 lg:py-20 bg-slate-900 text-white">
        <Container>
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-bold text-emerald-400 uppercase tracking-wider mb-3">
              Verified Testimonials
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight">
              Trusted by 5,000+ Pain-Free Customers
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-400">
              Read authentic feedback from everyday desk workers, fitness athletes, and orthopedic doctors.
            </p>
          </div>

          {/* Aggregate Stats Box */}
          <div className="mb-10 max-w-4xl mx-auto rounded-2xl border border-slate-800 bg-slate-950/60 p-6 sm:p-8 backdrop-blur-md">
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
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: "94%" }} />
                  </div>
                  <span className="w-10 text-right text-slate-300 font-semibold">94%</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="w-12 text-slate-400">4 Star</span>
                  <div className="flex-1 h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div className="h-full bg-emerald-500/80 rounded-full" style={{ width: "5%" }} />
                  </div>
                  <span className="w-10 text-right text-slate-300 font-semibold">5%</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="w-12 text-slate-400">3 Star</span>
                  <div className="flex-1 h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div className="h-full bg-amber-500 rounded-full" style={{ width: "1%" }} />
                  </div>
                  <span className="w-10 text-right text-slate-300 font-semibold">1%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Testimonial Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {CUSTOMER_REVIEWS.map((rev) => (
              <div
                key={rev.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-950 p-5 sm:p-6 shadow-sm transition-all hover:border-slate-700"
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
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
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
                    <img
                      src={rev.avatar}
                      alt={rev.name}
                      className="h-10 w-10 rounded-full object-cover border border-slate-700"
                    />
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

      {/* ========================================================================= */}
      {/* 9. FAQ SECTION (General Store Accordion & Direct Contact CTA) */}
      {/* ========================================================================= */}
      <section className="py-12 sm:py-16 lg:py-20 bg-slate-50">
        <Container size="narrow">
          <SectionHeader
            label="Got Questions?"
            title="Frequently Asked Questions"
            subtitle="Everything you need to know about clinical spine care, usage instructions, shipping, and guarantees."
            align="center"
          />

          {/* Accordion Component */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
            <Accordion type="single" defaultValue="faq-1">
              {STORE_FAQS.map((faq) => (
                <AccordionItem key={faq.id} value={faq.id}>
                  <AccordionTrigger className="text-left font-heading font-bold text-slate-900 hover:text-emerald-600">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-slate-600 text-sm leading-relaxed pt-1 pb-4 font-normal">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>

          {/* "Still Have Questions?" CTA Box */}
          <div className="mt-10 rounded-2xl border border-emerald-200/80 bg-gradient-to-r from-emerald-50 via-teal-50/50 to-emerald-50 p-6 text-center">
            <h3 className="font-heading text-lg font-bold text-slate-900">
              Still Have Questions or Need Medical Advice?
            </h3>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
              Our orthopedic support staff and clinical consultants are available 24/7 via WhatsApp and email to assist you with customized recommendations.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition-all hover:bg-slate-800"
              >
                <Mail className="h-4 w-4 text-slate-400" />
                <span>Contact Support Page</span>
              </Link>
              <a
                href="https://wa.me/919876543210?text=Hi%2C%20I%20have%20a%20question%20about%20CervicalPro%20products."
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition-all hover:bg-emerald-500"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Chat on WhatsApp</span>
              </a>
            </div>
          </div>
        </Container>
      </section>
    </div>
  );
}

export default HomePage;
