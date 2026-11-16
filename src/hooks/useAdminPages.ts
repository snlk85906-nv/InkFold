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
    description: "Legal & compliance styling with verification badge, summary callouts, and medical disclaimer.",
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
    title: "About Our Clinic & Mission",
    excerpt: "Why we founded Cervical Pro and our mission to provide doctor-engineered spinal wellness.",
    body: `<h2>Re-engineering Spinal Decompression for Modern Living</h2>
<p>Founded by orthopedic biomechanics researchers and physiotherapists, Cervical Pro is dedicated to delivering clinical-grade cervical traction and spinal decompression therapy directly into Indian households.</p>

<h3>Origin Story: The Modern Postural Epidemic</h3>
<p>In an era dominated by hours of forward-head desk posture and smartphone scrolling, cervical spine compression has reached epidemic levels across India. Traditional physiotherapy clinics offer effective traction machines, but regular clinic visits are time-consuming and expensive.</p>

<h3>Clinical Decompression Principles</h3>
<p>Every Cervical Pro product undergoes rigorous structural stress testing and pressure distribution mapping to ensure it cradles the occiput and restores the natural 20–40 degree lordotic curve safely.</p>

<h3>Our Core Clinical Commitments</h3>
<ul>
  <li><strong>Physician-Vetted:</strong> We develop ergonomic angles alongside orthopedic physical therapists to guarantee anatomic safety.</li>
  <li><strong>Risk-Free Trial:</strong> Test your device for 30 full days at home. If your neck does not feel substantially better, get a 100% refund.</li>
  <li><strong>Direct Specialist Support:</strong> Reach real ergonomic product specialists anytime via WhatsApp or email for sizing and setup guidance.</li>
  <li><strong>Medical-Grade Materials:</strong> Breathable bamboo velvet covers, puncture-resistant TPU bladders, and heavy-duty brass inflation valves.</li>
</ul>`,
  },
  policy: {
    title: "Store Policy & Customer Guarantee",
    excerpt: "Important guidelines and official rules governing purchases, warranty coverage, and customer rights.",
    body: `<div class="rounded-2xl bg-emerald-50/80 border border-emerald-100 p-6 flex flex-col sm:flex-row items-center gap-4 text-emerald-950 mb-8 shadow-2xs">
  <div>
    <h3 class="font-heading text-base font-extrabold m-0">Official Verified Store Guarantee</h3>
    <p class="text-xs text-emerald-800 mt-1 leading-relaxed m-0">
      We stand firmly behind every Cervical Pro orthopedic device. All purchases are backed by 100% genuine warranty, secure checkout, and certified customer support.
    </p>
  </div>
</div>

<h2>1. Overview & Scope</h2>
<p>This policy outlines the official terms and conditions applicable to all orders placed through Cervical Pro. Please read these terms carefully before completing your purchase.</p>

<h2>2. Eligibility & Timelines</h2>
<ul>
  <li><strong>Applicability:</strong> Valid for all confirmed orders placed on the official website.</li>
  <li><strong>Window:</strong> Claims must be initiated within the specified statutory return period.</li>
  <li><strong>Proof of Purchase:</strong> Order ID or registered phone number is required.</li>
</ul>

<h2>3. Customer Support & Inquiries</h2>
<p>For questions or assistance regarding this policy, contact our clinical care team at <a href="mailto:support@cervicalpro.in">support@cervicalpro.in</a> or via WhatsApp.</p>`,
  },
  landing: {
    title: "Spinal Health Revolution Landing",
    excerpt: "Discover clinical-grade at-home neck decompression engineered with orthopedic surgeons.",
    body: `<div class="py-12 px-4 sm:px-8 text-center space-y-4 max-w-3xl mx-auto">
  <span class="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 text-emerald-800 px-3.5 py-1 text-xs font-bold uppercase tracking-wider">
    Clinical Breakthrough
  </span>
  <h1 class="font-heading text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight">
    Instant Cervical Spine Relief in Just 15 Minutes
  </h1>
  <p class="text-slate-600 text-sm sm:text-base leading-relaxed">
    Decompress herniated discs, relieve pinched nerves, and restore natural posture with our physician-engineered traction technology.
  </p>
</div>

<div class="grid grid-cols-1 md:grid-cols-3 gap-6 my-10">
  <div class="rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-2 shadow-xs">
    <div class="font-heading text-3xl font-black text-emerald-600">20°–40°</div>
    <div class="font-bold text-slate-900 text-sm">Natural Lordotic Restoration</div>
    <p class="text-xs text-slate-500">Restores healthy cervical spinal curve to relieve muscular tension.</p>
  </div>
  <div class="rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-2 shadow-xs">
    <div class="font-heading text-3xl font-black text-emerald-600">30 Days</div>
    <div class="font-bold text-slate-900 text-sm">In-Home Risk-Free Trial</div>
    <p class="text-xs text-slate-500">Experience true comfort or return with 100% money back.</p>
  </div>
  <div class="rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-2 shadow-xs">
    <div class="font-heading text-3xl font-black text-emerald-600">50,000+</div>
    <div class="font-bold text-slate-900 text-sm">Relieved Indian Customers</div>
    <p class="text-xs text-slate-500">Trusted by desk workers, drivers, and orthopedic clinics nationwide.</p>
  </div>
</div>`,
  },
  faq: {
    title: "Frequently Asked Questions (FAQ)",
    excerpt: "Answers to common customer questions about Cervical Pro devices, clinical traction, and orders.",
    body: `<h2>General & Clinical Questions</h2>
<h3>How does Cervical Pro neck traction work?</h3>
<p>Cervical Pro uses gentle pneumatic and ergonomic decompression to lift the gravitational pressure of the head off the cervical vertebrae (C1–C7). This expands intervertebral disc spaces, relieves pinched nerve roots, and improves restorative blood flow to tight neck muscles.</p>

<h3>How long should I use the device each day?</h3>
<p>We recommend starting with 10 to 15 minutes once or twice daily. As your cervical spine adapts and neck muscles relax, you may gradually extend sessions up to 20 minutes as comfortable.</p>

<h3>Is it doctor recommended?</h3>
<p>Yes. Our traction curves and anatomical angles are designed in collaboration with orthopedic physiotherapists and spine rehabilitation specialists.</p>

<h2>Orders, Shipping & Returns</h2>
<h3>What is the 30-Day Comfort Guarantee?</h3>
<p>Try your Cervical Pro device at home for 30 full days. If you do not experience noticeable neck decompression and pain relief, return it for a 100% refund with free doorstep reverse pickup.</p>

<h3>How long does delivery take?</h3>
<p>Delivery takes 2 to 4 business days for metro cities and 3 to 5 business days for other urban areas. Live courier tracking is sent via SMS and WhatsApp.</p>

<h3>Is Cash on Delivery (COD) available?</h3>
<p>Yes, Cash on Delivery is available across most serviceable PIN codes in India. We also offer an extra discount when you pay online via UPI or Cards.</p>`,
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
    content: `<h1>Privacy Policy</h1><p>Last updated: January 2025</p><p>At <strong>Cervical Pro</strong> (operated by CervicalPro Healthcare Pvt. Ltd.), we take your personal data privacy seriously. This Privacy Policy outlines how we collect, process, and safeguard your personal details when you browse or make purchases on our platform.</p><h2>1. Information We Collect</h2><ul><li><strong>Contact Details:</strong> Full name, email address, mobile phone number, and delivery address provided during checkout or account registration.</li><li><strong>Order Information:</strong> Products purchased, quantities, pricing, invoice records, and shipping tracking updates.</li><li><strong>Payment Security:</strong> Payment information is processed through RBI-compliant, PCI-DSS Level 1 certified gateways (Razorpay). We never store raw debit/credit card numbers or UPI PINs on our servers.</li><li><strong>Device & Browsing Data:</strong> IP addresses, browser types, and anonymized user behavior for site optimization and security monitoring.</li></ul><h2>2. How We Use Your Information</h2><ul><li>To fulfill, pack, and deliver your orthopedic orders via courier partners.</li><li>To send real-time SMS, WhatsApp, and email order tracking notifications.</li><li>To process refunds, warranty replacements, and customer support inquiries.</li><li>To prevent fraud and maintain the technical security of our storefront.</li></ul><h2>3. Data Sharing & Third-Party Partners</h2><p>We do not sell, rent, or trade your personal data with third-party advertisers. We only share required delivery details with trusted logistics partners (e.g. BlueDart, Delhivery) strictly to facilitate doorstep package delivery.</p><h2>4. Data Rights & Grievance Redressal</h2><p>In accordance with the Digital Personal Data Protection (DPDP) Act of India, you hold the right to request access, correction, or deletion of your personal data stored on our servers. To exercise your rights, contact our Data Grievance Officer at <a href="mailto:support@cervicalpro.in">support@cervicalpro.in</a>.</p>`,
    body: `<h1>Privacy Policy</h1><p>Last updated: January 2025</p><p>At <strong>Cervical Pro</strong> (operated by CervicalPro Healthcare Pvt. Ltd.), we take your personal data privacy seriously. This Privacy Policy outlines how we collect, process, and safeguard your personal details when you browse or make purchases on our platform.</p><h2>1. Information We Collect</h2><ul><li><strong>Contact Details:</strong> Full name, email address, mobile phone number, and delivery address provided during checkout or account registration.</li><li><strong>Order Information:</strong> Products purchased, quantities, pricing, invoice records, and shipping tracking updates.</li><li><strong>Payment Security:</strong> Payment information is processed through RBI-compliant, PCI-DSS Level 1 certified gateways (Razorpay). We never store raw debit/credit card numbers or UPI PINs on our servers.</li><li><strong>Device & Browsing Data:</strong> IP addresses, browser types, and anonymized user behavior for site optimization and security monitoring.</li></ul><h2>2. How We Use Your Information</h2><ul><li>To fulfill, pack, and deliver your orthopedic orders via courier partners.</li><li>To send real-time SMS, WhatsApp, and email order tracking notifications.</li><li>To process refunds, warranty replacements, and customer support inquiries.</li><li>To prevent fraud and maintain the technical security of our storefront.</li></ul><h2>3. Data Sharing & Third-Party Partners</h2><p>We do not sell, rent, or trade your personal data with third-party advertisers. We only share required delivery details with trusted logistics partners (e.g. BlueDart, Delhivery) strictly to facilitate doorstep package delivery.</p><h2>4. Data Rights & Grievance Redressal</h2><p>In accordance with the Digital Personal Data Protection (DPDP) Act of India, you hold the right to request access, correction, or deletion of your personal data stored on our servers. To exercise your rights, contact our Data Grievance Officer at <a href="mailto:support@cervicalpro.in">support@cervicalpro.in</a>.</p>`,
    excerpt: "Read how Cervical Pro protects your personal information, encrypts checkout transactions, and respects customer privacy.",
    status: "published",
    is_published: true,
    template: "policy",
    show_in_navigation: true,
    navigation_label: "Privacy Policy",
    navigation_order: 1,
    seo_title: "Privacy Policy | Cervical Pro",
    seo_description: "Read how Cervical Pro protects your personal data and ensures secure transactions.",
    seo_keywords: ["privacy", "data protection", "security", "cervical pro"],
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
    content: `<h1>Refund & Returns Policy</h1><div class="guarantee-box"><h3>The 30-Day Risk-Free Comfort Guarantee</h3><p>We stand firmly behind the efficacy of our cervical traction and posture devices. Try your product daily for up to 30 days. If you do not experience noticeable spine decompression and pain relief, return it for a 100% refund.</p></div><h2>1. Return Eligibility Criteria</h2><p>To be eligible for our 30-day money-back guarantee, the return request must meet the following guidelines:</p><ul><li>The return request must be initiated within <strong>30 calendar days</strong> from the date of confirmed delivery.</li><li>The product must be in functional condition with all original accessories, carrying bags, hand pumps, and documentation included.</li><li>Proof of purchase (Order Number or registered mobile number) must be provided.</li></ul><h2>2. Step-by-Step Return Process</h2><ol><li><strong>Initiate Request:</strong> Email us at <a href="mailto:support@cervicalpro.in">support@cervicalpro.in</a> or WhatsApp us at +91 98765 43210 with your Order ID and reason for return.</li><li><strong>Doorstep Pickup:</strong> Our team will arrange a reverse courier pickup from your delivery address via Delhivery or BlueDart at zero additional cost to you.</li><li><strong>Inspection & Approval:</strong> Once received at our central warehouse, our technical team inspects the returned item within 24–48 hours.</li><li><strong>Refund Issuance:</strong> Your full refund will be processed back to your original payment method within <strong>5 to 7 business days</strong>.</li></ol><h2>3. Cash on Delivery (COD) Refunds</h2><p>For orders paid via Cash on Delivery, our support team will provide a secure bank transfer or UPI link where your refund will be deposited directly via NEFT/IMPS upon receipt of the returned product.</p><h2>4. Replacements for Manufacturing Defects</h2><p>All Cervical Pro products come with a <strong>1-Year Manufacturing Defect Warranty</strong>. If your inflation pump, air valve, or seams experience any defect within 1 year, we will immediately send a brand-new replacement unit at no cost.</p>`,
    body: `<h1>Refund & Returns Policy</h1><div class="guarantee-box"><h3>The 30-Day Risk-Free Comfort Guarantee</h3><p>We stand firmly behind the efficacy of our cervical traction and posture devices. Try your product daily for up to 30 days. If you do not experience noticeable spine decompression and pain relief, return it for a 100% refund.</p></div><h2>1. Return Eligibility Criteria</h2><p>To be eligible for our 30-day money-back guarantee, the return request must meet the following guidelines:</p><ul><li>The return request must be initiated within <strong>30 calendar days</strong> from the date of confirmed delivery.</li><li>The product must be in functional condition with all original accessories, carrying bags, hand pumps, and documentation included.</li><li>Proof of purchase (Order Number or registered mobile number) must be provided.</li></ul><h2>2. Step-by-Step Return Process</h2><ol><li><strong>Initiate Request:</strong> Email us at <a href="mailto:support@cervicalpro.in">support@cervicalpro.in</a> or WhatsApp us at +91 98765 43210 with your Order ID and reason for return.</li><li><strong>Doorstep Pickup:</strong> Our team will arrange a reverse courier pickup from your delivery address via Delhivery or BlueDart at zero additional cost to you.</li><li><strong>Inspection & Approval:</strong> Once received at our central warehouse, our technical team inspects the returned item within 24–48 hours.</li><li><strong>Refund Issuance:</strong> Your full refund will be processed back to your original payment method within <strong>5 to 7 business days</strong>.</li></ol><h2>3. Cash on Delivery (COD) Refunds</h2><p>For orders paid via Cash on Delivery, our support team will provide a secure bank transfer or UPI link where your refund will be deposited directly via NEFT/IMPS upon receipt of the returned product.</p><h2>4. Replacements for Manufacturing Defects</h2><p>All Cervical Pro products come with a <strong>1-Year Manufacturing Defect Warranty</strong>. If your inflation pump, air valve, or seams experience any defect within 1 year, we will immediately send a brand-new replacement unit at no cost.</p>`,
    excerpt: "Understand Cervical Pro's 30-day risk-free home trial, hassle-free returns, and full refund policy for all orthopedic wellness devices.",
    status: "published",
    is_published: true,
    template: "policy",
    show_in_navigation: true,
    navigation_label: "Refund Policy",
    navigation_order: 2,
    seo_title: "Refund & Returns Policy | Cervical Pro",
    seo_description: "30-day risk-free trial, doorstep reverse pickup, and full refund guarantee on Cervical Pro devices.",
    seo_keywords: ["refund policy", "30 day guarantee", "returns", "money back"],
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
    content: `<h1>Shipping Policy</h1><div class="shipping-highlights"><p><strong>FREE Express Shipping</strong> on all orders above ₹999 across India.<br>Orders dispatched within <strong>24 to 48 business hours</strong> with live courier tracking via SMS & WhatsApp.</p></div><h2>1. Order Processing & Dispatch Timelines</h2><p>All confirmed orders placed on <strong>Cervical Pro</strong> are carefully inspected, hygienically sealed, and dispatched from our primary fulfillment center in Mumbai within <strong>24 to 48 business hours</strong> (excluding Sundays and national holidays).</p><p>Orders received before 12:00 PM IST on weekdays are typically processed and handed over to our courier partners on the same day for expedited transit.</p><h2>2. Shipping Rates & Thresholds</h2><ul><li><strong>Free Express Shipping:</strong> Available on all orders with a net subtotal of <strong>₹999 or higher</strong> across all serviceable PIN codes in India.</li><li><strong>Standard Flat Rate:</strong> A nominal shipping fee of <strong>₹79</strong> is applicable on orders under ₹999 to cover courier handling.</li><li><strong>Express Shipping:</strong> Express air shipping is available for <strong>₹149</strong> for 1-2 day delivery in metro cities.</li></ul><h2>3. Estimated Delivery Times by Region</h2><ul><li><strong>Metro Cities (Mumbai, Delhi-NCR, Bengaluru, Chennai, Hyderabad, Kolkata):</strong> 2 to 4 Business Days</li><li><strong>Tier 2 & Tier 3 Cities (Pune, Jaipur, Lucknow, Ahmedabad, Chandigarh, etc.):</strong> 3 to 5 Business Days</li><li><strong>Remote & Special Zones (J&K, Ladakh, North-East):</strong> 5 to 8 Business Days</li></ul><h2>4. Live Tracking & Courier Updates</h2><p>As soon as your shipment is scanned by our courier partners (BlueDart, Delhivery, Shiprocket), an automated confirmation message containing your tracking link and AWB number will be sent via SMS and Email. You can also view live status updates at any time on our Track Order portal.</p><h2>5. Damaged or Tampered Shipments</h2><p>If you receive a package that appears visibly damaged or opened, please take photos immediately and refuse delivery or notify our support team within 24 hours at <a href="mailto:support@cervicalpro.in">support@cervicalpro.in</a>. We will dispatch a priority replacement without delay.</p>`,
    body: `<h1>Shipping Policy</h1><div class="shipping-highlights"><p><strong>FREE Express Shipping</strong> on all orders above ₹999 across India.<br>Orders dispatched within <strong>24 to 48 business hours</strong> with live courier tracking via SMS & WhatsApp.</p></div><h2>1. Order Processing & Dispatch Timelines</h2><p>All confirmed orders placed on <strong>Cervical Pro</strong> are carefully inspected, hygienically sealed, and dispatched from our primary fulfillment center in Mumbai within <strong>24 to 48 business hours</strong> (excluding Sundays and national holidays).</p><p>Orders received before 12:00 PM IST on weekdays are typically processed and handed over to our courier partners on the same day for expedited transit.</p><h2>2. Shipping Rates & Thresholds</h2><ul><li><strong>Free Express Shipping:</strong> Available on all orders with a net subtotal of <strong>₹999 or higher</strong> across all serviceable PIN codes in India.</li><li><strong>Standard Flat Rate:</strong> A nominal shipping fee of <strong>₹79</strong> is applicable on orders under ₹999 to cover courier handling.</li><li><strong>Express Shipping:</strong> Express air shipping is available for <strong>₹149</strong> for 1-2 day delivery in metro cities.</li></ul><h2>3. Estimated Delivery Times by Region</h2><ul><li><strong>Metro Cities (Mumbai, Delhi-NCR, Bengaluru, Chennai, Hyderabad, Kolkata):</strong> 2 to 4 Business Days</li><li><strong>Tier 2 & Tier 3 Cities (Pune, Jaipur, Lucknow, Ahmedabad, Chandigarh, etc.):</strong> 3 to 5 Business Days</li><li><strong>Remote & Special Zones (J&K, Ladakh, North-East):</strong> 5 to 8 Business Days</li></ul><h2>4. Live Tracking & Courier Updates</h2><p>As soon as your shipment is scanned by our courier partners (BlueDart, Delhivery, Shiprocket), an automated confirmation message containing your tracking link and AWB number will be sent via SMS and Email. You can also view live status updates at any time on our Track Order portal.</p><h2>5. Damaged or Tampered Shipments</h2><p>If you receive a package that appears visibly damaged or opened, please take photos immediately and refuse delivery or notify our support team within 24 hours at <a href="mailto:support@cervicalpro.in">support@cervicalpro.in</a>. We will dispatch a priority replacement without delay.</p>`,
    excerpt: "Free express shipping across India on orders over ₹999. Fast 2-4 day delivery with live tracking.",
    status: "published",
    is_published: true,
    template: "policy",
    show_in_navigation: true,
    navigation_label: "Shipping Policy",
    navigation_order: 3,
    seo_title: "Shipping & Delivery Policy | Cervical Pro",
    seo_description: "Express delivery timelines, free shipping thresholds, and courier tracking details for Cervical Pro.",
    seo_keywords: ["shipping", "express delivery", "courier tracking", "free shipping"],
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
    content: `<h1>Terms of Service</h1><p>Welcome to <strong>Cervical Pro</strong>. By accessing our website, creating an account, or placing an order, you agree to be bound by the following Terms & Conditions.</p><div class="medical-disclaimer"><p><strong>Important Orthopedic & Wellness Disclaimer:</strong> Cervical Pro products are supportive physical wellness devices designed for at-home cervical traction, muscle relaxation, and posture alignment. They are not intended to diagnose, cure, or substitute professional medical treatment or surgery. If you have active cervical spine fractures, recent spinal surgery, or severe acute trauma, please consult your orthopedic physician before use.</p></div><h2>1. Product Pricing & Taxes</h2><p>All product prices listed on the storefront are denominated in <strong>Indian Rupees (INR)</strong> and are inclusive of statutory Central and State Goods & Services Tax (GST 18%). We reserve the right to modify promotional pricing or discount codes at any time without prior notice.</p><h2>2. Order Acceptance & Right of Cancellation</h2><p>Receipt of an order confirmation number does not constitute a legal contract of sale until the product is dispatched from our fulfillment facility. In the rare event of inventory inaccuracy or courier non-serviceability, we reserve the right to cancel the order and issue an immediate 100% refund.</p><h2>3. Intellectual Property Rights</h2><p>All logos, product photography, trademarks, descriptive copy, and graphic assets displayed on this website are the proprietary property of <strong>CervicalPro Healthcare Pvt. Ltd.</strong> Unauthorized reproduction or distribution is strictly prohibited.</p><h2>4. Limitation of Liability</h2><p>To the maximum extent permitted by applicable law, Cervical Pro shall not be liable for any indirect, incidental, or consequential damages resulting from the improper or non-prescribed use of its orthopedic traction devices.</p>`,
    body: `<h1>Terms of Service</h1><p>Welcome to <strong>Cervical Pro</strong>. By accessing our website, creating an account, or placing an order, you agree to be bound by the following Terms & Conditions.</p><div class="medical-disclaimer"><p><strong>Important Orthopedic & Wellness Disclaimer:</strong> Cervical Pro products are supportive physical wellness devices designed for at-home cervical traction, muscle relaxation, and posture alignment. They are not intended to diagnose, cure, or substitute professional medical treatment or surgery. If you have active cervical spine fractures, recent spinal surgery, or severe acute trauma, please consult your orthopedic physician before use.</p></div><h2>1. Product Pricing & Taxes</h2><p>All product prices listed on the storefront are denominated in <strong>Indian Rupees (INR)</strong> and are inclusive of statutory Central and State Goods & Services Tax (GST 18%). We reserve the right to modify promotional pricing or discount codes at any time without prior notice.</p><h2>2. Order Acceptance & Right of Cancellation</h2><p>Receipt of an order confirmation number does not constitute a legal contract of sale until the product is dispatched from our fulfillment facility. In the rare event of inventory inaccuracy or courier non-serviceability, we reserve the right to cancel the order and issue an immediate 100% refund.</p><h2>3. Intellectual Property Rights</h2><p>All logos, product photography, trademarks, descriptive copy, and graphic assets displayed on this website are the proprietary property of <strong>CervicalPro Healthcare Pvt. Ltd.</strong> Unauthorized reproduction or distribution is strictly prohibited.</p><h2>4. Limitation of Liability</h2><p>To the maximum extent permitted by applicable law, Cervical Pro shall not be liable for any indirect, incidental, or consequential damages resulting from the improper or non-prescribed use of its orthopedic traction devices.</p>`,
    excerpt: "Terms of service, medical wellness disclaimer, pricing policies, and customer conditions for Cervical Pro.",
    status: "published",
    is_published: true,
    template: "policy",
    show_in_navigation: true,
    navigation_label: "Terms of Service",
    navigation_order: 4,
    seo_title: "Terms of Service | Cervical Pro",
    seo_description: "Terms and conditions of use, medical disclaimer, and customer rights for Cervical Pro platform.",
    seo_keywords: ["terms of service", "conditions", "legal", "medical disclaimer"],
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
    content: `<h1>About Cervical Pro</h1><h2>Re-engineering Spinal Decompression for Modern Living</h2><p>Founded by orthopedic biomechanics researchers and physiotherapists, Cervical Pro is dedicated to delivering clinical-grade cervical traction and spinal decompression therapy directly into Indian households.</p><h3>Origin Story: The Modern Postural Epidemic</h3><p>In an era dominated by hours of forward-head desk posture and smartphone scrolling, cervical spine compression has reached epidemic levels across India. Traditional physiotherapy clinics offer effective traction machines, but regular clinic visits are time-consuming and expensive.</p><p>Cervical Pro was born out of biomedical collaboration with practicing physical therapists. Our mission was to miniaturize clinical cervical decompression mechanics into safe, ergonomic, and durable home-use devices that anyone can operate in 15 minutes a day.</p><h3>Clinical Decompression Principles</h3><p>Every Cervical Pro product undergoes rigorous structural stress testing and pressure distribution mapping to ensure it cradles the occiput and restores the natural 20–40 degree lordotic curve safely.</p><h3>Our Core Clinical Commitments</h3><ul><li><strong>Physician-Vetted:</strong> We develop ergonomic angles alongside orthopedic physical therapists to guarantee anatomic safety.</li><li><strong>Risk-Free Trial:</strong> Test your device for 30 full days at home. If your neck does not feel substantially better, get a 100% refund.</li><li><strong>Direct Specialist Support:</strong> Reach real ergonomic product specialists anytime via WhatsApp or email for sizing and setup guidance.</li><li><strong>Medical-Grade Materials:</strong> Breathable bamboo velvet covers, puncture-resistant TPU bladders, and heavy-duty brass inflation valves.</li></ul>`,
    body: `<h1>About Cervical Pro</h1><h2>Re-engineering Spinal Decompression for Modern Living</h2><p>Founded by orthopedic biomechanics researchers and physiotherapists, Cervical Pro is dedicated to delivering clinical-grade cervical traction and spinal decompression therapy directly into Indian households.</p><h3>Origin Story: The Modern Postural Epidemic</h3><p>In an era dominated by hours of forward-head desk posture and smartphone scrolling, cervical spine compression has reached epidemic levels across India. Traditional physiotherapy clinics offer effective traction machines, but regular clinic visits are time-consuming and expensive.</p><p>Cervical Pro was born out of biomedical collaboration with practicing physical therapists. Our mission was to miniaturize clinical cervical decompression mechanics into safe, ergonomic, and durable home-use devices that anyone can operate in 15 minutes a day.</p><h3>Clinical Decompression Principles</h3><p>Every Cervical Pro product undergoes rigorous structural stress testing and pressure distribution mapping to ensure it cradles the occiput and restores the natural 20–40 degree lordotic curve safely.</p><h3>Our Core Clinical Commitments</h3><ul><li><strong>Physician-Vetted:</strong> We develop ergonomic angles alongside orthopedic physical therapists to guarantee anatomic safety.</li><li><strong>Risk-Free Trial:</strong> Test your device for 30 full days at home. If your neck does not feel substantially better, get a 100% refund.</li><li><strong>Direct Specialist Support:</strong> Reach real ergonomic product specialists anytime via WhatsApp or email for sizing and setup guidance.</li><li><strong>Medical-Grade Materials:</strong> Breathable bamboo velvet covers, puncture-resistant TPU bladders, and heavy-duty brass inflation valves.</li></ul>`,
    excerpt: "Learn about Cervical Pro's clinical mission, orthopedic engineering, and doctor-recommended neck pain relief solutions.",
    status: "published",
    is_published: true,
    template: "default",
    show_in_navigation: true,
    navigation_label: "About Us",
    navigation_order: 5,
    seo_title: "About Us | Cervical Pro Orthopedic Care",
    seo_description: "Discover Cervical Pro's clinical mission, physician-approved traction engineering, and team.",
    seo_keywords: ["about us", "cervical pro", "spinal health", "orthopedic engineering"],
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
    content: `<h1>Frequently Asked Questions</h1><p>Find answers to common questions about cervical traction, device usage, shipping, and returns.</p><h2>General & Clinical Questions</h2><h3>How does Cervical Pro neck traction work?</h3><p>Cervical Pro uses gentle pneumatic and ergonomic decompression to lift the gravitational pressure of the head off the cervical vertebrae (C1–C7). This expands intervertebral disc spaces, relieves pinched nerve roots, and improves restorative blood flow to tight neck muscles.</p><h3>How long should I use the device each day?</h3><p>We recommend starting with 10 to 15 minutes once or twice daily. As your cervical spine adapts and neck muscles relax, you may gradually extend sessions up to 20 minutes as comfortable.</p><h3>Is it doctor recommended?</h3><p>Yes. Our traction curves and anatomical angles are designed in collaboration with orthopedic physiotherapists and spine rehabilitation specialists.</p><h2>Orders, Shipping & Returns</h2><h3>What is the 30-Day Comfort Guarantee?</h3><p>Try your Cervical Pro device at home for 30 full days. If you do not experience noticeable neck decompression and pain relief, return it for a 100% refund with free doorstep reverse pickup.</p><h3>How long does delivery take?</h3><p>Delivery takes 2 to 4 business days for metro cities and 3 to 5 business days for other urban areas. Live courier tracking is sent via SMS and WhatsApp.</p><h3>Is Cash on Delivery (COD) available?</h3><p>Yes, Cash on Delivery is available across most serviceable PIN codes in India. We also offer an extra discount when you pay online via UPI or Cards.</p>`,
    body: `<h1>Frequently Asked Questions</h1><p>Find answers to common questions about cervical traction, device usage, shipping, and returns.</p><h2>General & Clinical Questions</h2><h3>How does Cervical Pro neck traction work?</h3><p>Cervical Pro uses gentle pneumatic and ergonomic decompression to lift the gravitational pressure of the head off the cervical vertebrae (C1–C7). This expands intervertebral disc spaces, relieves pinched nerve roots, and improves restorative blood flow to tight neck muscles.</p><h3>How long should I use the device each day?</h3><p>We recommend starting with 10 to 15 minutes once or twice daily. As your cervical spine adapts and neck muscles relax, you may gradually extend sessions up to 20 minutes as comfortable.</p><h3>Is it doctor recommended?</h3><p>Yes. Our traction curves and anatomical angles are designed in collaboration with orthopedic physiotherapists and spine rehabilitation specialists.</p><h2>Orders, Shipping & Returns</h2><h3>What is the 30-Day Comfort Guarantee?</h3><p>Try your Cervical Pro device at home for 30 full days. If you do not experience noticeable neck decompression and pain relief, return it for a 100% refund with free doorstep reverse pickup.</p><h3>How long does delivery take?</h3><p>Delivery takes 2 to 4 business days for metro cities and 3 to 5 business days for other urban areas. Live courier tracking is sent via SMS and WhatsApp.</p><h3>Is Cash on Delivery (COD) available?</h3><p>Yes, Cash on Delivery is available across most serviceable PIN codes in India. We also offer an extra discount when you pay online via UPI or Cards.</p>`,
    excerpt: "Frequently asked questions about Cervical Pro traction devices, safe daily usage, shipping, and 30-day money back guarantee.",
    status: "published",
    is_published: true,
    template: "faq",
    show_in_navigation: true,
    navigation_label: "FAQ",
    navigation_order: 6,
    seo_title: "Frequently Asked Questions | Cervical Pro",
    seo_description: "Everything you need to know about Cervical Pro devices, clinical traction, and orders.",
    seo_keywords: ["faq", "frequently asked questions", "cervical traction", "usage help"],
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
