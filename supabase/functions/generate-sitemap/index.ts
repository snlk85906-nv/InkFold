// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { requireAdminOrService } from "../_shared/secrets.ts";

function escapeXml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

interface SitemapUrl {
  loc: string;
  lastmod?: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
}

serve(async (req: Request) => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  const authCheck = await requireAdminOrService(req);
  if (!authCheck.ok) {
    return errorResponse(authCheck.error || "Forbidden", authCheck.status || 403);
  }

  try {
    const siteUrl = (Deno.env.get("SITE_URL") || Deno.env.get("VITE_APP_URL") || "https://netrava.com").replace(/\/$/, "");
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

    // 4. Custom CMS Pages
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
    } catch (pageErr) {
      console.warn("CMS page query notice:", pageErr);
    }

    // 5. Generate XML Sitemap Content
    const xmlEntries = urls
      .map(
        (entry) => `  <url>
    <loc>${escapeXml(entry.loc)}</loc>
    <lastmod>${escapeXml(entry.lastmod || today)}</lastmod>
    <changefreq>${escapeXml(entry.changefreq || "weekly")}</changefreq>
    <priority>${escapeXml(entry.priority || "0.5")}</priority>
  </url>`
      )
      .join("\n");

    const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${xmlEntries}
</urlset>`;

    // 6. Upload sitemap.xml to Supabase Storage in "brand-assets" bucket
    try {
      const { error: uploadError } = await supabase.storage
        .from("brand-assets")
        .upload("sitemap.xml", sitemapXml, {
          contentType: "application/xml",
          upsert: true,
        });

      if (uploadError) {
        console.warn("Storage upload notice:", uploadError.message);
      }
    } catch (storageErr) {
      console.warn("Storage upload error:", storageErr);
    }

    return jsonResponse({
      success: true,
      message: "Sitemap generated and updated successfully.",
      urlCount: urls.length,
      sitemapUrl: `${siteUrl}/sitemap.xml`,
      storagePath: "brand-assets/sitemap.xml",
      generatedAt: new Date().toISOString(),
      xml: sitemapXml,
    });
  } catch (error: any) {
    console.error("Generate sitemap error:", error);
    return errorResponse(error.message || "Failed to generate sitemap", 500);
  }
});
