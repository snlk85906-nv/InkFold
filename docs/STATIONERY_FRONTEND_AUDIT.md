# Storefront Frontend Audit: Orthopedic Store to Stationery Store

**Audit date:** 2026-11-23  
**Scope:** Customer-facing web frontend, its shared shopping flows, visual system, and the code/configuration boundaries relevant to a stationery-store conversion.  
**Change status:** This document records findings and recommendations; it does not change application behavior.

## 1. Executive summary

This repository contains a reusable React e-commerce platform, but its current storefront is not a neutral template. The core shopping flows are reusable; much of the surrounding copy, default catalog, homepage, fallback content, product guidance, and visual direction are tailored to orthopedic/medical products.

The conversion should therefore be treated as two related tasks:

1. **Store-context migration:** replace the orthopedic brand story, catalog, categories, product claims, FAQs, support copy, SEO, and fallback data with stationery content.
2. **Storefront UI refresh:** choose and apply a stationery-oriented visual system. Admin settings can change several colors, fonts, assets, and content values, but they do not control every layout or hard-coded color in the React components.

The product/category model is broadly suitable for standard retail products. If the catalog needs structured attributes such as paper size, paper weight/GSM, ruling, ink color, tip size, or pack quantity, confirm that the current variant/tag fields are sufficient before finalizing product data.

The live experience may differ from repository defaults because store settings, page content, and products are fetched from Supabase. This audit did not connect to or inspect the live database.

## 2. Application architecture

### Runtime and rendering

- React 19 and TypeScript are built with Vite. Tailwind CSS v4 supplies utility styling.
- `src/main.tsx` mounts the providers: React Query, Helmet, theme, integrations, auth, and cart.
- `src/App.tsx` mounts the React Router data router under an error boundary.
- `src/router.tsx` lazy-loads storefront, account, authentication, and admin pages.
- This is a client-rendered single-page application. `index.html` supplies initial static metadata; page-level SEO is also managed in React.

Relevant files: [main.tsx](../src/main.tsx), [App.tsx](../src/App.tsx), [router.tsx](../src/router.tsx), [index.html](../index.html), [package.json](../package.json).

### Storefront shell

The public routes are wrapped in `StorefrontLayout`, which hosts the announcement bar, header, routed page, footer, cart drawer, toaster, and conversion/support widgets. Some layout elements are configurable or conditional, and the shell uses cart and route state.

Relevant files: [StorefrontLayout.tsx](../src/components/layout/StorefrontLayout.tsx), [Header.tsx](../src/components/layout/Header.tsx), [Footer.tsx](../src/components/layout/Footer.tsx), [AnnouncementBar.tsx](../src/components/layout/AnnouncementBar.tsx), [CartDrawer.tsx](../src/components/layout/CartDrawer.tsx).

### Data and state

- TanStack React Query fetches and caches Supabase data.
- `useStoreSettings` reads settings by key from `store_settings`; `useAllStoreSettings` primes the individual settings caches.
- Product and category hooks query catalog tables and normalize data for listing/detail components. Some paths include orthopedic fallback records.
- `AuthContext` manages customer authentication; `CartContext` persists shopping-cart state in local storage and calculates totals, discounts, coupons, and shipping estimates.
- A separate integration layer has Shopify, payment, logistics, email, analytics, and social/tracking integration code. The actual enabled integrations depend on configuration.

Relevant files: [useStoreSettings.ts](../src/hooks/useStoreSettings.ts), [useProducts.ts](../src/hooks/useProducts.ts), [useCategories.ts](../src/hooks/useCategories.ts), [CartContext.tsx](../src/context/CartContext.tsx), [AuthContext.tsx](../src/context/AuthContext.tsx), [IntegrationContext.tsx](../src/context/IntegrationContext.tsx), [integrations/](../src/integrations/).

## 3. Source tree map

