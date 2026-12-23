// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { supabase } from "../_shared/supabaseClient.ts";
import { handleCors, jsonResponse, errorResponse } from "../_shared/cors.ts";
import { requireAdminOrService, getIntegrationSecretsMap } from "../_shared/secrets.ts";

type EmailHeaderStyle = "dark_ink" | "indigo" | "paper";

interface EmailThemeTokens {
  storeName: string;
  tagline: string;
  supportEmail: string;
  siteUrl: string;
  logoUrl: string;
  logoWidth: number;
  showLogo: boolean;
  showTagline: boolean;
  headerStyle: EmailHeaderStyle;
  primaryColor: string;
  primaryDark: string;
  primaryLight: string;
  inkColor: string;
  mutedTextColor: string;
  paperBg: string;
  surfaceMuted: string;
  borderColor: string;
  borderStrong: string;
  successColor: string;
  accentColor: string;
  heroFrom: string;
  heroVia: string;
  heroTo: string;
  footerText: string;
  currencySymbol: string;
}

const LEGACY_STORE_NAMES = new Set(["NETRAVA", "CERVICAL PRO"]);
const LEGACY_TAGLINES = new Set(["THE TECH OF BUYING"]);
const LEGACY_PRIMARY_HEXES = new Set(["#00B67A", "#059669", "#047857", "#065F46"]);

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeColor(value: unknown, fallback: string, rejectLegacy = false): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (!/^#[0-9a-fA-F]{3,8}$/.test(trimmed)) return fallback;
  if (rejectLegacy && LEGACY_PRIMARY_HEXES.has(trimmed.toUpperCase())) return fallback;
  return trimmed;
}

function sanitizeUrl(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed.replace(/\/+$/, "");
  return fallback;
}

function resolveActionUrl(rawUrl: unknown, siteUrl: string, fallbackPath = "/products"): string {
  const value = typeof rawUrl === "string" ? rawUrl.trim() : "";
  if (!value) return `${siteUrl}${fallbackPath}`;
  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith("/") && !value.startsWith("//")) return `${siteUrl}${value}`;
  return `${siteUrl}${fallbackPath}`;
}

function formatPrice(amount: unknown, symbol = "₹"): string {
  const num = Number(amount);
  const safeNum = Number.isFinite(num) ? num : 0;
  return `${symbol}${safeNum.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

function interpolateTokens(template: string, tokens: Record<string, string>): string {
  return template
    .replace(/#\{order_id\}/gi, `#${tokens.order_id || ""}`)
    .replace(/\{order_id\}/gi, tokens.order_id || "")
    .replace(/\{order_number\}/gi, tokens.order_number || tokens.order_id || "")
    .replace(/\{customer_name\}/gi, tokens.customer_name || "")
    .replace(/\{tracking_number\}/gi, tokens.tracking_number || "")
    .replace(/\{store_name\}/gi, tokens.store_name || "")
    .replace(/\{tagline\}/gi, tokens.tagline || "");
}

function renderParagraphs(text: string, color: string): string {
  const blocks = String(text || "")
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  if (blocks.length === 0) return "";
  return blocks
    .map(
      (block, idx) =>
        `<p style="margin: 0 0 ${idx === blocks.length - 1 ? 20 : 12}px; color: ${color}; font-size: 14px; line-height: 1.65;">${escapeHtml(block).replace(/\n/g, "<br>")}</p>`
    )
    .join("");
}

function buildThemeTokens(settings: Record<string, any>): EmailThemeTokens {
  const storeInfo = settings.store_info || {};
  const themeColors = settings.theme_config?.colors || {};
  const brandAssets = settings.brand_assets || {};
  const seoDefaults = settings.seo_defaults || {};
  const emailTemplates = settings.email_templates || {};
  const branding = emailTemplates.branding || {};
  const emailConfig = settings.integrations?.email?.resend || {};

  const rawName = typeof storeInfo.store_name === "string" ? storeInfo.store_name.trim() : "";
  const storeName =
    !rawName || LEGACY_STORE_NAMES.has(rawName.toUpperCase()) ? "InkFold" : rawName;

  const rawTagline = typeof storeInfo.tagline === "string" ? storeInfo.tagline.trim() : "";
  const tagline =
    !rawTagline || LEGACY_TAGLINES.has(rawTagline.toUpperCase())
      ? "by Netrava • Everything your desk dreams of."
      : rawTagline;

  const primaryFromBranding = sanitizeColor(branding.primary_color, "", true);
  const primaryFromOrderTpl = sanitizeColor(
    emailTemplates?.order_confirmation?.primary_color,
    "",
    true
  );
  const primaryFromTheme = sanitizeColor(themeColors.primary, "", true);
  const primaryColor =
    primaryFromBranding || primaryFromOrderTpl || primaryFromTheme || "#4F46E5";

  const rawHeaderStyle = branding.header_style;
  const headerStyle: EmailHeaderStyle =
    rawHeaderStyle === "indigo" || rawHeaderStyle === "paper" ? rawHeaderStyle : "dark_ink";

  const customEmailLogo = typeof branding.logo_url === "string" ? branding.logo_url.trim() : "";
  const storeBrandLogo =
    headerStyle === "paper"
      ? brandAssets?.logo?.dark_url ||
        brandAssets?.logo?.primary_url ||
        brandAssets?.logo?.white_url ||
        ""
      : brandAssets?.logo?.white_url ||
        brandAssets?.logo?.primary_url ||
        brandAssets?.logo?.dark_url ||
        "";

  const rawLogoUrl = customEmailLogo || (typeof storeBrandLogo === "string" ? storeBrandLogo.trim() : "");
  const logoUrl =
    /^https?:\/\//i.test(rawLogoUrl) || (rawLogoUrl.startsWith("/") && !rawLogoUrl.startsWith("//"))
      ? rawLogoUrl
      : "";
  const parsedLogoWidth = Number(branding.logo_width || brandAssets?.logo?.width || 160);
  const logoWidth =
    Number.isFinite(parsedLogoWidth) && parsedLogoWidth >= 60 && parsedLogoWidth <= 280
      ? parsedLogoWidth
      : 160;

  const showLogo =
    branding.show_logo !== undefined
      ? Boolean(branding.show_logo)
      : emailTemplates?.order_confirmation?.show_logo !== false;

  const showTagline = branding.show_tagline !== false;

  const siteUrl = sanitizeUrl(
    seoDefaults?.canonical_base_url || Deno.env.get("SITE_URL"),
    "https://netrava.in"
  );

  const supportEmail =
    (typeof branding.support_email === "string" && branding.support_email.trim()) ||
    emailConfig?.reply_to ||
    storeInfo?.support_email ||
    storeInfo?.contact_email ||
    "support@inkfold.in";

  const footerText =
    (typeof branding.footer_text === "string" && branding.footer_text.trim()) ||
    emailTemplates?.order_confirmation?.footer_text ||
    "Stationery advice or order questions? Reply to this email anytime.";

  return {
    storeName,
    tagline,
    supportEmail,
    siteUrl,
    logoUrl,
    logoWidth,
    showLogo,
    showTagline,
    headerStyle,
    primaryColor,
    primaryDark: sanitizeColor(themeColors.primary_dark, "#3730A3", true),
    primaryLight: sanitizeColor(themeColors.primary_light, "#EEF2FF"),
    inkColor: sanitizeColor(themeColors.text || themeColors.text_primary, "#1B1B33"),
    mutedTextColor: sanitizeColor(
      themeColors.text_secondary || themeColors.text_muted,
      "#5C5C75"
    ),
    paperBg: sanitizeColor(themeColors.paper || themeColors.bg_secondary, "#FAF9F5"),
    surfaceMuted: sanitizeColor(
      themeColors.surface_muted || themeColors.bg_tertiary,
      "#F3F2EC"
    ),
    borderColor: sanitizeColor(themeColors.border || themeColors.border_default, "#E8E6DD"),
    borderStrong: sanitizeColor(themeColors.border_strong, "#CFCBBE"),
    successColor: sanitizeColor(themeColors.success, "#12805C"),
    accentColor: sanitizeColor(branding.accent_color || themeColors.accent, "#FDE047"),
    heroFrom: sanitizeColor(themeColors.gradient_hero_from, "#1B1B33"),
    heroVia: sanitizeColor(themeColors.gradient_hero_via, "#2A2A48"),
    heroTo: sanitizeColor(themeColors.gradient_hero_to, "#3730A3", true),
    footerText,
    currencySymbol: storeInfo?.currency_symbol || "₹",
  };
}

