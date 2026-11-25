import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { queryKeys } from "@/config/queryKeys";
import type { Page, PageStatus, PageTemplate } from "@/types/database";

export interface UpsertPagePayload {
  id?: string;
  slug: string;
  title: string;
  content?: string;
  body?: string;
  excerpt?: string | null;
  featured_image_url?: string | null;
  status?: PageStatus;
  is_published?: boolean;
  seo_title?: string | null;
  seo_description?: string | null;
  seo_keywords?: string[] | null;
  og_image_url?: string | null;
  canonical_url?: string | null;
  no_index?: boolean;
  template?: PageTemplate;
  show_in_navigation?: boolean;
  navigation_label?: string | null;
  navigation_order?: number;
  published_at?: string | null;
  category?: string | null;
  meta_title?: string | null;
  meta_description?: string | null;
}

export const CORE_POLICY_SLUGS = [
  "terms",
  "privacy-policy",
  "shipping-policy",
  "refund-policy",
  "about",
];

export const PAGE_CATEGORIES = [
  { id: "all", label: "All Pages" },
  { id: "policy", label: "Policies & Legal" },
  { id: "company", label: "About & Brand" },
  { id: "support", label: "Customer Help & FAQ" },
  { id: "custom", label: "Custom Landing" },
] as const;

export const PAGE_TEMPLATES = [
  {
    id: "default",
    label: "Default Page",
    badge: "Standard",
    description: "Standard readable layout with structured headings, breadcrumb, and centered container.",
  },
  {
    id: "policy",
    label: "Legal / Policy",
    badge: "Compliance",
    description: "Legal & compliance styling with verification badge, summary callouts, and terms disclaimer.",
  },
  {
    id: "landing",
    label: "Landing Page",
    badge: "Full-Width",
    description: "Full-width marketing layout for product promotions, campaign offers, and fluid sections.",
  },
  {
    id: "faq",
    label: "FAQ Accordion",
    badge: "Interactive",
    description: "FAQ accordion layout with live instant search, category filters, and expandable Q&A tabs.",
  },
] as const;

export const TEMPLATE_STARTERS: Record<
  string,
  { title: string; excerpt: string; body: string }
> = {
  default: {
    title: "About Our Craft & Story",
    excerpt: "Why we started and our mission to bring joy back to desk work and journaling.",
    body: `<h2>Started in a Room Full of Bleeding Notebooks</h2>
<p>We love putting pen to paper. But we got tired of thin, scratchy paper that bled through every time we used a decent fountain pen or gel marker. So we set out to build the stationery brand we always wished existed.</p>

<h3>Our Philosophy: Paper That Inspires</h3>
<p>In an age of endless digital notifications, writing by hand is a quiet superpower. Whether you're planning your week, sketching an idea, or journaling before sleep, tactile tools make work and reflection feel meaningful.</p>

<h3>Three Commitments We Live By</h3>
<div class="grid grid-cols-1 md:grid-cols-3 gap-6 my-8">
  <div class="rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-2 shadow-xs">
    <div class="font-heading text-lg font-bold text-slate-900">Buttery 160 GSM Paper</div>
    <p class="text-xs text-slate-600">Ultra-thick, archival, acid-free pages designed to handle wet inks, gouache, and brush pens with zero bleed-through.</p>
  </div>
  <div class="rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-2 shadow-xs">
    <div class="font-heading text-lg font-bold text-slate-900">Honest & Fair Prices</div>
    <p class="text-xs text-slate-600">Direct-to-maker pricing with no luxury markups. Premium stationery accessible to students, artists, and planners.</p>
  </div>
  <div class="rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-2 shadow-xs">
    <div class="font-heading text-lg font-bold text-slate-900">Swift & Careful Shipping</div>
    <p class="text-xs text-slate-600">Dispatched within 24 hours in reinforced packaging so your journals and fine pens arrive in pristine condition.</p>
  </div>
</div>`,
  },
  policy: {
    title: "Store Policy & Customer Promise",
    excerpt: "Important guidelines and official rules governing purchases, returns, and customer satisfaction.",
    body: `<div class="rounded-2xl bg-[var(--color-paper)] border border-[var(--color-border)] p-6 flex flex-col sm:flex-row items-center gap-4 text-slate-900 mb-8 shadow-2xs">
  <div>
    <h3 class="font-heading text-base font-extrabold m-0">Stationery Satisfaction Promise</h3>
    <p class="text-xs text-slate-600 mt-1 leading-relaxed m-0">
      We want you to love everything on your desk. All purchases are backed by 7-day easy returns, secure payments, and attentive customer support.
    </p>
  </div>
</div>

<h2>1. Overview & Scope</h2>
<p>This policy outlines the official terms and conditions applicable to all orders placed through our storefront. Please read these terms before completing your purchase.</p>

<h2>2. Eligibility & Timelines</h2>
<ul>
  <li><strong>Applicability:</strong> Valid for all confirmed orders placed on the storefront.</li>
  <li><strong>Return Window:</strong> Unused items in original packaging can be returned within 7 calendar days of delivery.</li>
  <li><strong>Proof of Purchase:</strong> Order number or registered phone/email is required.</li>
</ul>

<h2>3. Customer Support & Inquiries</h2>
<p>For questions or assistance regarding your order, contact our support team via WhatsApp or email.</p>`,
  },
  landing: {
    title: "Featured Collection Spotlight",
    excerpt: "Discover archival notebooks, smooth-flow pens, and desktop essentials.",
    body: `<div class="py-12 px-4 sm:px-8 text-center space-y-4 max-w-3xl mx-auto">
  <span class="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-paper)] text-[var(--color-primary-dark)] px-3.5 py-1 text-xs font-bold uppercase tracking-wider border border-[var(--color-border)]">
    Archival Edition
  </span>
  <h1 class="font-heading text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight">
    Your Ideas Deserve Better Paper
  </h1>
  <p class="text-slate-600 text-sm sm:text-base leading-relaxed">
    Heavyweight 160 GSM paper, lay-flat thread binding, and smudge-free archival inks built for everyday thinkers.
  </p>
</div>

<div class="grid grid-cols-1 md:grid-cols-3 gap-6 my-10">
  <div class="rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-2 shadow-xs">
    <div class="font-heading text-3xl font-black text-[var(--color-primary)]">160 GSM</div>
    <div class="font-bold text-slate-900 text-sm">Ultra-Thick Paper</div>
    <p class="text-xs text-slate-500">Zero bleed-through, zero ghosting even with fountain pens.</p>
  </div>
  <div class="rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-2 shadow-xs">
    <div class="font-heading text-3xl font-black text-[var(--color-primary)]">180°</div>
    <div class="font-bold text-slate-900 text-sm">True Lay-Flat Binding</div>
    <p class="text-xs text-slate-500">Opens completely flat for seamless edge-to-edge sketching and writing.</p>
  </div>
  <div class="rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-2 shadow-xs">
    <div class="font-heading text-3xl font-black text-[var(--color-primary)]">100%</div>
    <div class="font-bold text-slate-900 text-sm">Satisfaction Guarantee</div>
    <p class="text-xs text-slate-500">7-day hassle-free returns on all desk and paper essentials.</p>
  </div>
</div>`,
  },
  faq: {
    title: "Frequently Asked Questions (FAQ)",
    excerpt: "Answers to common customer questions about notebooks, pens, shipping, and returns.",
    body: `<h2>Products & Paper</h2>
<h3>Will ink bleed through the 160 GSM pages?</h3>
<p>No. Our 160 GSM ultra-thick paper is tested with fountain pens, alcohol markers, and watercolor washes. Zero bleed, zero feathering, minimal ghosting.</p>

<h3>Are your notebooks fountain-pen friendly?</h3>
<p>Yes! Every journal features smooth, acid-free archival paper that preserves rich ink shading and dries cleanly without feathering.</p>

<h2>Orders, Shipping & Returns</h2>
<h3>What is your return policy?</h3>
<p>7-day easy returns on unused items in original packaging. If your notebook arrived damaged, we'll replace it instantly — no return shipping fee.</p>

<h3>How long does delivery take?</h3>
<p>Metro cities: 2–3 business days. Rest of India: 4–6 business days. Express same-day dispatch for orders placed before 2 PM.</p>

<h3>Do you offer bulk or corporate gifting?</h3>
<p>Yes! Custom branding, foil stamping, and bulk discounts available starting from 50 units. Reach out to our team for our catalog.</p>

<h3>Is Cash on Delivery (COD) available?</h3>
<p>Yes, Cash on Delivery is available across most serviceable PIN codes in India. We also offer prepaid discounts on UPI and cards.</p>`,
  },
};