| Area | Purpose | Conversion relevance |
|---|---|---|
| [pages/storefront/](../src/pages/storefront/) | Home, product/category/search, cart, checkout, order confirmation/tracking, contact, policy, CMS pages | Highest: visible context and page copy |
| [pages/account/](../src/pages/account/) | Customer profile, addresses, order list/detail | Preserve flows; review any product-specific labels |
| [pages/auth/](../src/pages/auth/) | Login, registration, OTP, password recovery, callback | Preserve; branding may need updating |
| [pages/admin/](../src/pages/admin/) | Catalog, order, customer, content, settings, RTO and GST tools | Primarily operational, separate from customer UI |
| [components/layout/](../src/components/layout/) | Active storefront/admin layout building blocks | Header, footer, navigation, responsive shell |
| [components/product/](../src/components/product/) | Product cards, grids, gallery, selectors, detail tabs, FAQs, sticky buy bar | Reusable UI, but inspect default copy/content |
| [components/category/](../src/components/category/) | Category cards and filters | Reusable, with orthopedic fallback categories |
| [components/checkout/](../src/components/checkout/) | OTP, COD restriction, RTO validation, deposits, incentives | Preserve and regression-test |
| [components/common/](../src/components/common/) | SEO, image fallback, badges, popups, loading/error states, WhatsApp, etc. | Shared across storefront; audit fallback copy |
| [components/ui/](../src/components/ui/) | Shared buttons, cards, inputs, modals, tabs, containers | Reusable presentation primitives |
| [context/](../src/context/) and [hooks/](../src/hooks/) | Shared state and Supabase/query logic | Preserve domain-independent behavior |
| [providers/](../src/providers/) | Theme and integration providers | Theme configuration is applied here |
| [config/](../src/config/) | Defaults, route-independent constants, query keys, site settings | Major source of fallback content and brand tokens |
| [types/](../src/types/) | Database, product, cart, and store-setting types | Product model is mostly general commerce |
| [services/](../src/services/) | External service clients, including Shopify | Review only if changing commerce backend |
| [supabase/](../supabase/) | SQL schema, migrations, seed data, tests | Database catalog/settings are part of the migration |

### Active versus legacy-looking files

The route graph uses `pages/storefront/HomePage.tsx` for `/` and components in `components/layout/` for the storefront shell. The source tree also has top-level components such as `components/HeroSection.tsx` and `components/ReviewsSection.tsx`, plus `config/theme.ts`, which contains an unrelated shoe-care landing-page example and a different indigo palette. Searches during this audit found no imports of `config/theme.ts` or those standalone landing-page components in the active source graph. Treat them as legacy/unreferenced candidates: do not target them for the redesign unless a fresh usage check shows they are used elsewhere.

Relevant files: [HomePage.tsx](../src/pages/storefront/HomePage.tsx), [config/theme.ts](../src/config/theme.ts), [components/HeroSection.tsx](../src/components/HeroSection.tsx).

## 4. Storefront routes and customer journeys

`router.tsx` defines the customer-facing routes under the shared storefront frame:

- Home: `/`
- Catalog/search: `/products`, `/products/:slug`, `/category/:slug`, `/search`
- Purchase: `/cart`, `/checkout`, `/order-confirmation`
- Support/content: `/track`, `/contact`, `/about`, policy routes, `/faq`, `/pages/:slug`
- Customer account: protected `/account` routes for dashboard, orders, addresses, and profile
- Authentication: login, registration, OTP/profile completion, callback, and password recovery routes

The admin is a distinct role-protected route group under `/admin`; it should not need a redesign merely to change the customer-facing store.

Existing product discovery and purchase behaviors include sorting, filters, pagination, variants, bundles, quick add, wishlist interactions, reviews, recently viewed products, coupons, shipping thresholds, COD-related checkout components, and a responsive cart drawer/page. Checkout-related components include OTP verification, COD restrictions, RTO validation, partial deposit flow, and prepaid incentives. Preserve these behaviors unless the store owner explicitly chooses otherwise.

Relevant files: [router.tsx](../src/router.tsx), [AllProductsPage.tsx](../src/pages/storefront/AllProductsPage.tsx), [ProductDetailPage.tsx](../src/pages/storefront/ProductDetailPage.tsx), [CartPage.tsx](../src/pages/storefront/CartPage.tsx), [CheckoutPage.tsx](../src/pages/storefront/CheckoutPage.tsx), [CartContext.tsx](../src/context/CartContext.tsx).

## 5. Current homepage and design pattern

The homepage is a large bespoke React component, not a fully generic section-builder. It reads product/category data and settings, then renders known section types in the order configured by `homepage_config.sections_order`.

Default/available sections include:

1. Hero
2. Trust bar
3. Featured/bestseller products
4. Category grid
5. Spotlight product with bundle selector and countdown
6. New arrivals
7. Instagram reels
8. Testimonials
9. FAQ and support CTA

Some content is configurable, including hero text/media/CTAs, section order, product spotlight, testimonials, FAQ data, and reels. Several section titles, subtitles, labels, and fallback messages remain in component code. The homepage therefore needs both settings/data updates and code-level copy/layout review.

Relevant files: [HomePage.tsx](../src/pages/storefront/HomePage.tsx), [HomepageHeroTab.tsx](../src/pages/admin/settings/HomepageHeroTab.tsx), [defaultStoreSettings.ts](../src/config/defaultStoreSettings.ts).

## 6. Color palette and UI system audit

### Main active design tokens

The main design tokens appear in `src/index.css` and are duplicated in `DEFAULT_THEME_CONFIG` in `src/config/defaultStoreSettings.ts`. At runtime, `ThemeProvider` can override configured tokens by setting CSS custom properties on the root element.

