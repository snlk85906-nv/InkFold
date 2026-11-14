
import React from 'react';
import { useStoreSettings } from '@/hooks/useStoreSettings';
import type { BrandAssets, StoreInfo } from '@/types/storeSettings';
import { Plus } from 'lucide-react';

export interface BrandLogoProps {
  variant?: 'full' | 'icon' | 'white';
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

  const logoUrl =
    variant === 'white'
      ? brandAssets?.logo?.white_url
      : variant === 'icon'
        ? brandAssets?.logo?.icon_only_url
        : brandAssets?.logo?.primary_url;

  // 1. Custom Admin Logo Uploaded (Hot-swappable via Supabase Storage)
  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={brandAssets?.logo?.alt_text || storeInfo?.store_name || 'Store Logo'}
        width={brandAssets?.logo?.width || 160}
        height={brandAssets?.logo?.height || 40}
        className={className}
      />
    );
  }

  // 2. Icon-only Fallback
  if (variant === 'icon') {
    return (
      <div
        className={`relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--color-primary)] to-teal-700 shadow-lg shrink-0 ${className}`}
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
    <div className={`flex items-center gap-2 ${className}`}>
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

