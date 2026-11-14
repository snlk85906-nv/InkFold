import React, { useState, useEffect } from 'react';
import { useStoreSettings } from '@/hooks/useStoreSettings';
import type { BrandAssets, StoreInfo } from '@/types/storeSettings';
import { Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface BrandLogoProps {
  variant?: 'full' | 'icon' | 'white' | 'dark';
  className?: string;
}

/**
 * BrandLogo Component
 * Implements PRD Section 8.2: Dynamic Admin-Driven Storefront Logo.
 * Displays uploaded brand logo from Supabase Storage or falls back to
 * the coded Lucide Plus gradient squircle emblem with CSS variables.
 */
export function BrandLogo({ variant = 'full', className = '' }: BrandLogoProps) {
  const { data: brandAssets } = useStoreSettings<BrandAssets>('brand_assets');
  const { data: storeInfo } = useStoreSettings<StoreInfo>('store_info');
  const [imgError, setImgError] = useState(false);

  const primaryUrl = brandAssets?.logo?.primary_url;
  const whiteUrl = brandAssets?.logo?.white_url;
  const darkUrl = brandAssets?.logo?.dark_url;
  const iconOnlyUrl = brandAssets?.logo?.icon_only_url;

  // Resolve best logo URL depending on variant with robust fallbacks
  let resolvedUrl: string | undefined;

  if (variant === 'white') {
    resolvedUrl = whiteUrl || primaryUrl;
  } else if (variant === 'dark') {
    resolvedUrl = darkUrl || primaryUrl || whiteUrl;
  } else if (variant === 'icon') {
    resolvedUrl = iconOnlyUrl || primaryUrl || whiteUrl;
  } else {
    // 'full'
    resolvedUrl = primaryUrl || whiteUrl || darkUrl;
  }

  // Reset image error if URL changes
  useEffect(() => {
    setImgError(false);
  }, [resolvedUrl]);

  // 1. Custom Admin Logo Uploaded (Hot-swappable via Supabase Storage)
  if (resolvedUrl && !imgError) {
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

  // 2. Icon-only Fallback
  if (variant === 'icon') {
    return (
      <div
        className={cn(
          "relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--color-primary)] to-teal-700 shadow-lg shrink-0",
          className
        )}
      >
        <Plus className="h-5 w-5 text-white" strokeWidth={3} />
        <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[var(--color-accent)]">
          <span className="absolute inset-0 animate-ping rounded-full bg-[var(--color-accent)] opacity-75" />
        </span>
      </div>
    );
  }

  // Helper to split "CervicalPro" into "Cervical" + "Pro" with primary color on "Pro"
  const renderStoreName = () => {
    const rawName = storeInfo?.store_name || 'CervicalPro';
    const parts = rawName.includes(' ')
      ? rawName.split(' ')
      : rawName.split(/(?=[A-Z])/).filter(Boolean);

    if (parts.length <= 1) {
      return <span>{rawName}</span>;
    }

    const first = parts[0];
    const rest = rawName.includes(' ') ? parts.slice(1).join(' ') : parts.slice(1).join('');

    return (
      <>
        <span>{first}</span>
        <span style={{ color: 'var(--color-primary)' }}>
          {rawName.includes(' ') ? ` ${rest}` : rest}
        </span>
      </>
    );
  };

  // 3. Fallback Coded Logo (Replicating Header SVG/JSX with CSS Variables)
  return (
    <div className={cn("flex items-center gap-2", className)}>
      {/* Lucide Plus icon in gradient squircle with ping animation */}
      <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--color-primary)] to-teal-700 shadow-lg shrink-0">
        <Plus className="h-5 w-5 text-white" strokeWidth={3} />
        <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[var(--color-accent)]">
          <span className="absolute inset-0 animate-ping rounded-full bg-[var(--color-accent)] opacity-75" />
        </span>
      </div>

      {/* Store Name and Subtitle */}
      <div className="flex flex-col">
        <span
          className="font-heading text-xl font-black leading-tight"
          style={{ color: variant === 'white' ? '#ffffff' : 'var(--color-text-primary)' }}
        >
          {renderStoreName()}
        </span>
        {storeInfo?.tagline && (
          <span
            className="text-[9px] font-bold uppercase tracking-widest leading-none mt-0.5"
            style={{
              color: variant === 'white' ? 'rgb(148 163 184)' : 'var(--color-text-muted)',
            }}
          >
            {storeInfo.tagline}
          </span>
        )}
      </div>
    </div>
  );
}

export default BrandLogo;
