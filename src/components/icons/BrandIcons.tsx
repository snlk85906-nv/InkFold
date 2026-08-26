import React from "react";
import { cn } from "@/lib/utils";

interface BrandIconProps extends React.SVGAttributes<SVGElement> {
  className?: string;
  size?: number;
}

/**
 * Official UPI (Unified Payments Interface) Logo SVG
 */
export const UpiIcon: React.FC<BrandIconProps> = ({ className, size = 24, ...props }) => (
  <svg
    viewBox="0 0 100 32"
    height={size}
    width={size ? (size * 100) / 32 : undefined}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={cn("shrink-0", className)}
    role="img"
    aria-label="UPI - Unified Payments Interface"
    {...props}
  >
    {/* UPI Green and Orange Arrows */}
    <path d="M14.5 4L24 16L14.5 28H8L17.5 16L8 4H14.5Z" fill="#097939" />
    <path d="M21.5 4L31 16L21.5 28H15L24.5 16L15 4H21.5Z" fill="#ED752E" />
    {/* Text: UPI */}
    <text
      x="36"
      y="22"
      fontFamily="system-ui, -apple-system, sans-serif"
      fontWeight="900"
      fontSize="20"
      letterSpacing="1"
      fill="currentColor"
    >
      UPI
    </text>
  </svg>
);

/**
 * Official Visa Logo SVG
 */
export const VisaIcon: React.FC<BrandIconProps> = ({ className, size = 20, ...props }) => (
  <svg
    viewBox="0 0 48 16"
    height={size}
    width={size ? (size * 48) / 16 : undefined}
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
    className={cn("shrink-0", className)}
    role="img"
    aria-label="Visa"
    {...props}
  >
    <path
      d="M18.87 1.15L12.35 15H8.08L4.93 4.2C4.74 3.47 4.58 3.2 4.02 2.89C3.1 2.39 1.7 1.94 0.44 1.67L0.53 1.15H7.38C8.28 1.15 9.07 1.75 9.27 2.76L11.04 11.95L15.34 1.15H18.87ZM35.34 10.37C35.36 6.84 30.17 6.64 30.2 4.96C30.21 4.45 30.72 3.9 31.81 3.76C32.35 3.69 33.87 3.63 35.47 4.35L36.12 1.48C35.23 1.17 34.09 0.88 32.65 0.88C28.74 0.88 25.99 2.86 25.97 5.72C25.94 7.82 27.91 8.98 29.41 9.68C30.95 10.4 31.47 10.86 31.46 11.51C31.44 12.51 30.2 12.95 29.04 12.97C27.27 13 26.24 12.51 25.43 12.14L24.74 15.19C25.62 15.58 27.23 15.91 28.91 15.94C33.07 15.94 35.8 13.97 35.84 10.9L35.34 10.37ZM46.33 15H49.97L46.84 1.15H43.46C42.69 1.15 42.03 1.57 41.74 2.24L35.65 15H39.87L40.71 12.75H45.86L46.33 15ZM41.88 9.68L44.02 4.09L45.24 9.68H41.88ZM24.47 1.15L21.13 15H17.06L20.4 1.15H24.47Z"
      fill="#1A1F71"
    />
  </svg>
);

/**
 * Official Mastercard Overlapping Circles Logo SVG
 */
export const MastercardIcon: React.FC<BrandIconProps> = ({ className, size = 20, ...props }) => (
  <svg
    viewBox="0 0 38 24"
    height={size}
    width={size ? (size * 38) / 24 : undefined}
    xmlns="http://www.w3.org/2000/svg"
    className={cn("shrink-0", className)}
    role="img"
    aria-label="Mastercard"
    {...props}
  >
    <rect width="38" height="24" rx="3" fill="none" />
    <circle cx="14" cy="12" r="9" fill="#EB001B" />
    <circle cx="24" cy="12" r="9" fill="#F79E1B" fillOpacity="0.9" />
    <path
      d="M19 5.58A8.96 8.96 0 0 1 22.38 12 8.96 8.96 0 0 1 19 18.42 8.96 8.96 0 0 1 15.62 12 8.96 8.96 0 0 1 19 5.58Z"
      fill="#FF5F00"
    />
  </svg>
);

/**
 * Official RuPay Logo SVG
 */
export const RuPayIcon: React.FC<BrandIconProps> = ({ className, size = 18, ...props }) => (
  <svg
    viewBox="0 0 72 20"
    height={size}
    width={size ? (size * 72) / 20 : undefined}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={cn("shrink-0", className)}
    role="img"
    aria-label="RuPay"
    {...props}
  >
    <text
      x="2"
      y="15"
      fontFamily="system-ui, -apple-system, sans-serif"
      fontWeight="900"
      fontSize="16"
      letterSpacing="0.5"
      fill="#097939"
    >
      Ru
    </text>
    <text
      x="28"
      y="15"
      fontFamily="system-ui, -apple-system, sans-serif"
      fontWeight="900"
      fontSize="16"
      letterSpacing="0.5"
      fill="#005B9F"
    >
      Pay
    </text>
    {/* RuPay Orange/Cyan Geometric Slashes */}
    <path d="M58 3L65 10L58 17H53L60 10L53 3H58Z" fill="#F37021" />
    <path d="M64 3L71 10L64 17H59L66 10L59 3H64Z" fill="#00A5DF" />
  </svg>
);

/**
 * Official Instagram Glyph Logo SVG
 */
export const InstagramBrandIcon: React.FC<BrandIconProps> = ({ className, size = 20, ...props }) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
    className={cn("shrink-0", className)}
    role="img"
    aria-label="Instagram"
    {...props}
  >
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
  </svg>
);

/**
 * Official Facebook 'f' Logo SVG
 */
export const FacebookBrandIcon: React.FC<BrandIconProps> = ({ className, size = 20, ...props }) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
    className={cn("shrink-0", className)}
    role="img"
    aria-label="Facebook"
    {...props}
  >
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
  </svg>
);

/**
 * Official YouTube Logo SVG
 */
export const YoutubeBrandIcon: React.FC<BrandIconProps> = ({ className, size = 20, ...props }) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
    className={cn("shrink-0", className)}
    role="img"
    aria-label="YouTube"
    {...props}
  >
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
  </svg>
);

/**
 * Official Twitter / X Logo SVG
 */
export const XBrandIcon: React.FC<BrandIconProps> = ({ className, size = 20, ...props }) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
    className={cn("shrink-0", className)}
    role="img"
    aria-label="X (formerly Twitter)"
    {...props}
  >
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

/**
 * Official WhatsApp Speech Bubble Logo SVG
 */
export const WhatsAppBrandIcon: React.FC<BrandIconProps> = ({ className, size = 24, ...props }) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
    className={cn("shrink-0", className)}
    role="img"
    aria-label="WhatsApp"
    {...props}
  >
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </svg>
);
