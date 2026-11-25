# Frontend PRD — Stationery Storefront Redesign

**Document type:** Product Requirements Document (UI/UX + implementation spec)
**Intended consumer:** AI coding assistant (Claude Code, Cursor, Copilot, etc.) executing the build
**Scope:** Customer-facing storefront only
**Companion doc:** Storefront Frontend Audit (2026-11-23) — all file references below assume that repo
**Status:** Ready for build

---

## 0. How to use this PRD

Feed this document to your AI coding assistant in one of two ways:

1. **Whole-document mode:** paste the full PRD, then execute one phase at a time from Section 13.
2. **Prompt-chunk mode:** paste Section 2 (Scope), Section 14 (Global Build Rules), and one phase at a time.

Do **not** let the assistant begin Phase 2+ until Phase 1 (design tokens) is merged — every later task depends on the token system.

---

## 1. Product overview

### 1.1 What we are building

A modern, playful-editorial **stationery e-commerce storefront** on top of the existing React 19 + TypeScript + Vite + Tailwind v4 + Supabase codebase. The current storefront is branded and written for orthopedic products; we are replacing its visual system, copy, catalog fallbacks, and SEO identity — while **preserving all commerce mechanics** (catalog, variants, bundles, cart, coupons, checkout OTP/COD/RTO, auth, account).

### 1.2 Goals

| # | Goal | Measure |
|---|---|---|
| 1 | Zero orthopedic/medical content anywhere in the customer UI, metadata, or fallback data | Greppable audit passes clean |
| 2 | A distinct, modern stationery brand identity (not a recolor of the old theme) | New tokens, typography, motifs applied across all pages |
| 3 | Rich homepage with 12+ merchandising sections | Section list in §8.1 |
| 4 | WCAG AA contrast on all text/action pairs | All pairs ≥ 4.5:1 (normal) / 3:1 (large) |
| 5 | No regression in commerce behavior | Preservation checklist (§11) passes |

### 1.3 Non-goals

- Admin panel redesign (`/admin/*`) — untouched except shared theme defaults
- Backend, schema, or integration changes (Supabase, payments, logistics, Shopify)
- Renaming local-storage keys (`cervicalpro_*`) — retained for data continuity
- Feature changes to cart/checkout logic

---

## 2. Scope boundaries (read first)

**Allowed to change:**
- Presentation, layout, copy, and styles in `src/pages/storefront/`, `src/components/layout/`, `src/components/product/`, `src/components/category/`, `src/components/common/`, `src/components/ui/`
- Restyle-only passes on `src/pages/auth/`, `src/pages/account/`, `src/components/checkout/`
- Default/fallback **data and copy** in `src/config/defaultStoreSettings.ts`, `src/hooks/useProducts.ts`, `src/hooks/useCategories.ts`, `src/hooks/useAdminPages.ts`, `src/types/product.ts` (sample specs/FAQ only)
- `src/index.css` (tokens), `index.html` (static metadata), favicon/logo assets

**Not allowed to change:**
- `src/router.tsx` route structure, `src/context/*` logic, `src/hooks/*` query logic, `src/components/checkout/*` behavior (OTP, COD restriction, RTO, deposit, incentives), storage key names, integration layer
- Anything under `src/pages/admin/`
- `src/config/theme.ts`, `src/components/HeroSection.tsx`, `src/components/ReviewsSection.tsx` — legacy/unreferenced, do not touch

**Runtime reality:** live Supabase content overrides code defaults. This PRD ships correct code defaults and fallbacks; DB content migration is a separate operational step (checklist in §10.4).

---

## 3. Brand & design direction

### 3.1 Concept: **"Paper & Ink"**

A bright, editorial, tactile stationery store. White/warm-paper surfaces, ink-dark text, one confident ink-indigo primary, and sticky-note accent colors assigned per category. Decorative motifs: graph-paper grids, ruled lines, washi tape, sticker badges, dashed "cut here" coupon borders, slight rotations (−2°…+2°) on cards that should feel hand-placed.

**Personality:** tidy but playful. A well-organized desk, not a toy store.

### 3.2 Placeholder brand

All copy uses **`{STORE_NAME}`** as a token. Example copy below uses the working name **"Inkfold"** — replace globally before launch.

**Tagline options (pick one, configurable in settings):**
1. "Everything your desk dreams of."
2. "Pens, paper & possibilities."
3. "Stock your desk. Feed your ideas."

