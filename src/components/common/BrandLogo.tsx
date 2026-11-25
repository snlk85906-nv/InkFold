import React, { useState, useEffect } from 'react';
import { useStoreSettings } from '@/hooks/useStoreSettings';
import type { BrandAssets, StoreInfo } from '@/types/storeSettings';
import { cn } from '@/lib/utils';

export interface BrandLogoProps {
  variant?: 'full' | 'icon' | 'white' | 'dark';
  className?: string;
  iconClassName?: string;
  showTagline?: boolean;
}

/**
 * Native Favicon SVG Vector Component
 * Exact scalable reproduction of the NETRAVA circular eye emblem.
 */
export function FaviconSvg({
  className = "h-8 w-8",
  circleFill = "var(--color-primary, #4F46E5)",
  eyeFill = "white",
}: {
  className?: string;
  circleFill?: string;
  eyeFill?: string;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      className={cn("shrink-0 select-none", className)}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="11.5" fill={circleFill} stroke="none" />
      <g transform="translate(12,12) scale(0.1633) translate(-50,-40)">
        <path
          fill={eyeFill}
          stroke="none"
          d="M49.738 9C71.11 9 93.727 32.93 98.903 38.74a1.87 1.87 0 0 1-.004 2.515C93.691 47.057 70.915 71 49.738 71 28.518 71 6.1 46.96 1.05 41.22a1.86 1.86 0 0 1-.02-2.46C5.949 32.988 27.704 9 49.739 9m-.131 10.453c-11.332 0-20.52 9.17-20.52 20.482 0 11.31 9.188 20.48 20.52 20.48s20.519-9.17 20.519-20.48c0-11.312-9.187-20.482-20.519-20.482m0 10.067c5.762 0 10.433 4.663 10.433 10.415 0 5.75-4.671 10.413-10.433 10.414s-10.434-4.663-10.434-10.414c0-5.752 4.672-10.415 10.434-10.415"
        />
      </g>
    </svg>
  );
}

/**
 * BrandLogo Component
 * Implements PRD Section 8.2: Storefront & Admin Logo.
 * Uses the official Favicon SVG emblem as the primary brand logo everywhere.
 */
export function BrandLogo({
  variant = 'full',
  className = '',
  iconClassName = '',
  showTagline = true,
}: BrandLogoProps) {
  const { data: brandAssets } = useStoreSettings<BrandAssets>('brand_assets');
  const { data: storeInfo } = useStoreSettings<StoreInfo>('store_info');
  const [imgError, setImgError] = useState(false);

  const primaryUrl = brandAssets?.logo?.primary_url;
  const whiteUrl = brandAssets?.logo?.white_url;
  const darkUrl = brandAssets?.logo?.dark_url;
  const iconOnlyUrl = brandAssets?.logo?.icon_only_url;

  // Resolve best logo URL depending on variant if custom upload exists
  let resolvedUrl: string | undefined;

  if (variant === 'white') {
    resolvedUrl = whiteUrl || primaryUrl;
  } else if (variant === 'dark') {
    resolvedUrl = darkUrl || primaryUrl || whiteUrl;
  } else if (variant === 'icon') {
    resolvedUrl = iconOnlyUrl || primaryUrl || whiteUrl;
  } else {
    resolvedUrl = primaryUrl || whiteUrl || darkUrl;
  }

  // Reset image error if URL changes
  useEffect(() => {
    setImgError(false);
  }, [resolvedUrl]);

  // 1. Custom Uploaded Image from Storage (if configured by admin)
  if (resolvedUrl && !imgError && resolvedUrl.trim() !== '') {
    if (variant === 'icon') {
      return (
        <div className={cn("relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl", className)}>
          <img
            src={resolvedUrl}
            alt={brandAssets?.logo?.alt_text || storeInfo?.store_name || 'Store Icon'}
            className="h-full w-full object-contain"
            onError={() => setImgError(true)}
          />
        </div>
      );
    }

    return (
      <img
        src={resolvedUrl}
        alt={brandAssets?.logo?.alt_text || storeInfo?.store_name || 'Store Logo'}
        style={{
          maxHeight: brandAssets?.logo?.height ? `${brandAssets.logo.height}px` : '42px',
          maxWidth: brandAssets?.logo?.width ? `${brandAssets.logo.width}px` : '220px',
        }}
        className={cn(
          "h-auto w-auto max-h-10 object-contain transition-all duration-200",
          className
        )}
        onError={() => setImgError(true)}
      />
    );
  }

  // 2. Icon-only Logo (Favicon SVG Emblem)
  if (variant === 'icon') {
    return (
      <div className={cn("relative flex items-center justify-center shrink-0", className)}>
        <FaviconSvg className={cn("h-9 w-9", iconClassName)} />
      </div>
    );
  }

  // Helper to render store name with primary color highlight
  const renderStoreName = () => {
    const rawName = storeInfo?.store_name?.trim();
    if (!rawName || rawName.toUpperCase() === 'NETRAVA' || rawName.toLowerCase() === 'cervical pro') {
      return <span>InkFold</span>;
    }
    if (rawName.toLowerCase() === 'inkfold') {
      return <span>InkFold</span>;
    }
    return <span>{rawName}</span>;
  };

  // Helper to feature Netrava in tagline only
  const renderTagline = () => {
    const rawTagline = storeInfo?.tagline?.trim();
    if (rawTagline && /netrava/i.test(rawTagline)) {
      return rawTagline;
    }
    if (rawTagline && rawTagline !== "Everything your desk dreams of.") {
      return `by Netrava • ${rawTagline}`;
    }
    return "by Netrava • Everything your desk dreams of.";
  };

  // 3. Full Logo: Favicon SVG Emblem + Store Name in Fraunces + Tagline
  return (
    <div className={cn("flex items-center gap-1.5 sm:gap-2.5", className)}>
      <FaviconSvg className={cn("h-7 w-7 sm:h-8 sm:w-8 md:h-9 md:w-9", iconClassName)} />

      {/* Store Name and Subtitle in Fraunces */}
      <div className="flex flex-col text-left">
        <span
          className="font-heading text-base sm:text-xl font-bold leading-tight tracking-tight text-[var(--color-text,#1B1B33)]"
          style={{ color: variant === 'white' ? '#ffffff' : undefined }}
        >
          {renderStoreName()}
        </span>
        {showTagline && (
          <span
            className="font-sans text-[10px] font-medium tracking-wide leading-none mt-0.5 text-[var(--color-text-secondary,#5C5C75)]"
            style={{
              color: variant === 'white' ? 'rgba(255, 255, 255, 0.7)' : undefined,
            }}
          >
            {/* Mobile: show ONLY 'BY NETRAVA' */}
            <span className="sm:hidden font-bold tracking-wider uppercase text-[8.5px] text-[var(--color-text-secondary,#5C5C75)]">
              BY NETRAVA
            </span>
            {/* Tablet & Desktop: show full stationery tagline */}
            <span className="hidden sm:inline">
              {renderTagline()}
            </span>
          </span>
        )}
      </div>
    </div>
  );
}

export default BrandLogo;
