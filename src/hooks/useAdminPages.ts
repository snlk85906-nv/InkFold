import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { queryKeys } from "@/config/queryKeys";
import type { PageContent } from "@/types/database";

export interface UpsertPagePayload {
  slug: string;
  title: string;
  body: string;
  meta_title?: string | null;
  meta_description?: string | null;
}

const DEFAULT_PAGES: PageContent[] = [
  {
    id: "page-about",
    slug: "about",
    title: "About Cervical Pro",
    body: `<h2>Doctor-Engineered Spinal Decompression Therapy</h2>
<p>Cervical Pro was founded by orthopedic surgeons and physiotherapists dedicated to non-invasive, drug-free cervical care. Our devices combine physical traction principles with modern ergonomics to provide safe at-home decompression.</p>
<h3>Our Medical Mission</h3>
<p>To eliminate chronic neck pain and restore cervical spine alignment for millions of desk workers, drivers, and individuals suffering from disc herniation and cervical spondylosis.</p>`,
    meta_title: "About Us | Cervical Pro Orthopedic Care",
    meta_description: "Learn about Cervical Pro's clinical mission and orthopedic neck traction innovations.",
    updated_at: new Date().toISOString(),
    updated_by: null,
  },
  {
    id: "page-shipping",
    slug: "shipping-policy",
    title: "Shipping & Delivery Policy",
    body: `<h2>Fast & Reliable Express Shipping in India</h2>
<p>All orders placed before 2:00 PM IST are processed and dispatched on the same business day from our automated fulfillment centers.</p>
<ul>
  <li><strong>Metro Deliveries:</strong> 2-3 business days.</li>
  <li><strong>Rest of India:</strong> 3-5 business days.</li>
  <li><strong>Free Shipping:</strong> Available on all prepaid and COD orders above ₹999.</li>
</ul>
<p>Once dispatched, real-time SMS and email tracking links with AWB numbers are sent via Shiprocket/Delhivery.</p>`,
    meta_title: "Shipping Policy | Fast Delivery Across India",
    meta_description: "Free shipping and express delivery details for all Cervical Pro orders.",
    updated_at: new Date().toISOString(),
    updated_by: null,
  },
  {
    id: "page-refund",
    slug: "refund-policy",
    title: "Return & 30-Day Money-Back Guarantee",
    body: `<h2>30-Day Risk-Free Trial Guarantee</h2>
<p>We are confident that you will feel relief within 14 days of regular use. If you are not completely satisfied with your Cervical Pro device, you may return it within 30 days of delivery for a 100% refund.</p>
<h3>How to Initiate a Return</h3>
<ol>
  <li>Contact support at <a href="mailto:support@cervicalpro.in">support@cervicalpro.in</a> or WhatsApp with your Order #.</li>
  <li>Our team will arrange a free courier reverse pickup from your doorstep.</li>
  <li>Once inspected at our warehouse, your refund will be credited to your original payment method or UPI within 48 hours.</li>
</ol>`,
    meta_title: "Refund & Return Policy | 30-Day Money-Back Guarantee",
    meta_description: "Easy 30-day returns and money-back guarantee for all Cervical Pro products.",
    updated_at: new Date().toISOString(),
    updated_by: null,
  },
  {
    id: "page-privacy",
    slug: "privacy-policy",
    title: "Privacy & Data Protection Policy",
    body: `<h2>Your Privacy is Protected</h2>
<p>Cervical Pro is committed to protecting your personal health and payment data. We adhere strictly to the Digital Personal Data Protection Act (DPDPA) of India.</p>
<p>We do not store complete credit/debit card numbers on our servers. All financial transactions are encrypted via 256-bit SSL and processed directly by RBI-licensed payment gateways (Razorpay, Cashfree).</p>`,
    meta_title: "Privacy Policy | Cervical Pro Data Protection",
    meta_description: "Learn how Cervical Pro protects your personal information and transaction security.",
    updated_at: new Date().toISOString(),
    updated_by: null,
  },
  {
    id: "page-terms",
    slug: "terms",
    title: "Terms & Conditions of Service",
    body: `<h2>Terms of Use</h2>
<p>By using the Cervical Pro website and ordering our devices, you agree to the following terms and medical disclaimers.</p>
<p><strong>Medical Disclaimer:</strong> Cervical Pro devices are designed to support cervical spine posture and alleviate muscular strain. If you have acute cervical fractures, advanced osteoporosis, or spinal cord compression, consult your physician before using any cervical traction equipment.</p>`,
    meta_title: "Terms of Service | Cervical Pro",
    meta_description: "Terms and conditions of purchase, medical disclaimers, and service policies.",
    updated_at: new Date().toISOString(),
    updated_by: null,
  },
];

/**
 * Hook to fetch all editable static pages for Admin.
 */
export function useAdminPages() {
  return useQuery({
    queryKey: ["admin", "pages"],
    queryFn: async (): Promise<PageContent[]> => {
      try {
        const { data, error } = await supabase
          .from("page_content")
          .select("*")
          .order("title", { ascending: true });

        if (error) throw error;

        if (!data || data.length === 0) {
          return DEFAULT_PAGES;
        }

        const raw = data as unknown as PageContent[];

        // Merge any missing default pages
        const existingSlugs = new Set(raw.map((p) => p.slug));
        const missingDefaults = DEFAULT_PAGES.filter((p) => !existingSlugs.has(p.slug));

        return [...raw, ...missingDefaults];
      } catch (err: any) {
        console.warn("[useAdminPages] Fallback to default page content:", err.message);
        return DEFAULT_PAGES;
      }
    },
    staleTime: 1000 * 60 * 10,
  });
}

/**
 * Hook to update or create page content.
 */
export function useUpsertPageContent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpsertPagePayload) => {
      const pageData = {
        slug: payload.slug,
        title: payload.title,
        body: payload.body,
        meta_title: payload.meta_title || null,
        meta_description: payload.meta_description || null,
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await (supabase.from("page_content") as any)
        .upsert(pageData, { onConflict: "slug" })
        .select("*")
        .single();

      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "pages"] });
      queryClient.invalidateQueries({
        queryKey: queryKeys.pageContent.detail(variables.slug),
      });
    },
  });
}
