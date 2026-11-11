import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { queryKeys } from "@/config/queryKeys";
import type { PageContent } from "@/types/database";

export interface UpsertPagePayload {
  id?: string;
  slug: string;
  title: string;
  body: string;
  meta_title?: string | null;
  meta_description?: string | null;
  is_published?: boolean;
  category?: string | null;
  template?: string | null;
  excerpt?: string | null;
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
    id: "standard",
    label: "Standard Document",
    description: "Clean typography with structured headings and body text.",
  },
  {
    id: "faq",
    label: "FAQ / Accordion",
    description: "Question and answer sections formatted for easy reading.",
  },
  {
    id: "story",
    label: "Company Story & Mission",
    description: "Brand narrative layout with clinical milestones and highlights.",
  },
  {
    id: "warranty",
    label: "Warranty & Guarantee",
    description: "Risk-free trial terms, return steps, and warranty coverage.",
  },
  {
    id: "blank",
    label: "Blank Canvas",
    description: "Start with an empty document to craft custom layouts.",
  },
] as const;

export const TEMPLATE_STARTERS: Record<string, { title: string; excerpt: string; body: string }> = {
  standard: {
    title: "New Policy Document",
    excerpt: "Important guidelines and official rules governing purchases and usage.",
    body: `<h2>1. Overview & Scope</h2>
<p>This policy outlines the principles and standards applicable to all customers of Cervical Pro. Please read these terms carefully before completing your order.</p>

<h2>2. Key Guidelines</h2>
<ul>
  <li><strong>Eligibility:</strong> Applicable to all orders placed through the official website.</li>
  <li><strong>Timelines:</strong> Actions must be initiated within the specified window.</li>
  <li><strong>Verification:</strong> Proof of purchase (Order ID) is required for all inquiries.</li>
</ul>

<h2>3. Contact & Inquiries</h2>
<p>For questions or assistance regarding this policy, reach our support team at <a href="mailto:support@cervicalpro.com">support@cervicalpro.com</a> or via WhatsApp.</p>`,
  },
  faq: {
    title: "Frequently Asked Questions (FAQ)",
    excerpt: "Answers to common customer questions about Cervical Pro devices, clinical traction, and orders.",
    body: `<h2>Frequently Asked Questions</h2>
<p>Find instant answers to the most common questions regarding our orthopedic devices, usage safety, and express delivery.</p>

<h3>How does cervical traction relieve neck pain?</h3>
<p>Cervical traction gently elongates the cervical spine (C1–C7), separating compressed intervertebral discs and relieving pressure on pinched cervical nerve roots. This restores natural blood circulation and releases chronic muscular tension.</p>

<h3>How long should I use the Cervical Pro device each day?</h3>
<p>We recommend starting with 10 to 15 minutes once per day for the first week. Once your neck adjusts, you may increase to 15 to 20 minutes up to twice daily.</p>

<h3>Is this safe for severe cervical spondylosis or herniated discs?</h3>
<p>Our devices are designed with orthopedic physiotherapists for safe at-home decompression. However, if you have acute cervical fractures, recent spinal surgery, or severe osteoporosis, consult your physician before use.</p>

<h3>What is your 30-Day In-Home Trial?</h3>
<p>You can try any Cervical Pro device at home for 30 full days. If you do not experience noticeable relief, simply return it for a 100% refund.</p>`,
  },
  story: {
    title: "Our Story & Clinical Mission",
    excerpt: "Why we founded Cervical Pro and our mission to provide doctor-engineered spinal wellness.",
    body: `<h2>Re-engineering Spinal Decompression for Modern Living</h2>
<p>Cervical Pro was founded by orthopedic researchers and biomechanical physiotherapists with one uncompromising mission: to make clinical-grade cervical spine decompression accessible to everyone at home.</p>

<h3>The Problem: Modern Postural Epidemic</h3>
<p>With millions of people spending 8+ hours daily hunched over smartphones and laptops, forward head posture ("tech-neck") causes up to 27 kg of compressive stress on the cervical vertebrae. Clinic-based physiotherapy is effective, but requires costly, time-consuming weekly visits.</p>

<h3>Our Solution: Clinically Safe Home Traction</h3>
<p>We miniaturized clinical clinic decompression mechanics into safe, lightweight, ergonomic at-home devices that restore the natural 20° to 40° cervical lordotic curve in just 15 minutes a day.</p>

<h3>Our Clinical Commitments</h3>
<ul>
  <li><strong>Physician-Vetted:</strong> Tested and certified by orthopedic physical therapists.</li>
  <li><strong>Hypoallergenic Materials:</strong> Skin-safe breathable velvet lining and medical-grade TPU bladders.</li>
  <li><strong>100% Risk-Free:</strong> Backed by an unconditional 30-Day In-Home Trial Guarantee.</li>
</ul>`,
  },
  warranty: {
    title: "30-Day Risk-Free Trial & Return Policy",
    excerpt: "Understand our 30-day in-home trial, doorstep reverse pickup, and 100% money-back guarantee.",
    body: `<div class="rounded-2xl bg-emerald-50/80 border border-emerald-100 p-6 flex flex-col sm:flex-row items-center gap-4 text-emerald-950 mb-8 shadow-2xs">
  <div>
    <h3 class="font-heading text-base font-extrabold m-0">The 30-Day Risk-Free Comfort Guarantee</h3>
    <p class="text-xs text-emerald-800 mt-1 leading-relaxed m-0">
      We stand firmly behind the efficacy of our cervical traction and posture devices. Try your product daily for up to 30 days. If you do not experience noticeable spine decompression and pain relief, return it for a 100% refund.
    </p>
  </div>
</div>

<h2>1. Return Eligibility Criteria</h2>
<p>To be eligible for our 30-day money-back guarantee, the return request must meet the following guidelines:</p>
<ul>
  <li>The return request must be initiated within <strong>30 calendar days</strong> from the date of confirmed delivery.</li>
  <li>The product must be in functional condition with all original accessories, carrying bags, hand pumps, and documentation included.</li>
  <li>Proof of purchase (Order Number or registered mobile number) must be provided.</li>
</ul>

<h2>2. Step-by-Step Return Process</h2>
<ol>
  <li><strong>Initiate Request:</strong> Email us at <a href="mailto:support@cervicalpro.com">support@cervicalpro.com</a> or WhatsApp us at <a href="https://wa.me/919876543210">+91 98765 43210</a> with your Order ID (e.g. <code>ORD-729415</code>) and reason for return.</li>
  <li><strong>Doorstep Pickup:</strong> Our team will arrange a reverse courier pickup from your delivery address via Delhivery or BlueDart at zero additional cost to you.</li>
  <li><strong>Inspection & Approval:</strong> Once received at our central warehouse, our technical team inspects the returned item within 24–48 hours.</li>
  <li><strong>Refund Issuance:</strong> Your full refund will be processed back to your original payment method within <strong>5 to 7 business days</strong>.</li>
</ol>

<h2>3. Cash on Delivery (COD) Refunds</h2>
<p>For orders paid via Cash on Delivery, our support team will provide a secure bank account or UPI link where your refund will be deposited directly via NEFT/IMPS upon receipt of the returned product.</p>

<h2>4. Replacements for Manufacturing Defects</h2>
<p>All Cervical Pro products come with a <strong>1-Year Manufacturing Defect Warranty</strong>. If your inflation pump, air valve, or seams experience any defect within 1 year, we will immediately send a brand-new replacement unit at no cost.</p>`,
  },
  blank: {
    title: "Untitled Page",
    excerpt: "",
    body: `<p>Start writing your page content here...</p>`,
  },
};