### 3.3 Tone of voice

| Context | Old (orthopedic) | New (stationery) |
|---|---|---|
| Product benefit | "Clinically designed cervical relief" | "160 GSM paper — zero bleed-through" |
| Empty cart | "Your cart is empty" | "Your desk is looking a little empty…" |
| 404 | "Page not found" | "This page slipped behind the bookshelf." |
| Support CTA | "Talk to our spine specialists" | "Stationery advice? We love this stuff. Talk to us." |
| Newsletter | "Health tips in your inbox" | "New arrivals, restocks & 10% off your first order" |

Rules: short sentences, concrete product facts (GSM, ruling, tip size, pack count), no medical language ever, playful-but-precise.

---

## 4. Design system

### 4.1 Color tokens

Replace values in `src/index.css` **and** `DEFAULT_THEME_CONFIG` in `src/config/defaultStoreSettings.ts`. Every value below is final; do not improvise additional hexes.

| Token | CSS variable | Value | Usage | Contrast vs white |
|---|---|---|---|---|
| Primary | `--color-primary` | `#4F46E5` | Buttons, links, active states, brand moments | 6.1:1 ✅ |
| Primary hover | `--color-primary-hover` | `#4338CA` | Hover on primary surfaces | 7.4:1 ✅ |
| Primary dark | `--color-primary-dark` | `#3730A3` | Pressed/emphasis | ✅ |
| Primary light | `--color-primary-light` | `#EEF2FF` | Tinted surfaces, selected chips | n/a (use ink text) |
| Ink (text primary) | `--color-text` | `#1B1B33` | Headings, body, footer bg base | 15.8:1 on white ✅ |
| Text secondary | `--color-text-secondary` | `#5C5C75` | Muted copy, captions | 7.0:1 ✅ |
| Page bg | `--color-bg` | `#FFFFFF` | Base surface | — |
| Paper bg | `--color-paper` | `#FAF9F5` | Warm alternating sections | — |
| Muted surface | `--color-surface-muted` | `#F3F2EC` | Filters, cards on paper bg | — |
| Dark surface | `--color-dark` | `#1B1B33` | Footer, occasional dark band | — |
| Border | `--color-border` | `#E8E6DD` | Hairlines | — |
| Border strong | `--color-border-strong` | `#CFCBBE` | Inputs, card outlines | — |
| Accent (highlighter) | `--color-accent` | `#FDE047` | Highlight swashes, sale ribbons — **always with ink text** | use `--color-text` |
| Sale/deal | `--color-sale` | `#E11D48` | Discount badges, sale prices (white text) | 4.6:1 ✅ |
| Success | `--color-success` | `#12805C` | In-stock, order success (white text) | 4.6:1 ✅ |
| Rating | `--color-rating` | `#F59E0B` | Stars (icon only, ≥18px or adjacent text) | decorative |
| Focus ring | `--color-focus` | `#4F46E5` | 2px outline + 2px offset | — |

**Category accent palette** (sticky-note colors; used on category cards, mega-menu dots, filter swatches — decorative, never as text on white):

| Category slug | Accent |
|---|---|
| `pens-writing` | `#4F46E5` indigo |
| `notebooks-journals` | `#F97066` coral |
| `art-craft` | `#A78BFA` lilac |
| `paper-pads` | `#FDE68A` butter (ink text) |
| `office-essentials` | `#12B76A` mint |
| `school-supplies` | `#38BDF8` sky |
| `desk-organization` | `#FB7185` blush |
| `gift-sets` | `#F59E0B` amber |

### 4.2 `index.css` replacement block

```css
:root {
  --color-primary: #4F46E5;
  --color-primary-hover: #4338CA;
  --color-primary-dark: #3730A3;
  --color-primary-light: #EEF2FF;
  --color-text: #1B1B33;
  --color-text-secondary: #5C5C75;
  --color-bg: #FFFFFF;
  --color-paper: #FAF9F5;
  --color-surface-muted: #F3F2EC;
  --color-dark: #1B1B33;
  --color-border: #E8E6DD;
  --color-border-strong: #CFCBBE;
  --color-accent: #FDE047;
  --color-sale: #E11D48;
  --color-success: #12805C;
  --color-rating: #F59E0B;
  --color-focus: #4F46E5;

  --font-heading: "Fraunces", Georgia, serif;
  --font-body: "Inter", system-ui, sans-serif;
  --font-hand: "Caveat", cursive;

  --radius-button: 10px;
  --radius-card: 16px;
  --radius-input: 10px;
  --radius-pill: 999px;

  --shadow-card: 0 1px 2px rgba(27,27,51,.06), 0 8px 24px rgba(27,27,51,.08);
  --shadow-lift: 0 2px 4px rgba(27,27,51,.08), 0 16px 40px rgba(27,27,51,.12);
  --shadow-sticker: 2px 3px 0 rgba(27,27,51,1);
}
```

