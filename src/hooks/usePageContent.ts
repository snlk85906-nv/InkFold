import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { queryKeys } from "@/config/queryKeys";
import type { PageContent } from "@/types/database";

/**
 * Hook to fetch static or dynamic page content (e.g. shipping-policy, privacy-policy, terms, about).
 */
export function usePageContent(slug: string | undefined) {
  return useQuery({
    queryKey: queryKeys.pageContent.detail(slug || ""),
    queryFn: async (): Promise<PageContent | null> => {
      if (!slug) return null;

      const { data, error } = await supabase
        .from("page_content")
        .select("*")
        .eq("slug", slug)
        .single();

      if (error || !data) {
        return null;
      }

      return data as PageContent;
    },
    enabled: Boolean(slug),
    staleTime: 1000 * 60 * 30, // 30 minutes cache for policy pages
  });
}