export const DEFAULT_PAGES: PageContent[] = [
  {
    id: "page-about",
    slug: "about",
    title: "About Cervical Pro",
    body: `<h2>Re-engineering Spinal Decompression for Modern Living</h2>
<p>Founded by orthopedic biomechanics researchers and physiotherapists, Cervical Pro is dedicated to delivering clinical-grade cervical traction and spinal decompression therapy directly into Indian households.</p>

<h3>Origin Story: The Modern Postural Epidemic</h3>
<p>In an era dominated by hours of forward-head desk posture and smartphone scrolling, cervical spine compression has reached epidemic levels across India. Traditional physiotherapy clinics offer effective traction machines, but regular clinic visits are time-consuming and expensive.</p>
<p>Cervical Pro was born out of biomedical collaboration with practicing physical therapists. Our mission was to miniaturize clinical cervical decompression mechanics into safe, ergonomic, and durable home-use devices that anyone can operate in 15 minutes a day.</p>

<h3>Clinical Decompression Principles</h3>
<p>Every Cervical Pro product undergoes rigorous structural stress testing and pressure distribution mapping to ensure it cradles the occiput and restores the natural 20–40 degree lordotic curve safely.</p>

<h3>Our Core Clinical Commitments</h3>
<ul>
  <li><strong>Physician-Vetted:</strong> We develop ergonomic angles alongside orthopedic physical therapists to guarantee anatomic safety.</li>
  <li><strong>Risk-Free Trial:</strong> Test your device for 30 full days at home. If your neck does not feel substantially better, get a 100% refund.</li>
  <li><strong>Direct Specialist Support:</strong> Reach real ergonomic product specialists anytime via WhatsApp or email for sizing and setup guidance.</li>
  <li><strong>Medical-Grade Materials:</strong> Breathable bamboo velvet covers, puncture-resistant TPU bladders, and heavy-duty brass inflation valves.</li>
</ul>`,
    meta_title: "About Us | Cervical Pro Orthopedic Care",
    meta_description: "Learn about Cervical Pro's clinical mission and orthopedic neck traction innovations.",
    is_published: true,
    category: "company",
    template: "story",
    excerpt: "Doctor-engineered spinal decompression therapy developed with leading orthopedic specialists.",
    updated_at: new Date().toISOString(),
    updated_by: null,
  },
  {
    id: "page-shipping",
    slug: "shipping-policy",
    title: "Shipping & Express Delivery Policy",
    body: `<div class="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-2xl bg-emerald-50/80 border border-emerald-100 p-5 text-center mb-8 shadow-2xs">
  <div class="space-y-1">
    <span class="font-heading text-base font-extrabold text-emerald-950 block">FREE Shipping</span>
    <span class="text-xs text-emerald-800">On all orders above ₹999</span>
  </div>
  <div class="space-y-1 sm:border-x sm:border-emerald-200/80">
    <span class="font-heading text-base font-extrabold text-emerald-950 block">24–48 Hours</span>
    <span class="text-xs text-emerald-800">Fast order dispatch window</span>
  </div>
  <div class="space-y-1">
    <span class="font-heading text-base font-extrabold text-emerald-950 block">Live Courier Tracking</span>
    <span class="text-xs text-emerald-800">Instant SMS & Email updates</span>
  </div>
</div>

<h2>1. Order Processing & Dispatch Timelines</h2>
<p>All confirmed orders placed on <strong>CervicalPro.com</strong> are carefully inspected, hygienically sealed, and dispatched from our primary fulfillment center in Mumbai within <strong>24 to 48 business hours</strong> (excluding Sundays and national holidays).</p>
<p>Orders received before 12:00 PM IST on weekdays are typically processed and handed over to our courier partners on the same day for expedited transit.</p>

<h2>2. Shipping Rates & Thresholds</h2>
<ul>
  <li><strong>Free Express Shipping:</strong> Available on all orders with a net subtotal of <strong>₹999 or higher</strong> across all serviceable PIN codes in India.</li>
  <li><strong>Standard Flat Rate:</strong> A nominal shipping fee of <strong>₹99</strong> is applicable on orders under ₹999 to cover courier handling.</li>
</ul>

<h2>3. Estimated Delivery Times by Region</h2>
<div class="overflow-x-auto my-4">
  <table class="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
    <thead class="bg-slate-100/80 text-slate-900 font-bold">
      <tr>
        <th class="p-3">Destination Region</th>
        <th class="p-3">Estimated Transit Window</th>
        <th class="p-3">Delivery Partner</th>
      </tr>
    </thead>
    <tbody class="divide-y divide-slate-100">
      <tr>
        <td class="p-3 font-semibold text-slate-800">Metro Cities (Mumbai, Delhi-NCR, Bangalore, etc.)</td>
        <td class="p-3">2 to 3 Business Days</td>
        <td class="p-3">BlueDart / Delhivery Air</td>
      </tr>
      <tr>
        <td class="p-3 font-semibold text-slate-800">Tier 2 & Tier 3 Cities / Urban Centers</td>
        <td class="p-3">3 to 5 Business Days</td>
        <td class="p-3">Shiprocket / Delhivery Surface</td>
      </tr>
      <tr>
        <td class="p-3 font-semibold text-slate-800">North-East, J&K, Remote PIN Codes</td>
        <td class="p-3">5 to 7 Business Days</td>
        <td class="p-3">India Post Speed Post / DTDC</td>
      </tr>
    </tbody>
  </table>
</div>

<h2>4. Live Tracking & Courier Updates</h2>
<p>As soon as your shipment is scanned by the courier partner, an automated confirmation message containing your tracking link and AWB number will be sent via SMS and Email. You can also view live status updates at any time on our Track Order portal.</p>

<h2>5. Damaged or Tampered Shipments</h2>
<p>If you receive a package that appears visibly damaged or opened, please take photos immediately and refuse delivery or notify our support team within 24 hours at <a href="mailto:support@cervicalpro.com">support@cervicalpro.com</a>. We will immediately dispatch a priority replacement without delay.</p>`,
    meta_title: "Shipping Policy | Fast Delivery Across India",
    meta_description: "Free shipping and express delivery details for all Cervical Pro orders.",
    is_published: true,
    category: "policy",
    template: "standard",
    excerpt: "Same-day dispatch, free delivery over ₹999, and metro transit times within 2-3 business days.",
    updated_at: new Date().toISOString(),
    updated_by: null,
  },
  {
    id: "page-refund",
    slug: "refund-policy",
    title: "30-Day Money Back & Return Policy",
    body: `<div class="rounded-2xl bg-emerald-50/80 border border-emerald-100 p-6 flex flex-col sm:flex-row items-center gap-4 text-emerald-950 mb-8 shadow-2xs">
  <div>
    <h3 class="font-heading text-base font-extrabold m-0">The 30-Day Risk-Free Comfort Guarantee</h3>
    <p class="text-xs text-emerald-800 mt-1 leading-relaxed m-0">
      We stand firmly behind the efficacy of our cervical traction and posture devices. Try your product daily for up to 30 days. If you do not experience noticeable spine decompression and pain relief, return it for a 100% refund.
    </p>
  </div>
</div>

<h2>1. Return Eligibility Criteria</h2>
<p>To be eligible for our 30-day money-back guarantee, the return request must meet the following guidelines:</p>
<ul>
  <li>The return request must be initiated within <strong>30 calendar days</strong> from the date of confirmed delivery.</li>
  <li>The product must be in functional condition with all original accessories, carrying bags, hand pumps, and documentation included.</li>
  <li>Proof of purchase (Order Number or registered mobile number) must be provided.</li>
</ul>

<h2>2. Step-by-Step Return Process</h2>
<ol>
  <li><strong>Initiate Request:</strong> Email us at <a href="mailto:support@cervicalpro.com">support@cervicalpro.com</a> or WhatsApp us at <a href="https://wa.me/919876543210">+91 98765 43210</a> with your Order ID (e.g. <code>ORD-729415</code>) and reason for return.</li>
  <li><strong>Doorstep Pickup:</strong> Our team will arrange a reverse courier pickup from your delivery address via Delhivery or BlueDart at zero additional cost to you.</li>
  <li><strong>Inspection & Approval:</strong> Once received at our central warehouse, our technical team inspects the returned item within 24–48 hours.</li>
  <li><strong>Refund Issuance:</strong> Your full refund will be processed back to your original payment method within <strong>5 to 7 business days</strong>.</li>
</ol>

<h2>3. Cash on Delivery (COD) Refunds</h2>
<p>For orders paid via Cash on Delivery, our support team will provide a secure bank account or UPI link where your refund will be deposited directly via NEFT/IMPS upon receipt of the returned product.</p>

<h2>4. Replacements for Manufacturing Defects</h2>
<p>All Cervical Pro products come with a <strong>1-Year Manufacturing Defect Warranty</strong>. If your inflation pump, air valve, or seams experience any defect within 1 year, we will immediately send a brand-new replacement unit at no cost.</p>`,
    meta_title: "30-Day Money Back Guarantee & Return Policy | Cervical Pro",
    meta_description: "Understand Cervical Pro's 30-day risk-free home trial, hassle-free returns, and full refund policy for all orthopedic wellness devices.",
    is_published: true,
    category: "policy",
    template: "warranty",
    excerpt: "100% risk-free 30-day in-home trial, doorstep reverse pickup, and instant 48-hour refunds.",
    updated_at: new Date().toISOString(),
    updated_by: null,
  },
  {
    id: "page-privacy",
    slug: "privacy-policy",
    title: "Privacy & Data Protection Policy",
    body: `<p>At <strong>Cervical Pro</strong> (operated by Netrava Wellness Labs Pvt. Ltd.), we take your personal data privacy seriously. This Privacy Policy outlines how we collect, process, and safeguard your personal details when you browse or make purchases on our platform.</p>

<h2>1. Information We Collect</h2>
<ul>
  <li><strong>Contact Details:</strong> Full name, email address, mobile phone number, and delivery address provided during checkout or account registration.</li>
  <li><strong>Order Information:</strong> Products purchased, quantities, pricing, invoice records, and shipping tracking updates.</li>
  <li><strong>Payment Security:</strong> Payment information is processed through RBI-compliant, PCI-DSS Level 1 certified gateways (Razorpay). We never store raw debit/credit card numbers or UPI PINs on our servers.</li>
  <li><strong>Device & Browsing Data:</strong> IP addresses, browser types, and anonymized user behavior for site optimization and security monitoring.</li>
</ul>

<h2>2. How We Use Your Information</h2>
<ul>
  <li>To fulfill, pack, and deliver your orthopedic orders via courier partners.</li>
  <li>To send real-time SMS, WhatsApp, and email order tracking notifications.</li>
  <li>To process refunds, warranty replacements, and customer support inquiries.</li>
  <li>To prevent fraud and maintain the technical security of our storefront.</li>
</ul>

<h2>3. Data Sharing & Third-Party Partners</h2>
<p>We do not sell, rent, or trade your personal data with third-party advertisers. We only share required delivery details with trusted logistics partners (e.g. BlueDart, Delhivery) strictly to facilitate doorstep package delivery.</p>

<h2>4. Data Rights & Grievance Redressal</h2>
<p>In accordance with the Digital Personal Data Protection (DPDP) Act of India, you hold the right to request access, correction, or deletion of your personal data stored on our servers. To exercise your rights, contact our Data Grievance Officer at <a href="mailto:support@cervicalpro.com">support@cervicalpro.com</a>.</p>`,
    meta_title: "Privacy & Data Protection Policy | Cervical Pro",
    meta_description: "Read how Cervical Pro protects your personal information, encrypts checkout transactions, and respects customer privacy.",
    is_published: true,
    category: "policy",
    template: "standard",
    excerpt: "Compliant with India's DPDPA, 256-bit SSL checkout encryption, and zero third-party data selling.",
    updated_at: new Date().toISOString(),
    updated_by: null,
  },
  {
    id: "page-terms",
    slug: "terms",
    title: "Terms & Conditions of Service",
    body: `<p>Welcome to <strong>Cervical Pro</strong>. By accessing our website, creating an account, or placing an order, you agree to be bound by the following Terms & Conditions.</p>

<div class="rounded-2xl bg-amber-50/90 border border-amber-200/80 p-5 space-y-2 text-amber-950 my-6 shadow-2xs">
  <div class="flex items-center gap-2 font-bold text-amber-900">
    <span>Important Orthopedic & Wellness Disclaimer</span>
  </div>
  <p class="text-xs text-amber-900/90 leading-relaxed m-0">
    Cervical Pro products are supportive physical wellness devices designed for at-home cervical traction, muscle relaxation, and posture alignment. They are not intended to diagnose, cure, or substitute professional medical treatment or surgery. If you have active cervical spine fractures, recent spinal surgery, or severe acute trauma, please consult your orthopedic physician before use.
  </p>
</div>

<h2>1. Product Pricing & Taxes</h2>
<p>All product prices listed on the storefront are denominated in <strong>Indian Rupees (INR)</strong> and are inclusive of all statutory Central and State Goods & Services Tax (GST). We reserve the right to modify promotional pricing or discount codes at any time without prior notice.</p>

<h2>2. Order Acceptance & Right of Cancellation</h2>
<p>Receipt of an order confirmation number does not constitute a legal contract of sale until the product is dispatched from our fulfillment facility. In the rare event of inventory inaccuracy or courier non-serviceability, we reserve the right to cancel the order and issue an immediate 100% refund.</p>

<h2>3. Intellectual Property Rights</h2>
<p>All logos, product photography, trademarks, descriptive copy, and graphic assets displayed on this website are the proprietary property of <strong>Netrava Wellness Labs Pvt. Ltd.</strong> Unauthorized reproduction or distribution is strictly prohibited.</p>

<h2>4. Limitation of Liability</h2>
<p>To the maximum extent permitted by applicable law, Cervical Pro shall not be liable for any indirect, incidental, or consequential damages resulting from the improper or non-prescribed use of its orthopedic traction devices.</p>`,
    meta_title: "Terms & Conditions of Service | Cervical Pro",
    meta_description: "Read Cervical Pro's terms of service, medical wellness disclaimers, pricing policies, and customer service conditions.",
    is_published: true,
    category: "policy",
    template: "standard",
    excerpt: "Purchasing rules, medical disclaimers, warranty conditions, and legal service policies.",
    updated_at: new Date().toISOString(),
    updated_by: null,
  },
];