Update `ThemeProvider` token map so admin-configured keys map to these same variables (rename-aware; keep backward compatibility with existing `theme_config` keys where possible).

### 4.3 Typography

| Role | Font | Weight | Notes |
|---|---|---|---|
| Display/headings | **Fraunces** | 500–600, optical sizing on | Editorial serif; italic allowed for single-word emphasis |
| Body/UI | **Inter** | 400–600 | Already default; keep |
| Handwritten accents | **Caveat** | 500 | Only for microcopy: "bestseller!", "new ✏️", annotations on stickers. Never below 14px, never body copy |

Load via Google Fonts (extend the existing `typography_config` loader): `Fraunces:opsz,wght@9..144,400..700` + `Caveat:wght@500;600`. Scale: `h1 44/56 → 32/40 mobile`, `h2 32/40 → 26/34`, `h3 24/32`, body `16/26`, small `14/22`, caption `12/18`.

### 4.4 Radii, spacing, elevation

- Buttons/inputs 10px, cards 16px, chips/badges pill. No mixed radii within a component.
- Section vertical rhythm: `py-14 md:py-20`; alternating `--color-bg` / `--color-paper` bands.
- Product cards: flat → `--shadow-card` on hover with `translateY(-4px)`; transition 200ms ease-out.
- Sticker badges: 2px solid `--color-text` border + `--shadow-sticker`, pill radius, `rotate(-2deg)`.

### 4.5 Signature utility classes (create once in `index.css`)

```css
.bg-graph-paper {
  background-image:
    linear-gradient(var(--color-border) 1px, transparent 1px),
    linear-gradient(90deg, var(--color-border) 1px, transparent 1px);
  background-size: 24px 24px;
}
.ruled-heading { /* notebook underline for section titles */
  background-image: linear-gradient(transparent 62%, var(--color-accent) 62%, var(--color-accent) 92%, transparent 92%);
}
.sticker { border: 2px solid var(--color-text); box-shadow: var(--shadow-sticker); border-radius: var(--radius-pill); }
.washi::before { /* tape strip on card top corners */
  content: ""; position: absolute; top: -10px; left: 50%; transform: translateX(-50%) rotate(-3deg);
  width: 72px; height: 20px; background: color-mix(in srgb, var(--color-primary) 35%, transparent);
}
.coupon-border { border: 2px dashed var(--color-border-strong); }
```

### 4.6 Hard-coded color cleanup

When touching a component, replace literal `emerald-*`/`teal-*`/`green-*` classes and hex values with tokens (`bg-[var(--color-primary)]`, `text-primary`, etc. per existing Tailwind v4 token wiring). Do **not** do a global blind find-replace — only files in scope for the current phase. Slate scale may remain for neutrals but prefer `--color-text`/`--color-text-secondary`.

### 4.7 Iconography & imagery

- Icons: existing icon library (lucide if present); stroke 1.75px, consistent sizing (16/20/24).
- Product imagery: square 1:1, light background, generous whitespace. Fallback placeholder: paper-textured tile with pencil glyph (replace current medical placeholders in `ImageWithFallback` defaults).
- Badges: "Bestseller", "New", "Sale −30%", "Bundle", "Back in stock" as sticker variants.

### 4.8 Motion

CSS-only (no new animation dependencies). Marquee via keyframes (duration 30s, pause on hover). Card lifts, drawer slides, accordion height transitions ≤ 250ms. **Everything respects `prefers-reduced-motion`** — disable marquee, rotation, and parallax under that media query.

---

## 5. Accessibility requirements (hard gates)

