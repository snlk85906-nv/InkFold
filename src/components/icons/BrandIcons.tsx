import React from "react";
import { cn } from "@/lib/utils";

export interface BrandIconProps extends React.SVGAttributes<SVGElement> {
  className?: string;
  size?: number;
}

/**
 * Pure Vector UPI (Unified Payments Interface) Logo SVG
 */
export const UpiIcon: React.FC<BrandIconProps> = ({ className, size = 18, ...props }) => (
  <svg
    viewBox="0 0 64 22"
    height={size}
    width={size ? (size * 64) / 22 : undefined}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={cn("shrink-0", className)}
    role="img"
    aria-label="UPI"
    {...props}
  >
    {/* UPI Chevrons */}
    <path d="M9.5 3.5L16.2 11L9.5 18.5H4.8L11.5 11L4.8 3.5H9.5Z" fill="#00B060" />
    <path d="M15.5 3.5L22.2 11L15.5 18.5H10.8L17.5 11L10.8 3.5H15.5Z" fill="#F47B20" />
    {/* Vector Letter 'U' */}
    <path
      d="M26.5 4.5V13.8C26.5 16.8 28.5 18.8 31.5 18.8C34.5 18.8 36.5 16.8 36.5 13.8V4.5H33.5V13.6C33.5 15.2 32.7 16.1 31.5 16.1C30.3 16.1 29.5 15.2 29.5 13.6V4.5H26.5Z"
      fill="currentColor"
    />
    {/* Vector Letter 'P' */}
    <path
      d="M39.5 4.5V18.5H42.5V14H45.5C48.5 14 50.5 12.2 50.5 9.2C50.5 6.2 48.5 4.5 45.5 4.5H39.5ZM42.5 7.2H45.2C46.8 7.2 47.5 8 47.5 9.2C47.5 10.5 46.8 11.3 45.2 11.3H42.5V7.2Z"
      fill="currentColor"
    />
    {/* Vector Letter 'I' */}
    <path
      d="M53.5 4.5H56.5V18.5H53.5V4.5Z"
      fill="currentColor"
    />
  </svg>
);

/**
 * Pure Vector Visa Logo SVG
 */
export const VisaIcon: React.FC<BrandIconProps> = ({ className, size = 16, ...props }) => (
  <svg
    viewBox="0 0 54 18"
    height={size}
    width={size ? (size * 54) / 18 : undefined}
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
    className={cn("shrink-0", className)}
    role="img"
    aria-label="Visa"
    {...props}
  >
    <path
      d="M20.2 1.5L13.2 16.5H8.7L5.3 4.8C5.1 4 4.9 3.7 4.3 3.4C3.3 2.8 1.8 2.3 0.5 2L0.6 1.5H8.1C9.1 1.5 9.9 2.1 10.1 3.2L12 13.2L16.6 1.5H20.2Z"
    />
    <path
      d="M5.3 4.8C5.1 4 4.9 3.7 4.3 3.4C3.3 2.8 1.8 2.3 0.5 2L0.6 1.5H8.1C9.1 1.5 9.9 2.1 10.1 3.2L10.9 7.8C9.9 5.8 7.6 4.9 5.3 4.8Z"
      fill="#F59E0B"
    />
    <path
      d="M26.2 1.5L22.6 16.5H18.3L21.9 1.5H26.2Z"
    />
    <path
      d="M37.8 11.5C37.8 7.6 32.2 7.4 32.2 5.5C32.2 4.9 32.8 4.3 34 4.2C34.6 4.1 36.2 4 38 4.8L38.7 1.6C37.7 1.3 36.5 1 35 1C30.8 1 27.8 3.2 27.8 6.3C27.8 8.6 29.9 9.9 31.5 10.7C33.2 11.5 33.7 12 33.7 12.7C33.7 13.8 32.4 14.3 31.1 14.3C29.2 14.3 28.1 13.8 27.2 13.4L26.5 16.7C27.4 17.1 29.2 17.5 31 17.5C35.5 17.5 38.4 15.3 38.4 11.9L37.8 11.5Z"
    />
    <path
      d="M49.6 16.5H53.5L50.1 1.5H46.5C45.7 1.5 45 1.9 44.7 2.7L38.2 16.5H42.7L43.6 14H49.1L49.6 16.5ZM44.8 10.7L47.1 4.6L48.4 10.7H44.8Z"
    />
  </svg>
);