// Aliases for legacy blueprints
TEMPLATE_STARTERS.standard = TEMPLATE_STARTERS.default;
TEMPLATE_STARTERS.story = TEMPLATE_STARTERS.default;
TEMPLATE_STARTERS.warranty = TEMPLATE_STARTERS.policy;

export const DEFAULT_PAGES: Page[] = [
  {
    id: "page-privacy",
    slug: "privacy-policy",
    title: "Privacy Policy",
    content: `<h1>Privacy Policy</h1><p>Last updated: January 2025</p><p>We value your privacy and trust. This Privacy Policy outlines how our store collects, handles, and protects your personal details when you browse our storefront or purchase stationery essentials.</p><h2>1. Information We Collect</h2><ul><li><strong>Contact Details:</strong> Full name, email address, mobile phone number, and delivery address provided during checkout or account registration.</li><li><strong>Order Information:</strong> Stationery items purchased, quantities, invoices, and shipping tracking updates.</li><li><strong>Payment Security:</strong> Payment information is processed through RBI-compliant, PCI-DSS Level 1 certified gateways (Razorpay). We never store raw debit/credit card numbers or UPI PINs on our servers.</li><li><strong>Device & Browsing Data:</strong> IP addresses, browser types, and anonymized user behavior for storefront optimization.</li></ul><h2>2. How We Use Your Information</h2><ul><li>To pack, handle, and deliver your stationery orders via our logistics partners.</li><li>To send real-time SMS, WhatsApp, and email order tracking notifications.</li><li>To process returns, exchanges, and customer support inquiries.</li><li>To maintain the performance and security of our storefront.</li></ul><h2>3. Data Sharing & Third-Party Partners</h2><p>We do not sell, rent, or trade your personal data with third-party advertisers. We only share essential delivery details with trusted courier partners (such as Delhivery and BlueDart) strictly to deliver your parcels.</p><h2>4. Data Rights</h2><p>In accordance with the Digital Personal Data Protection (DPDP) Act of India, you hold the right to request access, correction, or deletion of your personal data. Contact our customer support team anytime for data inquiries.</p>`,
    body: `<h1>Privacy Policy</h1><p>Last updated: January 2025</p><p>We value your privacy and trust. This Privacy Policy outlines how our store collects, handles, and protects your personal details when you browse our storefront or purchase stationery essentials.</p><h2>1. Information We Collect</h2><ul><li><strong>Contact Details:</strong> Full name, email address, mobile phone number, and delivery address provided during checkout or account registration.</li><li><strong>Order Information:</strong> Stationery items purchased, quantities, invoices, and shipping tracking updates.</li><li><strong>Payment Security:</strong> Payment information is processed through RBI-compliant, PCI-DSS Level 1 certified gateways (Razorpay). We never store raw debit/credit card numbers or UPI PINs on our servers.</li><li><strong>Device & Browsing Data:</strong> IP addresses, browser types, and anonymized user behavior for storefront optimization.</li></ul><h2>2. How We Use Your Information</h2><ul><li>To pack, handle, and deliver your stationery orders via our logistics partners.</li><li>To send real-time SMS, WhatsApp, and email order tracking notifications.</li><li>To process returns, exchanges, and customer support inquiries.</li><li>To maintain the performance and security of our storefront.</li></ul><h2>3. Data Sharing & Third-Party Partners</h2><p>We do not sell, rent, or trade your personal data with third-party advertisers. We only share essential delivery details with trusted courier partners (such as Delhivery and BlueDart) strictly to deliver your parcels.</p><h2>4. Data Rights</h2><p>In accordance with the Digital Personal Data Protection (DPDP) Act of India, you hold the right to request access, correction, or deletion of your personal data. Contact our customer support team anytime for data inquiries.</p>`,
    excerpt: "Learn how we protect your personal information, encrypt transactions, and respect customer privacy.",
    status: "published",
    is_published: true,
    template: "policy",
    show_in_navigation: true,
    navigation_label: "Privacy Policy",
    navigation_order: 1,
    seo_title: "Privacy Policy",
    seo_description: "Learn how we protect your personal data and ensure secure transactions.",
    seo_keywords: ["privacy", "data protection", "security", "store policy"],
    canonical_url: null,
    no_index: false,
    published_at: "2025-01-15T00:00:00.000Z",
    updated_at: new Date().toISOString(),
    category: "policy",
  },
  {
    id: "page-refund",
    slug: "refund-policy",
    title: "Refund & Returns Policy",
    content: `<h1>Refund & Returns Policy</h1><div class="guarantee-box"><h3>7-Day Easy Returns</h3><p>We take pride in crafting high-quality stationery. If you are not completely satisfied with your purchase, unused items in original packaging can be returned within 7 calendar days of delivery.</p></div><h2>1. Return Eligibility Criteria</h2><ul><li>The return request must be initiated within <strong>7 calendar days</strong> from the delivery date.</li><li>Items must be unused, unwritten, and in their original packaging with all labels and cellophane wraps intact.</li><li>Proof of purchase (Order Number or registered phone number) must be provided.</li></ul><h2>2. Step-by-Step Return Process</h2><ol><li><strong>Initiate Request:</strong> Contact our support team via WhatsApp or email with your Order ID and photos of the items.</li><li><strong>Doorstep Pickup:</strong> Our team will arrange a reverse courier pickup from your delivery address.</li><li><strong>Inspection & Approval:</strong> Once received at our facility, returned items are inspected within 24–48 hours.</li><li><strong>Refund Issuance:</strong> Approved refunds are credited back to your original payment method within <strong>5 to 7 business days</strong>.</li></ol><h2>3. Replacements for Damaged Items</h2><p>If your notebook, pen set, or art supply arrived damaged or with a printing defect, we will ship a replacement unit immediately at no extra cost.</p>`,
    body: `<h1>Refund & Returns Policy</h1><div class="guarantee-box"><h3>7-Day Easy Returns</h3><p>We take pride in crafting high-quality stationery. If you are not completely satisfied with your purchase, unused items in original packaging can be returned within 7 calendar days of delivery.</p></div><h2>1. Return Eligibility Criteria</h2><ul><li>The return request must be initiated within <strong>7 calendar days</strong> from the delivery date.</li><li>Items must be unused, unwritten, and in their original packaging with all labels and cellophane wraps intact.</li><li>Proof of purchase (Order Number or registered phone number) must be provided.</li></ul><h2>2. Step-by-Step Return Process</h2><ol><li><strong>Initiate Request:</strong> Contact our support team via WhatsApp or email with your Order ID and photos of the items.</li><li><strong>Doorstep Pickup:</strong> Our team will arrange a reverse courier pickup from your delivery address.</li><li><strong>Inspection & Approval:</strong> Once received at our facility, returned items are inspected within 24–48 hours.</li><li><strong>Refund Issuance:</strong> Approved refunds are credited back to your original payment method within <strong>5 to 7 business days</strong>.</li></ol><h2>3. Replacements for Damaged Items</h2><p>If your notebook, pen set, or art supply arrived damaged or with a printing defect, we will ship a replacement unit immediately at no extra cost.</p>`,
    excerpt: "7-day easy returns on unused stationery in original packaging. Quick replacements for damaged items.",
    status: "published",
    is_published: true,
    template: "policy",
    show_in_navigation: true,
    navigation_label: "Refund Policy",
    navigation_order: 2,
    seo_title: "Refund & Returns Policy",
    seo_description: "7-day easy returns and quick replacement policy for all stationery and paper products.",
    seo_keywords: ["refund policy", "returns", "exchange", "stationery"],
    canonical_url: null,
    no_index: false,
    published_at: "2025-01-15T00:00:00.000Z",
    updated_at: new Date().toISOString(),
    category: "policy",
  },
  {
    id: "page-shipping",
    slug: "shipping-policy",
    title: "Shipping Policy",
    content: `<h1>Shipping Policy</h1><div class="shipping-highlights"><p><strong>FREE Express Shipping</strong> on all orders above ₹499 across India.<br>Orders dispatched within <strong>24 business hours</strong> with live courier tracking.</p></div><h2>1. Order Processing & Dispatch Timelines</h2><p>All confirmed stationery orders are carefully packed in protective packaging and dispatched from our fulfillment center within <strong>24 hours</strong> (excluding Sundays and national holidays).</p><p>Orders placed before 2:00 PM IST on weekdays are processed and handed over to our courier partners on the same day.</p><h2>2. Shipping Rates & Thresholds</h2><ul><li><strong>Free Express Shipping:</strong> Available on all orders with a net subtotal of <strong>₹499 or higher</strong> across India.</li><li><strong>Standard Shipping:</strong> A flat shipping fee of <strong>₹49</strong> applies on orders below ₹499.</li></ul><h2>3. Estimated Delivery Times</h2><ul><li><strong>Metro Cities (Mumbai, Delhi-NCR, Bengaluru, Chennai, Hyderabad, Kolkata):</strong> 2 to 3 Business Days</li><li><strong>Tier 2 & Tier 3 Cities:</strong> 3 to 5 Business Days</li><li><strong>Remote & Special Zones:</strong> 5 to 7 Business Days</li></ul><h2>4. Live Tracking</h2><p>Once your parcel is handed to our courier partners (Delhivery, BlueDart), an automated notification containing your AWB tracking link is sent via SMS and Email. You can also track your shipment live on our Track Order page.</p>`,
    body: `<h1>Shipping Policy</h1><div class="shipping-highlights"><p><strong>FREE Express Shipping</strong> on all orders above ₹499 across India.<br>Orders dispatched within <strong>24 business hours</strong> with live courier tracking.</p></div><h2>1. Order Processing & Dispatch Timelines</h2><p>All confirmed stationery orders are carefully packed in protective packaging and dispatched from our fulfillment center within <strong>24 hours</strong> (excluding Sundays and national holidays).</p><p>Orders placed before 2:00 PM IST on weekdays are processed and handed over to our courier partners on the same day.</p><h2>2. Shipping Rates & Thresholds</h2><ul><li><strong>Free Express Shipping:</strong> Available on all orders with a net subtotal of <strong>₹499 or higher</strong> across India.</li><li><strong>Standard Shipping:</strong> A flat shipping fee of <strong>₹49</strong> applies on orders below ₹499.</li></ul><h2>3. Estimated Delivery Times</h2><ul><li><strong>Metro Cities (Mumbai, Delhi-NCR, Bengaluru, Chennai, Hyderabad, Kolkata):</strong> 2 to 3 Business Days</li><li><strong>Tier 2 & Tier 3 Cities:</strong> 3 to 5 Business Days</li><li><strong>Remote & Special Zones:</strong> 5 to 7 Business Days</li></ul><h2>4. Live Tracking</h2><p>Once your parcel is handed to our courier partners (Delhivery, BlueDart), an automated notification containing your AWB tracking link is sent via SMS and Email. You can also track your shipment live on our Track Order page.</p>`,
    excerpt: "Free shipping across India on orders over ₹499. Dispatched within 24 hours with live tracking.",
    status: "published",
    is_published: true,
    template: "policy",
    show_in_navigation: true,
    navigation_label: "Shipping Policy",
    navigation_order: 3,
    seo_title: "Shipping & Delivery Policy",
    seo_description: "Delivery timelines, free shipping thresholds, and courier tracking information.",
    seo_keywords: ["shipping", "delivery timelines", "free shipping", "courier tracking"],
    canonical_url: null,
    no_index: false,
    published_at: "2025-01-15T00:00:00.000Z",
    updated_at: new Date().toISOString(),
    category: "policy",
  },
  {
    id: "page-terms",
    slug: "terms",
    title: "Terms of Service",
    content: `<h1>Terms of Service</h1><p>Welcome to our storefront. By accessing our website, creating an account, or placing an order, you agree to be bound by the following Terms & Conditions.</p><h2>1. Product Pricing & Taxes</h2><p>All product prices listed on the storefront are denominated in <strong>Indian Rupees (INR)</strong> and are inclusive of applicable GST. We reserve the right to modify pricing, promotions, and product availability at any time without prior notice.</p><h2>2. Order Acceptance & Fulfillment</h2><p>An order confirmation acknowledges receipt of your purchase request. In the rare event of inventory discrepancy or delivery partner constraints, we reserve the right to cancel the order and provide a full refund.</p><h2>3. Intellectual Property</h2><p>All product imagery, design motifs, descriptive copy, and brand assets displayed on this website are protected by applicable intellectual property rights. Unauthorized reproduction is strictly prohibited.</p><h2>4. Customer Support</h2><p>For any questions regarding these terms, please contact our support team via our Contact page or WhatsApp.</p>`,
    body: `<h1>Terms of Service</h1><p>Welcome to our storefront. By accessing our website, creating an account, or placing an order, you agree to be bound by the following Terms & Conditions.</p><h2>1. Product Pricing & Taxes</h2><p>All product prices listed on the storefront are denominated in <strong>Indian Rupees (INR)</strong> and are inclusive of applicable GST. We reserve the right to modify pricing, promotions, and product availability at any time without prior notice.</p><h2>2. Order Acceptance & Fulfillment</h2><p>An order confirmation acknowledges receipt of your purchase request. In the rare event of inventory discrepancy or delivery partner constraints, we reserve the right to cancel the order and provide a full refund.</p><h2>3. Intellectual Property</h2><p>All product imagery, design motifs, descriptive copy, and brand assets displayed on this website are protected by applicable intellectual property rights. Unauthorized reproduction is strictly prohibited.</p><h2>4. Customer Support</h2><p>For any questions regarding these terms, please contact our support team via our Contact page or WhatsApp.</p>`,
    excerpt: "Terms of service, pricing, and purchase conditions for our storefront.",
    status: "published",
    is_published: true,
    template: "policy",
    show_in_navigation: true,
    navigation_label: "Terms of Service",
    navigation_order: 4,
    seo_title: "Terms of Service",
    seo_description: "Terms and conditions of use and customer purchase rights.",
    seo_keywords: ["terms of service", "conditions", "legal"],
    canonical_url: null,
    no_index: false,
    published_at: "2025-01-15T00:00:00.000Z",
    updated_at: new Date().toISOString(),
    category: "policy",
  },
  {
    id: "page-about",
    slug: "about",
    title: "About Us",
    content: `<h1>Our Story</h1><h2>Started in a Room Full of Bleeding Notebooks</h2><p>We love putting pen to paper. But we got tired of thin, scratchy paper that bled through every time we used a decent fountain pen or gel marker. So we set out to build the stationery brand we always wished existed.</p><h3>Our Philosophy: Paper That Inspires</h3><p>In an age of endless digital notifications, writing by hand is a quiet superpower. Whether you're planning your week, sketching an idea, or journaling before sleep, tactile tools make work and reflection feel meaningful.</p><h3>Three Values We Live By</h3><div class="grid grid-cols-1 md:grid-cols-3 gap-6 my-8"><div class="rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-2 shadow-xs"><div class="font-heading text-lg font-bold text-slate-900">Buttery 160 GSM Paper</div><p class="text-xs text-slate-600">Ultra-thick, archival, acid-free pages designed to handle wet inks, gouache, and brush pens with zero bleed-through.</p></div><div class="rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-2 shadow-xs"><div class="font-heading text-lg font-bold text-slate-900">Honest & Fair Prices</div><p class="text-xs text-slate-600">Direct-to-maker pricing with no luxury markups. Premium stationery accessible to students, artists, and planners.</p></div><div class="rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-2 shadow-xs"><div class="font-heading text-lg font-bold text-slate-900">Swift & Careful Shipping</div><p class="text-xs text-slate-600">Dispatched within 24 hours in reinforced packaging so your journals and fine pens arrive in pristine condition.</p></div></div><h3>Corporate Gifting & Wholesale</h3><p>Interested in custom-branded journals, school kits, or bulk stationery for your team? Email our team at <a href="mailto:corporate@store.com">corporate@store.com</a> to receive our wholesale catalog.</p>`,
    body: `<h1>Our Story</h1><h2>Started in a Room Full of Bleeding Notebooks</h2><p>We love putting pen to paper. But we got tired of thin, scratchy paper that bled through every time we used a decent fountain pen or gel marker. So we set out to build the stationery brand we always wished existed.</p><h3>Our Philosophy: Paper That Inspires</h3><p>In an age of endless digital notifications, writing by hand is a quiet superpower. Whether you're planning your week, sketching an idea, or journaling before sleep, tactile tools make work and reflection feel meaningful.</p><h3>Three Values We Live By</h3><div class="grid grid-cols-1 md:grid-cols-3 gap-6 my-8"><div class="rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-2 shadow-xs"><div class="font-heading text-lg font-bold text-slate-900">Buttery 160 GSM Paper</div><p class="text-xs text-slate-600">Ultra-thick, archival, acid-free pages designed to handle wet inks, gouache, and brush pens with zero bleed-through.</p></div><div class="rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-2 shadow-xs"><div class="font-heading text-lg font-bold text-slate-900">Honest & Fair Prices</div><p class="text-xs text-slate-600">Direct-to-maker pricing with no luxury markups. Premium stationery accessible to students, artists, and planners.</p></div><div class="rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-2 shadow-xs"><div class="font-heading text-lg font-bold text-slate-900">Swift & Careful Shipping</div><p class="text-xs text-slate-600">Dispatched within 24 hours in reinforced packaging so your journals and fine pens arrive in pristine condition.</p></div></div><h3>Corporate Gifting & Wholesale</h3><p>Interested in custom-branded journals, school kits, or bulk stationery for your team? Email our team at <a href="mailto:corporate@store.com">corporate@store.com</a> to receive our wholesale catalog.</p>`,
    excerpt: "Learn how we started, our passion for heavyweight 160 GSM paper, and our commitments to creators.",
    status: "published",
    is_published: true,
    template: "default",
    show_in_navigation: true,
    navigation_label: "About Us",
    navigation_order: 5,
    seo_title: "About Us | Our Story & Craft",
    seo_description: "Discover our stationery journey, passion for paper, and commitment to everyday creators.",
    seo_keywords: ["about us", "stationery story", "journaling", "paper craft"],
    canonical_url: null,
    no_index: false,
    published_at: "2025-01-15T00:00:00.000Z",
    updated_at: new Date().toISOString(),
    category: "company",
  },
  {
    id: "page-faq",
    slug: "faq",
    title: "FAQ",
    content: `<h1>Frequently Asked Questions</h1><p>Find answers to common questions about our notebooks, pens, shipping, and returns.</p><h2>Products & Paper</h2><h3>Will ink bleed through the 160 GSM pages?</h3><p>No. Our 160 GSM ultra-thick paper is tested with fountain pens, alcohol markers, and watercolor washes. Zero bleed, zero feathering, minimal ghosting.</p><h3>Are your notebooks fountain-pen friendly?</h3><p>Yes! Every journal features smooth, acid-free archival paper that preserves rich ink shading and dries cleanly without feathering.</p><h2>Orders, Shipping & Returns</h2><h3>What is your return policy?</h3><p>7-day easy returns on unused items in original packaging. If your notebook arrived damaged, we'll replace it instantly — no return shipping fee.</p><h3>How long does delivery take?</h3><p>Metro cities: 2–3 business days. Rest of India: 4–6 business days. Express same-day dispatch for orders placed before 2 PM.</p><h3>Do you offer bulk or corporate gifting?</h3><p>Yes! Custom branding, foil stamping, and bulk discounts available starting from 50 units. Email corporate@store.com for our catalog.</p><h3>Is Cash on Delivery (COD) available?</h3><p>Yes, Cash on Delivery is available across most serviceable PIN codes in India. We also offer prepaid discounts on UPI and cards.</p>`,
    body: `<h1>Frequently Asked Questions</h1><p>Find answers to common questions about our notebooks, pens, shipping, and returns.</p><h2>Products & Paper</h2><h3>Will ink bleed through the 160 GSM pages?</h3><p>No. Our 160 GSM ultra-thick paper is tested with fountain pens, alcohol markers, and watercolor washes. Zero bleed, zero feathering, minimal ghosting.</p><h3>Are your notebooks fountain-pen friendly?</h3><p>Yes! Every journal features smooth, acid-free archival paper that preserves rich ink shading and dries cleanly without feathering.</p><h2>Orders, Shipping & Returns</h2><h3>What is your return policy?</h3><p>7-day easy returns on unused items in original packaging. If your notebook arrived damaged, we'll replace it instantly — no return shipping fee.</p><h3>How long does delivery take?</h3><p>Metro cities: 2–3 business days. Rest of India: 4–6 business days. Express same-day dispatch for orders placed before 2 PM.</p><h3>Do you offer bulk or corporate gifting?</h3><p>Yes! Custom branding, foil stamping, and bulk discounts available starting from 50 units. Email corporate@store.com for our catalog.</p><h3>Is Cash on Delivery (COD) available?</h3><p>Yes, Cash on Delivery is available across most serviceable PIN codes in India. We also offer prepaid discounts on UPI and cards.</p>`,
    excerpt: "Frequently asked questions about our paper quality, fountain pen compatibility, delivery, and returns.",
    status: "published",
    is_published: true,
    template: "faq",
    show_in_navigation: true,
    navigation_label: "FAQ",
    navigation_order: 6,
    seo_title: "Frequently Asked Questions",
    seo_description: "Answers to questions about paper weight, fountain pen friendly notebooks, shipping, and returns.",
    seo_keywords: ["faq", "frequently asked questions", "stationery help", "paper weight"],
    canonical_url: null,
    no_index: false,
    published_at: "2025-01-15T00:00:00.000Z",
    updated_at: new Date().toISOString(),
    category: "support",
  },
];

