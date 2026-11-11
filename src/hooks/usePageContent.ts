import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { queryKeys } from "@/config/queryKeys";
import type { PageContent } from "@/types/database";
import { DEFAULT_PAGES, CORE_POLICY_SLUGS } from "./useAdminPages";

/**
 * Hook to fetch static or dynamic page content (e.g. shipping-policy, privacy-policy, terms, about, custom pages).
 * Automatically provides fallback to built-in default pages if database record is missing.
 */
export function usePageContent(slug: string | undefined) {
  const cleanSlug = slug?.trim().toLowerCase().replace(/^\/+|\/+$/g, "");

  return useQuery({
    queryKey: queryKeys.pageContent.detail(cleanSlug || ""),
    queryFn: async (): Promise<PageContent | null> => {
      if (!cleanSlug) return null;

      try {
        const { data, error } = await supabase
          .from("page_content")
          .select("*")
          .eq("slug", cleanSlug)
          .maybeSingle();

        if (error) {
          console.warn(`[usePageContent] Supabase query notice for slug "${cleanSlug}":`, error.message);
        }

        if (data) {
          // If database has an old truncated stub for core policies (e.g. legacy seed snippet without full sections),
          // upgrade to the full authoritative rich policy body from DEFAULT_PAGES
          const isLegacyStub =
            CORE_POLICY_SLUGS.includes(cleanSlug) &&
            (!data.body ||
              data.body.length < 600 ||
              (cleanSlug === "refund-policy" && !data.body.includes("Return Eligibility")) ||
              (cleanSlug === "shipping-policy" && !data.body.includes("Order Processing")) ||
              (cleanSlug === "privacy-policy" && !data.body.includes("Information We Collect")));

          if (isLegacyStub) {
            const defaultPage = DEFAULT_PAGES.find((p) => p.slug === cleanSlug);
            if (defaultPage) {
              return {
                ...data,
                body: defaultPage.body,
                title: data.title || defaultPage.title,
                meta_title: data.meta_title || defaultPage.meta_title,
                meta_description: data.meta_description || defaultPage.meta_description,
              } as PageContent;
            }
          }
          return data as PageContent;
        }
      } catch (err) {
        console.warn(`[usePageContent] Network error while fetching "${cleanSlug}":`, err);
      }

      // Check default pages fallback
      const defaultPage = DEFAULT_PAGES.find((p) => p.slug === cleanSlug);
      return defaultPage || null;
    },
    enabled: Boolean(cleanSlug),
    staleTime: 1000 * 60 * 15, // 15 minutes cache
  });
}