- All text/action pairs ≥ 4.5:1 (normal) / 3:1 (large ≥ 24px or bold ≥ 19px). Accent yellow and butter/lilac category colors are decorative or carry ink text only.
- Visible focus ring on every interactive element: `outline: 2px solid var(--color-focus); outline-offset: 2px;` — never `outline: none` without a replacement.
- Touch targets ≥ 44×44px on mobile (bottom nav, chip filters, quantity steppers, wishlist heart).
- Carousels/marquees: keyboard-focusable items, no auto-advancing content without pause.
- All icon-only buttons have `aria-label`. Sticker rotations must not clip text at 200% zoom.

---

## 6. Information architecture

### 6.1 Navigation (mega menu)

```
Pens & Writing      Notebooks & Journals     Art & Craft          Paper & Pads
├ Gel Pens          ├ Dotted / Bullet        ├ Sketchbooks        ├ Sticky Notes
├ Ballpoint         ├ Ruled Notebooks        ├ Watercolors        ├ Notepads
├ Fountain Pens     ├ Planners & Diaries     ├ Brush Pens         ├ Loose Leaf
├ Markers           ├ Hardcover Journals     ├ Craft Paper        ├ Index Cards
└ Refills & Ink     └ Pocket Notebooks       └ Kids' Art          └ Printing Paper

Office Essentials   School Supplies          Desk Organization    Gift Sets
(plus per-category accent dot colors from §4.1, and one promo card slot in the menu)
```

Megan menu = 4 columns max per panel + right promo card ("Study Kits from ₹499"). Source: category data via `useCategories`; map accent colors by slug with a code-level map (fallback: primary).

### 6.2 Routes

Unchanged from audit §4. No route additions or removals.

---

## 7. Global layout shell

### 7.1 Announcement bar (`AnnouncementBar.tsx`)

Rotating messages (3 max, 5s interval, pauses on hover/focus): e.g., "Free shipping over ₹499 ✏️", "COD available across India", "Back-to-School sale: up to 40% off". Style: `--color-dark` bg, white text, accent-yellow keyword spans. Dismissible; dismissal persists per session.

### 7.2 Header (`Header.tsx`)

- **Desktop:** logo (left) → search bar with rounded-full pill + dropdown suggestions (top products/categories) → account, wishlist, cart (badge count) icons. Below: category nav row with mega menu on hover/focus.
- **Sticky:** shrinks on scroll (nav row collapses into header), `shadow-card` appears after 8px scroll.
- **Mobile:** logo + search icon + cart; hamburger opens full drawer with accordion categories, account links, support links. Bottom nav bar (fixed): Home, Shop, Search, Cart (count badge), Account — 56px height, safe-area padding.
- CTA convention: primary buttons `--color-primary` with white text (now AA-compliant — the old green was not).

### 7.3 Footer (`Footer.tsx`)

Dark ink bg (`--color-dark`), 4 columns: Shop (categories), Help (track order, shipping, returns, FAQ, contact), About (story, blog/pages, bulk/B2B orders), Newsletter card. Bottom row: payment icons, socials, copyright, legal links. Newsletter input inline with ink button and accent-yellow focus. Social handles from settings (replace orthopedic defaults).

---

## 8. Page specifications

### 8.1 Homepage (`src/pages/storefront/HomePage.tsx`)

Render order remains driven by `homepage_config.sections_order`. Target section set (update config defaults + fallbacks):