/**
 * Pure Vector Mastercard Overlapping Circles Logo SVG
 */
export const MastercardIcon: React.FC<BrandIconProps> = ({ className, size = 18, ...props }) => (
  <svg
    viewBox="0 0 36 22"
    height={size}
    width={size ? (size * 36) / 22 : undefined}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={cn("shrink-0", className)}
    role="img"
    aria-label="Mastercard"
    {...props}
  >
    <circle cx="12" cy="11" r="9" fill="#EB001B" />
    <circle cx="24" cy="11" r="9" fill="#F79E1B" fillOpacity="0.95" />
    <path
      d="M18 4.65A8.96 8.96 0 0 1 21.36 11 8.96 8.96 0 0 1 18 17.35 8.96 8.96 0 0 1 14.64 11 8.96 8.96 0 0 1 18 4.65Z"
      fill="#FF5F00"
    />
  </svg>
);

/**
 * Pure Vector RuPay Logo SVG
 */
export const RuPayIcon: React.FC<BrandIconProps> = ({ className, size = 16, ...props }) => (
  <svg
    viewBox="0 0 68 18"
    height={size}
    width={size ? (size * 68) / 18 : undefined}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={cn("shrink-0", className)}
    role="img"
    aria-label="RuPay"
    {...props}
  >
    {/* Ru Vector Paths */}
    <path
      d="M3 2.5H9.5C12.2 2.5 14 3.9 14 6.1C14 7.9 12.8 9.2 11 9.6L14.5 15.5H11.2L8.2 10.3H5.8V15.5H3V2.5ZM5.8 8.1H9.2C10.5 8.1 11.2 7.4 11.2 6.2C11.2 5 10.5 4.4 9.2 4.4H5.8V8.1Z"
      fill="#00B060"
    />
    <path
      d="M15.5 6.8H18.2V12.2C18.2 14.2 19.3 15.5 21.2 15.5C23.1 15.5 24.2 14.2 24.2 12.2V6.8H26.9V12C26.8 15.5 24.6 17.5 21.2 17.5C17.8 17.5 15.5 15.5 15.5 12V6.8Z"
      fill="#00B060"
    />
    {/* Pay Vector Paths */}
    <path
      d="M29.5 2.5H35.2C38 2.5 39.8 4.1 39.8 6.7C39.8 9.3 38 10.9 35.2 10.9H32.3V15.5H29.5V2.5ZM32.3 8.7H35C36.4 8.7 37.1 8 37.1 6.7C37.1 5.4 36.4 4.7 35 4.7H32.3V8.7Z"
      fill="#00A5DF"
    />
    <path
      d="M46.8 6.8V8.2C46 7.3 44.8 6.6 43.2 6.6C40.8 6.6 39.2 8.2 39.2 10.4C39.2 12.8 41.1 13.9 43.8 13.9H46.8V15.2H40.8V16.8H47.2C48.6 16.8 49.4 16 49.4 14.5V6.8H46.8ZM46.8 12.1H43.9C42.4 12.1 41.6 11.5 41.6 10.4C41.6 9.4 42.4 8.6 43.7 8.6C45 8.6 46.2 9.3 46.8 10.1V12.1Z"
      fill="#00A5DF"
    />
    {/* RuPay Orange & Cyan Slashes */}
    <path d="M52.5 2.5L58.5 9L52.5 15.5H48.5L54.5 9L48.5 2.5H52.5Z" fill="#F47B20" />
    <path d="M58.5 2.5L64.5 9L58.5 15.5H54.5L60.5 9L54.5 2.5H58.5Z" fill="#00A5DF" />
  </svg>
);

/**
 * Pure Vector Razorpay Logo SVG
 */
export const RazorpayIcon: React.FC<BrandIconProps> = ({ className, size = 18, ...props }) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={cn("shrink-0", className)}
    role="img"
    aria-label="Razorpay"
    {...props}
  >
    <path
      d="M22.4 0L10.1 14.1H4.6L1.6 24H7.2L9.3 17.3H14.9L22.4 0Z"
      fill="#0C2340"
    />
    <path
      d="M13.2 0L5.3 9.1H11.5L8.5 18.8L19.3 6.6H13.1L15.3 0H13.2Z"
      fill="#3395FF"
    />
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