| Token | Current default | Current role |
|---|---:|---|
| Primary | `#00b67a` | Green/teal brand actions, highlights |
| Primary hover | `#009a67` | Hover state |
| Primary dark | `#008a5c` | Darker action/highlight state |
| Primary light | `#e6f7f0` | Pale green surface |
| Secondary | `#22c55e` | Green secondary accents |
| Accent | `#f59e0b` | Amber promotional/urgency highlights |
| Text primary | `#0f172a` | Deep slate body/head text |
| Text secondary | `#64748b` | Muted slate text |
| Page surfaces | `#ffffff`, `#f8fafc`, `#f1f5f9` | White and light slate layers |
| Dark surfaces | `#020617`, `#0f172a` | Near-black/navy hero and dark sections |
| Borders | `#e2e8f0`, `#cbd5e1` | Light slate separators |
| Rating star | `#fbbf24` | Amber ratings |
| Discount | `#ef4444` | Red sale/discount badges |

Typography defaults to **Inter** for body text and **Montserrat** for headings. Buttons use a 12px radius, cards 16px, pill badges are fully rounded, and shadows are generally soft; some defaults include a green glow. The hero currently has a dark navy/green gradient and the homepage includes explicit teal/emerald treatments.

Relevant files: [index.css](../src/index.css), [defaultStoreSettings.ts](../src/config/defaultStoreSettings.ts), [ThemeProvider.tsx](../src/providers/ThemeProvider.tsx), [BrandThemeTab.tsx](../src/pages/admin/settings/BrandThemeTab.tsx).

### Where palette changes do and do not propagate

- Updating `theme_config` changes supported CSS variables for colors, radii, and shadows.
- Updating `typography_config` changes configured font variables and can load a Google Fonts stylesheet.
- Updating `brand_assets` changes the logo/favicon and related image assets where `BrandLogo` or the theme provider consumes them.
- Many components use CSS variables, but storefront components also include literal Tailwind palette classes (`slate-*`, `emerald-*`, `teal-*`, `amber-*`, `rose-*`) and fixed hex colors. These do not all follow the primary color setting.
- The standalone `src/config/theme.ts` has an indigo primary `#6366f1`, but it is not the active theme source based on the import search.

The Admin Brand/Theme screen has contrast-ratio utilities and displays selected contrast measurements. Still, the current primary green is relatively light for small white text: white text on `#00b67a` is approximately **2.6:1**, below the usual WCAG AA **4.5:1** requirement for normal text. The highlighted header CTA currently combines white text with the primary background. A palette refresh should test actual foreground/background pairs and use a darker action color or dark foreground where needed; changing a token alone does not guarantee contrast across every hard-coded utility class.

### Design direction for the stationery conversion

No palette is prescribed by this audit. Decide a new brand palette before applying component changes, then define semantic tokens for primary, primary-hover/dark/light, accent, text, page surfaces, borders, and focus. Consider whether the desired stationery experience is bright/editorial, playful/colorful, or premium/minimal; those directions imply different visual choices. Test actual text and interaction contrast rather than choosing colors only by appearance.

Relevant files: [Header.tsx](../src/components/layout/Header.tsx), [HomePage.tsx](../src/pages/storefront/HomePage.tsx), [index.css](../src/index.css), [BrandThemeTab.tsx](../src/pages/admin/settings/BrandThemeTab.tsx).

## 7. Orthopedic context inventory

### High-priority visible surfaces

- **Homepage:** default/fallback product data, hero claim, trust labels, spotlight descriptors, featured/new-arrival subtitles, Instagram reel defaults, review fallback data, FAQ and medical support CTA. See [HomePage.tsx](../src/pages/storefront/HomePage.tsx).
- **Catalog data:** product/category fallback records and images refer to cervical devices, lumbar support, massage recovery, pillows, and posture products. Replace with the stationery assortment and proper product photography. See [useProducts.ts](../src/hooks/useProducts.ts), [useCategories.ts](../src/hooks/useCategories.ts), [CategoryPage.tsx](../src/pages/storefront/CategoryPage.tsx).
- **Product details:** default tabs, sample specs, product FAQ and guarantee language contain physician/clinical/spine claims. See [product.ts](../src/types/product.ts), [ProductFAQ.tsx](../src/components/product/ProductFAQ.tsx), [ProductDescriptionTabs.tsx](../src/components/product/ProductDescriptionTabs.tsx).
- **Customer support/content:** contact page, cart empty-state, CMS defaults, checkout messages, 404 page, and seeded policy/about/FAQ content have orthopedic language. See [ContactPage.tsx](../src/pages/storefront/ContactPage.tsx), [CartPage.tsx](../src/pages/storefront/CartPage.tsx), [CMSPage.tsx](../src/pages/storefront/CMSPage.tsx), [NotFoundPage.tsx](../src/pages/storefront/NotFoundPage.tsx), [useAdminPages.ts](../src/hooks/useAdminPages.ts).
- **Identity and metadata:** store name/tagline, legal/contact defaults, logos/favicon, HTML title/description/keywords, default SEO terms, social handles, and structured business type. See [BrandLogo.tsx](../src/components/common/BrandLogo.tsx), [defaultStoreSettings.ts](../src/config/defaultStoreSettings.ts), [index.html](../index.html).
- **Persistent browser identifiers:** several storage keys use the `cervicalpro_` prefix, including cart, auth, wishlist, and recently-viewed state. These identifiers are not necessarily visible branding. Renaming them can strand existing browser data, so retain them for a visual-only conversion or plan an explicit migration if they are ever changed. See [constants.ts](../src/config/constants.ts), [supabase.ts](../src/lib/supabase.ts), [ProductCard.tsx](../src/components/product/ProductCard.tsx).