| # | Section | Spec |
|---|---|---|
| 1 | **Hero** | Two-column: left = display headline ("Everything your desk dreams of."), subcopy, dual CTAs ("Shop Bestsellers" primary / "Explore Categories" ghost), trust chips row (Free shipping ₹499+ • COD • Easy returns). Right = collage: product cutouts on `.bg-graph-paper`, 2 rotated sticky-note cards, sticker badge ("4.8★ loved by 10k+ desk people"). Mobile: stacks, collage becomes swipe strip. |
| 2 | **Category ticker** | Marquee of pill chips (all 8 categories, accent-colored borders), links to `/category/:slug`, pause on hover. |
| 3 | **Trust bar** | 4 items, icon + 2-line text. New copy: "Free shipping over ₹499", "COD available", "7-day easy returns", "Secure payments". |
| 4 | **Shop by Category** | 8 cards, 4×2 desktop / 2-col mobile. Card = category image, name in Fraunces, item count, accent top-border + accent-tinted hover. Slight alternating rotation (±1.5°) for hand-placed feel; straightens on hover. |
| 5 | **Bestsellers** | Tabbed by top 4 categories + "All". Product card grid (4/2), "View all" link. Data: existing featured/bestseller query. |
| 6 | **Bundle spotlight** | Rename from medical spotlight → "Build Your Study Kit". Keeps existing bundle selector + countdown logic. Left: kit image with `.washi` tape; right: title, included-items checklist, bundle price vs. MRP strikethrough, countdown chip ("Ends in 04:12:33"), CTA "Add Kit to Cart". |
| 7 | **Shop by Price** | 4 tiles: "Under ₹99" / "Under ₹199" / "Under ₹499" / "Premium Picks" → `/products?maxPrice=…` (use existing filter params). Tiles = big Fraunces numerals on accent-tinted cards. |
| 8 | **New arrivals** | Horizontal scroll row, snap, "New" stickers. Existing new-arrivals query. |
| 9 | **Promo duo** | Two half-width banners: "Back to School" (sky accent) + "Gifting & Hampers" (amber accent). Image + headline + CTA. Content via settings. |
| 10 | **Brand strip** | Logo marquee: "Brands we stock" — settings-driven list (fallback: text placeholders, not orthopedic names). Grayscale → color on hover. |
| 11 | **UGC / Reels** | Retitle "#MyDeskSetup". Keep existing reels component; replace default thumbnails/captions. |
| 12 | **Testimonials** | 3-card row on paper bg, Caveat pull-quotes, reviewer name + "Verified buyer". Replace fallback reviews (see §10.2). |
| 13 | **FAQ + Support CTA** | 5 stationery FAQs (see §10.2). CTA card: "Not sure which pen? Ask us — we love this stuff." → WhatsApp/contact (existing component). |
| 14 | **Newsletter** | Full-width `--color-primary-light` band, headline "Get 10% off your first order", email input + ink button, microcopy "One email a week. No spam, just stationery." |

**Fallback states:** every section must render its stationery fallback copy/data when Supabase returns nothing (replace existing orthopedic fallbacks in `HomePage.tsx`).

### 8.2 Product listing — `/products`, `/category/:slug`, `/search`

Files: `AllProductsPage.tsx`, `CategoryPage.tsx`, search page, `components/category/*`.