/**
 * Normalizes a database row from either `pages` or `page_content` table into a strict Page object.
 */
export function normalizePageRow(row: any): Page {
  const content = row.content || row.body || "";
  const status: PageStatus =
    row.status === "published" || row.status === "draft" || row.status === "archived"
      ? row.status
      : row.is_published === false
      ? "draft"
      : "published";

  let template: PageTemplate = row.template || "default";
  if (template === "standard" || template === "story") template = "default";
  if (template === "warranty") template = "policy";

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    content,
    body: content,
    excerpt: row.excerpt || null,
    featured_image_url: row.featured_image_url || null,
    status,
    is_published: status === "published",
    seo_title: row.seo_title || row.meta_title || null,
    meta_title: row.seo_title || row.meta_title || null,
    seo_description: row.seo_description || row.meta_description || null,
    meta_description: row.seo_description || row.meta_description || null,
    seo_keywords: Array.isArray(row.seo_keywords)
      ? row.seo_keywords
      : typeof row.seo_keywords === "string"
      ? row.seo_keywords.split(",").map((s: string) => s.trim()).filter(Boolean)
      : [],
    og_image_url: row.og_image_url || null,
    canonical_url: row.canonical_url || null,
    no_index: Boolean(row.no_index),
    template,
    show_in_navigation: Boolean(row.show_in_navigation),
    navigation_label: row.navigation_label || row.title || null,
    navigation_order: typeof row.navigation_order === "number" ? row.navigation_order : 0,
    created_at: row.created_at || row.updated_at || new Date().toISOString(),
    updated_at: row.updated_at || new Date().toISOString(),
    published_at: row.published_at || (status === "published" ? row.updated_at : null),
    category: row.category || (CORE_POLICY_SLUGS.includes(row.slug) ? "policy" : "custom"),
  };
}