/**
 * Hook to fetch all pages for Admin with resilient fallback.
 */
export function useAdminPages() {
  return useQuery({
    queryKey: ["admin", "pages"],
    queryFn: async (): Promise<PageContent[]> => {
      try {
        const { data, error } = await supabase
          .from("page_content")
          .select("*")
          .order("updated_at", { ascending: false });

        if (error) throw error;

        if (!data || data.length === 0) {
          return DEFAULT_PAGES;
        }

        const raw = (data as unknown as PageContent[]).map((page) => {
          // If database has an old truncated stub for core policies, upgrade to full authoritative body
          let body = page.body;
          const isLegacyStub =
            CORE_POLICY_SLUGS.includes(page.slug) &&
            (!body ||
              body.length < 600 ||
              (page.slug === "refund-policy" && !body.includes("Return Eligibility")) ||
              (page.slug === "shipping-policy" && !body.includes("Order Processing")) ||
              (page.slug === "privacy-policy" && !body.includes("Information We Collect")));

          if (isLegacyStub) {
            const def = DEFAULT_PAGES.find((d) => d.slug === page.slug);
            if (def) body = def.body;
          }

          return {
            ...page,
            body,
            is_published: page.is_published ?? true,
            category: page.category || (CORE_POLICY_SLUGS.includes(page.slug) ? "policy" : "custom"),
            template: page.template || "standard",
          };
        });

        // Merge any missing default core pages
        const existingSlugs = new Set(raw.map((p) => p.slug));
        const missingDefaults = DEFAULT_PAGES.filter((p) => !existingSlugs.has(p.slug));

        return [...raw, ...missingDefaults];
      } catch (err: any) {
        console.warn("[useAdminPages] Fallback to default page content:", err.message);
        return DEFAULT_PAGES;
      }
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

      // 1. Check if slug already exists
      const { data: existing } = await supabase
        .from("page_content")
        .select("id")
        .eq("slug", slugClean)
        .maybeSingle();

      if (existing) {
        throw new Error(`A page with slug "/${slugClean}" already exists. Please choose a unique URL.`);
      }

      const fullPageData = {
        slug: slugClean,
        title: payload.title.trim(),
        body: payload.body || "",
        meta_title: payload.meta_title?.trim() || null,
        meta_description: payload.meta_description?.trim() || null,
        is_published: payload.is_published ?? true,
        category: payload.category || "custom",
        template: payload.template || "standard",
        excerpt: payload.excerpt?.trim() || null,
        updated_at: new Date().toISOString(),
      };

      try {
        const { data, error } = await (supabase.from("page_content") as any)
          .insert(fullPageData)
          .select("*")
          .single();

        if (error) throw error;
        return data as PageContent;
      } catch (err: any) {
        if (err.message && (err.message.includes("column") || err.message.includes("does not exist"))) {
          const minimalData = {
            slug: slugClean,
            title: payload.title.trim(),
            body: payload.body || "",
            meta_title: payload.meta_title?.trim() || null,
            meta_description: payload.meta_description?.trim() || null,
            updated_at: new Date().toISOString(),
          };
          const { data, error } = await (supabase.from("page_content") as any)
            .insert(minimalData)
            .select("*")
            .single();
          if (error) throw new Error(error.message);
          return data as PageContent;
        }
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

      const fullPageData = {
        slug: slugClean,
        title: payload.title.trim(),
        body: payload.body,
        meta_title: payload.meta_title?.trim() || null,
        meta_description: payload.meta_description?.trim() || null,
        is_published: payload.is_published ?? true,
        category: payload.category || "policy",
        template: payload.template || "standard",
        excerpt: payload.excerpt?.trim() || null,
        updated_at: new Date().toISOString(),
      };

      try {
        const { data, error } = await (supabase.from("page_content") as any)
          .upsert(fullPageData, { onConflict: "slug" })
          .select("*")
          .single();

        if (error) throw error;
        return data as PageContent;
      } catch (err: any) {
        if (err.message && (err.message.includes("column") || err.message.includes("does not exist"))) {
          const minimalData = {
            slug: slugClean,
            title: payload.title.trim(),
            body: payload.body,
            meta_title: payload.meta_title?.trim() || null,
            meta_description: payload.meta_description?.trim() || null,
            updated_at: new Date().toISOString(),
          };
          const { data, error } = await (supabase.from("page_content") as any)
            .upsert(minimalData, { onConflict: "slug" })
            .select("*")
            .single();
          if (error) throw new Error(error.message);
          return data as PageContent;
        }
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
        throw new Error(`The core policy page "${slug}" is essential for e-commerce compliance and cannot be deleted.`);
      }

      let query = supabase.from("page_content").delete();
      if (id && !id.startsWith("page-")) {
        query = query.eq("id", id);
      } else {
        query = query.eq("slug", slug);
      }

      const { error } = await query;
      if (error) throw new Error(error.message);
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
    mutationFn: async (sourcePage: PageContent) => {
      const baseSlug = `${sourcePage.slug}-copy`;
      let targetSlug = baseSlug;
      let counter = 1;

      while (true) {
        const { data } = await supabase
          .from("page_content")
          .select("id")
          .eq("slug", targetSlug)
          .maybeSingle();

        if (!data) break;
        counter += 1;
        targetSlug = `${baseSlug}-${counter}`;
      }

      const newPageData = {
        slug: targetSlug,
        title: `${sourcePage.title} (Copy)`,
        body: sourcePage.body,
        meta_title: sourcePage.meta_title ? `${sourcePage.meta_title} (Copy)` : null,
        meta_description: sourcePage.meta_description,
        is_published: false,
        category: sourcePage.category || "custom",
        template: sourcePage.template || "standard",
        excerpt: sourcePage.excerpt,
        updated_at: new Date().toISOString(),
      };

      try {
        const { data, error } = await (supabase.from("page_content") as any)
          .insert(newPageData)
          .select("*")
          .single();

        if (error) throw error;
        return data as PageContent;
      } catch (err: any) {
        if (err.message && (err.message.includes("column") || err.message.includes("does not exist"))) {
          const minimalData = {
            slug: targetSlug,
            title: `${sourcePage.title} (Copy)`,
            body: sourcePage.body,
            meta_title: sourcePage.meta_title ? `${sourcePage.meta_title} (Copy)` : null,
            meta_description: sourcePage.meta_description,
            updated_at: new Date().toISOString(),
          };
          const { data, error } = await (supabase.from("page_content") as any)
            .insert(minimalData)
            .select("*")
            .single();
          if (error) throw new Error(error.message);
          return data as PageContent;
        }
        throw new Error(err.message || "Failed to clone page.");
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
 * Hook to quickly toggle page published status.
 */
export function useTogglePagePublish() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ slug, isPublished }: { slug: string; isPublished: boolean }) => {
      const { data, error } = await (supabase.from("page_content") as any)
        .update({
          is_published: isPublished,
          updated_at: new Date().toISOString(),
        })
        .eq("slug", slug)
        .select("*")
        .single();

      if (error) {
        if (error.message.includes("column") || error.message.includes("does not exist")) {
          return { slug, is_published: isPublished };
        }
        throw new Error(error.message);
      }
      return data as PageContent;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "pages"] });
      queryClient.invalidateQueries({
        queryKey: queryKeys.pageContent.detail(variables.slug),
      });
    },
  });
}