function renderEmailHeaderBrand(theme: EmailThemeTokens): {
  headerCellStyle: string;
  brandHtml: string;
} {
  const safeStoreName = escapeHtml(theme.storeName);
  const safeTagline = escapeHtml(theme.tagline);

  const isPaperHeader = theme.headerStyle === "paper";
  const isIndigoHeader = theme.headerStyle === "indigo";

  const headerBg = isPaperHeader
    ? `background-color: ${theme.paperBg}; border-bottom: 1px solid ${theme.borderColor};`
    : isIndigoHeader
      ? `background-color: ${theme.primaryColor}; background-image: linear-gradient(135deg, ${theme.primaryColor} 0%, ${theme.primaryDark} 100%);`
      : `background-color: ${theme.heroFrom}; background-image: linear-gradient(135deg, ${theme.heroFrom} 0%, ${theme.heroVia} 60%, ${theme.heroTo} 100%);`;

  const titleColor = isPaperHeader ? theme.inkColor : "#FFFFFF";
  const taglineColor = isPaperHeader
    ? theme.mutedTextColor
    : isIndigoHeader
      ? "#E0E7FF"
      : "#C7D2FE";

  const headerCellStyle = `${headerBg} padding: 28px 28px; text-align: center;`;

  if (!theme.showLogo) {
    return {
      headerCellStyle,
      brandHtml: `
        <div style="font-family: 'Fraunces', Georgia, 'Times New Roman', serif; font-size: 24px; font-weight: 700; letter-spacing: -0.02em; color: ${titleColor}; line-height: 1.2;">${safeStoreName}</div>
        ${
          theme.showTagline
            ? `<div style="margin-top: 5px; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 11px; font-weight: 500; color: ${taglineColor}; letter-spacing: 0.02em;">${safeTagline}</div>`
            : ""
        }
      `,
    };
  }

  if (theme.logoUrl) {
    return {
      headerCellStyle,
      brandHtml: `
        <img src="${escapeHtml(theme.logoUrl)}" alt="${safeStoreName}" width="${theme.logoWidth}" style="max-height: 48px; max-width: ${theme.logoWidth}px; width: auto; height: auto; display: inline-block; border: 0; margin: 0 auto;" />
        ${
          theme.showTagline
            ? `<div style="margin-top: 8px; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 11px; font-weight: 500; color: ${taglineColor}; letter-spacing: 0.02em;">${safeTagline}</div>`
            : ""
        }
      `,
    };
  }

  const emblemUrl = `${theme.siteUrl}/favicon.svg`;
  return {
    headerCellStyle,
    brandHtml: `
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin: 0 auto;">
        <tr>
          <td style="vertical-align: middle; padding-right: 12px;">
            <img src="${escapeHtml(emblemUrl)}" alt="" width="38" height="38" style="display: block; width: 38px; height: 38px; border: 0; border-radius: 999px;" />
          </td>
          <td align="left" style="vertical-align: middle; text-align: left;">
            <div style="font-family: 'Fraunces', Georgia, 'Times New Roman', serif; font-size: 25px; font-weight: 700; letter-spacing: -0.02em; color: ${titleColor}; line-height: 1.15;">${safeStoreName}</div>
            ${
              theme.showTagline
                ? `<div style="margin-top: 3px; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 11px; font-weight: 500; color: ${taglineColor}; letter-spacing: 0.02em;">${safeTagline}</div>`
                : ""
            }
          </td>
        </tr>
      </table>
    `,
  };
}