/**
 * Hook to fetch all pages for Admin with resilient fallback.
 * Queries `pages` table first, falls back to `page_content`, then merges DEFAULT_PAGES.
 */
export function useAdminPages() {
  return useQuery({
    queryKey: ["admin", "pages"],
    queryFn: async (): Promise<Page[]> => {
      // 1. Try querying primary `pages` table
      try {
        const { data, error } = await supabase
          .from("pages" as any)
          .select("*")
          .order("navigation_order", { ascending: true });

        if (!error && data && data.length > 0) {
          const normalized = (data as any[]).map(normalizePageRow);
          const existingSlugs = new Set(normalized.map((p) => p.slug));
          const missingDefaults = DEFAULT_PAGES.filter((p) => !existingSlugs.has(p.slug));
          return [...normalized, ...missingDefaults];
        }
      } catch (err: any) {
        console.warn("[useAdminPages] Primary `pages` table query notice:", err?.message);
      }

      // 2. Fall back to legacy `page_content` table
      try {
        const { data, error } = await supabase
          .from("page_content")
          .select("*")
          .order("updated_at", { ascending: false });

        if (!error && data && data.length > 0) {
          const normalized = (data as any[]).map(normalizePageRow);
          const existingSlugs = new Set(normalized.map((p) => p.slug));
          const missingDefaults = DEFAULT_PAGES.filter((p) => !existingSlugs.has(p.slug));
          return [...normalized, ...missingDefaults];
        }
      } catch (err: any) {
        console.warn("[useAdminPages] Fallback `page_content` table query notice:", err?.message);
      }

      // 3. Ultimate resilient fallback
      return DEFAULT_PAGES;
    },
    staleTime: 1000 * 60 * 5,
  });
}

