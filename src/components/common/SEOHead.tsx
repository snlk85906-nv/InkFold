import React from "react";
import { Helmet } from "react-helmet-async";

export interface SEOHeadProps {
  title?: string;
  description?: string;
  ogImage?: string;
  canonicalUrl?: string;
  ogType?: "website" | "article" | "product";
  noIndex?: boolean;
  keywords?: string[];
  jsonLd?: Record<string, any> | Record<string, any>[];
  children?: React.ReactNode;
}

export const SEOHead: React.FC<SEOHeadProps> = ({
  title,
  description = "Cervical Pro provides physician-approved cervical traction devices, orthopedic pillows, and posture wellness essentials for daily pain relief.",
  ogImage = "https://cervicalpro.com/og-image.jpg",
  canonicalUrl,
  ogType = "website",
  noIndex = false,
  keywords,
  jsonLd,
  children,
}) => {
  const brandName = "Cervical Pro";

  // Format title cleanly
  let fullTitle: string;
  if (!title) {
    fullTitle = "Cervical Pro — Orthopedic Wellness Store";
  } else if (title.includes(brandName)) {
    fullTitle = title;
  } else {
    fullTitle = `${title} | ${brandName}`;
  }

  // Derive canonical URL
  const siteUrl = import.meta.env.VITE_APP_URL || "https://cervicalpro.com";
  const currentPath = typeof window !== "undefined" ? window.location.pathname : "";
  const currentUrl =
    canonicalUrl ||
    `${siteUrl.replace(/\/$/, "")}${currentPath.startsWith("/") ? currentPath : `/${currentPath}`}`;

  return (
    <Helmet>
      {/* Primary Meta Tags */}
      <title>{fullTitle}</title>
      <meta name="title" content={fullTitle} />
      <meta name="description" content={description} />
      {keywords && keywords.length > 0 && (
        <meta name="keywords" content={keywords.join(", ")} />
      )}

      {/* Robots Indexing */}
      {noIndex ? (
        <meta name="robots" content="noindex, nofollow" />
      ) : (
        <meta name="robots" content="index, follow" />
      )}

      {/* Canonical Link */}
      <link rel="canonical" href={currentUrl} />

      {/* Open Graph / Facebook */}
      <meta property="og:type" content={ogType} />
      <meta property="og:site_name" content={brandName} />
      <meta property="og:url" content={currentUrl} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      {ogImage && <meta property="og:image" content={ogImage} />}

      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={currentUrl} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      {ogImage && <meta name="twitter:image" content={ogImage} />}

      {/* Structured Data (JSON-LD) */}
      {jsonLd && (
        <script type="application/ld+json">
          {JSON.stringify(jsonLd)}
        </script>
      )}

      {children}
    </Helmet>
  );
};

export default SEOHead;

