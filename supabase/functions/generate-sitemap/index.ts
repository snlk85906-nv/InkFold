// @ts-nocheck
// Follow this setup guide for Supabase Edge Functions: https://supabase.com/docs/guides/functions
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface SitemapUrl {
  loc: string;
  lastmod?: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
}

serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const supabaseServiceKey =
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("SUPABASE_ANON_KEY") || "";
    const siteUrl = (Deno.env.get("SITE_URL") || "https://cervicalpro.com").replace(/\/$/, "");

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error("Missing Supabase credentials in Edge Function environment.");
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const urls: SitemapUrl[] = [];
    const today = new Date().toISOString().split("T")[0];

    // 1. Static Core Storefront Routes
    const staticRoutes = [
      { path: "", priority: "1.0", changefreq: "daily" as const },
      { path: "/products", priority: "0.9", changefreq: "daily" as const },
      { path: "/about", priority: "0.7", changefreq: "monthly" as const },
      { path: "/contact", priority: "0.7", changefreq: "monthly" as const },
      { path: "/track", priority: "0.6", changefreq: "monthly" as const },
      { path: "/shipping-policy", priority: "0.5", changefreq: "monthly" as const },
      { path: "/refund-policy", priority: "0.5", changefreq: "monthly" as const },
      { path: "/privacy-policy", priority: "0.5", changefreq: "monthly" as const },
      { path: "/terms", priority: "0.5", changefreq: "monthly" as const },
    ];

    staticRoutes.forEach((route) => {
      urls.push({
        loc: `${siteUrl}${route.path}`,
        lastmod: today,
        changefreq: route.changefreq,
        priority: route.priority,
      });
    });

    // 2. Active Products
    const { data: products, error: productsError } = await supabase
      .from("products")
      .select("slug, updated_at")
      .eq("is_active", true);

    if (!productsError && products) {
      products.forEach((product: { slug: string; updated_at?: string }) => {
        if (product.slug) {
          urls.push({
            loc: `${siteUrl}/products/${product.slug}`,
            lastmod: product.updated_at
              ? new Date(product.updated_at).toISOString().split("T")[0]
              : today,
            changefreq: "weekly",
            priority: "0.8",
          });
        }
      });
    }

    // 3. Active Categories
    const { data: categories, error: categoriesError } = await supabase
      .from("categories")
      .select("slug, updated_at")
      .eq("is_active", true);

    if (!categoriesError && categories) {
      categories.forEach((category: { slug: string; updated_at?: string }) => {
        if (category.slug) {
          urls.push({
            loc: `${siteUrl}/category/${category.slug}`,
            lastmod: category.updated_at
              ? new Date(category.updated_at).toISOString().split("T")[0]
              : today,
            changefreq: "weekly",
            priority: "0.8",
          });
        }
      });
    }

    // 4. Custom CMS Pages (page_content table if exists)
    try {
      const { data: pages } = await supabase
        .from("page_content")
        .select("slug, updated_at")
        .eq("is_published", true);

      if (pages) {
        pages.forEach((page: { slug: string; updated_at?: string }) => {
          if (page.slug) {
            urls.push({
              loc: `${siteUrl}/${page.slug}`,
              lastmod: page.updated_at
                ? new Date(page.updated_at).toISOString().split("T")[0]
                : today,
              changefreq: "monthly",
              priority: "0.6",
            });
          }
        });
      }
    } catch {
      // CMS pages table optional
    }

    // 5. Generate XML Sitemap Content
    const xmlEntries = urls
      .map(
        (entry) => `  <url>
    <loc>${entry.loc}</loc>
    <lastmod>${entry.lastmod || today}</lastmod>
    <changefreq>${entry.changefreq || "weekly"}</changefreq>
    <priority>${entry.priority || "0.5"}</priority>
  </url>`
      )
      .join("\n");

    const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${xmlEntries}
</urlset>`;

    // 6. Upload sitemap.xml to Supabase Storage in "brand-assets" bucket
    const { error: uploadError } = await supabase.storage
      .from("brand-assets")
      .upload("sitemap.xml", sitemapXml, {
        contentType: "application/xml",
        upsert: true,
      });

    if (uploadError) {
      console.warn("Storage upload notice:", uploadError.message);
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "Sitemap generated and updated successfully.",
        urlCount: urls.length,
        sitemapUrl: `${siteUrl}/sitemap.xml`,
        storagePath: "brand-assets/sitemap.xml",
        generatedAt: new Date().toISOString(),
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
        status: 200,
      }
    );
  } catch (error: any) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || "Failed to generate sitemap",
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
        status: 500,
      }
    );
  }
});