/**
 * Hook to create a brand-new page.
 */
export function useCreatePage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpsertPagePayload) => {
      const slugClean = payload.slug.trim().toLowerCase().replace(/^\/+|\/+$/g, "");
      const content = payload.content || payload.body || "";
      const status: PageStatus = payload.status || (payload.is_published === false ? "draft" : "published");
      const publishedAt =
        status === "published"
          ? payload.published_at || new Date().toISOString()
          : null;

      const pageRecord = {
        slug: slugClean,
        title: payload.title.trim(),
        content,
        body: content,
        excerpt: payload.excerpt?.trim() || null,
        featured_image_url: payload.featured_image_url || null,
        status,
        seo_title: payload.seo_title?.trim() || payload.meta_title?.trim() || null,
        meta_title: payload.seo_title?.trim() || payload.meta_title?.trim() || null,
        seo_description: payload.seo_description?.trim() || payload.meta_description?.trim() || null,
        meta_description: payload.seo_description?.trim() || payload.meta_description?.trim() || null,
        seo_keywords: payload.seo_keywords || [],
        og_image_url: payload.og_image_url || null,
        canonical_url: payload.canonical_url?.trim() || null,
        no_index: Boolean(payload.no_index),
        template: payload.template || "default",
        show_in_navigation: Boolean(payload.show_in_navigation),
        navigation_label: payload.navigation_label?.trim() || payload.title.trim(),
        navigation_order: typeof payload.navigation_order === "number" ? payload.navigation_order : 0,
        published_at: publishedAt,
        category: payload.category || "custom",
        updated_at: new Date().toISOString(),
      };

      // 1. Try insert into `pages` table
      try {
        const { data, error } = await (supabase
          .from("pages" as any) as any)
          .insert(pageRecord)
          .select("*")
          .single();

        if (!error && data) {
          return normalizePageRow(data);
        }
        if (error && !error.message.includes("relation \"public.pages\" does not exist")) {
          // If it's a unique constraint error or another standard error
          if (error.code === "23505" || error.message.includes("unique")) {
            throw new Error(`A page with slug "/${slugClean}" already exists. Please choose a unique URL.`);
          }
          throw error;
        }
      } catch (err: any) {
        if (!err.message?.includes("relation") && !err.message?.includes("does not exist")) {
          throw err;
        }
      }

      // 2. Fall back to `page_content` table
      try {
        const fallbackRecord = {
          slug: slugClean,
          title: payload.title.trim(),
          body: content,
          meta_title: pageRecord.seo_title,
          meta_description: pageRecord.seo_description,
          is_published: status === "published",
          category: pageRecord.category,
          template: pageRecord.template,
          excerpt: pageRecord.excerpt,
          updated_at: new Date().toISOString(),
        };

        const { data, error } = await (supabase.from("page_content") as any)
          .insert(fallbackRecord)
          .select("*")
          .single();

        if (error) throw error;
        return normalizePageRow(data);
      } catch (err: any) {
        throw new Error(err.message || "Failed to create new page.");
      }
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "pages"] });
      queryClient.invalidateQueries({
        queryKey: queryKeys.pageContent.detail(data.slug),
      });
    },
  });
}

