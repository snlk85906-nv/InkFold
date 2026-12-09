import React, { useRef, useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import {
  Sparkles,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Star,
  CheckCircle2,
  Mail,
  Heart,
  Check,
  ShoppingBag,
  Zap,
  Play,
  Instagram,
  Activity,
  Truck,
  RotateCcw,
  Eye,
  X,
  Volume2,
  VolumeX,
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
import { useCart } from "@/context/CartContext";
import { formatPrice, cn } from "@/lib/utils";
import { getInstagramEmbedUrl, isDirectVideoUrl } from "@/utils/instagramReel";
import type { ProductListItem } from "@/types/product";
import type { CategoryWithProductCount } from "@/hooks/useCategories";
import { CATEGORY_ACCENT_MAP } from "@/components/layout/MegaMenu";

// ============================================================================
// CURATED STATIONERY FALLBACK DATA (PRD §10.2 & §10.3)
// ============================================================================

const FALLBACK_FEATURED_PRODUCTS: ProductListItem[] = [];

const FALLBACK_NEW_ARRIVALS: ProductListItem[] = [];

const FALLBACK_CATEGORIES: CategoryWithProductCount[] = [
  {
    id: "cat-1",
    name: "Pens & Writing",
    slug: "pens-writing",
    description: "Gel pens, fountain pens, markers & archival ink refills",
    image_url: "/images/categories/pens-writing.jpg",
    parent_id: null,
    sort_order: 1,
    is_active: true,
    meta_title: "Pens & Writing",
    meta_description: "Discover smooth pens, rollerballs, and fine ink supplies.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 24,
  },
  {
    id: "cat-2",
    name: "Notebooks & Journals",
    slug: "notebooks-journals",
    description: "160 GSM dotted bullet journals, planners & hardcover diaries",
    image_url: "/images/categories/notebooks-journals.jpg",
    parent_id: null,
    sort_order: 2,
    is_active: true,
    meta_title: "Notebooks & Journals",
    meta_description: "Zero bleed-through journals for writing and planning.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 32,
  },
  {
    id: "cat-3",
    name: "Art & Craft",
    slug: "art-craft",
    description: "Watercolor sketchbooks, brush pens & creative craft paper",
    image_url: "/images/categories/art-craft.jpg",
    parent_id: null,
    sort_order: 3,
    is_active: true,
    meta_title: "Art & Craft Supplies",
    meta_description: "Quality supplies for artists, designers, and hobbyists.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 18,
  },
  {
    id: "cat-4",
    name: "Paper & Pads",
    slug: "paper-pads",
    description: "Sticky notes, desk notepads, index cards & memo pads",
    image_url: "/images/categories/paper-pads.jpg",
    parent_id: null,
    sort_order: 4,
    is_active: true,
    meta_title: "Paper & Pads",
    meta_description: "Everyday adhesive notes and desktop memo essentials.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 15,
  },
  {
    id: "cat-5",
    name: "Office Essentials",
    slug: "office-essentials",
    description: "Staplers, desk folders, binders, paper clips & correction tape",
    image_url: "/images/categories/office-essentials.jpg",
    parent_id: null,
    sort_order: 5,
    is_active: true,
    meta_title: "Office Essentials",
    meta_description: "Keep your workspace equipped and organized.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 16,
  },
  {
    id: "cat-6",
    name: "School Supplies",
    slug: "school-supplies",
    description: "Geometry boxes, aesthetic pencil cases, rulers & colored pencils",
    image_url: "/images/categories/school-supplies.jpg",
    parent_id: null,
    sort_order: 6,
    is_active: true,
    meta_title: "School Supplies",
    meta_description: "Durable and inspiring school stationery for students.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 20,
  },
  {
    id: "cat-7",
    name: "Desk Organization",
    slug: "desk-organization",
    description: "Wooden pen stands, document trays, desk mats & cable tidies",
    image_url: "/images/categories/desk-organization.jpg",
    parent_id: null,
    sort_order: 7,
    is_active: true,
    meta_title: "Desk Organization",
    meta_description: "Declutter your workspace with tidy desktop accessories.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 14,
  },
  {
    id: "cat-8",
    name: "Gift Sets",
    slug: "gift-sets",
    description: "Curated study kits, calligraphy sets & executive pen hampers",
    image_url: "/images/categories/gift-sets.jpg",
    parent_id: null,
    sort_order: 8,
    is_active: true,
    meta_title: "Stationery Gift Sets",
    meta_description: "Thoughtfully assembled hampers for stationery lovers.",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    product_count: 12,
  },
];

// Verbatim PRD §10.2 Testimonials
const CUSTOMER_REVIEWS = [
  {
    id: "rev-1",
    name: "Priya S.",
    role: "Verified buyer",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&q=80",
    rating: 5,
    title: "Zero bleed-through with fountain pens",
    comment:
      "The dotted journals are genuinely 160 GSM — my fountain pens don't bleed at all. Ordered twice already.",
    date: "2 days ago",
    verified: true,
    product: "A5 Dotted Journal — 160 GSM",
    helpful: 84,
  },
  {
    id: "rev-2",
    name: "Rahul M.",
    role: "Verified buyer",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&q=80",
    rating: 5,
    title: "Packed beautifully and on time",
    comment:
      "Bought the study kit for my daughter's school year. Everything arrived packed beautifully and on time.",
    date: "5 days ago",
    verified: true,
    product: "Study Kit Bundle",
    helpful: 67,
  },
  {
    id: "rev-3",
    name: "Ananya K.",
    role: "Verified buyer",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&q=80",
    rating: 5,
    title: "Best gel pens online in India",
    comment:
      "Best gel pens I've found online in India. Smooth ink, honest prices, quick delivery.",
    date: "1 week ago",
    verified: true,
    product: "Quick-Dry Pastel Gel Pens (Pack of 12)",
    helpful: 112,
  },
];

// Verbatim PRD §10.2 FAQs
const STORE_FAQS = [
  {
    id: "faq-1",
    question: "How long does shipping take and what are the delivery charges?",
    answer:
      "We provide Free Express Shipping across India on all orders over ₹499. Orders are carefully packaged and dispatched within 24 hours. Transit typically takes 2–4 business days for metro cities and 4–6 business days for the rest of India. You will receive real-time tracking links via SMS and WhatsApp.",
  },
  {
    id: "faq-2",
    question: "Is Cash on Delivery (COD) available?",
    answer:
      "Yes, Cash on Delivery (COD) is available across 25,000+ PIN codes in India. We also support all major UPI applications (Google Pay, PhonePe, Paytm), credit/debit cards, and Net Banking with 256-bit bank-grade SSL encryption.",
  },
  {
    id: "faq-3",
    question: "What is your return and replacement policy?",
    answer:
      "We offer an easy 7-day hassle-free return or replacement policy on all unused stationery products in their original packaging. If an item arrives damaged or you received the wrong shade, simply ping us on WhatsApp or initiate a return through your account.",
  },
  {
    id: "faq-4",
    question: "Do you accept bulk, school, or corporate office orders?",
    answer:
      "Yes! We love stationery at scale. We provide volume discounts, custom gift packaging, and corporate desk setup kits for offices, schools, and creative studios. Reach out via our Contact page or WhatsApp for a custom quotation.",
  },
  {
    id: "faq-5",
    question: "How can I track my order once it is shipped?",
    answer:
      "Once your package is picked up by our courier partners (Delhivery, BlueDart, DTDC), an instant tracking link is shared with you via SMS and WhatsApp. You can also track your live shipment status anytime on our Track Order page (/track).",
  },
];

// Curated Stationery Reels (#MyDeskSetup)
const INSTAGRAM_REELS = [
  {
    id: "reel-1",
    title: "160 GSM Dotted Journal Pen Test & Swatches",
    views: "184K",
    likes: "12.4K",
    thumbnail: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&h=1067&q=80",
    creator: "@journalwithaarav",
    creatorRole: "Bullet Journal Artist",
    caption: "Putting our 160 GSM dotted journal to the ultimate fountain pen & watercolor test! Zero bleeding, zero ghosting. ✍️✨",
    productName: "A5 Dotted Journal — 160 GSM",
    productPrice: "₹349",
    videoUrl: "https://instagram.com",
    productUrl: "/category/notebooks-journals",
  },
  {
    id: "reel-2",
    title: "Aesthetic Desk Setup Reset for Semester 2",
    views: "295K",
    likes: "21.8K",
    thumbnail: "https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=600&h=1067&q=80",
    creator: "@studywithme_in",
    creatorRole: "Architecture Student",
    caption: "Finally unboxing the Study Kit! 📦 Includes the pastel gel pens, desk tray, and dotted notebook. 10/10 desk setup! 🙌",
    productName: "Study Kit — Complete Bundle",
    productPrice: "₹499",
    videoUrl: "https://instagram.com",
    productUrl: "/category/gift-sets",
  },
  {
    id: "reel-3",
    title: "Best Gel Pens for Fast Exam Writing",
    views: "410K",
    likes: "34.1K",
    thumbnail: "https://images.unsplash.com/photo-1586075010923-2dd4570fb338?auto=format&fit=crop&w=600&h=1067&q=80",
    creator: "@calligraphy_corner",
    creatorRole: "Stationery Reviewer",
    caption: "Comparing 0.5mm quick-dry gel pens for smooth writing without smudging. The smudge test on left-handers is amazing! 📐",
    productName: "Quick-Dry Pastel Gel Pens (Pack of 12)",
    productPrice: "₹199",
    videoUrl: "https://instagram.com",
    productUrl: "/category/pens-writing",
  },
  {
    id: "reel-4",
    title: "Minimalist Wooden Desk Organizer Setup",
    views: "152K",
    likes: "9.7K",
    thumbnail: "https://images.unsplash.com/photo-1507842229451-7f01be44c067?auto=format&fit=crop&w=600&h=1067&q=80",
    creator: "@desk_culture",
    creatorRole: "Creative Desk Curator",
    caption: "Decluttering a messy desk in 5 minutes with our 5-compartment pen stand and document tray. Clean desk = clear mind! 🎯",
    productName: "Wooden Desk Organizer",
    productPrice: "₹299",
    videoUrl: "https://instagram.com",
    productUrl: "/category/desk-organization",
  },
];

const STATIONERY_BRANDS = [
  { name: "Midori", country: "Japan", highlight: "MD Paper", image: "/images/brands/midori.jpg" },
  { name: "Tombow", country: "Japan", highlight: "Dual Brush", image: "/images/brands/tombow.jpg" },
  { name: "Zebra", country: "Japan", highlight: "Sarasa Clip", image: "/images/brands/zebra.jpg" },
  { name: "Sakura", country: "Japan", highlight: "Pigma Micron", image: "/images/brands/sakura.jpg" },
  { name: "Rhodia", country: "France", highlight: "80g Vellum", image: "/images/brands/rhodia.jpg" },
  { name: "Kokuyo", country: "Japan", highlight: "Campus Paper", image: "/images/brands/kokuyo.jpg" },
  { name: "Uni-ball", country: "Japan", highlight: "Signo & One", image: "/images/brands/uni-ball.jpg" },
  { name: "Kaweco", country: "Germany", highlight: "Sport Fountain", image: "/images/brands/kaweco.jpg" },
  { name: "Pilot", country: "Japan", highlight: "G2 & Custom", image: "/images/brands/pilot.jpg" },
];

interface NormalizedReel {
  id: string;
  title: string;
  views: string;
  likes: string;
  thumbnail: string;
  creator: string;
  creatorRole: string;
  creatorAvatar?: string;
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

  // 2. Supabase Store Settings
  const { data: homepageConfig } = useStoreSettings<HomepageConfig>("homepage_config");
  const { data: reelsConfig } = useStoreSettings<ReelsConfig>("reels_config");
  const { data: storeInfo } = useStoreSettings<StoreInfo>("store_info");
  const { data: croConfig } = useStoreSettings<CROConfig>("cro_config");

  const storeName = storeInfo?.store_name || "Inkfold";

  // 3. Dynamic Products & Categories queries strictly from Supabase
  const { data: featuredData, isLoading: isFeaturedLoading } = useFeaturedProducts(24);
  const { data: newArrivalsData, isLoading: isNewArrivalsLoading } = useNewArrivals(12);
  const { data: categoriesData, isLoading: isCategoriesLoading } = useCategories();

  // Real database products only (no static/mock products)
  const featuredProducts = featuredData || [];
  const newArrivals = newArrivalsData || [];
  const categories = categoriesData || [];

  // 4. Spotlight Product resolution from Supabase (always fetch full detail + bundle_configs)
  const spotlightId =
    homepageConfig?.spotlight_product?.product_id ||
    (homepageConfig as any)?.spotlight_product_id ||
    featuredProducts[0]?.id;
  const { data: spotlightProduct } = useProductById(spotlightId || undefined);

  // Active Spotlight Product: Admin selected -> First featured product from DB
  const activeSpotlight = spotlightProduct || (featuredProducts.length > 0 ? {
    id: featuredProducts[0].id,
    name: featuredProducts[0].name,
    slug: featuredProducts[0].slug,
    base_price: featuredProducts[0].base_price,
    compare_at_price: featuredProducts[0].compare_at_price || Math.round(featuredProducts[0].base_price * 1.5),
    primary_image: featuredProducts[0].primary_image,
    gallery_images: [
      featuredProducts[0].primary_image,
      featuredProducts[0].secondary_image || featuredProducts[0].primary_image,
    ].filter(Boolean) as string[],
    description: featuredProducts[0].short_description || "Featured product from store catalog.",
    avg_rating: featuredProducts[0].avg_rating,
    review_count: featuredProducts[0].review_count,
  } : null);

  const [activeSpotlightIndex, setActiveSpotlightIndex] = useState<number>(0);

  // Active Category Tab for Bestsellers Section (PRD §8.1 #5)
  const [activeCategoryTab, setActiveCategoryTab] = useState<string>("all");

  const bestsellersFiltered = useMemo(() => {
    if (activeCategoryTab === "all") return featuredProducts;
    const filtered = featuredProducts.filter(
      (p) =>
        p.category_slug === activeCategoryTab ||
        p.category_id === activeCategoryTab ||
        p.category_name?.toLowerCase() === activeCategoryTab.toLowerCase()
    );
    return filtered.length > 0 ? filtered : featuredProducts;
  }, [featuredProducts, activeCategoryTab]);

  // Spotlight Product Bundles configuration & state (prefer product's bundle_configs from DB)
  const configuredBundles = useMemo(() => {
    if (spotlightProduct?.bundles && spotlightProduct.bundles.length > 0) {
      return spotlightProduct.bundles;
    }
    return homepageConfig?.spotlight_product?.bundles;
  }, [spotlightProduct?.bundles, homepageConfig?.spotlight_product?.bundles]);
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
          name: `${activeSpotlight.name} (${selectedBundleQuantity} ${selectedBundleQuantity === 1 ? "Kit" : "Kits"})`,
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
    return INSTAGRAM_REELS;
  }, [reelsConfig]);

  const reelsList: NormalizedReel[] = useMemo(() => {
    const enabledReels = rawReels
      .filter((r: any) => r.enabled !== false)
      .map((r: any, idx: number) => ({
        id: r.id || `reel-${idx}`,
        title: r.title || r.caption || "160 GSM Dotted Journal Pen Test",
        views: typeof r.views_count === "number" ? `${Math.round(r.views_count / 1000)}K` : String(r.views ?? r.views_count ?? ""),
        likes: typeof r.likes_count === "number" ? `${(r.likes_count / 1000).toFixed(1)}K` : String(r.likes ?? r.likes_count ?? ""),
        thumbnail: r.thumbnail_url || r.thumbnail || "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&h=1067&q=80",
        creator: r.creator_handle || r.creator || r.creator_name || "@netrava",
        creatorRole: r.creator_role || r.creatorRole || "Desk Curator",
        creatorAvatar: r.creator_avatar_url || r.creatorAvatar || "",
        caption: r.caption || r.title || "Experience zero bleed-through and pure writing flow with our stationery.",
        productName: r.product_name || r.productName || "",
        productPrice: r.product_price || r.productPrice || "",
        videoUrl: r.video_url || r.videoUrl || "https://instagram.com",
        productUrl: r.product_link || r.productUrl || "/products",
      }));

    const maxVisible = reelsConfig?.display?.max_visible;
    return typeof maxVisible === "number" && maxVisible > 0
      ? enabledReels.slice(0, maxVisible)
      : enabledReels;
  }, [rawReels, reelsConfig?.display?.max_visible]);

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

  const currentReelIndex = useMemo(() => {
    if (!activeReel) return -1;
    return reelsList.findIndex((r) => r.id === activeReel.id);
  }, [activeReel, reelsList]);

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
      document.body.style.overflow = "hidden";
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") setActiveReel(null);
        if (e.key === "ArrowRight") handleNextReel();
        if (e.key === "ArrowLeft") handlePrevReel();
      };
      window.addEventListener("keydown", handleKeyDown);
      return () => {
        document.body.style.overflow = prevBodyOverflow;
        window.removeEventListener("keydown", handleKeyDown);
      };
    }
  }, [activeReel, reelsList]);

  // ============================================================================
  // SECTION RENDERERS (Driven strictly by Supabase configs & order)
  // ============================================================================

  // 1. HERO SECTION (PRD §8.1 #1)
  const renderHeroSection = () => {
    const hero = homepageConfig?.hero;

    return (
      <section
        key="hero"
        className="relative overflow-hidden bg-[var(--color-paper,#FAF9F5)] border-b border-[var(--color-border,#E8E6DD)] pt-6 pb-12 sm:pt-16 sm:pb-20 lg:pt-20 lg:pb-24"
      >
        <Container className="relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8 sm:gap-10 lg:gap-12">
            {/* Left Content Column */}
            <div className="text-center lg:text-left lg:col-span-7">
              {/* Eyebrow / Sticker Pill */}
              <div className="inline-flex items-center gap-1.5 xs:gap-2 rounded-full border border-[var(--color-border,#E8E6DD)] bg-white px-2.5 xs:px-3.5 py-1 xs:py-1.5 shadow-2xs mb-4 sm:mb-6 max-w-full">
                <span className="h-1.5 w-1.5 xs:h-2 xs:w-2 rounded-full bg-[var(--color-primary,#4F46E5)] shrink-0" />
                <span className="text-[10px] xs:text-xs font-semibold text-[var(--color-text,#1B1B33)] whitespace-nowrap truncate">
                  {hero?.badge_text || "✦ Loved by 10,000+ desk lovers in India"}
                </span>
              </div>

              {/* Main Display Headline (Fraunces) */}
              <h1 className="font-heading text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-[var(--color-text,#1B1B33)] leading-[1.12]">
                {hero?.headline || (
                  <>
                    Everything your desk <br className="hidden sm:inline" />
                    <span className="ruled-heading text-[var(--color-primary,#4F46E5)]">
                      dreams of.
                    </span>
                  </>
                )}
              </h1>

              {/* Subheadline */}
              <p className="mt-4 sm:mt-6 text-base sm:text-lg text-[var(--color-text-secondary,#5C5C75)] max-w-xl mx-auto lg:mx-0 leading-relaxed font-normal">
                {hero?.subheadline ||
                  "Stock your desk with 160 GSM journals, archival ink gel pens, and desk organization essentials engineered for creative flow."}
              </p>

              {/* Dual CTAs */}
              <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5">
                <Link
                  to={hero?.primary_cta?.link || "/products?sort=best_selling"}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-[var(--radius-button,10px)] bg-[var(--color-primary,#4F46E5)] px-7 py-3.5 text-sm font-bold text-white shadow-md hover:bg-[var(--color-primary-hover,#4338CA)] transition-all duration-200 active:scale-98 motion-reduce:active:scale-100"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>{hero?.primary_cta?.text || "Shop Bestsellers"}</span>
                </Link>

                <a
                  href={hero?.secondary_cta?.link || "#categories"}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-[var(--radius-button,10px)] border border-[var(--color-text,#1B1B33)] bg-transparent px-7 py-3.5 text-sm font-bold text-[var(--color-text,#1B1B33)] hover:bg-[var(--color-paper-light,#FFFFFF)] transition-all duration-200 active:scale-98 motion-reduce:active:scale-100"
                >
                  <span>{hero?.secondary_cta?.text || "Explore Categories"}</span>
                  <ArrowRight className="h-4 w-4 text-[var(--color-text-secondary,#5C5C75)]" />
                </a>
              </div>

              {/* Trust Chips Row (PRD §8.1 #1) */}
              <div className="mt-8 pt-6 border-t border-[var(--color-border,#E8E6DD)] flex flex-wrap items-center justify-center lg:justify-start gap-4 sm:gap-6 text-xs text-[var(--color-text-secondary,#5C5C75)] font-medium">
                <div className="flex items-center gap-1.5">
                  <Truck className="h-4 w-4 text-[var(--color-primary,#4F46E5)]" />
                  <span>Free shipping ₹499+</span>
                </div>
                <span className="text-[var(--color-border,#E8E6DD)]">•</span>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[var(--color-primary,#4F46E5)]" />
                  <span>COD available</span>
                </div>
                <span className="text-[var(--color-border,#E8E6DD)]">•</span>
                <div className="flex items-center gap-1.5">
                  <RotateCcw className="h-4 w-4 text-[var(--color-primary,#4F46E5)]" />
                  <span>7-day easy returns</span>
                </div>
              </div>
            </div>

            {/* Right Collage Column on .bg-graph-paper (PRD §8.1 #1) */}
            <div className="lg:col-span-5 relative mt-4 lg:mt-0 flex justify-center">
              <div className="relative w-full max-w-[440px]">
                {/* Collage Container on Graph Paper */}
                <div className="relative rounded-[var(--radius-card,16px)] border border-[var(--color-border,#E8E6DD)] bg-white bg-graph-paper p-6 shadow-sm overflow-hidden min-h-[380px] flex items-center justify-center">
                  {/* Centerpiece Image */}
                  <div className="relative aspect-square w-full max-w-[320px] rounded-xl overflow-hidden shadow-md border border-[var(--color-border,#E8E6DD)] bg-white">
                    <ImageWithFallback
                      src={activeSpotlight?.primary_image || "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&q=80"}
                      alt={activeSpotlight?.name || "Featured Stationery"}
                      className="h-full w-full object-cover"
                      loading="eager"
                      fetchPriority="high"
                      width={320}
                      height={320}
                    />
                  </div>

                  {/* Rotated Sticky-Note 1 (Top-Left) */}
                  <div className="absolute top-4 left-4 z-20 bg-[#FEF3C7] text-[#1B1B33] -rotate-[3deg] p-3 rounded-lg shadow-sm border border-[#FDE68A] max-w-[150px] pointer-events-none motion-reduce:rotate-0">
                    <span className="font-hand text-sm font-bold block leading-tight text-amber-950">
                      160 GSM paper • zero bleed-through! ✍️
                    </span>
                  </div>

                  {/* Rotated Sticky-Note 2 (Bottom-Right) */}
                  <div className="absolute bottom-4 right-4 z-20 bg-[#FFE4E6] text-[#1B1B33] rotate-[2deg] p-3 rounded-lg shadow-sm border border-[#FECDD3] max-w-[140px] pointer-events-none motion-reduce:rotate-0">
                    <span className="font-hand text-sm font-bold block leading-tight text-rose-950">
                      Pastel gel pens set 🎨
                    </span>
                  </div>

                  {/* Sticker Badge (Top-Right) */}
                  <div className="absolute -top-1 -right-1 z-30 sticker bg-[var(--color-accent,#FDE047)] text-[var(--color-text,#1B1B33)] px-3 py-1.5 text-xs font-bold -rotate-[2deg] shadow-sm motion-reduce:rotate-0">
                    <span>4.8★ loved by 10k+</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>
    );
  };

  // 2. CATEGORY TICKER MARQUEE (PRD §8.1 #2)
  const renderCategoryTickerSection = () => {
    if (!isCategoriesLoading && categories.length === 0) {
      return null;
    }

    if (isCategoriesLoading && categories.length === 0) {
      return (
        <section
          key="category_ticker"
          aria-label="Category Marquee"
          className="border-b border-[var(--color-border,#E8E6DD)] bg-white py-3 overflow-hidden select-none"
        >
          <div className="flex gap-4 px-4 overflow-hidden">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="h-7 w-32 shrink-0 rounded-full bg-slate-100 animate-pulse"
              />
            ))}
          </div>
        </section>
      );
    }

    const repeatCount = Math.max(1, Math.ceil(8 / categories.length));
    const baseTrack = Array.from({ length: repeatCount }, () => categories).flat();
    const tickerItems = [...baseTrack, ...baseTrack];

    return (
      <section
        key="category_ticker"
        aria-label="Category Marquee"
        className="border-b border-[var(--color-border,#E8E6DD)] bg-white py-3 overflow-hidden select-none group"
      >
        <div className="flex gap-4 w-max animate-marquee group-hover:[animation-play-state:paused] motion-reduce:animate-none">
          {tickerItems.map((cat, idx) => {
            const accent = CATEGORY_ACCENT_MAP[cat.slug] || "var(--color-primary,#4F46E5)";
            const pillImage = cat.image_url || null;
            return (
              <Link
                key={`${cat.id}-${idx}`}
                to={`/category/${cat.slug}`}
                className="inline-flex items-center gap-2 rounded-full border pl-1.5 pr-3.5 py-1 text-xs font-semibold text-[var(--color-text,#1B1B33)] bg-[var(--color-paper,#FAF9F5)] hover:bg-white transition-all shadow-2xs whitespace-nowrap focus:outline-none focus-visible:outline-2 focus-visible:outline-[var(--color-focus,#4F46E5)]"
                style={{ borderColor: accent }}
              >
                {pillImage ? (
                  <img
                    src={pillImage}
                    alt={cat.name}
                    className="h-5 w-5 rounded-full object-cover shrink-0 ring-1 ring-black/10"
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  <span
                    className="h-2.5 w-2.5 ml-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: accent }}
                    aria-hidden="true"
                  />
                )}
                <span>{cat.name}</span>
                <span className="text-[10px] text-[var(--color-text-secondary,#5C5C75)] font-bold">
                  ({cat.product_count ?? 0})
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    );
  };

  // 3. TRUST BAR SECTION (PRD §8.1 #3)
  const renderTrustBarSection = () => {
    if (homepageConfig?.trust_bar?.enabled === false) return null;
    return (
      <section key="trust_bar" className="py-6 sm:py-8 bg-white border-b border-[var(--color-border,#E8E6DD)]">
        <Container>
          <TrustBar />
        </Container>
      </section>
    );
  };

  // 4. SHOP BY CATEGORY SECTION (PRD §8.1 #4)
  const renderCategoriesSection = () => {
    return (
      <section
        id="categories"
        key="categories"
        className="py-12 sm:py-16 lg:py-20 bg-[var(--color-paper,#FAF9F5)] border-b border-[var(--color-border,#E8E6DD)]"
      >
        <Container>
          <SectionHeader
            eyebrow="Explore Collections"
            title="Shop by Category"
            subtitle="Thoughtfully assembled tools for notes, sketches, and creative desks."
            align="center"
          />

          <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 xs:gap-3.5 sm:gap-5">
            {isCategoriesLoading && categories.length === 0
              ? Array.from({ length: 8 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="aspect-square rounded-xl sm:rounded-2xl border border-[var(--color-border,#E8E6DD)] bg-white overflow-hidden animate-pulse flex flex-col justify-between"
                  >
                    <div className="flex-1 bg-slate-200/70" />
                    <div className="p-3 space-y-2">
                      <div className="h-3.5 w-2/3 rounded bg-slate-200/80" />
                      <div className="h-2.5 w-1/3 rounded bg-slate-100" />
                    </div>
                  </div>
                ))
              : categories.slice(0, 8).map((cat, idx) => {
              const accent = CATEGORY_ACCENT_MAP[cat.slug] || "#4F46E5";
              const isRotatedLeft = idx % 2 === 0;
              const itemCount = cat.product_count ?? 0;

              return (
                <Link
                  key={cat.id}
                  to={`/category/${cat.slug}`}
                  className={cn(
                    "group relative aspect-square flex flex-col justify-between rounded-xl sm:rounded-2xl border border-[var(--color-border,#E8E6DD)] bg-white overflow-hidden shadow-xs hover:shadow-md transition-all duration-200 focus:outline-none focus-visible:outline-2 focus-visible:outline-[var(--color-focus,#4F46E5)]",
                    isRotatedLeft ? "-rotate-[1deg]" : "rotate-[1deg]",
                    "hover:rotate-0 motion-reduce:rotate-0"
                  )}
                  style={{ borderTopColor: accent, borderTopWidth: "3.5px" }}
                >
                  <div className="flex-1 w-full overflow-hidden bg-slate-100 relative min-h-0">
                    <ImageWithFallback
                      src={cat.image_url || "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&q=80"}
                      alt={cat.name}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-2 xs:p-2.5 sm:p-3.5 bg-white flex items-center justify-between shrink-0">
                    <div className="min-w-0 pr-1">
                      <h3 className="font-heading text-xs xs:text-sm font-bold text-[var(--color-text,#1B1B33)] group-hover:text-[var(--color-primary,#4F46E5)] transition-colors truncate">
                        {cat.name}
                      </h3>
                      <p className="text-[10px] sm:text-[11px] text-[var(--color-text-secondary,#5C5C75)] mt-0.5 font-medium">
                        {itemCount} {itemCount === 1 ? "item" : "items"}
                      </p>
                    </div>
                    <ArrowRight className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-[var(--color-text-secondary,#5C5C75)] group-hover:translate-x-1 group-hover:text-[var(--color-primary,#4F46E5)] transition-all shrink-0" />
                  </div>
                </Link>
              );
            })}
          </div>
        </Container>
      </section>
    );
  };

  // 5. TABBED BESTSELLERS SECTION (PRD §8.1 #5)
  const renderFeaturedSection = () => {
    const categoryTabs = [
      { id: "all", label: "All Items" },
      ...(categories && categories.length > 0
        ? categories.slice(0, 5).map((c) => ({ id: c.slug || c.id, label: c.name }))
        : [
            { id: "pens-writing", label: "Pens & Writing" },
            { id: "notebooks-journals", label: "Notebooks & Journals" },
            { id: "art-craft", label: "Art & Craft" },
            { id: "desk-organization", label: "Desk Organization" },
          ]),
    ];

    return (
      <section key="featured_products" className="py-12 sm:py-16 lg:py-20 bg-white border-b border-[var(--color-border,#E8E6DD)]">
        <Container>
          <SectionHeader
            eyebrow="Community Favorites"
            title="Bestsellers"
            subtitle="The notebooks, pens, and desk staples most often ordered across India."
            align="left"
            className="mb-6"
            ruled={true}
            viewAllLink={{
              href: "/products?sort=best_selling",
              text: "View all",
            }}
          />

          {/* Category Filter Pills (PRD §8.1 #5) */}
          <div className="flex flex-wrap items-center gap-2 mb-8">
            {categoryTabs.map((tab) => {
              const isActive = activeCategoryTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveCategoryTab(tab.id)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer",
                    isActive
                      ? "bg-[var(--color-primary,#4F46E5)] text-white shadow-xs"
                      : "bg-[var(--color-paper,#FAF9F5)] text-[var(--color-text,#1B1B33)] border border-[var(--color-border,#E8E6DD)] hover:bg-[var(--color-primary-light,#EEF2FF)]"
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Product Grid */}
          {!isFeaturedLoading && bestsellersFiltered.length === 0 ? (
            <div className="py-12 text-center text-slate-500 rounded-2xl bg-[var(--color-paper,#FAF9F5)] border border-[var(--color-border,#E8E6DD)] p-6">
              <p className="text-sm font-semibold text-slate-700">No products found in the database.</p>
              <p className="text-xs text-slate-500 mt-1">Add your products via Supabase or Admin Panel to showcase them here.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
              {isFeaturedLoading
                ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
                : bestsellersFiltered.slice(0, 8).map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
            </div>
          )}
        </Container>
      </section>
    );
  };

  // 6. BUNDLE SPOTLIGHT ("BUILD YOUR STUDY KIT") (PRD §8.1 #6)
  const renderSpotlightSection = () => {
    const spotlightConfig = homepageConfig?.spotlight_product;
    if (spotlightConfig?.enabled === false) return null;

    if (!activeSpotlight) return null;

    const spotlightTitle =
      spotlightConfig?.section_title && spotlightConfig.section_title !== "Build Your Study Kit"
        ? spotlightConfig.section_title
        : activeSpotlight.name || "Featured Product";
    const spotlightSubtitle =
      spotlightConfig?.section_subtitle ||
      (activeSpotlight as any).short_description ||
      activeSpotlight.description ||
      "";
    const showCountdown = spotlightConfig?.show_countdown !== false;
    const showBundleSelector = spotlightConfig?.show_bundle_selector !== false;
    const isStudyKit = activeSpotlight.name?.toLowerCase().includes("study kit");

    const currentPrice = activeCustomBundle
      ? Number(activeCustomBundle.price)
      : selectedBundleQuantity === 1
      ? activeSpotlight.base_price
      : selectedBundleQuantity === 2
      ? Math.round(activeSpotlight.base_price * 0.9 * 2)
      : Math.round(activeSpotlight.base_price * 0.8 * 3);

    const currentComparePrice = activeCustomBundle
      ? Number(
          activeCustomBundle.compare_at_price ||
            (activeSpotlight.compare_at_price
              ? activeSpotlight.compare_at_price * (activeCustomBundle.quantity || 1)
              : activeCustomBundle.price * 1.5)
        )
      : activeSpotlight.compare_at_price
      ? activeSpotlight.compare_at_price * selectedBundleQuantity
      : Math.round(activeSpotlight.base_price * 1.5 * selectedBundleQuantity);

    const savingsPct =
      currentComparePrice > currentPrice
        ? Math.round(((currentComparePrice - currentPrice) / currentComparePrice) * 100)
        : 0;

    return (
      <section key="spotlight" className="py-12 sm:py-16 lg:py-20 bg-[var(--color-paper,#FAF9F5)] border-b border-[var(--color-border,#E8E6DD)]">
        <Container>
          <div className="rounded-[var(--radius-card,16px)] border border-[var(--color-border,#E8E6DD)] bg-white p-6 sm:p-10 shadow-xs">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              {/* Left Column: Kit Image with Washi Tape Motif (PRD §8.1 #6) */}
              <div className="lg:col-span-5 relative flex justify-center">
                <div className="relative w-full max-w-[380px] washi rounded-[var(--radius-card,16px)] overflow-hidden border border-[var(--color-border,#E8E6DD)] bg-[var(--color-paper,#FAF9F5)] p-4 shadow-sm">
                  <div className="aspect-square w-full rounded-xl overflow-hidden bg-white">
                    <ImageWithFallback
                      src={activeSpotlight.gallery_images?.[activeSpotlightIndex] || activeSpotlight.primary_image}
                      alt={activeSpotlight.name}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>

                  {/* Thumbnail Row */}
                  {activeSpotlight.gallery_images && activeSpotlight.gallery_images.length > 1 && (
                    <div className="grid grid-cols-4 gap-2 mt-3">
                      {activeSpotlight.gallery_images.slice(0, 4).map((img, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setActiveSpotlightIndex(i)}
                          className={cn(
                            "aspect-square rounded-lg overflow-hidden border transition cursor-pointer",
                            activeSpotlightIndex === i
                              ? "border-[var(--color-primary,#4F46E5)] ring-2 ring-[var(--color-primary-light,#EEF2FF)]"
                              : "border-[var(--color-border,#E8E6DD)] opacity-70 hover:opacity-100"
                          )}
                        >
                          <img src={img} alt="" className="h-full w-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Title, Checklist, Price, Selector & CTA */}
              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center gap-2">
                  <span className="sticker px-3 py-0.5 bg-[var(--color-accent,#FDE047)] text-[var(--color-text,#1B1B33)] text-xs font-bold -rotate-[1deg]">
                    Featured Bundle
                  </span>
                  {savingsPct > 0 && (
                    <span className="text-xs text-[var(--color-sale,#E11D48)] font-bold">
                      Save {savingsPct}%
                    </span>
                  )}
                </div>

                <div>
                  <Link to={`/products/${activeSpotlight.slug}`} className="hover:underline">
                    <h2 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[var(--color-text,#1B1B33)] leading-tight">
                      {spotlightTitle}
                    </h2>
                  </Link>
                  {spotlightSubtitle && (
                    <p className="mt-1 text-sm text-[var(--color-text-secondary,#5C5C75)]">
                      {spotlightSubtitle}
                    </p>
                  )}
                </div>

                {/* Included Items Checklist (only for Study Kit) */}
                {isStudyKit && (
                  <div className="rounded-xl border border-[var(--color-border,#E8E6DD)] bg-[var(--color-paper,#FAF9F5)] p-4 space-y-2 text-xs text-[var(--color-text,#1B1B33)]">
                    <div className="font-bold text-[11px] uppercase tracking-wider text-[var(--color-text-secondary,#5C5C75)] mb-1">
                      What's included in this kit:
                    </div>
                    <div className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      <span>A5 Dotted Hardcover Journal (160 GSM bamboo paper, zero bleed)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      <span>Set of 5 Quick-Dry Pastel Gel Pens (0.5mm needle tip)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      <span>Pastel Chisel-Tip Highlighters (Pack of 4 eye-comfort colors)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      <span>Washi Tape Roll & Aesthetic Sticky Index Tabs</span>
                    </div>
                  </div>
                )}

                {/* Urgency Countdown Chip */}
                {showCountdown && (
                  <div className="flex items-center gap-2 text-xs font-bold text-[var(--color-sale,#E11D48)]">
                    <CountdownTimer position="product" />
                  </div>
                )}

                {/* Price Display */}
                <div className="flex items-baseline gap-3">
                  <span className="font-heading text-2xl sm:text-3xl font-bold text-[var(--color-text,#1B1B33)]">
                    {formatPrice(currentPrice)}
                  </span>
                  {currentComparePrice > currentPrice && (
                    <span className="text-sm text-[var(--color-text-secondary,#5C5C75)] line-through">
                      {formatPrice(currentComparePrice)}
                    </span>
                  )}
                </div>

                {/* Bundle Quantity Selector */}
                {showBundleSelector && (
                  <div className="grid grid-cols-3 gap-2 pt-2">
                    {hasCustomBundles && configuredBundles
                      ? configuredBundles.map((bundle) => {
                          const isSelected = activeCustomBundle?.id === bundle.id;
                          return (
                            <button
                              key={bundle.id}
                              type="button"
                              onClick={() => setSelectedBundleId(bundle.id)}
                              className={cn(
                                "relative rounded-xl border p-2.5 text-center transition cursor-pointer",
                                isSelected
                                  ? "border-[var(--color-primary,#4F46E5)] bg-[var(--color-primary-light,#EEF2FF)] text-[var(--color-primary,#4F46E5)] font-bold ring-2 ring-[var(--color-primary,#4F46E5)]/20"
                                  : "border-[var(--color-border,#E8E6DD)] bg-white text-[var(--color-text,#1B1B33)] hover:bg-slate-50"
                              )}
                            >
                              {bundle.badge && (
                                <span className="absolute -top-2 left-1/2 -translate-x-1/2 rounded-full bg-[var(--color-sale,#E11D48)] px-1.5 py-0.2 text-[9px] font-bold text-white whitespace-nowrap">
                                  {bundle.badge}
                                </span>
                              )}
                              <div className="text-xs font-bold truncate">{bundle.name}</div>
                              <div className="text-[11px] font-extrabold mt-0.5">
                                {formatPrice(bundle.price)}
                              </div>
                            </button>
                          );
                        })
                      : [
                          { qty: 1, label: "1 Kit", discount: null },
                          { qty: 2, label: "2 Kits", discount: "Save 10%" },
                          { qty: 3, label: "3 Kits", discount: "Save 20%" },
                        ].map((item) => (
                          <button
                            key={item.qty}
                            type="button"
                            onClick={() => setSelectedBundleQuantity(item.qty)}
                            className={cn(
                              "relative rounded-xl border p-2.5 text-center transition cursor-pointer",
                              selectedBundleQuantity === item.qty
                                ? "border-[var(--color-primary,#4F46E5)] bg-[var(--color-primary-light,#EEF2FF)] text-[var(--color-primary,#4F46E5)] font-bold ring-2 ring-[var(--color-primary,#4F46E5)]/20"
                                : "border-[var(--color-border,#E8E6DD)] bg-white text-[var(--color-text,#1B1B33)] hover:bg-slate-50"
                            )}
                          >
                            {item.discount && (
                              <span className="absolute -top-2 left-1/2 -translate-x-1/2 rounded-full bg-[var(--color-sale,#E11D48)] px-1.5 py-0.2 text-[9px] font-bold text-white whitespace-nowrap">
                                {item.discount}
                              </span>
                            )}
                            <div className="text-xs font-bold">{item.label}</div>
                          </button>
                        ))}
                  </div>
                )}

                {/* CTA Button */}
                <button
                  type="button"
                  onClick={handleSpotlightAddToCart}
                  className={cn(
                    "flex w-full items-center justify-center gap-2 rounded-[var(--radius-button,10px)] py-3.5 px-6 text-sm font-bold text-white shadow-md transition-all duration-200 active:scale-98 cursor-pointer",
                    spotlightAdded
                      ? "bg-emerald-600"
                      : "bg-[var(--color-primary,#4F46E5)] hover:bg-[var(--color-primary-hover,#4338CA)]"
                  )}
                >
                  {spotlightAdded ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>{labelAddedToCart}</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="h-4 w-4" />
                      <span>Add Kit to Cart</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </Container>
      </section>
    );
  };

  // 7. SHOP BY PRICE SECTION (PRD §8.1 #7)
  const renderShopByPriceSection = () => {
    const priceTiles = [
      {
        label: "Under ₹99",
        query: "/products?maxPrice=99",
        bg: "bg-[#FEF3C7]/60",
        border: "border-[#FDE68A]",
        text: "text-amber-950",
        tag: "Pocket Friendly",
        desc: "Sticky notes, fine gel pens & erasers",
      },
      {
        label: "Under ₹199",
        query: "/products?maxPrice=199",
        bg: "bg-[#EDE9FE]/60",
        border: "border-[#DDD6FE]",
        text: "text-purple-950",
        tag: "Student Picks",
        desc: "Notepads, gel pen packs & rulers",
      },
      {
        label: "Under ₹499",
        query: "/products?maxPrice=499",
        bg: "bg-[#E0F2FE]/60",
        border: "border-[#BAE6FD]",
        text: "text-sky-950",
        tag: "Best Value",
        desc: "160 GSM journals & artist sketchbooks",
      },
      {
        label: "Premium Picks",
        query: "/products?minPrice=500",
        bg: "bg-[#FFE4E6]/60",
        border: "border-[#FECDD3]",
        text: "text-rose-950",
        tag: "Desk Luxury",
        desc: "Fountain pens, desk organizers & gift hampers",
      },
    ];

    return (
      <section key="shop_by_price" className="py-12 sm:py-16 bg-white border-b border-[var(--color-border,#E8E6DD)]">
        <Container>
          <SectionHeader
            eyebrow="Budget Friendly"
            title="Shop by Price"
            subtitle="Find the right stationery tools to suit your budget."
            align="center"
          />

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {priceTiles.map((tile, i) => (
              <Link
                key={i}
                to={tile.query}
                className={cn(
                  "group aspect-square lg:aspect-auto lg:min-h-[164px] flex flex-col justify-between gap-4 rounded-xl sm:rounded-2xl border p-3.5 sm:p-5 transition-all duration-200 hover:-translate-y-1 hover:shadow-md",
                  tile.bg,
                  tile.border
                )}
              >
                <div>
                  <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-secondary,#5C5C75)] block mb-0.5">
                    {tile.tag}
                  </span>
                  <div className={cn("font-heading text-lg sm:text-2xl font-black leading-tight", tile.text)}>
                    {tile.label}
                  </div>
                  <p className="text-[10px] sm:text-xs text-[var(--color-text-secondary,#5C5C75)] mt-1.5 leading-snug line-clamp-2">
                    {tile.desc}
                  </p>
                </div>
                <div className="pt-2 border-t border-black/5 flex items-center justify-between text-[11px] sm:text-xs font-bold text-[var(--color-primary,#4F46E5)]">
                  <span>Explore</span>
                  <ArrowRight className="h-3 w-3 sm:h-3.5 sm:w-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            ))}
          </div>
        </Container>
      </section>
    );
  };

  // 8. NEW ARRIVALS SECTION (PRD §8.1 #8)
  const renderNewArrivalsSection = () => {
    if (!isNewArrivalsLoading && newArrivals.length === 0) return null;
    return (
      <section key="new_arrivals" className="py-12 sm:py-16 lg:py-20 bg-[var(--color-paper,#FAF9F5)] border-b border-[var(--color-border,#E8E6DD)]">
        <Container>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <SectionHeader
              eyebrow="Fresh Off The Press"
              title="New Arrivals"
              subtitle="The latest arrivals in fountain pens, brush pens, and creative desk accessories."
              align="left"
              className="mb-0"
              ruled={true}
            />

            <div className="flex items-center gap-3 shrink-0">
              <Link
                to="/products?sort=newest"
                className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--color-primary,#4F46E5)] hover:text-[var(--color-primary-dark,#3730A3)] transition-colors whitespace-nowrap"
              >
                <span>View all new</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
              <div className="hidden sm:flex items-center gap-2">
                <button
                  onClick={() => scrollRow(newArrivalsRowRef, "left")}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-border,#E8E6DD)] bg-white text-[var(--color-text,#1B1B33)] shadow-2xs hover:bg-[var(--color-primary-light,#EEF2FF)] cursor-pointer"
                  aria-label="Scroll new arrivals left"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={() => scrollRow(newArrivalsRowRef, "right")}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-border,#E8E6DD)] bg-white text-[var(--color-text,#1B1B33)] shadow-2xs hover:bg-[var(--color-primary-light,#EEF2FF)] cursor-pointer"
                  aria-label="Scroll new arrivals right"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <div
            ref={newArrivalsRowRef}
            className="flex gap-4 sm:gap-6 overflow-x-auto pb-4 pt-1 scrollbar-none snap-x snap-mandatory -mx-4 px-4 sm:mx-0 sm:px-0"
          >
            {isNewArrivalsLoading
              ? Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="w-[260px] sm:w-[280px] shrink-0 snap-start">
                    <ProductCardSkeleton />
                  </div>
                ))
              : newArrivals.map((product) => (
                  <div key={product.id} className="w-[260px] sm:w-[280px] shrink-0 snap-start">
                    <ProductCard product={product} />
                  </div>
                ))}
          </div>
        </Container>
      </section>
    );
  };

  // 9. PROMO DUO BANNERS (PRD §8.1 #9)
  const renderPromoDuoSection = () => {
    return (
      <section key="promo_duo" className="py-12 sm:py-16 bg-white border-b border-[var(--color-border,#E8E6DD)]">
        <Container>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Promo Banner 1: Back to School */}
            <div className="relative rounded-[var(--radius-card,16px)] overflow-hidden border border-sky-200 bg-gradient-to-br from-sky-50 to-sky-100/70 p-6 sm:p-8 flex flex-col justify-between min-h-[220px]">
              <div>
                <span className="sticker px-2.5 py-0.5 bg-sky-200 text-sky-950 text-[10px] font-bold uppercase tracking-wider mb-2 inline-block">
                  Back to School
                </span>
                <h3 className="font-heading text-xl sm:text-2xl font-bold text-sky-950 mt-1">
                  School Supplies & Geometry Kits
                </h3>
                <p className="text-xs sm:text-sm text-sky-800 mt-2 max-w-sm leading-relaxed">
                  Pencil cases, compass boxes, rulers & smudge-free erasers from ₹149.
                </p>
              </div>
              <div className="mt-6">
                <Link
                  to="/category/school-supplies"
                  className="inline-flex items-center gap-1.5 rounded-[var(--radius-button,10px)] bg-sky-600 hover:bg-sky-700 text-white px-5 py-2.5 text-xs font-bold shadow-xs transition"
                >
                  <span>Shop School Supplies</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {/* Promo Banner 2: Gifting & Hampers */}
            <div className="relative rounded-[var(--radius-card,16px)] overflow-hidden border border-amber-200 bg-gradient-to-br from-amber-50 to-amber-100/70 p-6 sm:p-8 flex flex-col justify-between min-h-[220px]">
              <div>
                <span className="sticker px-2.5 py-0.5 bg-amber-200 text-amber-950 text-[10px] font-bold uppercase tracking-wider mb-2 inline-block">
                  Gifting & Hampers
                </span>
                <h3 className="font-heading text-xl sm:text-2xl font-bold text-amber-950 mt-1">
                  Curated Desk Gift Boxes
                </h3>
                <p className="text-xs sm:text-sm text-amber-800 mt-2 max-w-sm leading-relaxed">
                  Calligraphy sets, brass pens, and hardcover journal hampers ready for gifting.
                </p>
              </div>
              <div className="mt-6">
                <Link
                  to="/category/gift-sets"
                  className="inline-flex items-center gap-1.5 rounded-[var(--radius-button,10px)] bg-amber-600 hover:bg-amber-700 text-white px-5 py-2.5 text-xs font-bold shadow-xs transition"
                >
                  <span>Explore Hampers</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </Container>
      </section>
    );
  };

  // 10. BRAND STRIP (PRD §8.1 #10)
  const renderBrandStripSection = () => {
    return (
      <section key="brand_strip" className="py-10 sm:py-12 bg-[var(--color-paper,#FAF9F5)] border-b border-[var(--color-border,#E8E6DD)]">
        <Container>
          <div className="text-center mb-6">
            <span className="block font-accent text-lg sm:text-xl text-[var(--color-primary,#4F46E5)] mb-1">
              Makers We Love
            </span>
            <h3 className="block font-heading text-xl sm:text-2xl font-bold text-[var(--color-text,#1B1B33)]">
              Brands We Stock & Trust
            </h3>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5">
            {STATIONERY_BRANDS.map((brand, i) => (
              <div
                key={i}
                className="inline-flex items-center gap-2.5 rounded-full border border-[var(--color-border,#E8E6DD)] bg-white pl-1.5 pr-4 py-1.5 shadow-2xs hover:border-[var(--color-primary,#4F46E5)] hover:shadow-xs transition-all duration-200 cursor-default whitespace-nowrap"
              >
                <span className="relative flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--color-primary,#4F46E5)]/10 text-[10px] font-extrabold text-[var(--color-primary,#4F46E5)] ring-1 ring-slate-200">
                  <span>{brand.name.slice(0, 2).toUpperCase()}</span>
                  {brand.image && (
                    <img
                      src={brand.image}
                      alt={brand.name}
                      className="absolute inset-0 h-full w-full object-cover"
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  )}
                </span>
                <span className="font-heading font-bold text-xs sm:text-sm text-[var(--color-text,#1B1B33)]">
                  {brand.name}
                </span>
                <span className="text-[11px] text-[var(--color-text-secondary,#5C5C75)] font-medium">
                  • {brand.highlight}
                </span>
              </div>
            ))}
          </div>
        </Container>
      </section>
    );
  };

  // 11. UGC / REELS SECTION ("#MyDeskSetup") (PRD §8.1 #11)
  const renderReelsSection = () => {
    const isReelsEnabled = reelsConfig?.enabled !== false;
    if (!isReelsEnabled || reelsList.length === 0) return null;

    const sectionTitle = reelsConfig?.section_title || "#MyDeskSetup";
    const sectionSubtitle =
      reelsConfig?.section_subtitle ||
      "See how students, artists, and creators style their desks with our stationery.";

    return (
      <section key="reels" className="py-12 sm:py-16 lg:py-20 bg-white border-b border-[var(--color-border,#E8E6DD)]">
        <Container>
          <SectionHeader
            eyebrow="Community Desk Tours"
            title={sectionTitle}
            subtitle={sectionSubtitle}
            align="center"
          />

          {/* Mobile Carousel / Desktop Grid */}
          <div className="flex sm:grid sm:grid-cols-3 md:grid-cols-4 gap-3.5 sm:gap-4 md:gap-6 overflow-x-auto sm:overflow-visible pb-4 sm:pb-0 pt-1 -mx-4 px-4 sm:mx-0 sm:px-0 snap-x snap-mandatory no-scrollbar">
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
                className="group relative aspect-[9/16] w-[180px] xs:w-[210px] sm:w-full shrink-0 sm:shrink snap-start overflow-hidden rounded-[var(--radius-card,16px)] bg-slate-900 shadow-xs hover:shadow-md transition-all duration-200 cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-[var(--color-focus,#4F46E5)]"
              >
                <ImageWithFallback
                  src={reel.thumbnail}
                  alt={reel.title}
                  aspectRatio="9/16"
                  containerClassName="absolute inset-0 h-full w-full"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />

                <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/60 to-transparent pointer-events-none" />

                <div className="absolute top-2 left-2 z-20 flex items-center gap-1.5 rounded-full bg-black/60 backdrop-blur-md px-2 py-0.5 text-[9.5px] font-semibold text-white">
                  {reel.creatorAvatar ? (
                    <img
                      src={reel.creatorAvatar}
                      alt={reel.creator}
                      className="h-4 w-4 rounded-full object-cover shrink-0 ring-1 ring-white/40"
                    />
                  ) : (
                    <Instagram className="h-3 w-3 text-pink-400 shrink-0" />
                  )}
                  <span className="truncate max-w-[90px]">{reel.creator}</span>
                </div>

                <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
                  <div className="flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md border border-white/20 transition-all duration-300 group-hover:scale-110 group-hover:bg-[var(--color-primary)]">
                    <Play className="h-4 w-4 fill-white ml-0.5" />
                  </div>
                </div>

                <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/95 via-black/60 to-transparent p-2.5 sm:p-3 text-white pointer-events-none">
                  {reel.productName && (
                    <div className="mb-1 inline-flex items-center gap-1 rounded bg-white/20 backdrop-blur-md px-1.5 py-0.5 text-[9px] font-semibold text-amber-200">
                      <ShoppingBag className="h-2.5 w-2.5 shrink-0" />
                      <span className="truncate max-w-[95px]">{reel.productName}</span>
                      {reel.productPrice && <span className="font-bold text-white ml-0.5">{reel.productPrice}</span>}
                    </div>
                  )}
                  <h4 className="font-heading text-xs sm:text-sm font-bold line-clamp-1 sm:line-clamp-2 leading-tight">
                    {reel.title}
                  </h4>
                  {((reelsConfig?.display?.show_view_count !== false && reel.views) ||
                    (reelsConfig?.display?.show_like_count !== false && reel.likes)) && (
                    <div className="mt-1 flex items-center gap-2 text-[9.5px] text-slate-300">
                      {reelsConfig?.display?.show_view_count !== false && reel.views && (
                        <span>{reel.views} views</span>
                      )}
                      {reelsConfig?.display?.show_view_count !== false &&
                        reel.views &&
                        reelsConfig?.display?.show_like_count !== false &&
                        reel.likes && <span>•</span>}
                      {reelsConfig?.display?.show_like_count !== false && reel.likes && (
                        <span>{reel.likes} likes</span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>
    );
  };

  // 12. TESTIMONIALS SECTION (PRD §8.1 #12 & §10.2)
  const renderTestimonialsSection = () => {
    const testimonialsCfg = homepageConfig?.testimonials;
    if (testimonialsCfg?.enabled === false) return null;

    const sectionTitle = testimonialsCfg?.section_title?.trim() || "What Desk Lovers Say";
    const sectionSubtitle =
      testimonialsCfg?.section_subtitle?.trim() ||
      "Authentic notes from verified stationery buyers across India.";

    const configuredItems = Array.isArray(testimonialsCfg?.items) ? testimonialsCfg.items : [];
    const displayReviews =
      configuredItems.length > 0
        ? configuredItems.map((item, idx) => ({
            id: item.id || `test-${idx}`,
            name: item.name || "Verified Customer",
            avatar: item.avatar_url || "",
            title: item.title || "",
            comment: item.text || "",
            rating: typeof item.rating === "number" ? Math.min(5, Math.max(1, item.rating)) : 5,
            product: item.product_name || item.location || "Verified Purchase",
            verified: item.verified !== false,
          }))
        : CUSTOMER_REVIEWS;

    return (
      <section key="testimonials" className="py-12 sm:py-16 lg:py-20 bg-[var(--color-paper,#FAF9F5)] border-b border-[var(--color-border,#E8E6DD)]">
        <Container>
          <SectionHeader
            eyebrow="Community Love"
            title={sectionTitle}
            subtitle={sectionSubtitle}
            align="center"
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {displayReviews.map((rev) => (
              <div
                key={rev.id}
                className="flex flex-col justify-between rounded-[var(--radius-card,16px)] border border-[var(--color-border,#E8E6DD)] bg-white p-6 shadow-xs"
              >
                <div>
                  {/* Stars */}
                  <div className="flex items-center gap-1 mb-3">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={cn(
                          "h-4 w-4",
                          i < (rev.rating ?? 5)
                            ? "fill-amber-400 text-amber-400"
                            : "fill-slate-100 text-slate-200"
                        )}
                      />
                    ))}
                  </div>

                  {/* Caveat Pull-Quote (PRD §8.1 #12) */}
                  {rev.title && (
                    <p className="font-accent text-xl text-[var(--color-primary,#4F46E5)] leading-snug mb-3">
                      &ldquo;{rev.title}&rdquo;
                    </p>
                  )}

                  <p className="text-xs sm:text-sm text-[var(--color-text-secondary,#5C5C75)] leading-relaxed">
                    {rev.comment}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-[var(--color-border,#E8E6DD)] flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {rev.avatar ? (
                      <img
                        src={rev.avatar}
                        alt={rev.name}
                        className="h-9 w-9 shrink-0 rounded-full object-cover border border-[var(--color-border,#E8E6DD)]"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-light,#EEF2FF)] text-xs font-bold text-[var(--color-primary,#4F46E5)]">
                        {rev.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="font-bold text-[var(--color-text,#1B1B33)] truncate">{rev.name}</div>
                      <div className="text-[11px] text-[var(--color-text-secondary,#5C5C75)] truncate">{rev.product}</div>
                    </div>
                  </div>
                  {rev.verified && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" />
                      <span>Verified</span>
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>
    );
  };

  // 13. FAQ SECTION + SUPPORT CTA (PRD §8.1 #13 & §10.2)
  const renderFaqSection = () => {
    const whatsappNumber = storeInfo?.whatsapp_number || "919876543210";
    const whatsappLink = `https://wa.me/${whatsappNumber.replace(/\D/g, "")}?text=${encodeURIComponent(
      "Hi! I have a question about stationery."
    )}`;

    return (
      <section key="faq" className="py-12 sm:py-16 lg:py-20 bg-white border-b border-[var(--color-border,#E8E6DD)]">
        <Container size="narrow">
          <SectionHeader
            eyebrow="Common Questions"
            title="Frequently Asked Questions"
            subtitle="Everything you need to know about shipping, paper weights, bulk orders, and returns."
            align="center"
          />

          <Accordion
            type="single"
            defaultValue={STORE_FAQS[0]?.id}
            className="divide-y-0 border-y-0 space-y-3"
          >
            {STORE_FAQS.map((faq, index) => (
              <AccordionItem
                key={faq.id}
                value={faq.id}
                className="rounded-2xl border border-[var(--color-border,#E8E6DD)] bg-white px-4 sm:px-6 py-0.5 shadow-2xs transition-all duration-200 hover:border-[var(--color-primary,#4F46E5)]/40 hover:shadow-xs has-[button[aria-expanded=true]]:border-[var(--color-primary,#4F46E5)]/50 has-[button[aria-expanded=true]]:bg-[var(--color-paper,#FAF9F5)]/70 has-[button[aria-expanded=true]]:shadow-sm"
              >
                <AccordionTrigger className="text-left font-heading font-bold text-[var(--color-text,#1B1B33)] text-sm sm:text-base py-4">
                  <div className="flex items-center gap-3 pr-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--color-primary,#4F46E5)]/10 text-[11px] font-extrabold text-[var(--color-primary,#4F46E5)] transition-colors group-aria-expanded:bg-[var(--color-primary,#4F46E5)] group-aria-expanded:text-white">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="leading-snug">{faq.question}</span>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pl-10 pr-2 pb-1">
                  <p className="text-[var(--color-text-secondary,#5C5C75)] text-xs sm:text-sm leading-relaxed">
                    {faq.answer}
                  </p>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>

          {/* Support CTA Card (PRD §8.1 #13) */}
          <div className="mt-10 rounded-[var(--radius-card,16px)] border border-[var(--color-border,#E8E6DD)] bg-[var(--color-paper,#FAF9F5)] p-6 text-center">
            <h3 className="font-heading text-lg font-bold text-[var(--color-text,#1B1B33)]">
              Stationery advice? Bulk order? We love this stuff — talk to us.
            </h3>
            <p className="mt-1.5 text-xs sm:text-sm text-[var(--color-text-secondary,#5C5C75)] max-w-md mx-auto">
              Our team is ready to help you choose the right paper weight, fountain pen nib, or corporate study hamper.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 rounded-[var(--radius-button,10px)] bg-[var(--color-text,#1B1B33)] px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-slate-800 transition"
              >
                <Mail className="h-4 w-4" />
                <span>Contact Us</span>
              </Link>
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-[var(--radius-button,10px)] bg-[#25D366] px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#20ba59] transition"
              >
                <WhatsAppBrandIcon size={16} className="fill-white shrink-0" />
                <span>Chat on WhatsApp</span>
              </a>
            </div>
          </div>
        </Container>
      </section>
    );
  };

  // 14. NEWSLETTER BAND SECTION (PRD §8.1 #14)
  const renderNewsletterBandSection = () => {
    return (
      <section
        key="newsletter"
        className="py-12 sm:py-16 bg-[var(--color-primary-light,#EEF2FF)] border-b border-[var(--color-border,#E8E6DD)]"
      >
        <Container size="narrow" className="text-center">
          <span className="font-accent text-xl text-[var(--color-primary,#4F46E5)]">
            Stay in the loop
          </span>
          <h2 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[var(--color-text,#1B1B33)] mt-1">
            Get 10% off your first order
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-[var(--color-text-secondary,#5C5C75)] max-w-md mx-auto">
            New arrivals, restocks, and curated desk setups delivered to your inbox.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              alert("Thank you for subscribing! Check your inbox for your 10% discount code.");
            }}
            className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-2 max-w-md mx-auto"
          >
            <input
              type="email"
              placeholder="Enter your email"
              required
              className="w-full rounded-[var(--radius-button,10px)] border border-[var(--color-border,#E8E6DD)] bg-white px-4 py-3 text-xs sm:text-sm text-[var(--color-text,#1B1B33)] placeholder:text-slate-400 focus:outline-2 focus:outline-[var(--color-accent,#FDE047)] focus:outline-offset-1"
            />
            <button
              type="submit"
              className="w-full sm:w-auto rounded-[var(--radius-button,10px)] bg-[var(--color-text,#1B1B33)] px-6 py-3 text-xs sm:text-sm font-bold text-white hover:bg-slate-800 transition shrink-0 cursor-pointer shadow-xs"
            >
              Subscribe
            </button>
          </form>

          <p className="mt-3 text-[11px] text-[var(--color-text-secondary,#5C5C75)]">
            One email a week. No spam, just stationery.
          </p>
        </Container>
      </section>
    );
  };

  // Section mapping dictionary supporting canonical keys & legacy aliases
  const sectionMap: Record<string, () => React.ReactNode> = {
    hero: renderHeroSection,
    category_ticker: renderCategoryTickerSection,
    ticker: renderCategoryTickerSection,
    trust_bar: renderTrustBarSection,
    trust_badges: renderTrustBarSection,
    trustbar: renderTrustBarSection,
    categories: renderCategoriesSection,
    category_grid: renderCategoriesSection,
    shop_by_category: renderCategoriesSection,
    bestsellers: renderFeaturedSection,
    featured: renderFeaturedSection,
    featured_products: renderFeaturedSection,
    spotlight: renderSpotlightSection,
    spotlight_product: renderSpotlightSection,
    bundle_spotlight: renderSpotlightSection,
    shop_by_price: renderShopByPriceSection,
    price_tiles: renderShopByPriceSection,
    new_arrivals: renderNewArrivalsSection,
    newarrivals: renderNewArrivalsSection,
    promo_duo: renderPromoDuoSection,
    promos: renderPromoDuoSection,
    brand_strip: renderBrandStripSection,
    brands: renderBrandStripSection,
    reels: renderReelsSection,
    ugc: renderReelsSection,
    my_desk_setup: renderReelsSection,
    instagram_reels: renderReelsSection,
    testimonials: renderTestimonialsSection,
    reviews: renderTestimonialsSection,
    customer_reviews: renderTestimonialsSection,
    faq: renderFaqSection,
    faqs: renderFaqSection,
    newsletter: renderNewsletterBandSection,
  };

  // Target 14-section order matching PRD §8.1
  const defaultSectionsOrder = [
    "hero",
    "category_ticker",
    "trust_bar",
    "categories",
    "bestsellers",
    "spotlight",
    "shop_by_price",
    "new_arrivals",
    "promo_duo",
    "brand_strip",
    "reels",
    "testimonials",
    "faq",
    "newsletter",
  ];

  const configuredOrder = homepageConfig?.sections_order;
  const sectionsToRender = useMemo(() => {
    if (configuredOrder && Array.isArray(configuredOrder) && configuredOrder.length > 0) {
      return configuredOrder;
    }
    return defaultSectionsOrder;
  }, [configuredOrder]);

  return (
    <div className="flex flex-col min-h-screen bg-white">
      {/* SEO Head Integration */}
      <SEOHead
        title={`${storeName} — Stationery, Notebooks, Pens & Art Supplies Online`}
        description="Shop pens, 160 GSM notebooks, journals, art supplies & desk organization essentials. Free shipping over ₹499 across India, COD available, easy 7-day returns."
        canonicalPath="/"
        keywords={[
          "stationery online india",
          "160 gsm notebook",
          "dotted journal",
          "pastel gel pens",
          "art supplies",
          "desk organization",
          "study kit",
        ]}
      />

      {/* Dynamic Sections in Specified Order */}
      {sectionsToRender.map((secKey, idx) => {
        const normalized = secKey.toLowerCase().trim().replace(/-/g, "_");
        const renderer = sectionMap[normalized];
        if (!renderer) return null;
        return <React.Fragment key={`${normalized}-${idx}`}>{renderer()}</React.Fragment>;
      })}

      {/* Interactive Reel Modal */}
      {activeReel && typeof document !== "undefined" && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeReel.title}
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 backdrop-blur-md p-2 xs:p-3 sm:p-4 md:p-6 w-full h-[100dvh] overflow-hidden"
          onClick={() => setActiveReel(null)}
        >
          {/* Desktop Left/Right Navigation Arrows */}
          {reelsList.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handlePrevReel();
                }}
                className="hidden md:flex absolute left-3 lg:left-6 z-50 h-11 w-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white backdrop-blur-md border border-white/20 transition-all hover:scale-110 cursor-pointer shadow-lg active:scale-95"
                aria-label="Previous reel"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleNextReel();
                }}
                className="hidden md:flex absolute right-3 lg:right-6 z-50 h-11 w-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white backdrop-blur-md border border-white/20 transition-all hover:scale-110 cursor-pointer shadow-lg active:scale-95"
                aria-label="Next reel"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}

          {/* Modal Container */}
          <div
            className="relative flex flex-col md:flex-row w-full max-w-[380px] xs:max-w-[400px] sm:max-w-[420px] md:max-w-3xl lg:max-w-4xl h-[88dvh] max-h-[640px] xs:h-[90dvh] xs:max-h-[700px] md:h-[600px] lg:h-[650px] bg-slate-950 text-white rounded-2xl overflow-hidden shadow-2xl border border-white/15"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Universal Close Button */}
            <button
              onClick={() => setActiveReel(null)}
              className="absolute top-3 right-3 sm:top-4 sm:right-4 z-40 h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-black/60 hover:bg-black/90 flex items-center justify-center text-white border border-white/20 backdrop-blur-md transition-all hover:scale-105 cursor-pointer shadow-md"
              aria-label="Close modal"
            >
              <X className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>

            {/* Reel Video / Media Container */}
            <div className="relative flex-1 md:w-[340px] lg:w-[380px] md:flex-none h-full bg-black overflow-hidden flex items-center justify-center select-none">
              {(() => {
                const igEmbedUrl = getInstagramEmbedUrl(activeReel.videoUrl);
                if (igEmbedUrl) {
                  return (
                    <iframe
                      key={igEmbedUrl}
                      src={igEmbedUrl}
                      title={activeReel.title}
                      className="h-full w-full border-0 bg-black"
                      allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                      allowFullScreen
                    />
                  );
                }
                if (isDirectVideoUrl(activeReel.videoUrl)) {
                  return (
                    <video
                      key={activeReel.videoUrl}
                      src={activeReel.videoUrl}
                      poster={activeReel.thumbnail}
                      autoPlay
                      loop
                      muted={isReelMuted}
                      playsInline
                      controls
                      className="h-full w-full object-cover"
                    />
                  );
                }
                return (
                  <div
                    className="relative h-full w-full flex items-center justify-center cursor-pointer"
                    onClick={() => setIsReelPlaying(!isReelPlaying)}
                  >
                    <ImageWithFallback
                      src={activeReel.thumbnail}
                      alt={activeReel.title}
                      className="h-full w-full object-cover"
                    />

                    {/* Heart animation on like */}
                    {reelHeartAnim && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30 animate-ping">
                        <Heart className="h-20 w-20 fill-rose-500 text-rose-500 drop-shadow-lg" />
                      </div>
                    )}

                    {/* Play icon overlay when paused */}
                    {!isReelPlaying && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40 z-20 pointer-events-none">
                        <div className="h-14 w-14 rounded-full bg-black/60 backdrop-blur-md border border-white/20 flex items-center justify-center text-white shadow-xl">
                          <Play className="h-7 w-7 fill-white ml-1" />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Top Gradient */}
              <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/80 via-black/40 to-transparent pointer-events-none z-10" />

              {/* Creator handle & sound toggle inside media on top-left */}
              <div className="absolute top-3 left-3 z-30 flex items-center gap-2">
                <div className="flex items-center gap-1.5 rounded-full bg-black/60 backdrop-blur-md px-2.5 py-1 text-xs font-semibold text-white border border-white/10 shadow-xs">
                  <Instagram className="h-3.5 w-3.5 text-pink-400 shrink-0" />
                  <span className="truncate max-w-[120px]">{activeReel.creator}</span>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsReelMuted(!isReelMuted);
                  }}
                  className="h-7 w-7 rounded-full bg-black/60 backdrop-blur-md flex items-center justify-center text-white border border-white/10 transition-transform active:scale-90"
                  aria-label={isReelMuted ? "Unmute" : "Mute"}
                >
                  {isReelMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                </button>
              </div>

              {/* Floating action buttons inside video on mobile (Right side) */}
              <div className="absolute right-3 bottom-24 z-30 flex flex-col items-center gap-3 md:hidden">
                {/* Like Button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleReelLike(activeReel.id);
                  }}
                  className="flex flex-col items-center gap-1 text-white group cursor-pointer"
                >
                  <div className={cn(
                    "h-10 w-10 rounded-full flex items-center justify-center backdrop-blur-md border transition-all active:scale-125 shadow-md",
                    likedReels[activeReel.id]
                      ? "bg-rose-500/80 border-rose-400 text-white"
                      : "bg-black/50 border-white/20 text-white"
                  )}>
                    <Heart className={cn("h-5 w-5", likedReels[activeReel.id] ? "fill-white" : "")} />
                  </div>
                  <span className="text-[10px] font-bold drop-shadow-md">
                    {likedReels[activeReel.id] ? "Liked" : activeReel.likes}
                  </span>
                </button>

                {/* Mobile Prev / Next buttons */}
                {reelsList.length > 1 && (
                  <div className="flex flex-col gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePrevReel();
                      }}
                      className="h-8 w-8 rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center text-white border border-white/15 active:scale-90 shadow-sm"
                      aria-label="Previous reel"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleNextReel();
                      }}
                      className="h-8 w-8 rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center text-white border border-white/15 active:scale-90 shadow-sm"
                      aria-label="Next reel"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Mobile Bottom Gradient */}
              <div className="absolute inset-x-0 bottom-0 h-48 md:hidden bg-gradient-to-t from-black/95 via-black/75 to-transparent pointer-events-none z-10" />

              {/* Mobile Info Overlay */}
              <div className="absolute inset-x-0 bottom-0 z-20 p-3 sm:p-4 md:hidden text-white">
                <div className="pr-12">
                  <h3 className="font-heading text-sm font-bold leading-tight line-clamp-1 mb-1 text-white drop-shadow-md">
                    {activeReel.title}
                  </h3>
                  <p className="text-[11px] text-slate-200 leading-snug line-clamp-2 mb-2.5 drop-shadow-md">
                    {activeReel.caption}
                  </p>
                </div>

                {/* Mobile Product Card */}
                {activeReel.productName && (
                  <div className="flex items-center justify-between gap-2.5 bg-black/75 backdrop-blur-md p-2 xs:p-2.5 rounded-xl border border-white/20 shadow-lg">
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-bold text-white truncate">{activeReel.productName}</div>
                      {activeReel.productPrice && (
                        <div className="text-xs font-bold text-[var(--color-primary-light,#EEF2FF)]">
                          {activeReel.productPrice}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveReel(null);
                        navigate(activeReel.productUrl || "/products");
                      }}
                      className="flex items-center gap-1.5 rounded-lg bg-[var(--color-primary,#4F46E5)] hover:bg-[var(--color-primary-hover,#4338CA)] px-3 py-1.5 text-xs font-bold text-white shadow-md shrink-0 cursor-pointer active:scale-95 transition-all"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      <span>Shop Now</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Desktop Side Info Panel */}
            <div className="hidden md:flex flex-1 p-6 lg:p-8 flex-col justify-between bg-slate-900 border-l border-white/10 overflow-y-auto">
              <div className="space-y-4">
                {/* Creator Header & Counter */}
                <div className="flex items-center justify-between pr-8">
                  <div className="flex items-center gap-2.5">
                    {activeReel.creatorAvatar ? (
                      <img
                        src={activeReel.creatorAvatar}
                        alt={activeReel.creator}
                        className="h-9 w-9 rounded-full object-cover ring-2 ring-pink-500/70"
                      />
                    ) : (
                      <div className="h-9 w-9 rounded-full bg-gradient-to-tr from-amber-500 via-pink-500 to-purple-600 p-[1.5px]">
                        <div className="h-full w-full rounded-full bg-slate-900 flex items-center justify-center">
                          <Instagram className="h-4 w-4 text-pink-400" />
                        </div>
                      </div>
                    )}
                    <div>
                      <div className="font-bold text-sm text-white leading-tight flex items-center gap-1">
                        <span>{activeReel.creator}</span>
                        <CheckCircle2 className="h-3.5 w-3.5 text-sky-400" />
                      </div>
                      <div className="text-[11px] text-slate-400">{activeReel.creatorRole}</div>
                    </div>
                  </div>

                  {currentReelIndex >= 0 && (
                    <span className="text-xs font-bold text-slate-400 bg-white/5 border border-white/10 rounded-full px-2.5 py-1">
                      {currentReelIndex + 1} of {reelsList.length}
                    </span>
                  )}
                </div>

                {/* Title */}
                <h3 className="font-heading text-xl lg:text-2xl font-bold text-white leading-snug">
                  {activeReel.title}
                </h3>

                {/* Caption */}
                <p className="text-xs lg:text-sm text-slate-300 leading-relaxed bg-white/5 p-3.5 rounded-xl border border-white/10">
                  {activeReel.caption}
                </p>

                {/* Social Stats & Like action */}
                <div className="flex items-center justify-between pt-2">
                  <div className="flex items-center gap-4 text-xs text-slate-300">
                    {activeReel.views && (
                      <span className="flex items-center gap-1.5 font-medium">
                        <Eye className="h-3.5 w-3.5 text-slate-400" />
                        <span>{activeReel.views} views</span>
                      </span>
                    )}
                    {(activeReel.likes || likedReels[activeReel.id]) && (
                      <span className="flex items-center gap-1.5 font-medium">
                        <Heart className={cn("h-3.5 w-3.5", likedReels[activeReel.id] ? "fill-rose-500 text-rose-500" : "text-slate-400")} />
                        <span>{likedReels[activeReel.id] ? "Liked by you" : `${activeReel.likes} likes`}</span>
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleReelLike(activeReel.id)}
                    className={cn(
                      "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border",
                      likedReels[activeReel.id]
                        ? "bg-rose-500/20 text-rose-400 border-rose-500/30"
                        : "bg-white/5 text-slate-300 border-white/10 hover:bg-white/10"
                    )}
                  >
                    <Heart className={cn("h-3.5 w-3.5", likedReels[activeReel.id] ? "fill-rose-500 text-rose-500" : "")} />
                    <span>{likedReels[activeReel.id] ? "Liked" : "Like Reel"}</span>
                  </button>
                </div>
              </div>

              {/* Bottom Featured Product */}
              {activeReel.productName && (
                <div className="mt-6 pt-4 border-t border-slate-800">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Featured In This Reel:
                  </div>
                  <div className="flex items-center justify-between gap-3 bg-white/5 p-3 rounded-xl border border-white/10">
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-white truncate">{activeReel.productName}</div>
                      {activeReel.productPrice && (
                        <div className="text-sm font-bold text-[var(--color-primary-light,#EEF2FF)] mt-0.5">
                          {activeReel.productPrice}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveReel(null);
                        navigate(activeReel.productUrl || "/products");
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary,#4F46E5)] hover:bg-[var(--color-primary-hover,#4338CA)] px-4 py-2 text-xs font-bold text-white shadow-md cursor-pointer transition-all active:scale-95"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      <span>Shop Product</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

export default HomePage;