function wrapEmailHtml(
  title: string,
  preheader: string,
  bodyContent: string,
  theme: EmailThemeTokens
): string {
  const safeTitle = escapeHtml(title);
  const safePreheader = escapeHtml(preheader);
  const safeStoreName = escapeHtml(theme.storeName);
  const safeSupportEmail = escapeHtml(theme.supportEmail);
  const safeFooterText = escapeHtml(theme.footerText);
  const year = new Date().getFullYear();
  const { headerCellStyle, brandHtml } = renderEmailHeaderBrand(theme);

  const preheaderHtml = safePreheader
    ? `<div style="display: none; max-height: 0px; overflow: hidden; mso-hide: all; font-size: 1px; line-height: 1px; color: ${theme.paperBg};">${safePreheader}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>`
    : "";

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${safeTitle}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Inter:wght@400;500;600;700&display=swap');
    body { margin: 0; padding: 0; background-color: ${theme.paperBg}; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: ${theme.inkColor}; -webkit-font-smoothing: antialiased; }
    a { color: ${theme.primaryColor}; }
    @media only screen and (max-width: 620px) {
      .email-shell { padding: 12px 8px !important; }
      .email-body { padding: 24px 18px !important; }
      .email-header { padding: 22px 18px !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: ${theme.paperBg}; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: ${theme.inkColor};">
  ${preheaderHtml}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: ${theme.paperBg}; width: 100%;">
    <tr>
      <td align="center" class="email-shell" style="padding: 28px 16px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width: 600px; width: 100%; background-color: #FFFFFF; border-radius: 16px; overflow: hidden; border: 1px solid ${theme.borderColor}; box-shadow: 0 4px 20px rgba(27, 27, 51, 0.06);">
          <!-- Top Primary Ribbon -->
          <tr>
            <td style="height: 4px; background-color: ${theme.primaryColor}; font-size: 0; line-height: 0;">&nbsp;</td>
          </tr>
          <!-- Header with Brand Main Logo -->
          <tr>
            <td align="center" class="email-header" style="${headerCellStyle}">
              ${brandHtml}
            </td>
          </tr>
          <!-- Main Content -->
          <tr>
            <td class="email-body" style="padding: 32px 28px; font-size: 14px; line-height: 1.65; color: ${theme.inkColor};">
              ${bodyContent}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td align="center" style="background-color: ${theme.surfaceMuted}; padding: 22px 28px; text-align: center; border-top: 1px solid ${theme.borderColor}; font-size: 12px; line-height: 1.6; color: ${theme.mutedTextColor};">
              <p style="margin: 0 0 6px; color: ${theme.mutedTextColor};">${safeFooterText}</p>
              <p style="margin: 0 0 8px; color: ${theme.mutedTextColor};">
                Need help? Reach us at <a href="mailto:${safeSupportEmail}" style="color: ${theme.primaryColor}; text-decoration: none; font-weight: 600;">${safeSupportEmail}</a>
              </p>
              <p style="margin: 0; font-size: 11px; color: ${theme.mutedTextColor};">
                &copy; ${year} ${safeStoreName}. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

function renderItemRows(items: any[], theme: EmailThemeTokens): string {
  if (!Array.isArray(items) || items.length === 0) return "";

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; border-collapse: collapse;">
      ${items
        .map((item: any) => {
          const name = escapeHtml(item.product_name || item.productName || "Stationery Item");
          const variant = item.variant_name || item.variantName;
          const qty = Number(item.quantity ?? 1) || 1;
          const unitPrice = Number(item.unit_price ?? item.unitPrice ?? 0) || 0;
          const lineTotal =
            item.total_price !== undefined && item.total_price !== null
              ? Number(item.total_price)
              : unitPrice * qty;

          return `
            <tr>
              <td style="padding: 12px 0; border-bottom: 1px solid ${theme.borderColor}; vertical-align: top;">
                <div style="font-weight: 600; color: ${theme.inkColor}; font-size: 14px;">${name}</div>
                ${
                  variant
                    ? `<div style="font-size: 12px; color: ${theme.mutedTextColor}; margin-top: 2px;">Option: ${escapeHtml(variant)}</div>`
                    : ""
                }
                <div style="font-size: 12px; color: ${theme.mutedTextColor}; margin-top: 2px;">Qty: ${qty}</div>
              </td>
              <td align="right" style="padding: 12px 0 12px 12px; border-bottom: 1px solid ${theme.borderColor}; vertical-align: top; white-space: nowrap; font-weight: 700; color: ${theme.inkColor}; font-size: 14px;">
                ${formatPrice(lineTotal, theme.currencySymbol)}
              </td>
            </tr>
          `;
        })
        .join("")}
    </table>
  `;
}

function renderPrimaryButton(href: string, label: string, theme: EmailThemeTokens): string {
  if (!label) return "";
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin: 0 auto;">
      <tr>
        <td align="center" style="border-radius: 10px; background-color: ${theme.primaryColor};">
          <a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" style="display: inline-block; padding: 13px 28px; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 13px; font-weight: 700; color: #FFFFFF; text-decoration: none; border-radius: 10px; letter-spacing: 0.02em;">
            ${escapeHtml(label)}
          </a>
        </td>
      </tr>
    </table>
  `;
}

function renderBadge(
  label: string,
  theme: EmailThemeTokens,
  variant: "indigo" | "success" | "accent" = "indigo"
): string {
  if (!label) return "";
  const styles =
    variant === "success"
      ? `background-color: #ECFDF5; color: ${theme.successColor}; border: 1px solid #A7F3D0;`
      : variant === "accent"
        ? `background-color: ${theme.accentColor}; color: ${theme.inkColor}; border: 1px solid ${theme.borderStrong};`
        : `background-color: ${theme.primaryLight}; color: ${theme.primaryDark}; border: 1px solid #C7D2FE;`;

  return `
    <div style="margin-bottom: 18px;">
      <span style="display: inline-block; ${styles} font-weight: 700; padding: 4px 12px; border-radius: 999px; font-size: 11px; letter-spacing: 0.04em; text-transform: uppercase;">
        ${escapeHtml(label)}
      </span>
    </div>
  `;
}

function renderOrderSummaryBlock(
  orderNumber: string,
  items: any[],
  subtotal: number,
  shipping: number,
  total: number,
  theme: EmailThemeTokens
): string {
  if (!Array.isArray(items) || items.length === 0) return "";
  return `
    <div style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: ${theme.mutedTextColor}; border-bottom: 2px solid ${theme.borderColor}; padding-bottom: 8px; margin-top: 24px;">
      Order Summary &bull; <span style="color: ${theme.primaryColor};">#${escapeHtml(orderNumber)}</span>
    </div>

    ${renderItemRows(items, theme)}

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; margin-top: 14px; font-size: 13px; border-collapse: collapse;">
      <tr>
        <td style="padding: 5px 0; color: ${theme.mutedTextColor};">Subtotal</td>
        <td align="right" style="padding: 5px 0; font-weight: 600; color: ${theme.inkColor};">${formatPrice(subtotal, theme.currencySymbol)}</td>
      </tr>
      <tr>
        <td style="padding: 5px 0; color: ${theme.mutedTextColor};">Shipping &amp; Handling</td>
        <td align="right" style="padding: 5px 0; font-weight: 700; color: ${shipping === 0 ? theme.successColor : theme.inkColor};">
          ${shipping === 0 ? "FREE" : formatPrice(shipping, theme.currencySymbol)}
        </td>
      </tr>
      <tr>
        <td style="padding: 10px 0 0; border-top: 1px solid ${theme.borderStrong}; font-weight: 700; font-size: 15px; color: ${theme.inkColor};">
          Total
        </td>
        <td align="right" style="padding: 10px 0 0; border-top: 1px solid ${theme.borderStrong}; font-weight: 700; font-size: 16px; color: ${theme.primaryColor};">
          ${formatPrice(total, theme.currencySymbol)}
        </td>
      </tr>
    </table>
  `;
}

function renderShippingAddressBlock(
  address: any,
  customerName: string,
  theme: EmailThemeTokens
): string {
  if (!address || (!address.address_line_1 && !address.city)) return "";
  return `
    <div style="background-color: ${theme.paperBg}; border-radius: 12px; padding: 16px 18px; margin-top: 24px; border: 1px solid ${theme.borderColor};">
      <div style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: ${theme.inkColor}; margin-bottom: 6px;">
        Shipping To
      </div>
      <p style="margin: 0; font-size: 13px; line-height: 1.55; color: ${theme.mutedTextColor};">
        <strong style="color: ${theme.inkColor};">${escapeHtml(address.full_name || customerName)}</strong><br>
        ${escapeHtml(address.address_line_1 || "")}${address.address_line_2 ? `<br>${escapeHtml(address.address_line_2)}` : ""}<br>
        ${escapeHtml(address.city || "")}${address.state ? `, ${escapeHtml(address.state)}` : ""}${address.pin_code ? ` &ndash; ${escapeHtml(address.pin_code)}` : ""}<br>
        Phone: ${escapeHtml(address.phone || "On file")}
      </p>
    </div>
  `;
}

function renderTrackingBlock(
  carrier: string,
  awb: string,
  trackingUrl: string,
  ctaText: string,
  theme: EmailThemeTokens
): string {
  return `
    <div style="background-color: ${theme.primaryLight}; border: 1px solid #C7D2FE; border-radius: 14px; padding: 22px 20px; text-align: center; margin: 20px 0;">
      <div style="font-size: 11px; font-weight: 700; color: ${theme.primaryDark}; text-transform: uppercase; letter-spacing: 0.08em;">
        Courier Partner
      </div>
      <p style="margin: 6px 0 14px; font-size: 16px; font-weight: 700; color: ${theme.inkColor};">
        ${escapeHtml(carrier)}
      </p>
      <div style="font-size: 12px; color: ${theme.mutedTextColor};">Air Waybill (AWB)</div>
      <div style="display: inline-block; margin: 6px 0 18px; padding: 6px 14px; background-color: #FFFFFF; border: 1px solid ${theme.borderStrong}; border-radius: 8px; font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 16px; font-weight: 700; color: ${theme.inkColor}; letter-spacing: 0.05em;">
        ${escapeHtml(awb)}
      </div>
      <div>
        ${renderPrimaryButton(trackingUrl, ctaText || "Track Package Live", theme)}
      </div>
    </div>
  `;
}

function renderCalloutOrCouponBox(
  calloutTitle: string,
  calloutText: string,
  couponCode: string,
  theme: EmailThemeTokens
): string {
  if (!calloutTitle && !calloutText && !couponCode) return "";

  if (couponCode) {
    return `
      <div style="background-color: ${theme.primaryLight}; border: 2px dashed ${theme.primaryColor}; border-radius: 12px; padding: 20px; margin: 20px 0; text-align: center;">
        ${
          calloutTitle
            ? `<span style="display: inline-block; background-color: ${theme.accentColor}; color: ${theme.inkColor}; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; padding: 3px 10px; border-radius: 999px;">${escapeHtml(calloutTitle)}</span>`
            : ""
        }
        ${
          calloutText
            ? `<p style="margin: 10px 0 12px; font-size: 14px; color: ${theme.inkColor};">${escapeHtml(calloutText)}</p>`
            : ""
        }
        <span style="display: inline-block; background-color: #FFFFFF; border: 1px solid ${theme.borderStrong}; padding: 8px 20px; border-radius: 8px; font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 18px; font-weight: 700; color: ${theme.primaryColor}; letter-spacing: 2px;">
          ${escapeHtml(couponCode)}
        </span>
      </div>
    `;
  }

  return `
    <div style="background-color: ${theme.paperBg}; border: 1px solid ${theme.borderColor}; border-radius: 12px; padding: 18px 20px; margin: 20px 0;">
      ${
        calloutTitle
          ? `<div style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: ${theme.inkColor}; margin-bottom: 6px;">${escapeHtml(calloutTitle)}</div>`
          : ""
      }
      ${
        calloutText
          ? `<p style="margin: 0; font-size: 13px; color: ${theme.mutedTextColor}; line-height: 1.6;">${escapeHtml(calloutText).replace(/\n/g, "<br>")}</p>`
          : ""
      }
    </div>
  `;
}

function renderCustomTemplate(
  customTpl: any,
  ctx: {
    orderNumber: string;
    customerName: string;
    awb: string;
    carrier: string;
    trackingUrl: string;
    items: any[];
    subtotal: number;
    shipping: number;
    total: number;
    address: any;
    checkoutUrl: string;
    dataCoupon?: string;
  },
  theme: EmailThemeTokens
): { subject: string; preheader: string; bodyHtml: string } {
  const tokens = {
    order_id: String(ctx.orderNumber),
    order_number: String(ctx.orderNumber),
    customer_name: String(ctx.customerName),
    tracking_number: String(ctx.awb),
    store_name: theme.storeName,
    tagline: theme.tagline,
  };

  const subject = interpolateTokens(customTpl.subject || `Update from ${theme.storeName}`, tokens);
  const preheader = interpolateTokens(customTpl.preheader || "", tokens);
  const badgeVariant =
    customTpl.trigger_event === "delivery_confirmation"
      ? "success"
      : customTpl.trigger_event === "abandoned_cart"
        ? "accent"
        : "indigo";

  const heading = interpolateTokens(customTpl.header_text || "", tokens);
  const bodyCopy = interpolateTokens(customTpl.body_text || "", tokens);
  const calloutTitle = interpolateTokens(customTpl.callout_title || "", tokens);
  const calloutText = interpolateTokens(customTpl.callout_text || "", tokens);
  const couponCode = String(ctx.dataCoupon || customTpl.coupon_code || "").trim();
  const ctaText = interpolateTokens(customTpl.cta_text || "", tokens);
  const footerNote = interpolateTokens(customTpl.footer_note || "", tokens);

  const defaultActionPath =
    customTpl.trigger_event === "order_confirmation"
      ? `/track?order=${encodeURIComponent(ctx.orderNumber)}`
      : customTpl.trigger_event === "abandoned_cart"
        ? "/checkout"
        : "/products";

  const ctaUrl =
    customTpl.trigger_event === "shipping_update" && !customTpl.cta_url
      ? ctx.trackingUrl
      : customTpl.trigger_event === "abandoned_cart" && !customTpl.cta_url
        ? ctx.checkoutUrl
        : resolveActionUrl(customTpl.cta_url, theme.siteUrl, defaultActionPath);

  const showTracking = Boolean(customTpl.show_tracking_box);
  const showOrder = Boolean(customTpl.show_order_summary);
  const showShipping = Boolean(customTpl.show_shipping_box);

  const bodyHtml = `
    ${renderBadge(customTpl.badge_text || "", theme, badgeVariant)}
    ${
      heading
        ? `<h2 style="margin: 0 0 12px; font-family: 'Fraunces', Georgia, 'Times New Roman', serif; color: ${theme.inkColor}; font-size: 22px; font-weight: 700; line-height: 1.25;">${escapeHtml(heading)}</h2>`
        : ""
    }
    ${renderParagraphs(bodyCopy, theme.mutedTextColor)}
    ${showTracking ? renderTrackingBlock(ctx.carrier, ctx.awb, ctx.trackingUrl, ctaText, theme) : ""}
    ${showOrder ? renderOrderSummaryBlock(ctx.orderNumber, ctx.items, ctx.subtotal, ctx.shipping, ctx.total, theme) : ""}
    ${showShipping ? renderShippingAddressBlock(ctx.address, ctx.customerName, theme) : ""}
    ${renderCalloutOrCouponBox(calloutTitle, calloutText, couponCode, theme)}
    ${
      !showTracking && ctaText
        ? `<div style="text-align: center; margin-top: 24px;">${renderPrimaryButton(ctaUrl, ctaText, theme)}</div>`
        : ""
    }
    ${
      footerNote
        ? `<p style="margin: 20px 0 0; font-size: 13px; color: ${theme.mutedTextColor};">${escapeHtml(footerNote)}</p>`
        : ""
    }
  `;

  return { subject, preheader, bodyHtml };
}

serve(async (req: Request) => {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  const authCheck = await requireAdminOrService(req);
  if (!authCheck.ok) {
    return errorResponse(authCheck.error || "Unauthorized", authCheck.status || 403);
  }

  try {
    const body = await req.json().catch(() => ({}));
    const {
      template_type = "order_confirmation",
      template_id,
      order_id,
      to,
      data = {},
      is_test = false,
      preview_only = false,
      prefix_test_subject = true,
      draft_templates,
    } = body;

    // 1. Fetch Store Settings
    const settingsMap: Record<string, any> = {};
    try {
      const { data: settingsRows } = await supabase
        .from("store_settings")
        .select("key, value")
        .in("key", [
          "integrations",
          "email_templates",
          "store_info",
          "theme_config",
          "brand_assets",
          "seo_defaults",
        ]);

      for (const row of settingsRows || []) {
        settingsMap[row.key] = row.value;
      }
    } catch (err) {
      console.warn("Store settings fetch notice:", err);
    }

    if (draft_templates && typeof draft_templates === "object") {
      settingsMap.email_templates = draft_templates;
    }

    const secretsMap = await getIntegrationSecretsMap({
      resend_api_key: "RESEND_API_KEY",
    });

    const theme = buildThemeTokens(settingsMap);
    const emailConfig = settingsMap.integrations?.email?.resend || null;
    const emailTemplates = settingsMap.email_templates || {};

    const apiKey =
      secretsMap.resend_api_key ||
      emailConfig?.api_key ||
      Deno.env.get("RESEND_API_KEY") ||
      "";
    const rawFromName = typeof emailConfig?.from_name === "string" ? emailConfig.from_name.trim() : "";
    const fromName =
      !rawFromName || LEGACY_STORE_NAMES.has(rawFromName.toUpperCase())
        ? theme.storeName
        : rawFromName;
    const fromEmail = emailConfig?.from_email || "orders@inkfold.in";
    const replyTo = theme.supportEmail;

    // 2. Fetch order data if order_id provided
    let order: any = null;
    if (order_id) {
      const { data: orderRow } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .eq("id", order_id)
        .maybeSingle();

      order = orderRow;
    }

    const rawRecipientEmail = String(
      to ||
      order?.email ||
      data?.email ||
      order?.shipping_address?.email ||
      ""
    ).trim();

    if (
      !is_test &&
      !preview_only &&
      (!rawRecipientEmail || rawRecipientEmail.toLowerCase() === "guest@checkout.in")
    ) {
      return jsonResponse({
        success: true,
        skipped: true,
        reason: "No customer email provided.",
      });
    }

    const recipientEmail = rawRecipientEmail || "customer@example.com";

    const customerName =
      order?.shipping_address?.full_name ||
      data?.name ||
      data?.customer_name ||
      "Valued Customer";

    const orderNumber = order?.order_number || data?.order_number || "ORD-RECENT";
    const items = order?.order_items || data?.items || [];
    const total = Number(order?.total ?? data?.total ?? 0) || 0;
    const subtotal = Number(order?.subtotal ?? data?.subtotal ?? total) || 0;
    const shipping = Number(order?.shipping_amount ?? data?.shipping ?? 0) || 0;
    const address = order?.shipping_address || data?.shipping_address || {};
    const awb = order?.tracking_number || data?.awb || "IN-TRANSIT";
    const carrier = order?.carrier || data?.courier || "Delhivery Express";
    const trackingUrl = resolveActionUrl(
      order?.tracking_url || data?.trackingUrl,
      theme.siteUrl,
      `/track?order=${encodeURIComponent(orderNumber)}`
    );
    const checkoutUrl = resolveActionUrl(
      data?.checkout_url,
      theme.siteUrl,
      "/checkout"
    );

    // 3. Resolve custom template or active variant override if applicable
    const customTemplates: any[] = Array.isArray(emailTemplates?.custom_templates)
      ? emailTemplates.custom_templates
      : [];

    let resolvedCustomTpl: any = null;
    let effectiveTemplateType = String(template_type || "order_confirmation");
    let resolvedTemplateId = effectiveTemplateType;

    if (template_id && typeof template_id === "string") {
      const foundCustom = customTemplates.find((t) => t?.id === template_id);
      if (foundCustom) {
        resolvedCustomTpl = foundCustom;
        resolvedTemplateId = foundCustom.id;
      } else {
        effectiveTemplateType = template_id === "shipping_notification" ? "shipping_update" : template_id;
        resolvedTemplateId = template_id;
      }
    } else {
      const activeVariantId = emailTemplates?.active_variants?.[effectiveTemplateType];
      if (activeVariantId) {
        const foundVariant = customTemplates.find(
          (t) => t?.id === activeVariantId && t?.status !== "draft"
        );
        if (foundVariant) {
          resolvedCustomTpl = foundVariant;
          resolvedTemplateId = foundVariant.id;
        }
      }
    }

    let subject = `Update from ${theme.storeName}`;
    let preheader = "";
    let emailBodyHtml = "";

    if (resolvedCustomTpl) {
      const rendered = renderCustomTemplate(
        resolvedCustomTpl,
        {
          orderNumber,
          customerName,
          awb,
          carrier,
          trackingUrl,
          items,
          subtotal,
          shipping,
          total,
          address,
          checkoutUrl,
          dataCoupon: data?.coupon_code,
        },
        theme
      );
      subject = rendered.subject;
      preheader = rendered.preheader;
      emailBodyHtml = rendered.bodyHtml;
    } else {
      // Built-in system templates
      switch (effectiveTemplateType) {
        case "order_confirmation": {
          const tpl = emailTemplates?.order_confirmation || {};
          const tokens = {
            order_id: String(orderNumber),
            order_number: String(orderNumber),
            customer_name: String(customerName),
            store_name: theme.storeName,
            tagline: theme.tagline,
          };

          subject = tpl.subject
            ? interpolateTokens(tpl.subject, tokens)
            : `Order Confirmed — #${orderNumber} | ${theme.storeName}`;
          preheader = tpl.preheader ? interpolateTokens(tpl.preheader, tokens) : "";

          const badgeText = tpl.badge_text ?? "Order Confirmed";
          const headingText = tpl.header_text
            ? interpolateTokens(tpl.header_text, tokens)
            : `Thank you for your order, ${customerName}!`;
          const bodyText = tpl.body_text
            ? interpolateTokens(tpl.body_text, tokens)
            : `We've received order #${orderNumber} and our studio team is carefully packing your stationery essentials for dispatch.`;
          const ctaText = tpl.cta_text || "Track Your Order";
          const trackOrderUrl = `${theme.siteUrl}/track?order=${encodeURIComponent(orderNumber)}`;

          emailBodyHtml = `
            ${renderBadge(badgeText, theme, "indigo")}
            <h2 style="margin: 0 0 10px; font-family: 'Fraunces', Georgia, 'Times New Roman', serif; color: ${theme.inkColor}; font-size: 22px; font-weight: 700; line-height: 1.25;">
              ${escapeHtml(headingText)}
            </h2>
            ${renderParagraphs(bodyText, theme.mutedTextColor)}
            ${renderOrderSummaryBlock(orderNumber, items, subtotal, shipping, total, theme)}
            ${renderShippingAddressBlock(address, customerName, theme)}
            <div style="text-align: center; margin-top: 26px;">
              ${renderPrimaryButton(trackOrderUrl, ctaText, theme)}
            </div>
          `;
          break;
        }

        case "shipping_update": {
          const tpl = emailTemplates?.shipping_notification || {};
          const tokens = {
            order_id: String(orderNumber),
            order_number: String(orderNumber),
            customer_name: String(customerName),
            tracking_number: String(awb),
            store_name: theme.storeName,
            tagline: theme.tagline,
          };

          subject = tpl.subject
            ? interpolateTokens(tpl.subject, tokens)
            : `Your ${theme.storeName} Order #${orderNumber} has shipped!`;
          preheader = tpl.preheader ? interpolateTokens(tpl.preheader, tokens) : "";

          const badgeText = tpl.badge_text ?? "In Transit";
          const headingText = tpl.header_text
            ? interpolateTokens(tpl.header_text, tokens)
            : `Great news, ${customerName} — your order is on its way!`;
          const bodyText = tpl.body_text
            ? interpolateTokens(tpl.body_text, tokens)
            : `Your stationery parcel #${orderNumber} has left our desk and been handed over to our courier partner.`;
          const ctaText = tpl.cta_text || "Track Package Live";
          const footerNote =
            tpl.footer_note ??
            "Standard transit time is 2–4 business days. You will receive an update on the day of delivery.";

          emailBodyHtml = `
            ${renderBadge(badgeText, theme, "indigo")}
            <h2 style="margin: 0 0 10px; font-family: 'Fraunces', Georgia, 'Times New Roman', serif; color: ${theme.inkColor}; font-size: 22px; font-weight: 700; line-height: 1.25;">
              ${escapeHtml(headingText)}
            </h2>
            ${renderParagraphs(bodyText, theme.mutedTextColor)}
            ${renderTrackingBlock(carrier, awb, trackingUrl, ctaText, theme)}
            ${
              footerNote
                ? `<p style="margin: 0; font-size: 13px; color: ${theme.mutedTextColor};">${escapeHtml(interpolateTokens(footerNote, tokens))}</p>`
                : ""
            }
          `;
          break;
        }

        case "delivery_confirmation": {
          const tpl = emailTemplates?.delivery_confirmation || {};
          const tokens = {
            order_id: String(orderNumber),
            order_number: String(orderNumber),
            customer_name: String(customerName),
            store_name: theme.storeName,
            tagline: theme.tagline,
          };

          subject = tpl.subject
            ? interpolateTokens(tpl.subject, tokens)
            : `Delivered: Your ${theme.storeName} Order #${orderNumber} has arrived!`;
          preheader = tpl.preheader ? interpolateTokens(tpl.preheader, tokens) : "";

          const badgeText = tpl.badge_text ?? "Delivered";
          const headingText = tpl.header_text
            ? interpolateTokens(tpl.header_text, tokens)
            : `Your parcel has arrived, ${customerName}!`;
          const bodyText = tpl.body_text
            ? interpolateTokens(tpl.body_text, tokens)
            : `According to courier tracking, order #${orderNumber} has been delivered to your doorstep. Time to unbox and organize your desk!`;
          const reviewPromptText = tpl.review_prompt_text
            ? interpolateTokens(tpl.review_prompt_text, tokens)
            : "How are your new stationery supplies treating you? Your review helps fellow journalers, students, and creators pick their next desk favorite.";
          const ctaText = tpl.cta_text || "Write a Review";
          const reviewUrl = resolveActionUrl(tpl.cta_url, theme.siteUrl, "/products");

          emailBodyHtml = `
            ${renderBadge(badgeText, theme, "success")}
            <h2 style="margin: 0 0 10px; font-family: 'Fraunces', Georgia, 'Times New Roman', serif; color: ${theme.inkColor}; font-size: 22px; font-weight: 700; line-height: 1.25;">
              ${escapeHtml(headingText)}
            </h2>
            ${renderParagraphs(bodyText, theme.mutedTextColor)}
            <div style="background-color: ${theme.paperBg}; border: 1px solid ${theme.borderColor}; border-radius: 14px; padding: 22px 20px; margin: 20px 0; text-align: center;">
              <p style="margin: 0 0 16px; font-size: 14px; color: ${theme.inkColor}; font-weight: 600;">
                ${escapeHtml(reviewPromptText)}
              </p>
              ${renderPrimaryButton(reviewUrl, ctaText, theme)}
            </div>
          `;
          break;
        }

        case "review_request": {
          const tpl = emailTemplates?.review_request || {};
          const tokens = {
            order_id: String(orderNumber),
            order_number: String(orderNumber),
            customer_name: String(customerName),
            store_name: theme.storeName,
            tagline: theme.tagline,
          };

          subject = tpl.subject
            ? interpolateTokens(tpl.subject, tokens)
            : `How is your new stationery from ${theme.storeName}?`;
          preheader = tpl.preheader ? interpolateTokens(tpl.preheader, tokens) : "";

          const badgeText = tpl.badge_text ?? "Share Your Thoughts";
          const headingText = tpl.header_text
            ? interpolateTokens(tpl.header_text, tokens)
            : `Settling in with your new desk essentials, ${customerName}?`;
          const bodyText = tpl.body_text
            ? interpolateTokens(tpl.body_text, tokens)
            : `You've had your ${theme.storeName} stationery for a few days now. We hope you're loving the paper feel, ink flow, and craft.`;
          const promptText = tpl.prompt_text
            ? interpolateTokens(tpl.prompt_text, tokens)
            : "Share a quick review and help other stationery lovers choose with confidence:";
          const ctaText = tpl.cta_text || "Leave a Verified Review";
          const reviewUrl = resolveActionUrl(tpl.cta_url, theme.siteUrl, "/products");

          emailBodyHtml = `
            ${renderBadge(badgeText, theme, "indigo")}
            <h2 style="margin: 0 0 10px; font-family: 'Fraunces', Georgia, 'Times New Roman', serif; color: ${theme.inkColor}; font-size: 22px; font-weight: 700; line-height: 1.25;">
              ${escapeHtml(headingText)}
            </h2>
            ${renderParagraphs(bodyText, theme.mutedTextColor)}
            <div style="background-color: ${theme.paperBg}; border: 1px solid ${theme.borderColor}; border-radius: 14px; padding: 22px 20px; text-align: center; margin: 22px 0;">
              <p style="margin: 0 0 16px; font-weight: 600; color: ${theme.inkColor}; font-size: 14px;">
                ${escapeHtml(promptText)}
              </p>
              ${renderPrimaryButton(reviewUrl, ctaText, theme)}
            </div>
          `;
          break;
        }

        case "abandoned_cart": {
          const tpl = emailTemplates?.abandoned_cart || {};
          const couponCode = data?.coupon_code || tpl.coupon_code || "";
          const tokens = {
            customer_name: String(customerName),
            store_name: theme.storeName,
            tagline: theme.tagline,
          };

          subject = tpl.subject
            ? interpolateTokens(tpl.subject, tokens)
            : `You left something on your desk — Complete your ${theme.storeName} order`;
          preheader = tpl.preheader ? interpolateTokens(tpl.preheader, tokens) : "";

          const badgeText = tpl.badge_text ?? "";
          const headingText = tpl.header_text
            ? interpolateTokens(tpl.header_text, tokens)
            : `Still thinking it over, ${customerName}?`;
          const bodyIntro = tpl.body_text
            ? interpolateTokens(tpl.body_text, tokens)
            : "Your desk is waiting! Complete your checkout before your favorites sell out — UPI, cards, and Cash on Delivery are ready.";
          const ctaText = tpl.cta_text || "Complete Your Order";

          emailBodyHtml = `
            ${renderBadge(badgeText, theme, "accent")}
            <h2 style="margin: 0 0 10px; font-family: 'Fraunces', Georgia, 'Times New Roman', serif; color: ${theme.inkColor}; font-size: 22px; font-weight: 700; line-height: 1.25;">
              ${escapeHtml(headingText)}
            </h2>
            ${renderParagraphs(bodyIntro, theme.mutedTextColor)}
            ${
              items.length > 0
                ? `
              <div style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: ${theme.mutedTextColor}; border-bottom: 2px solid ${theme.borderColor}; padding-bottom: 8px; margin-top: 20px;">
                Items in Your Cart
              </div>
              ${renderItemRows(items, theme)}
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; margin-top: 12px; font-size: 14px;">
                <tr>
                  <td style="padding-top: 8px; font-weight: 700; color: ${theme.inkColor};">Cart Total</td>
                  <td align="right" style="padding-top: 8px; font-weight: 700; font-size: 16px; color: ${theme.primaryColor};">
                    ${formatPrice(total, theme.currencySymbol)}
                  </td>
                </tr>
              </table>
            `
                : ""
            }
            ${renderCalloutOrCouponBox("Special Offer", "Apply this code at checkout to complete your order:", couponCode, theme)}
            <div style="text-align: center; margin-top: 24px;">
              ${renderPrimaryButton(checkoutUrl, ctaText, theme)}
            </div>
          `;
          break;
        }

        case "welcome":
        default: {
          const tpl = emailTemplates?.welcome || {};
          const tokens = {
            customer_name: String(customerName),
            store_name: theme.storeName,
            tagline: theme.tagline,
          };

          subject = tpl.subject
            ? interpolateTokens(tpl.subject, tokens)
            : `Welcome to ${theme.storeName} — ${theme.tagline}`;
          preheader = tpl.preheader ? interpolateTokens(tpl.preheader, tokens) : "";

          const badgeText = tpl.badge_text ?? "Your Welcome Gift";
          const headingText = tpl.header_text
            ? interpolateTokens(tpl.header_text, tokens)
            : `Welcome to ${theme.storeName}, ${customerName}!`;
          const bodyText = tpl.body_text
            ? interpolateTokens(tpl.body_text, tokens)
            : "Thank you for joining our community of journalers, planners, artists, and desk enthusiasts. From 160 GSM dot-grid notebooks to archival gel pens, everything is crafted for creative flow.";
          const offerText = tpl.offer_text
            ? interpolateTokens(tpl.offer_text, tokens)
            : "Use promo code at checkout for Flat 10% OFF your first order:";
          const couponCode = tpl.coupon_code !== undefined ? tpl.coupon_code : "WELCOME10";
          const ctaText = tpl.cta_text || "Explore Stationery";
          const shopUrl = resolveActionUrl(tpl.cta_url, theme.siteUrl, "/products");

          emailBodyHtml = `
            <h2 style="margin: 0 0 10px; font-family: 'Fraunces', Georgia, 'Times New Roman', serif; color: ${theme.inkColor}; font-size: 22px; font-weight: 700; line-height: 1.25;">
              ${escapeHtml(headingText)}
            </h2>
            ${renderParagraphs(bodyText, theme.mutedTextColor)}
            ${renderCalloutOrCouponBox(badgeText, offerText, couponCode, theme)}
            <div style="text-align: center; margin-top: 24px;">
              ${renderPrimaryButton(shopUrl, ctaText, theme)}
            </div>
          `;
          break;
        }
      }
    }

    const finalSubject = is_test && prefix_test_subject ? `[TEST] ${subject}` : subject;
    const fullHtml = wrapEmailHtml(finalSubject, preheader, emailBodyHtml, theme);

    // Preview-only mode for Admin Studio (renders exact server HTML without sending)
    if (preview_only) {
      return jsonResponse({
        success: true,
        preview: true,
        resolved_template_id: resolvedTemplateId,
        template: effectiveTemplateType,
        subject: finalSubject,
        preheader,
        from: `${fromName} <${fromEmail}>`,
        reply_to: replyTo,
        html: fullHtml,
      });
    }

    // 4. Send via Resend REST API
    let resendId = `msg_sim_${Date.now()}`;
    const simulated = !apiKey;

    if (apiKey) {
      const resendResponse = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          from: `${fromName} <${fromEmail}>`,
          to: [recipientEmail],
          reply_to: replyTo,
          subject: finalSubject,
          html: fullHtml,
        }),
      });

      const resendData = await resendResponse.json().catch(() => ({}));
      if (!resendResponse.ok) {
        console.error("Resend API error:", resendResponse.status, resendData);
        return errorResponse(
          resendData?.message || `Resend API failed with status ${resendResponse.status}`,
          502,
          resendData
        );
      }

      if (resendData?.id) {
        resendId = resendData.id;
      }
    }

    return jsonResponse({
      success: true,
      id: resendId,
      simulated,
      is_test: Boolean(is_test),
      resolved_template_id: resolvedTemplateId,
      template: effectiveTemplateType,
      subject: finalSubject,
      recipient: recipientEmail,
      message: simulated
        ? `Email "${resolvedTemplateId}" simulated (no Resend API key configured).`
        : `Email "${resolvedTemplateId}" dispatched via Resend.`,
    });
  } catch (error: any) {
    console.error("Send order email error:", error);
    return errorResponse(error.message || "Failed to send email", 400);
  }
});