/**
 * Hook to update or upsert page content.
 */
export function useUpsertPageContent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpsertPagePayload) => {
      const slugClean = payload.slug.trim().toLowerCase().replace(/^\/+|\/+$/g, "");
      const content = payload.content || payload.body || "";
      const status: PageStatus = payload.status || (payload.is_published === false ? "draft" : "published");
      const publishedAt =
        status === "published"
          ? payload.published_at || new Date().toISOString()
          : null;

      const pageRecord = {
        slug: slugClean,
        title: payload.title.trim(),
        content,
        body: content,
        excerpt: payload.excerpt?.trim() || null,
        featured_image_url: payload.featured_image_url || null,
        status,
        seo_title: payload.seo_title?.trim() || payload.meta_title?.trim() || null,
        meta_title: payload.seo_title?.trim() || payload.meta_title?.trim() || null,
        seo_description: payload.seo_description?.trim() || payload.meta_description?.trim() || null,
        meta_description: payload.seo_description?.trim() || payload.meta_description?.trim() || null,
        seo_keywords: payload.seo_keywords || [],
        og_image_url: payload.og_image_url || null,
        canonical_url: payload.canonical_url?.trim() || null,
        no_index: Boolean(payload.no_index),
        template: payload.template || "default",
        show_in_navigation: Boolean(payload.show_in_navigation),
        navigation_label: payload.navigation_label?.trim() || payload.title.trim(),
        navigation_order: typeof payload.navigation_order === "number" ? payload.navigation_order : 0,
        published_at: publishedAt,
        category: payload.category || "policy",
        updated_at: new Date().toISOString(),
      };

      // 1. Try upserting to `pages` table
      try {
        const { data, error } = await (supabase
          .from("pages" as any) as any)
          .upsert(pageRecord, { onConflict: "slug" })
          .select("*")
          .single();

        if (!error && data) {
          return normalizePageRow(data);
        }
        if (error && !error.message.includes("relation \"public.pages\" does not exist")) {
          throw error;
        }
      } catch (err: any) {
        if (!err.message?.includes("relation") && !err.message?.includes("does not exist")) {
          throw err;
        }
      }

      // 2. Fall back to `page_content` table
      try {
        const fallbackRecord = {
          slug: slugClean,
          title: payload.title.trim(),
          body: content,
          meta_title: pageRecord.seo_title,
          meta_description: pageRecord.seo_description,
          is_published: status === "published",
          category: pageRecord.category,
          template: pageRecord.template,
          excerpt: pageRecord.excerpt,
          updated_at: new Date().toISOString(),
        };

        const { data, error } = await (supabase.from("page_content") as any)
          .upsert(fallbackRecord, { onConflict: "slug" })
          .select("*")
          .single();

        if (error) throw error;
        return normalizePageRow(data);
      } catch (err: any) {
        throw new Error(err.message || "Failed to save page content.");
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "pages"] });
      queryClient.invalidateQueries({
        queryKey: queryKeys.pageContent.detail(variables.slug),
      });
    },
  });
}