### Configuration and fallback boundary

There are three relevant content sources:

1. **Supabase runtime content:** store settings, pages, products, categories, and related catalog data.
2. **Code defaults:** `DEFAULT_*` settings used when settings are absent or being initialized.
3. **Component/hook fallbacks:** hard-coded copy, product records, category metadata, and FAQ examples used on specific paths.

Changing only the database can leave source fallbacks showing orthopedic copy. Changing only code defaults can leave existing Supabase rows showing the old content. Both layers—and the current database contents—need to be considered.

The README describes the storefront as fully admin-driven. In practice, the settings system is broad, but the code also contains presentation and fallback content that is not admin-controlled. See [README.md](../README.md), [useStoreSettings.ts](../src/hooks/useStoreSettings.ts), [defaultStoreSettings.ts](../src/config/defaultStoreSettings.ts), and [HomePage.tsx](../src/pages/storefront/HomePage.tsx).

## 8. Feature preservation checklist

Keep the conversion scoped to catalog, content, branding, and UI unless a separate feature change is approved. Verify at least:

- All public routes render under the same storefront shell.
- Product listing, filters, category navigation, sort, search, pagination, and SEO URLs work.
- Product galleries, options/variants, bundle quantities, price calculations, stock status, quick-add, wishlist, reviews, related and recently-viewed products continue to work.
- Cart persistence, quantity changes, coupons, shipping threshold, and checkout totals remain correct.
- Login/OTP/profile completion and account order/address/profile pages remain reachable.
- Checkout OTP/COD restrictions, RTO validation, deposit/prepaid UI, payment integrations, order confirmation, and tracking are unaffected.
- Header mega menu, mobile drawer/bottom navigation, sticky buy actions, announcement bar, footer links, and responsive layouts remain usable.
- No medical claims, legacy category names, old product images, incorrect social links, or old SEO keywords remain in customer-facing text or metadata.
- Test empty/error states with unavailable Supabase data; these are where fallback catalog and copy are most likely to surface.
- Validate keyboard focus, accessible labels, and contrast with the new palette on desktop and mobile breakpoints.

## 9. Recommended conversion sequence

1. **Confirm store identity and catalog:** store name/tagline, legal/contact details, stationery departments, products, variants, product attributes, imagery, policies, and support channels.
2. **Update Supabase content:** store settings, product/category records, pages, homepage copy, navigation/footer, reels/testimonials/FAQ, SEO, and store assets.
3. **Update source defaults and fallbacks:** settings defaults, mock/fallback products and categories, homepage section copy, product FAQ/tabs, page empty/error states, and static HTML metadata.
4. **Apply the design system:** establish color, typography, spacing, radii, shadows, buttons, product-card treatment, imagery, and responsive navigation. Replace hard-coded colors that conflict with the new tokens where necessary.
5. **Regression-test commerce:** execute the checklist above against both configured-data and fallback/empty states.
6. **Review persistence and integrations:** retain local-storage identifiers for continuity; confirm the intended payment, shipping, analytics, and Shopify integrations for the new store.

## 10. Overall assessment

**Low risk to preserve core commerce behavior:** the application already has a broad product-retail foundation.  
**Moderate effort for context replacement:** orthopedic terms are spread across defaults, fallback data, product guidance, page copy, and SEO.  
**Moderate effort for a distinct UI redesign:** runtime theme settings help, but much of the storefront layout and color treatment is implemented directly in React/Tailwind.

The safest approach is to keep routes, catalog mechanics, cart/checkout state, auth, and operational modules intact while systematically replacing domain-specific data and redesigning only the customer-facing presentation.
