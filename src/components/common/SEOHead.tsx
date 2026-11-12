import React from "react";
import { Helmet } from "react-helmet-async";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import type { SEODefaults, StoreInfo, BrandAssets } from "@/types/storeSettings";

export interface SEOHeadProps {
  title?: string;
  description?: string;
  ogImage?: string;
  canonicalUrl?: string;
  canonicalPath?: string;
  ogType?: "website" | "article" | "product";
  noIndex?: boolean;
  keywords?: string[];
  jsonLd?: Record<string, any> | Record<string, any>[];
  structuredData?: Record<string, any> | Record<string, any>[];
  children?: React.ReactNode;
}

export const SEOHead: React.FC<SEOHeadProps> = ({
  title,
  description,
  ogImage,
  canonicalUrl,
  canonicalPath,
  ogType = "website",
  noIndex = false,
  keywords,
  jsonLd,
  structuredData,
  children,
}) => {
  const { data: seoDefaults } = useStoreSettings<SEODefaults>("seo_defaults");
  const { data: storeInfo } = useStoreSettings<StoreInfo>("store_info");
  const { data: brandAssets } = useStoreSettings<BrandAssets>("brand_assets");

  const storeName = storeInfo?.store_name || "Cervical Pro";
  const baseUrl =
    seoDefaults?.canonical_base_url ||
    import.meta.env.VITE_APP_URL ||
    "https://cervicalpro.com";

  // Derive dynamic page title using title_template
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

  // Derive description, keywords, and images
  const finalDescription =
    description ||
    seoDefaults?.default_description ||
    "Clinically engineered cervical traction devices, orthopedic pillows, and spine alignment solutions.";

  const finalKeywords =
    keywords && keywords.length > 0
      ? keywords
      : seoDefaults?.default_keywords || [];

  const finalOgImage =
    ogImage ||
    brandAssets?.og_default_image ||
    seoDefaults?.og_defaults?.image ||
    brandAssets?.logo?.primary_url ||
    "";

  // Derive canonical URL
  const currentPath = typeof window !== "undefined" ? window.location.pathname : "";
  const finalCanonicalUrl =
    canonicalUrl ||
    (canonicalPath
      ? `${baseUrl.replace(/\/$/, "")}${canonicalPath.startsWith("/") ? canonicalPath : `/${canonicalPath}`}`
      : `${baseUrl.replace(/\/$/, "")}${currentPath.startsWith("/") ? currentPath : `/${currentPath}`}`);

  // Robots directive
  const robotsContent = noIndex
    ? "noindex, nofollow"
    : `${seoDefaults?.robots?.index !== false ? "index" : "noindex"}, ${
        seoDefaults?.robots?.follow !== false ? "follow" : "nofollow"
      }${seoDefaults?.robots?.additional ? `, ${seoDefaults.robots.additional}` : ""}`;

  const resolvedStructuredData = structuredData || jsonLd;

  return (
    <Helmet>
      {/* Primary Meta Tags */}
      <title>{fullTitle}</title>
      <meta name="title" content={fullTitle} />
      <meta name="description" content={finalDescription} />
      {finalKeywords.length > 0 && (
        <meta name="keywords" content={finalKeywords.join(", ")} />
      )}

      {/* Robots Indexing */}
      <meta name="robots" content={robotsContent} />

      {/* Canonical Link */}
      <link rel="canonical" href={finalCanonicalUrl} />

      {/* Open Graph / Facebook */}
      <meta property="og:type" content={ogType} />
      <meta
        property="og:site_name"
        content={seoDefaults?.og_defaults?.site_name || storeName}
      />
      <meta property="og:url" content={finalCanonicalUrl} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={finalDescription} />
      {finalOgImage && <meta property="og:image" content={finalOgImage} />}
      {seoDefaults?.og_defaults?.image_width && (
        <meta
          property="og:image:width"
          content={String(seoDefaults.og_defaults.image_width)}
        />
      )}
      {seoDefaults?.og_defaults?.image_height && (
        <meta
          property="og:image:height"
          content={String(seoDefaults.og_defaults.image_height)}
        />
      )}
      <meta
        property="og:locale"
        content={seoDefaults?.og_defaults?.locale || storeInfo?.locale || "en_IN"}
      />

      {/* Twitter Card */}
      <meta
        name="twitter:card"
        content={seoDefaults?.twitter?.card_type || "summary_large_image"}
      />
      <meta name="twitter:url" content={finalCanonicalUrl} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={finalDescription} />
      {finalOgImage && <meta name="twitter:image" content={finalOgImage} />}
      {seoDefaults?.twitter?.site_handle && (
        <meta name="twitter:site" content={seoDefaults.twitter.site_handle} />
      )}
      {seoDefaults?.twitter?.creator_handle && (
        <meta name="twitter:creator" content={seoDefaults.twitter.creator_handle} />
      )}

      {/* Structured Data (JSON-LD) */}
      {resolvedStructuredData && (
        <script type="application/ld+json">
          {JSON.stringify(resolvedStructuredData)}
        </script>
      )}

      {/* Automatic Organization Schema if enabled */}
      {seoDefaults?.structured_data?.organization && (
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Organization",
            name: seoDefaults.structured_data.organization.name || storeName,
            url: seoDefaults.structured_data.organization.url || baseUrl,
            logo:
              seoDefaults.structured_data.organization.logo ||
              brandAssets?.logo?.primary_url ||
              finalOgImage,
            contactPoint: {
              "@type": "ContactPoint",
              telephone:
                seoDefaults.structured_data.organization.telephone ||
                storeInfo?.contact_phone,
              contactType:
                seoDefaults.structured_data.organization.contact_type ||
                "customer service",
              areaServed:
                seoDefaults.structured_data.organization.area_served || "IN",
            },
          })}
        </script>
      )}

      {children}
    </Helmet>
  );
};

export default SEOHead;
