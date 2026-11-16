# Cervical Pro — Admin Dashboard & Storefront Management Guide

Welcome to the **Cervical Pro Admin Guide**. This document provides an exhaustive, step-by-step operational manual for store administrators, merchandisers, and developers managing the platform.

The Cervical Pro platform is designed around a single guiding principle:
> **Every customer-facing element — from colors and typography to button labels, tracking pixels, and CMS policy pages — is fully editable from the Admin Dashboard without requiring code redeployments.**

---

## 📑 Table of Contents

1. [Accessing the Admin Dashboard](#1-accessing-the-admin-dashboard)
2. [Admin Settings Tabs Reference](#2-admin-settings-tabs-reference)
   - [Tab 1: Store Information](#tab-1-store-information)
   - [Tab 2: Brand & Theme](#tab-2-brand--theme)
   - [Tab 3: Homepage & Hero](#tab-3-homepage--hero)
   - [Tab 4: Navigation & Layout](#tab-4-navigation--layout)
   - [Tab 5: SEO Engine](#tab-5-seo-engine)
   - [Tab 6: Integrations & APIs](#tab-6-integrations--apis)
   - [Tab 7: CRO & Urgency Tools](#tab-7-cro--urgency-tools)
   - [Tab 8: Shipping & Tax](#tab-8-shipping--tax)
   - [Tab 9: Checkout & Payment](#tab-9-checkout--payment)
   - [Tab 10: Labels & Localization](#tab-10-labels--localization)
   - [Tab 11: Email Templates](#tab-11-email-templates)
3. [Uploading Logos & Favicons](#3-uploading-logos--favicons)
4. [Configuring SEO & Social Metadata](#4-configuring-seo--social-metadata)
5. [Setting Up Integrations (GA4, Meta Pixel, Payment Gateways)](#5-setting-up-integrations-ga4-meta-pixel-payment-gateways)
6. [Managing CMS Pages](#6-managing-cms-pages)
7. [Customizing Storefront Text Labels](#7-customizing-storefront-text-labels)
8. [Troubleshooting & FAQs](#8-troubleshooting--faqs)

---

## 1. Accessing the Admin Dashboard

- **URL Path:** `/admin` (e.g. `http://localhost:5173/admin` or `https://yourstore.com/admin`)
- **Settings Path:** `/admin/settings`

### Authentication & Role Verification

1. Go to `/admin`. If you are not signed in, you will be redirected to the `/auth` sign-in page.
2. Sign in with your registered administrator email and password.
3. The platform verifies your account against the `public.profiles` table:
   ```sql
   SELECT role FROM public.profiles WHERE id = auth.uid();
   ```
   If your role is `admin`, you will be granted access to the dashboard.
4. **Granting Admin Permissions:** If you are setting up a new administrative user, execute the following query in the Supabase SQL Editor:
   ```sql
   UPDATE public.profiles
   SET role = 'admin'
   WHERE email = 'admin@cervicalpro.in';
   ```

---

## 2. Admin Settings Tabs Reference

The Settings area is located at `/admin/settings` and features 11 dedicated configuration tabs.

---

### Tab 1: Store Information
*Database Key:* `store_info`

Controls business identities, contact numbers, corporate address, and customer care details displayed across the header, footer, contact page, invoices, and email templates.

- **Store Name & Tagline:** The public brand name (e.g., `Cervical Pro`) and marketing tagline (e.g., `Orthopedic Neck & Spine Relief`).
- **Legal Entity Name:** Registered corporate name (e.g., `CervicalPro Healthcare Private Limited`) used on invoices and legal disclaimers.
- **Support Email & Phone:** Public customer service email and hotline shown in the header, footer, and order tracking screens.
- **WhatsApp Support Number:** Phone number in international format without `+` (e.g., `919876543210`) powering the floating WhatsApp chat widget, along with a customizable pre-filled message (e.g., `Hi! I need help with my Cervical Pro order`).
- **Registered Address:** Full postal address (Address Line 1, Line 2, City, State, Pincode, Country) shown in the footer and GST invoices.
- **Social Media Links:** Direct URLs for Instagram, Facebook, Twitter/X, YouTube, LinkedIn, and Pinterest. Leaving a field blank automatically hides that social icon from the storefront.
- **Operating Hours & Currency:** Customer support operating schedule (e.g., `Mon–Sat, 9:00 AM – 7:00 PM IST`), currency code (`INR`), and currency symbol (`₹`).

---

### Tab 2: Brand & Theme
*Database Keys:* `theme_config`, `typography_config`, `brand_assets`

This tab is divided into three functional sub-tabs:

#### Sub-tab A: Colors
- **Primary Color:** The core brand color used for primary CTA buttons, active state indicators, and progress bars.
- **Color Scale Generator:** Enter any primary hex code and click **Generate Scale** to automatically produce harmonious 50–900 shades (`primary-50` through `primary-900`) and hover states.
- **Secondary & Accent Colors:** Highlights, badges, urgency countdowns, and secondary buttons.
- **Background & Text Tokens:** Backgrounds (primary white, off-white, light gray, dark slate) and text contrast colors (primary, secondary, muted).
- **WCAG Contrast Checker:** Built-in real-time accessibility meter that validates your chosen primary color and text against background colors to ensure AA or AAA compliance.

#### Sub-tab B: Typography
- **Heading & Body Font Families:** Select from curated, high-conversion Google Fonts (`Montserrat`, `Inter`, `Poppins`, `Plus Jakarta Sans`, `Outfit`, `Manrope`, etc.).
- **Auto-Generate Google Fonts URL:** Click the **Auto-generate** button to construct the exact Google Fonts CSS2 embed URL with optimal font weight subsets.
- **Font Sizes:** Number inputs (in pixels) for every typographic tier: H1, H2, H3, H4, H5, H6, Body, Caption, Button, Badge, and Price.
- **Font Weight Sliders:** Set heading weights (e.g., 700 Bold or 800 Extra Bold) and body text weights (e.g., 400 Regular or 500 Medium).
- **Live Typography Preview Card:** See instant visual updates before clicking **Save Typography**.

#### Sub-tab C: Brand Assets
- Upload primary logo, white logo, dark monochrome logo, mobile icon, and favicons (detailed in [Section 3](#3-uploading-logos--favicons)).

---

### Tab 3: Homepage & Hero
*Database Keys:* `homepage_config`, `reels_config`

Controls the main landing page elements:

- **Announcement Bar:**
  - Toggle announcement bar on/off.
  - Set rotation speed (in milliseconds, e.g. `5000` = 5 seconds).
  - Add, edit, or reorder multi-message announcements (e.g., `🚚 Free Express Delivery on Prepaid Orders` or `⭐ 4.9/5 Rating by 25,000+ Happy Customers`).
  - Set custom background and text colors per announcement.
- **Hero Banner:**
  - Choose layout style: `Split (Text + Media)`, `Fullwidth Banner`, `Centered Minimal`, or `Video Background`.
  - Headline, subheadline, and colored highlight phrase.
  - Primary CTA button text and destination URL (e.g., `/products/cervical-traction-pillow`).
  - Secondary CTA button (e.g., `Watch Doctor Reviews`).
  - Background image or video URL with customizable opacity overlay.
  - Trust indicators list (e.g., `FDA Cleared`, `Recommended by 200+ Physiotherapists`).
- **Spotlight Featured Product:**
  - Select featured product from the catalog.
  - Toggle countdown timer and end date.
  - Configure bundle selector cards (Single Pack, Duo Pack with discount badge).
- **Shoppable Reels / Video Grid:**
  - Configure video URLs, cover thumbnails, product link cards, and play counts.

---

### Tab 4: Navigation & Layout
*Database Key:* `navigation_config`

Manage menu structures without writing code:

- **Header Navigation:** Add links with custom titles, URLs, and optional badge pills (e.g., `Hot`, `New`).
- **Footer Navigation Columns:** Create multi-column link lists (e.g., *Shop*, *Support*, *Legal*, *Company*) pointing to categories or CMS pages.
- **Mobile Menu Drawer:** Configure links, priority order, and account shortcuts for small-screen viewports.
- **Sticky Buy Bar:** Enable or disable the floating bottom purchase bar on product pages.

---

### Tab 5: SEO Engine
*Database Key:* `seo_defaults`

Global search engine optimization controls (see [Section 4](#4-configuring-seo--social-metadata) for full walkthrough).

- Title template with `%s` token.
- Default meta description, keywords, and OpenGraph share images.
- Robots.txt directives and XML sitemap toggle.
- Organization and LocalBusiness JSON-LD structured data.
- Live SERP & Social Card previews.

---

### Tab 6: Integrations & APIs
*Database Key:* `integrations`

Third-party tracking pixels, analytics, payment gateways, and logistics connectors (see [Section 5](#5-setting-up-integrations-ga4-meta-pixel-payment-gateways)).

- Google Analytics 4 (GA4) Measurement ID (`G-XXXXXXXXXX`).
- Meta / Facebook Pixel ID (`XXXXXXXXXXXXXXX`).
- Google Tag Manager Container ID (`GTM-XXXXXXX`).
- Google Search Console Verification code.
- Payment gateway credentials (Razorpay, Cashfree, Stripe).
- Shipping APIs (Shiprocket, Delhivery).
- Custom `<head>` and `<body>` script injection.

---

### Tab 7: CRO & Urgency Tools
*Database Key:* `cro_config`

Conversion Rate Optimization tools configured to build trust and urgency:

- **Live Visitor Counter:** Show realistic simulated viewers (e.g., `18–34 people viewing right now`).
- **Scarcity Counter:** Display low stock alerts when inventory falls below a specified threshold (e.g., `Only 7 units left in stock!`).
- **Free Shipping Progress Meter:** Define the cart value target (e.g., `₹999`) to dynamically show remaining amount needed for free delivery.
- **Exit-Intent Popup:** Trigger a discount offer when a user's mouse moves toward the browser close button. Customize popup headline, subtitle, coupon code, and discount amount.
- **Social Proof Toast Notifications:** Show recent purchase popups (e.g., `Rahul from Bengaluru ordered 4 minutes ago`).

---

### Tab 8: Shipping & Tax
*Database Keys:* `shipping_config`, `tax_config`

- **Free Shipping Threshold:** Minimum cart value in ₹ for free shipping.
- **Regional Shipping Rates:** Set flat rates and estimated delivery timelines for *Metro Cities* vs *Rest of India*.
- **COD Charges:** Configure Cash on Delivery handling fee (e.g., `₹50`).
- **GST / Tax Settings:**
  - Enable/disable GST calculations.
  - Standard GST rate (e.g., `18%`).
  - Toggle between **Prices include tax (Inclusive)** vs **Tax calculated at checkout (Exclusive)**.
  - Default HSN code for medical & orthopedic pillows (`9021`).

---

### Tab 9: Checkout & Payment
*Database Key:* `checkout_config`

- **Checkout Layout:** One-page streamlined checkout vs multi-step flow.
- **Field Requirements:** Toggle required/optional states for customer fields (House/Flat number, Landmark, Alternate Phone Number).
- **Payment Method Ordering:** Drag or set order for UPI, Credit/Debit Cards, Net Banking, and COD.
- **COD Protection & OTP Verification:** Require phone OTP confirmation before placing Cash on Delivery orders to eliminate fake orders and reduce RTO.

---

### Tab 10: Labels & Localization
*Database Key:* `localization_config`

Customize every text string on the storefront (detailed in [Section 7](#7-customizing-storefront-text-labels)).

---

### Tab 11: Email Templates
*Database Key:* `email_templates`

- Customize transactional email subject lines and body copy:
  - **Order Confirmation**
  - **Order Dispatched / In Transit**
  - **Out for Delivery**
  - **Delivered**
  - **Order Cancelled**
- **Abandoned Cart Follow-Up:** Set dispatch delay (e.g., 2 hours) and attach an automated incentive coupon.

---

## 3. Uploading Logos & Favicons

The storefront requires several brand image variants for crisp rendering on light backgrounds, dark footers, mobile app home screens, and browser tabs.

### Step-by-Step Upload Guide

1. Navigate to `/admin/settings` &rarr; **Brand & Theme** &rarr; select the **Brand Assets** sub-tab.
2. Locate the asset card you wish to update:
   - **Primary Logo (Full Color):** Displayed on light headers. Recommended: `400×100 px`, transparent SVG or PNG.
   - **White Logo:** Displayed on dark footer backgrounds and dark hero sections. Recommended: `400×100 px`, white monochrome SVG or PNG.
   - **Dark Monochrome Logo:** Used on invoices, delivery slips, and print layouts.
   - **Mobile Icon:** Displayed on mobile headers or app icons. Recommended: `120×120 px`, square SVG or PNG.
   - **Favicon (.ico & .svg):** Displayed in browser tabs. Recommended: `32×32 px` `.ico` and vector `.svg`.
   - **Apple Touch Icon:** Displayed when a user bookmarks the site to an iOS home screen (`180×180 px` PNG).
   - **Social Share Card (OG Image):** Preview image when sharing links on WhatsApp, Facebook, iMessage, and Twitter. Recommended: `1200×630 px` PNG/JPEG.
3. Click the **Upload** button on the target card.
4. Select your file from your computer. The image is uploaded directly to the Supabase Storage `brand-assets` bucket into the appropriate folder (`/logos`, `/favicons`, `/social`).
5. A live preview will render immediately in the admin panel.
6. Click **Save Brand Assets** at the bottom of the tab.
7. **Instant Hot-Swap:** Open the storefront in another tab. You will see the new logo and browser favicon update immediately without a code deploy!

---

## 4. Configuring SEO & Social Metadata

Search engine optimization is critical for ranking product pages and getting rich previews when customers share links on WhatsApp or social media.

### Step-by-Step SEO Setup

1. Navigate to `/admin/settings` &rarr; **SEO Engine**.
2. **Title Pattern Template:**
   - Configure the global title template:
     ```text
     %s | Cervical Pro Orthopedic Care
     ```
   - On individual pages, `%s` is replaced dynamically with the product title or page name (e.g., `Cervical Pillow | Cervical Pro Orthopedic Care`).
3. **Meta Description:**
   - Write a high-converting, 150–160 character description summarizing the brand's unique value proposition:
     ```text
     Experience clinical neck relief with the Cervical Pro Orthopedic Traction Pillow. Ergonomically engineered for restorative cervical spine alignment.
     ```
4. **Keywords:**
   - Add targeted search phrases separated by commas: `cervical pillow, neck pain relief, orthopedic pillow india, cervical traction device`.
5. **Canonical Domain:**
   - Set your canonical production domain (e.g., `https://cervicalpro.in`) to prevent duplicate content penalties between `www` and non-`www` URLs.
6. **Social Share Image (OG Image):**
   - Provide or upload a high-resolution `1200×630 px` banner with your product hero image and logo.
7. **Structured Data / JSON-LD:**
   - Toggle **Organization Schema** and verify legal business details, customer support numbers, and social links.
8. **Inspect Live Previews:**
   - The SEO Engine tab displays three real-time previews:
     - **Google Search (SERP) Preview:** Simulates how your page looks in Google search results.
     - **Facebook / WhatsApp Preview Card:** Simulates the link card generated when sharing in WhatsApp or Facebook.
     - **Twitter / X Card Preview:** Validates large image summary cards.
9. Click **Save SEO Configuration**.

---

## 5. Setting Up Integrations (GA4, Meta Pixel, Payment Gateways)

Connect all tracking and e-commerce services from a single dashboard.

### 1. Google Analytics 4 (GA4)
1. Open `/admin/settings` &rarr; **Integrations & APIs**.
2. Under **Google Analytics 4**, toggle the integration to **Enabled**.
3. In your Google Analytics account, go to **Admin &rarr; Data Streams &rarr; Web** and copy your **Measurement ID** (format: `G-XXXXXXXXXX`).
4. Paste the ID into the input field.
5. Click **Save Integrations**. The platform automatically tracks page views, `view_item`, `add_to_cart`, `begin_checkout`, and `purchase` e-commerce events.

### 2. Meta (Facebook) Pixel
1. Under **Meta Pixel**, toggle the integration to **Enabled**.
2. In Meta Events Manager, copy your 15–16 digit **Pixel ID**.
3. Paste the ID into the input field.
4. Click **Save Integrations**. The platform initializes `fbq` tracking and fires `PageView`, `ViewContent`, `AddToCart`, `InitiateCheckout`, and `Purchase` events with value and currency.

### 3. Google Tag Manager (GTM)
- If you prefer managing all tracking through GTM, enter your **Container ID** (format: `GTM-XXXXXXX`).

### 4. Google Search Console Verification
- Copy your HTML verification token string from Google Search Console (e.g., `google-site-verification=abc123xyz`) and paste it into the **Google Site Verification** field.

### 5. Payment Gateways
- **Razorpay:** Toggle enabled, enter your **Key ID** (e.g., `rzp_live_xxxxxxxx`) and optional webhook secret.
- **Cashfree:** Toggle enabled, enter **App ID** and API Environment (`sandbox` or `production`).
- **Cash on Delivery (COD):** Enable or disable cash on delivery globally.

### 6. Custom Scripts Injection (`<head>` & `<body>`)
For services without dedicated inputs (Hotjar, Microsoft Clarity, affiliate scripts):
- Paste `<head>` tracking tags into the **Header Custom Scripts** field.
- Paste body scripts into the **Body Custom Scripts** field.
- *Security Note: Only paste scripts from trusted vendors.*

---

## 6. Managing CMS Pages

The platform features a visual content management system for policies, FAQs, about pages, and custom promotional landing pages.

### Navigating to CMS Pages
- Go to `/admin/pages`.
- You will see a list of all existing pages with their URL slug, status (`published`, `draft`, `archived`), template type, navigation status, and last updated timestamp.

### Core Policy Pages vs Custom Pages
- **Core Policy Pages:** Pre-seeded pages with fixed URLs that are required for legal and payment gateway approval:
  - `/about` &rarr; About Us
  - `/shipping-policy` &rarr; Shipping & Delivery Policy
  - `/refund-policy` &rarr; Return & Refund Policy
  - `/privacy-policy` &rarr; Privacy Policy
  - `/terms` &rarr; Terms of Service
- **Custom Pages:** Any custom landing or marketing page created at `/pages/[slug]`.

### Creating or Editing a Page

1. Click **Create New Page** (or click the edit pencil on an existing page).
2. **Page Title:** Enter the human-readable title (e.g., `100-Night Sleep Trial Warranty`).
3. **URL Slug:**
   - Auto-generated from the title (e.g., `100-night-sleep-trial-warranty`).
   - For custom pages, click the lock icon to manually customize the URL slug. Core policy slugs are locked to prevent breaking links.
4. **Template Selection:**
   - `Policy / Legal` (clean centered reading layout)
   - `Standard Content` (with breadcrumbs and sidebar navigation)
   - `Fullwidth Landing` (edge-to-edge layout for marketing)
   - `FAQ Accordion`
5. **Content Editor:**
   - Use the visual block editor to format headings, bullet lists, bold text, blockquotes, callout alert boxes, and links.
   - Insert images using the image upload tool, which saves assets directly to Supabase Storage.
6. **Device Preview Mode:**
   - Toggle between **Desktop** and **Mobile** preview tabs above the editor to see how your formatting adapts to mobile viewports.
7. **Per-Page SEO Overrides:**
   - Expand the **SEO Settings** panel below the editor to set a custom page title, meta description, and social share image specific to this page.
8. **Navigation Inclusion:**
   - Check **Show in Navigation** if you want this page automatically added to the footer or header menu.
9. **Publishing:**
   - Choose status: **Published** (visible to all customers), **Draft** (accessible only via direct admin preview), or **Archived**.
   - Click **Save Page**.

---

## 7. Customizing Storefront Text Labels

Every single label, button, badge, and message on the storefront can be modified through the **Labels & Localization** editor.

### Step-by-Step Label Editing

1. Go to `/admin/settings` &rarr; **Labels & Localization**.
2. **Filter by Category:**
   - Use the category selector to narrow down strings:
     - **Navigation & Layout:** Menu names, sign-in buttons, footer text.
     - **Product & Catalog:** `Add to Cart`, `Buy Now`, `Out of Stock`, `Reviews`, `Free Shipping`.
     - **Cart & Checkout:** `Shopping Cart`, `Proceed to Checkout`, `Order Summary`, `Place Order`.
     - **Search & Filters:** Search placeholders, filter headings, sorting labels.
     - **Trust & CRO:** Urgency counters, exit popup headlines, discount messages.
     - **Error & Status Messages:** 404 text, generic error notices, success toasts.
3. **Search for a String:**
   - Use the search bar to locate any label by typing its current English text (e.g., `Add to Cart`) or its configuration key (e.g., `add_to_cart`).
4. **Edit the Text:**
   - Update the text input.
   - *Example:* Change `Add to Cart` to `Claim Yours Now`.
   - *Example:* Change `Buy Now` to `Order with 1-Click`.
5. **Using Dynamic Interpolation Placeholders:**
   - Certain strings support curly-bracket variables that get filled dynamically at runtime:
     - `{count}` &rarr; Number of items/viewers (e.g., `{count} people viewing this right now`)
     - `{percent}` &rarr; Discount percentage (e.g., `{percent}% OFF Today`)
     - `{remaining}` &rarr; Remaining cart value for free shipping (e.g., `Add ₹{remaining} more for FREE shipping!`)
     - `{store_name}` &rarr; Brand name (e.g., `© {year} {store_name}. All rights reserved.`)
   - Preserve these placeholders when editing the surrounding text.
6. Click **Save Labels**.
7. Refresh the storefront to verify your updated copy!

---

## 8. Troubleshooting & FAQs

### Q1: I saved a new primary color or font, but the storefront didn't update.
- **Cause 1 (Browser Cache):** Perform a hard refresh in your browser (`Ctrl+F5` on Windows or `Cmd+Shift+R` on Mac).
- **Cause 2 (React Query Freshness Window):** The storefront cache retains data for 5 minutes. Navigating to a new page or refreshing immediately triggers a fresh fetch.
- **Cause 3 (Supabase RLS Policy):** Verify that the `public.store_settings` table has a public read policy (`SELECT` granted to `anon` and `authenticated`). This is created by `supabase/seed.sql`.

### Q2: Why is my logo upload failing?
- Verify that the `brand-assets` storage bucket exists in your Supabase dashboard and is configured as **Public**.
- Check that the file size is under 5 MB.
- Accepted formats are `.png`, `.jpg`, `.jpeg`, `.svg`, and `.webp`.

### Q3: How do I restore default theme settings?
- In `/admin/settings` &rarr; **Brand & Theme**, click the **Reset to Defaults** button. This resets all color values and typography back to the original Cervical Pro design tokens. Click **Save Changes** to commit.
