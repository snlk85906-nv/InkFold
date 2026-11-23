import React from "react";
import { Helmet } from "react-helmet-async";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import type { SEODefaults, StoreInfo, BrandAssets } from "@/types/storeSettings";

export interface SEOHeadProps {
  title?: string;
  description?: string;
  keywords?: string[];
  ogImage?: string;
  ogType?: string;
  canonicalPath?: string;
  canonicalUrl?: string; // backwards compatibility
  noIndex?: boolean;
  structuredData?: object | Record<string, any> | Record<string, any>[];
  jsonLd?: object | Record<string, any> | Record<string, any>[]; // backwards compatibility
  children?: React.ReactNode;
}

export const SEOHead: React.FC<SEOHeadProps> = ({
  title,
  description,
  keywords,
  ogImage,
  ogType = "website",
  canonicalPath,
  canonicalUrl: canonicalUrlProp,
  noIndex = false,
  structuredData,
  jsonLd,
  children,
}) => {
  const { data: seoDefaults } = useStoreSettings<SEODefaults>("seo_defaults");
  const { data: storeInfo } = useStoreSettings<StoreInfo>("store_info");
  const { data: brandAssets } = useStoreSettings<BrandAssets>("brand_assets");

  const storeName = storeInfo?.store_name || "NETRAVA";
  const baseUrl =
    seoDefaults?.canonical_base_url ||
    import.meta.env.VITE_APP_URL ||
    "https://netrava.com";
  const cleanBaseUrl = baseUrl.replace(/\/$/, "");

  // Build full title using admin-configured template
  const titleTemplate = seoDefaults?.title_template || "{page_title} | {store_name}";
  let fullTitle: string;
  if (!title) {
    fullTitle = seoDefaults?.default_title || `${storeName} — Premium Orthopedic Care`;
  } else if (title.includes(storeName)) {
    fullTitle = title;
  } else {
    fullTitle = titleTemplate
      .replace("{page_title}", title)
      .replace("{store_name}", storeName);
  }

  // Derive description and keywords
  const finalDescription =
    description ||
    seoDefaults?.default_description ||
    "Clinically engineered cervical traction devices, orthopedic pillows, and spine alignment solutions.";

  const finalKeywords =
    keywords && keywords.length > 0
      ? keywords
      : seoDefaults?.default_keywords || [];

  // Fallback OG image: prop → brandAssets?.og_default_image → seoDefaults?.og_defaults?.image
  const finalOgImage =
    ogImage ||
    brandAssets?.og_default_image ||
    seoDefaults?.og_defaults?.image ||
    brandAssets?.logo?.primary_url ||
    "";

  // Canonical URL built from seoDefaults?.canonical_base_url + path
  const currentPath = typeof window !== "undefined" ? window.location.pathname : "";
  const resolvedPath = canonicalPath !== undefined ? canonicalPath : currentPath;
  const normalizedPath = resolvedPath
    ? resolvedPath.startsWith("/")
      ? resolvedPath
      : `/${resolvedPath}`
    : "";
  const canonicalUrl = canonicalUrlProp || `${cleanBaseUrl}${normalizedPath}`;

  // Robots directive from seoDefaults?.robots config (index/follow/additional)
  const robotsContent = noIndex
    ? "noindex, nofollow"
    : `${seoDefaults?.robots?.index !== false ? "index" : "noindex"}, ${
        seoDefaults?.robots?.follow !== false ? "follow" : "nofollow"
      }${seoDefaults?.robots?.additional ? `, ${seoDefaults.robots.additional}` : ""}`;

  // Open Graph dimensions & locale
  const ogImageWidth = String(seoDefaults?.og_defaults?.image_width || 1200);
  const ogImageHeight = String(seoDefaults?.og_defaults?.image_height || 630);
  const ogSiteName = seoDefaults?.og_defaults?.site_name || storeName;
  const ogLocale = seoDefaults?.og_defaults?.locale || storeInfo?.locale || "en_IN";

  // Structured Data (JSON-LD)
  const resolvedStructuredData = structuredData || jsonLd;

  // Auto-generate Organization schema from seoDefaults?.structured_data?.organization
  // Use storeInfo for fallback contact details
  const organizationConfig = seoDefaults?.structured_data?.organization;
  const organizationSchema = organizationConfig
    ? {
        "@context": "https://schema.org",
        "@type": "Organization",
        name: organizationConfig.name || storeName,
        url: organizationConfig.url || cleanBaseUrl,
        logo:
          organizationConfig.logo ||
          brandAssets?.logo?.primary_url ||
          finalOgImage,
        contactPoint: {
          "@type": "ContactPoint",
          telephone:
            organizationConfig.telephone ||
            storeInfo?.contact_phone ||
            "",
          contactType:
            organizationConfig.contact_type ||
            "customer service",
          areaServed:
            organizationConfig.area_served || "IN",
        },
      }
    : null;

  return (
    <Helmet>
      {/* Primary Meta Tags */}
      <title>{fullTitle}</title>
      <meta name="title" content={fullTitle} />
      <meta name="description" content={finalDescription} />
      {finalKeywords.length > 0 && (
        <meta name="keywords" content={finalKeywords.join(", ")} />
      )}

      {/* Robots Directive */}
      <meta name="robots" content={robotsContent} />

      {/* Canonical Link */}
      <link rel="canonical" href={canonicalUrl} />

      {/* Dynamic Favicons from Admin Brand Assets */}
      {brandAssets?.favicon?.svg_url ? (
        <link rel="icon" type="image/svg+xml" href={brandAssets.favicon.svg_url} />
      ) : brandAssets?.logo?.icon_only_url ? (
        <link rel="icon" href={brandAssets.logo.icon_only_url} />
      ) : (
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
      )}
      {brandAssets?.favicon?.ico_url && (
        <link rel="alternate icon" href={brandAssets.favicon.ico_url} />
      )}
      {brandAssets?.favicon?.apple_touch_url && (
        <link rel="apple-touch-icon" href={brandAssets.favicon.apple_touch_url} />
      )}

      {/* Open Graph / Facebook */}
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={finalDescription} />
      <meta property="og:type" content={ogType} />
      <meta property="og:url" content={canonicalUrl} />
      {finalOgImage && <meta property="og:image" content={finalOgImage} />}
      <meta property="og:image:width" content={ogImageWidth} />
      <meta property="og:image:height" content={ogImageHeight} />
      <meta property="og:site_name" content={ogSiteName} />
      <meta property="og:locale" content={ogLocale} />

      {/* Twitter Cards */}
      <meta
        name="twitter:card"
        content={seoDefaults?.twitter?.card_type || "summary_large_image"}
      />
      <meta name="twitter:url" content={canonicalUrl} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={finalDescription} />
      {finalOgImage && <meta name="twitter:image" content={finalOgImage} />}
      {seoDefaults?.twitter?.site_handle && (
        <meta name="twitter:site" content={seoDefaults.twitter.site_handle} />
      )}
      {seoDefaults?.twitter?.creator_handle && (
        <meta name="twitter:creator" content={seoDefaults.twitter.creator_handle} />
      )}

      {/* Structured Data (JSON-LD) - Page-specific */}
      {resolvedStructuredData && (
        <script type="application/ld+json">
          {JSON.stringify(resolvedStructuredData)}
        </script>
      )}

      {/* Organization Schema (from admin config with storeInfo fallback) */}
      {organizationSchema && (
        <script type="application/ld+json">
          {JSON.stringify(organizationSchema)}
        </script>
      )}

      {children}
    </Helmet>
  );
};

export default SEOHead;