/**
 * Hook to delete a page.
 */
export function useDeletePage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ slug, id }: { slug: string; id?: string }) => {
      if (CORE_POLICY_SLUGS.includes(slug)) {
        throw new Error(
          `The core policy page "${slug}" is essential for e-commerce compliance and cannot be deleted.`
        );
      }

      // Try delete from pages
      try {
        let q = supabase.from("pages" as any).delete();
        if (id && !id.startsWith("page-")) {
          q = q.eq("id", id);
        } else {
          q = q.eq("slug", slug);
        }
        await q;
      } catch (_) {}

      // Try delete from page_content
      try {
        let q = supabase.from("page_content").delete();
        if (id && !id.startsWith("page-")) {
          q = q.eq("id", id);
        } else {
          q = q.eq("slug", slug);
        }
        await q;
      } catch (_) {}

      return { slug };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "pages"] });
      queryClient.invalidateQueries({
        queryKey: queryKeys.pageContent.detail(variables.slug),
      });
    },
  });
}

/**
 * Hook to duplicate an existing page.
 */
export function useDuplicatePage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (sourcePage: Page) => {
      const baseSlug = `${sourcePage.slug}-copy`;
      let targetSlug = baseSlug;
      let counter = 1;

      while (true) {
        // Check uniqueness in pages
        const { data } = await supabase
          .from("pages" as any)
          .select("id")
          .eq("slug", targetSlug)
          .maybeSingle();

        if (!data) break;
        counter += 1;
        targetSlug = `${baseSlug}-${counter}`;
      }

      const newPageData: UpsertPagePayload = {
        slug: targetSlug,
        title: `${sourcePage.title} (Copy)`,
        content: sourcePage.content || sourcePage.body,
        body: sourcePage.content || sourcePage.body,
        seo_title: sourcePage.seo_title ? `${sourcePage.seo_title} (Copy)` : null,
        seo_description: sourcePage.seo_description,
        seo_keywords: sourcePage.seo_keywords,
        status: "draft",
        is_published: false,
        template: sourcePage.template || "default",
        show_in_navigation: false,
        navigation_label: `${sourcePage.navigation_label || sourcePage.title} (Copy)`,
        navigation_order: (sourcePage.navigation_order || 0) + 1,
        excerpt: sourcePage.excerpt,
        category: sourcePage.category || "custom",
      };

      // Try insert into pages
      try {
        const { data, error } = await (supabase
          .from("pages" as any) as any)
          .insert({
            ...newPageData,
            updated_at: new Date().toISOString(),
          })
          .select("*")
          .single();

        if (!error && data) {
          return normalizePageRow(data);
        }
      } catch (_) {}

      // Fallback to page_content
      const { data, error } = await (supabase.from("page_content") as any)
        .insert({
          slug: targetSlug,
          title: newPageData.title,
          body: newPageData.body,
          meta_title: newPageData.seo_title,
          meta_description: newPageData.seo_description,
          is_published: false,
          template: newPageData.template,
          category: newPageData.category,
          updated_at: new Date().toISOString(),
        })
        .select("*")
        .single();

      if (error) throw new Error(error.message);
      return normalizePageRow(data);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "pages"] });
      queryClient.invalidateQueries({
        queryKey: queryKeys.pageContent.detail(data.slug),
      });
    },
  });
}