- Layout: filter sidebar (desktop, sticky) / filter drawer (mobile, opens via "Filters" pill with active-count badge).
- Filters: Category, Price (slider + presets from §8.1 #7), Brand, Color, Pack size, Rating, Availability — implemented against existing filter params/hooks; **add no new query logic**, only map to existing fields/tags.
- Sort: Featured, Price ↑, Price ↓, Newest, Rating. Grid: 4/3/2 columns.
- Category page header: category name (Fraunces), description, accent-color banner strip.
- Replace orthopedic fallback categories/images in `useCategories.ts` with the 8 stationery categories (§10.3).
- Empty state: illustration-style block — "Nothing here yet. Try 'notebooks' or 'gel pens'." + popular-search chips.
- Pagination: keep existing behavior; restyle to pill buttons.

### 8.3 Product detail — `/products/:slug` (`ProductDetailPage.tsx` + `components/product/*`)

- Gallery: main image + thumbnail rail; zoom on hover (desktop). Sticker badges overlay top-left.
- Info column: title (Fraunces), rating stars + review count anchor, price block (sale price `--color-sale`, MRP strikethrough, "Save ₹X (Y%)" sticker), short benefit bullets, variant selectors:
  - **Color** → swatch chips (named)
  - **Pack size / Tip size / Ruling / Paper size** → pill chips (map to existing variant system; no new data model)
- Quantity stepper + "Add to Cart" (primary) + "Buy Now" (ghost). Wishlist heart (fills `--color-sale` when active).
- Offer box: `.coupon-border` dashed card listing available coupons ("INK10 — 10% off above ₹499").
- Accordion tabs (replace `ProductDescriptionTabs` defaults): Description / Specifications / Shipping & Returns / Reviews. **Default spec template becomes stationery-generic** (see §10.2).
- `ProductFAQ.tsx` defaults → stationery Q&A (bleed-through, pack contents, refill compatibility, bulk orders).
- Sticky buy bar (mobile): thumbnail, price, Add to Cart — keep existing logic, restyle.
- Related products ("Pairs well with") + Recently viewed — keep queries, restyle cards.
- No clinical/physician/guarantee language anywhere (replace "90-day comfort guarantee" style copy with "7-day easy returns").

### 8.4 Cart — drawer + `/cart`

- `CartDrawer.tsx`: line items with thumbnails, quantity steppers, remove, **free-shipping progress bar** ("₹150 away from free shipping ✏️" — accent-yellow fill on paper track), coupon input, subtotal, CTA. Restyle only; keep all CartContext logic.
- `CartPage.tsx`: two-column (items / summary card), upsell row "Complete your desk" (existing related/cheap-add-on logic if present, else simple featured query), trust row. Empty state: "Your desk is looking a little empty…" + CTA + 4 category chips.

### 8.5 Checkout, confirmation, tracking (restyle only)

`CheckoutPage.tsx`, `components/checkout/*`, order confirmation, `/track`.

- **Do not modify** OTP verification, COD restriction, RTO validation, partial deposit, prepaid incentive logic. Restyle containers, stepper (3 steps: Address → Delivery → Payment), inputs (radius-input, focus ring), and summary card.
- Confirmation page: success icon `--color-success`, order summary card, "What's next" timeline, continue-shopping CTA. Remove any orthopedic post-purchase copy.

### 8.6 Auth + Account (restyle only)

- Auth pages: centered card on `.bg-graph-paper` paper bg, logo top, Fraunces heading ("Welcome back" / "Create your account"). Keep OTP/profile-completion flows untouched.
- Account: sidebar nav (desktop) / tab bar (mobile). Restyle order cards, address cards, profile form. Replace any product-specific labels with neutral retail copy.

### 8.7 Content pages + errors

- **About** (`/about` + CMS defaults): brand story template for a stationery store ("Why we started Inkfold…"), 3 value tiles (Quality paper, Honest prices, Fast shipping).
- **Contact**: support copy swap ("Questions about an order, bulk purchase, or the perfect pen?"), keep form/WhatsApp logic.
- **FAQ page**: stationery Q&A set (§10.2).
- **Policy/CMS pages**: neutral retail templates; remove medical disclaimers from seeds/defaults in `useAdminPages.ts`.
- **404**: "This page slipped behind the bookshelf." + search field + popular categories.

---

## 9. Shared component specs (`components/ui`, `components/common`)

| Component | Requirements |
|---|---|
| Button | Variants: primary (white on `--color-primary`), ghost (ink outline), dark (white on ink), sale (white on `--color-sale`). Sizes sm/md/lg; radius-button; hover darkens + 1px lift; disabled 40% opacity; loading spinner state. |
| Badge/Sticker | Variants: new, sale, bestseller, bundle, stock. Sticker style per §4.4. |
| ProductCard | Image (1:1, hover: subtle zoom), sticker slot, brand caption, title 2-line clamp, rating row, price block, hover-reveal "Add to Cart" + wishlist heart. Rotation-0 (cards stay straight; only category/promo cards tilt). |
| SectionHeader | Eyebrow caption (Caveat, primary), Fraunces title with `.ruled-heading` option, right-side "View all →" link. |
| Chips/Filters | Pill, selected = primary-light bg + primary border + primary text; unselected = border-strong. |
| Drawer/Modal | Existing behavior; radius-card, overlay `rgba(27,27,51,.5)`, focus trap preserved. |
| EmptyState | Icon + Fraunces title + body + CTA slot; used in cart, search, wishlist, orders, 404. |
| Skeleton | Paper-toned shimmer matching card layouts (grid, PDP, drawer). |
| SEO | `SEO.tsx`: default title template `"%s | {STORE_NAME} — Stationery & Office Supplies"`, stationery default description/keywords; structured data type `Store` (remove any medical business type). |
| ImageWithFallback | Replace fallback asset with neutral stationery placeholder. |

---

## 10. Content migration

### 10.1 Identity & metadata

| Surface | Change |
|---|---|
| `index.html` | Title: "Inkfold — Buy Stationery, Notebooks, Pens & Art Supplies Online". Meta description: "Shop pens, notebooks, journals, art supplies & office essentials. Free shipping over ₹499, COD available, easy returns." Keywords: stationery, notebooks, pens, journals, art supplies, office supplies, school supplies. Replace favicon/OG tags. |
| `BrandLogo.tsx` + assets | New logo/favicon via `brand_assets`; text fallback = {STORE_NAME} in Fraunces. |
| `defaultStoreSettings.ts` | Store name, tagline, support email/phone, address, socials, SEO defaults, announcement defaults, `DEFAULT_THEME_CONFIG` (per §4.2), `typography_config` (Fraunces/Inter/Caveat), homepage default copy. |
| Storage keys | **Keep `cervicalpro_*` names unchanged.** |

### 10.2 Fallback copy replacements (verbatim blocks)

**Testimonials (3):**
1. "The dotted journals are genuinely 160 GSM — my fountain pens don't bleed at all. Ordered twice already." — *Priya S., Verified buyer*
2. "Bought the study kit for my daughter's school year. Everything arrived packed beautifully and on time." — *Rahul M., Verified buyer*
3. "Best gel pens I've found online in India. Smooth ink, honest prices, quick delivery." — *Ananya K., Verified buyer*

**FAQs (5):** shipping time/charges (free over ₹499); COD availability; 7-day returns on unused items; bulk/school/office ordering via contact; order tracking via `/track`.

**Default PDP specs template:** Paper size, Paper weight (GSM), Ruling (ruled/dotted/plain), Binding, Page count, Ink color, Tip size, Pack quantity, Dimensions, SKU — rendered from variant/tag fields where available, hidden when empty.

**Support CTA:** "Stationery advice? Bulk order? We love this stuff — talk to us."

### 10.3 Fallback catalog data (`useProducts.ts`, `useCategories.ts`)

8 categories per §6.1 slugs with accent metadata and placeholder images. 8 fallback products, e.g.:

| Product | Category | Price/MRP (₹) | Badge |
|---|---|---|---|
| A5 Dotted Journal — 160 GSM, Hardcover | notebooks-journals | 349 / 499 | Bestseller |
| Gel Pens — Assorted, Pack of 12 | pens-writing | 199 / 299 | — |
| Sticky Notes Mega Pack — 8 pads | paper-pads | 149 / 249 | Sale |
| Watercolor Sketchbook — A4, 300 GSM | art-craft | 449 / 599 | New |
| Study Kit — Notebook + Pens + Highlighters | gift-sets | 499 / 799 | Bundle |
| Desk Organizer — 5 compartments | desk-organization | 299 / 449 | — |
| Geometry Box + School Essentials Set | school-supplies | 249 / 349 | — |
| Ballpoint Pens — Blue, Box of 20 | office-essentials | 179 / 260 | — |

(Fields must match the existing product type shape; images = neutral placeholders.)

### 10.4 Supabase runtime content (manual ops step, listed for completeness)

Update rows in `store_settings` (identity, SEO, homepage_config, theme_config, typography_config, brand_assets), products/categories, pages, testimonials/reels/FAQ content, navigation/footer links. Code defaults shipped here only cover empty-DB fallbacks.

---

## 11. Functional preservation checklist (must pass at every phase end)

Execute the audit §8 checklist in full. Callouts: filters/sort/pagination unchanged; variants/bundles math unchanged; cart persistence across reload; coupon + shipping-threshold math unchanged; OTP/COD/RTO/deposit flows render and function; auth + account routes reachable; mobile nav/drawer/sticky bars operable; empty/error states show **stationery** fallbacks (test with Supabase unreachable).

---

## 12. Performance & responsive

- Hero image eager + `fetchpriority="high"`; all below-fold sections lazy (existing route-level lazy loading stays).
- Product images: explicit width/height, `loading="lazy"`, srcset where available.
- No new runtime dependencies for this redesign (CSS motion only). Google Fonts: `display=swap`, preconnect.
- Breakpoints: mobile-first; key checks at 360, 768, 1024, 1440px.

---

## 13. Phased implementation plan

### Phase 1 — Design tokens & primitives
**Tasks:** replace tokens in `index.css`; update `DEFAULT_THEME_CONFIG` + `typography_config` defaults; verify `ThemeProvider` mapping; add utility classes (§4.5); load fonts; restyle `components/ui` primitives (Button, Badge, Card, Input, Chip, Skeleton, EmptyState); swap `ImageWithFallback` placeholder.
**Acceptance:** tokens render correctly when set/unset via ThemeProvider; primitives pass contrast; no admin pages broken.

### Phase 2 — Layout shell
**Tasks:** AnnouncementBar, Header + mega menu + mobile drawer + bottom nav, Footer, newsletter block. Update `BrandLogo` fallbacks.
**Acceptance:** sticky behavior, mega menu keyboard/hover, mobile bottom nav ≥44px targets, cart badge live, no orthopedic links/copy.

### Phase 3 — Homepage
**Tasks:** rebuild sections per §8.1 table in configured order; replace all in-component fallback copy/data; graph-paper hero collage; category ticker marquee; tabbed bestsellers; bundle spotlight (logic preserved); price tiles; brand strip; testimonials; FAQ; newsletter.
**Acceptance:** renders with live data AND with Supabase empty (fallbacks are stationery); sections reorder via `homepage_config.sections_order`; reduced-motion disables marquee/tilts.

### Phase 4 — Catalog (PLP + PDP + Search)
**Tasks:** restyle listing/grid/filters/sort/pagination; category headers with accents; replace category/product fallback data (§10.3); rebuild PDP info column, variant selectors, offer box, accordion tabs, sticker badges, sticky buy bar; replace `ProductFAQ`/`ProductDescriptionTabs` defaults (§10.2); search empty state.
**Acceptance:** every audit §8 catalog behavior intact; zero medical strings in specs/FAQ/tabs; fallback category pages render stationery.

### Phase 5 — Cart, checkout, auth, account, content pages
**Tasks:** restyle CartDrawer/CartPage + progress bar + empty state; restyle checkout containers/stepper/inputs (no logic edits); confirmation + track pages; auth cards; account pages; About/Contact/FAQ/policy defaults; 404.
**Acceptance:** full purchase flow (COD + prepaid + OTP) passes end-to-end; seeded page defaults contain no orthopedic text.

### Phase 6 — Identity, SEO & polish
**Tasks:** `index.html` metadata + favicon/OG; `SEO.tsx` defaults + `Store` structured data; social handles; final hard-coded color sweep in touched files; full accessibility pass (focus, labels, contrast, zoom); cross-breakpoint QA; run §11 checklist.
**Acceptance:** grep for orthopedic terms (`cervical|ortho|lumbar|spine|posture|medical|clinic|physio`) in `src/pages`, `src/components`, `src/config`, `index.html` returns zero customer-facing hits (storage-key prefixes excluded).

---

## 14. Global build rules for the AI assistant

1. **Presentation-only.** Never modify hook query logic, context logic, router structure, checkout validation, or storage key names.
2. **Tokens over literals.** Use CSS variables/tokens for all colors, radii, shadows. No new hex values in components; replace conflicting literals only in files you touch.
3. **Contrast is a gate.** Any new text/background pair must meet §5. If a design element can't pass (e.g., yellow accent), it becomes decorative or gets ink text.
4. **Fallbacks are deliverables.** Every section must render stationery fallback content with no Supabase data — this is where orthopedic copy hides.
5. **Don't touch legacy.** `src/config/theme.ts`, `components/HeroSection.tsx`, `components/ReviewsSection.tsx`, all of `pages/admin/`.
6. **TypeScript clean.** No `any`; preserve existing type contracts; fallback data must match existing product/category types.
7. **Small diffs.** Restyle in place; don't restructure component hierarchies unless a section spec requires it.
8. **Verify per phase.** Run the build + relevant §11 items after each phase; do not batch phases.
9. **{STORE_NAME} token.** Use settings-driven name everywhere; never hard-code "Inkfold" outside example fallback copy that reads from defaults.
10. **Ask before adding dependencies.** Target is zero new packages.

---

## 15. Open questions (confirm before Phase 1)

| # | Question | Default if unanswered |
|---|---|---|
| 1 | Final store name/tagline/logo? | {STORE_NAME} token + "Everything your desk dreams of." |
| 2 | Palette approved as specced (ink indigo + sticky-note accents)? | Proceed with §4.1 |
| 3 | Font pairing: Fraunces+Inter+Caveat (editorial) vs. Sora+Inter (minimal)? | Fraunces set |
| 4 | Are stationery attributes (GSM, ruling, tip size, pack qty) adequately covered by existing variant/tag fields? | PDP maps them to existing fields; flag gaps instead of changing schema |
| 5 | Category list final (8 in §6.1)? | Proceed; slugs drive accent mapping |

---

**End of PRD.** Recommended first prompt to the assistant: *"Read docs/PRD-storefront-stationery.md. Execute Phase 1 only, then stop and report changed files."*