/**
 * Hook to update page publish status ('published' | 'draft' | 'archived').
 */
export function useTogglePagePublish() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      slug,
      isPublished,
      status,
    }: {
      slug: string;
      isPublished?: boolean;
      status?: PageStatus;
    }) => {
      const finalStatus: PageStatus =
        status || (isPublished === false ? "draft" : "published");
      const isLive = finalStatus === "published";
      const now = new Date().toISOString();

      try {
        const { data, error } = await (supabase
          .from("pages" as any) as any)
          .update({
            status: finalStatus,
            published_at: isLive ? now : null,
            updated_at: now,
          })
          .eq("slug", slug)
          .select("*")
          .single();

        if (!error && data) {
          return normalizePageRow(data);
        }
      } catch (_) {}

      // Fallback
      const { data, error } = await (supabase.from("page_content") as any)
        .update({
          is_published: isLive,
          updated_at: now,
        })
        .eq("slug", slug)
        .select("*")
        .single();

      if (error && !error.message.includes("does not exist")) {
        throw new Error(error.message);
      }

      return {
        slug,
        status: finalStatus,
        is_published: isLive,
      } as Partial<Page>;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "pages"] });
      queryClient.invalidateQueries({
        queryKey: queryKeys.pageContent.detail(variables.slug),
      });
    },
  });
}
