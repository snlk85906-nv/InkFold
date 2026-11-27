# NETRAVA InkFold — E-Commerce Platform & Admin-Driven Storefront

A high-performance D2C stationery e-commerce platform, storefront, and operations management system for **NETRAVA InkFold** (`inkfold.netrava.in`), built with React 19, TypeScript, Tailwind CSS v4, Supabase (PostgreSQL + Edge Functions), and live Razorpay + RTO-protected COD checkout workflows.

The storefront is **100% admin-driven**: every visual token (colors, fonts, radii, shadows), text string, hero layout, navigation hierarchy, SEO meta tag, third-party pixel, and CMS policy page is stored in Supabase and manageable in real-time via the Admin Dashboard (`/admin`) without code redeployments.

---

## 📑 Table of Contents

- [✨ Key Features](#-key-features)
- [🛠️ Tech Stack](#️-tech-stack)
- [🚀 Quick Start & Setup](#-quick-start--setup)
  - [Prerequisites](#prerequisites)
  - [Clone & Installation](#clone--installation)
  - [Environment Variables](#environment-variables)
  - [Database Setup & Seeding](#database-setup--seeding)
  - [Development Server](#development-server)
- [💳 Production Payments & RTO Protection](#-production-payments--rto-protection)
- [🛡️ Accessing the Admin Dashboard](#️-accessing-the-admin-dashboard)
- [🎨 How the Theme System Works](#-how-the-theme-system-works)
- [📁 Project Structure](#-project-structure)
- [📜 Available Scripts](#-available-scripts)
- [🚀 Deployment](#-deployment)
- [📚 Documentation Index](#-documentation-index)

---

## ✨ Key Features

- ⚡ **High-Converting Product Experience**: Fast-loading landing pages with optimized hero, product comparison, sticky buy bars, and dynamic variant selector.
- 🗄️ **Supabase Backend**: Fully relational schema with Categories, Products, Variants, Images, Bundles, Profiles, Addresses, Orders, Reviews, Coupons, Store Settings, and CMS Pages with Row Level Security (RLS).
- 🎨 **100% Admin-Driven Visual Theming**: Real-time color palettes, WCAG contrast validation, Google Fonts selector, and radius/shadow tokens injected as CSS custom properties.
- 🛍️ **Hybrid E-Commerce Support**: Direct checkout and hybrid Shopify Storefront API integration.
- 💳 **Multi-Gateway Ready**: Architected for Razorpay, Cashfree, and Stripe payment flows + Cash on Delivery (COD).
- 🛡️ **RTO & COD Protection Suite**: Indian D2C risk scoring, automated WhatsApp/IVR verification queue, and blocked pincodes.
- 🧾 **GST & Records Statutory Module**: Zero-touch automated tax invoicing, Excel-style live register with 30 columns, credit notes & RTO integration, GSTR-1/3B filing reports, and Rule 46 invoice studio.
- 🔍 **SEO & Social Optimization**: Dynamic OpenGraph tags, JSON-LD structured data, Google Site Verification, and meta tags via `react-helmet-async`.
- 📝 **Visual CMS Page Builder**: Rich policy and custom landing page editor with desktop/mobile device preview.
- 🌐 **Global UI Localization**: 100+ translatable storefront labels editable in the admin settings.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend Framework** | [React 19](https://react.dev/), [TypeScript 5](https://www.typescriptlang.org/), [Vite 6](https://vitejs.dev/) |
| **Styling & Design System** | [Tailwind CSS v4](https://tailwindcss.com/) (`@theme` directive + CSS Custom Properties) |
| **State & Data Fetching** | [TanStack React Query v5](https://tanstack.com/query/latest) (with optimistic updates and cache invalidation) |
| **Routing** | [React Router v7](https://reactrouter.com/) (Data router with protected admin routes) |
| **Forms & Validation** | [React Hook Form](https://react-hook-form.com/) + [Zod](https://zod.dev/) |
| **Backend & Database** | [Supabase](https://supabase.com/) (PostgreSQL 15+, Supabase Auth, Storage, and RLS) |
| **Icons & Notifications** | [Lucide React](https://lucide.dev/), [Sonner](https://sonner.emilkowal.ski/) |
| **SEO & Meta** | [React Helmet Async](https://github.com/staylor/react-helmet-async) |

---

## 🚀 Quick Start & Setup

### Prerequisites

- **Node.js**: `v18.0.0` or higher (Node 20+ recommended)
- **Package Manager**: `npm`, `pnpm`, or `yarn`
- A **Supabase** project (free tier works great)

### Clone & Installation

```bash
git clone <your-repo-url>
cd netrava-main
npm install
```

### Environment Variables

Copy `.env.example` to create your local `.env`:

```bash
cp .env.example .env
```

The application requires the following core variables:

```env
# ─── Required Core Variables ───────────────────────────────────────
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
VITE_APP_URL=https://inkfold.netrava.in

# ─── Application & Environment ─────────────────────────────────────
VITE_APP_NAME="NETRAVA InkFold"
VITE_APP_ENV=production # development | staging | production | test
VITE_DEBUG_LOGGING=false

# ─── Payment Gateways (Client Publishable Keys) ────────────────────
VITE_RAZORPAY_KEY_ID=rzp_live_xxxxxxxxxxxxxx

# ─── Service Role Key (Local Seed Script Only — NEVER expose client-side)
# SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key

# ─── Brand Contact Fallbacks ───────────────────────────────────────
VITE_CONTACT_EMAIL=support@netrava.in
VITE_CONTACT_PHONE="+91 98765 43210"
VITE_CONTACT_WHATSAPP=919876543210
```

### Database Setup & Seeding

The database requires tables for `store_settings`, `pages`, products, categories, orders, reviews, and storage buckets.

#### Step 1: Run the Seed SQL File

Apply the master seed file `supabase/seed.sql` to your Supabase project. You can do this via:

- **Supabase Dashboard SQL Editor (Recommended)**:
  1. Open your Supabase Dashboard &rarr; **SQL Editor**.
  2. Open [`supabase/seed.sql`](file:///supabase/seed.sql), copy its entire content, paste it into the editor, and click **Run**.
  3. This creates the `store_settings` table, the `pages` table, creates triggers, configures RLS policies, seeds all 15 master configuration domains, and creates essential policy pages (`about`, `shipping-policy`, `refund-policy`, `privacy-policy`, `terms`).

- **Supabase CLI**:
  ```bash
  supabase db reset
  # Or apply directly:
  supabase db execute --file ./supabase/seed.sql
  ```

#### Step 2: Create Storage Buckets

In your Supabase project dashboard, navigate to **Storage** and ensure the following public bucket exists:
- `brand-assets` (Public bucket for logos, favicons, social banners, and CMS media)

#### Step 3: Populate Catalog Data (Optional Script)

To populate sample products, variants, product images, FAQs, and reviews, run:

```bash
npm run seed
```

*(Ensure `SUPABASE_SERVICE_ROLE_KEY` is present in your `.env` when running this script).*

### Development Server

Start the local Vite dev server:

```bash
npm run dev
```

Visit [http://localhost:5173](http://localhost:5173) in your browser.

---

## 💳 Production Payments & RTO Protection

### Razorpay Live Checkout Flow
- **Order Session (`supabase/functions/create-payment-session`):** Creates a Razorpay order via the Orders API using the server-side `orders.total` amount (for persisted orders) and handles refunds (`action: "refund"`).
- **Signature & Webhook Verification (`supabase/functions/handle-payment-webhook`):** Verifies client payment signatures (`event: "payment.verify"`) and Razorpay server webhooks (`payment.captured`, `order.paid`) using `RAZORPAY_WEBHOOK_SECRET`, updating order status idempotently before decrementing stock and sending confirmation emails.
- **Client Provider (`src/integrations/payment/RazorpayProvider.ts`):** Enforces live verification when `VITE_APP_ENV=production` or `VITE_RAZORPAY_KEY_ID` starts with `rzp_live_`, disabling mock fallbacks.

### Deploying Edge Functions & Secrets
```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase secrets set RAZORPAY_KEY_ID=rzp_live_... RAZORPAY_KEY_SECRET=... RAZORPAY_WEBHOOK_SECRET=...
npx supabase functions deploy create-payment-session
npx supabase functions deploy handle-payment-webhook
```
In **Razorpay Live Dashboard → Webhooks**, point the webhook URL to:
`https://<your-project-ref>.supabase.co/functions/v1/handle-payment-webhook` and subscribe to `payment.captured`, `order.paid`, and `payment.failed`.

### RTO & Partial COD Deposit (> 35% Threshold)
- Evaluated in `src/hooks/useCartRtoValidation.ts` using PIN code RTO history, customer RTO profile, and order signals.
- Whenever the **PIN code RTO rate**, **customer RTO rate**, or **overall risk score exceeds 35%** (and COD is not blocked), checkout requires a **Partial COD Advance Deposit** via `src/components/checkout/PartialDepositFlow.tsx` (rendered as a viewport-locked bottom drawer on mobile and centered modal on desktop), verified server-side before confirming the COD order.

---

## 🛡️ Accessing the Admin Dashboard

The Admin Dashboard provides full operational and visual control of the platform.

### Route: `/admin`

- Navigate directly to [http://localhost:5173/admin](http://localhost:5173/admin).
- If you are not signed in, you will be redirected to `/auth` with a return URL.
- Once authenticated, the user profile is checked for `role = 'admin'`.

### Setting Up an Admin User

1. Sign up a user account through the storefront or the Supabase Auth Dashboard.
2. In the Supabase SQL Editor or Table Editor, update the user's role in the `profiles` table:
   ```sql
   UPDATE public.profiles
   SET role = 'admin'
   WHERE id = '<user-auth-uuid>';
   ```
3. Refresh the app and navigate to `/admin`.

### Admin Dashboard Sections

- **Analytics & Overview** (`/admin`): Revenue, conversion rates, orders, top products.
- **Catalog** (`/admin/products`, `/admin/categories`): Multi-variant product catalog, pricing, SKU inventory, image gallery.
- **Orders & Customers** (`/admin/orders`, `/admin/customers`): Fulfillment workflow, shipment tracking, customer profiles.
- **Marketing** (`/admin/reviews`, `/admin/coupons`): Customer review moderation, coupon codes, and discounts.
- **CMS Pages** (`/admin/pages`): Visual rich-text page builder for policy and custom landing pages.
- **RTO & COD Shield** (`/admin/rto`, `/admin/rto/pincodes`, `/admin/rto/verification`): Return-to-origin analytics, risky pincode blocking, and COD verification queue.
- **Store Settings** (`/admin/settings`): Complete 11-tab visual and operational configuration engine.

---

## 🎨 How the Theme System Works

The theme system allows non-technical administrators to change brand colors, typography, border radii, shadows, and assets without touching code or redeploying the app.

### The Propagation Pipeline

```
┌─────────────────────────────────────────────────────────────┐
│ 1. ADMIN DASHBOARD                                          │
│ Admin adjusts color pickers or fonts in /admin/settings     │
└──────────────────────────────┬──────────────────────────────┘
                               │ Saves via useUpdateStoreSetting()
                               ▼
┌─────────────────────────────────────────────────────────────┐
│ 2. SUPABASE DATABASE                                        │
│ Updates JSON in store_settings (key = 'theme_config')       │
└──────────────────────────────┬──────────────────────────────┘
                               │ React Query cache invalidation (< 2s)
                               ▼
┌─────────────────────────────────────────────────────────────┐
│ 3. THEME PROVIDER (src/providers/ThemeProvider.tsx)         │
│ Fetches theme_config & typography_config                    │
│ Loops through values and updates document.documentElement:  │
│ root.style.setProperty('--color-primary', '#00b67a')        │
└──────────────────────────────┬──────────────────────────────┘
                               │ Injected onto :root
                               ▼
┌─────────────────────────────────────────────────────────────┐
│ 4. TAILWIND CSS v4 DESIGN TOKENS (src/index.css)            │
│ @theme directive binds CSS custom properties:               │
│ --color-primary: var(--color-primary, #00b67a);             │
└──────────────────────────────┬──────────────────────────────┘
                               │ Used throughout storefront
                               ▼
┌─────────────────────────────────────────────────────────────┐
│ 5. STOREFRONT COMPONENTS                                    │
│ className="bg-primary text-text-primary rounded-button"     │
│ Instantly reflect updated styles!                           │
└─────────────────────────────────────────────────────────────┘
```

### Dynamic Google Fonts & Favicon Injection

- **Dynamic Font Loading**: When an admin selects a font family in the admin panel, `ThemeProvider` generates the Google Fonts CSS2 URL and injects/updates `<link id="dynamic-google-fonts">` in the document `<head>`.
- **Dynamic Favicon Injection**: When an admin uploads a new `.ico` or `.svg` favicon, `ThemeProvider` detects the change in `brand_assets.favicon` and dynamically rewires the `<link rel="icon">` tags at runtime.

For complete deep-dive documentation, see [docs/THEME_CUSTOMIZATION.md](file:///docs/THEME_CUSTOMIZATION.md).

---

## ⚙️ How to Add New Configurable Settings

Adding a new configurable setting takes five simple steps:

### Step 1: Update TypeScript Types
In [`src/types/storeSettings.ts`](file:///src/types/storeSettings.ts), add your setting interface and register it in `StoreSettingsKey` and `StoreSettingsMap`:

```typescript
// Define your configuration interface
export interface LoyaltyRewardsConfig {
  enabled: boolean;
  points_per_rupee: number;
  minimum_redeem_points: number;
}

// Add key to StoreSettingsKey union
export type StoreSettingsKey =
  | 'store_info'
  // ... existing keys ...
  | 'loyalty_rewards';

// Add entry to StoreSettingsMap
export interface StoreSettingsMap {
  // ... existing mappings ...
  loyalty_rewards: LoyaltyRewardsConfig;
}
```

### Step 2: Provide Sensible Default Values
In [`src/config/defaultStoreSettings.ts`](file:///src/config/defaultStoreSettings.ts):

```typescript
export const DEFAULT_LOYALTY_REWARDS: LoyaltyRewardsConfig = {
  enabled: true,
  points_per_rupee: 1,
  minimum_redeem_points: 100,
};
```

### Step 3: Seed into Supabase
In [`supabase/seed.sql`](file:///supabase/seed.sql) (or a migration file):

```sql
INSERT INTO public.store_settings (key, value)
VALUES (
  'loyalty_rewards',
  '{"enabled": true, "points_per_rupee": 1, "minimum_redeem_points": 100}'::jsonb
)
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;
```

### Step 4: Consume in Storefront Components
In any React component, use the typed hook:

```tsx
import { useStoreSettings } from "@/hooks/useStoreSettings";
import type { LoyaltyRewardsConfig } from "@/types/storeSettings";

export function RewardsBanner() {
  const { data: rewards, isLoading } = useStoreSettings<LoyaltyRewardsConfig>("loyalty_rewards");

  if (!rewards?.enabled) return null;

  return <div>Earn {rewards.points_per_rupee} points for every ₹1 spent!</div>;
}
```

### Step 5: Add an Editing Tab in the Admin Dashboard
Create a component in `src/pages/admin/settings/` and use `useUpdateStoreSetting`:

```tsx
import { useUpdateStoreSetting } from "@/hooks/useAdminSettings";

export function LoyaltyTab() {
  const { data: config } = useStoreSettings<LoyaltyRewardsConfig>("loyalty_rewards");
  const updateMutation = useUpdateStoreSetting("loyalty_rewards");

  const handleSave = (newConfig: LoyaltyRewardsConfig) => {
    updateMutation.mutate(newConfig);
  };
  // render form controls...
}
```

---

## 📁 Project Structure

```
├── docs/                       # Technical & operational documentation
│   ├── ADMIN_GUIDE.md          # Comprehensive Admin Settings Guide
│   └── THEME_CUSTOMIZATION.md  # CSS Variable & Theme Token Architecture
├── public/                     # Static assets, icons, and favicons
├── scripts/
│   └── seed-supabase.js        # Catalog seeder (products, categories, reviews)
├── src/
│   ├── assets/                 # Local images and fallback media
│   ├── components/             # Reusable UI component modules
│   │   ├── admin/              # Admin dashboard widgets & visual page editor
│   │   ├── cart/               # Slide-over cart, free shipping progress
│   │   ├── checkout/           # Checkout steps, address & payment forms
│   │   ├── common/             # Buttons, badges, modals, script injector
│   │   ├── home/               # Hero, trust badges, spotlight, reels, FAQs
│   │   ├── layout/             # Header, footer, announcement bar, mobile drawer
│   │   └── product/            # Gallery, reviews, sticky add-to-cart, variants
│   ├── config/                 # Default settings, query keys, constants
│   ├── context/                # AuthContext, CartContext
│   ├── guards/                 # ProtectedRoute, AdminProtectedRoute
│   ├── hooks/                  # Custom hooks (useStoreSettings, useLabel, etc.)
│   ├── lib/                    # Supabase client, utilities (cn, formatters)
│   ├── pages/                  # Route views
│   │   ├── account/            # Customer account dashboards & orders
│   │   ├── admin/              # Admin views & settings subtabs
│   │   ├── auth/               # Sign in, signup, password resets
│   │   └── storefront/         # Storefront landing, catalog, cart, checkout
│   ├── providers/              # ThemeProvider, IntegrationProvider
│   ├── types/                  # Database schemas, store settings types
│   ├── App.tsx                 # Root application wrapper
│   ├── index.css               # Tailwind CSS v4 @theme design tokens
│   ├── main.tsx                # App entry point & React Query setup
│   └── router.tsx              # React Router v7 routes definition
├── supabase/
│   ├── functions/              # Edge Functions (create-payment-session, handle-payment-webhook, etc.)
│   ├── migrations/             # SQL schema migrations
│   └── seed.sql                # Master seed for settings, RLS, and CMS pages
├── .env.example                # Environment variables template
├── package.json                # Project dependencies and scripts
├── prd.md                      # Product Requirements Document
├── tsconfig.json               # TypeScript configuration
└── vite.config.ts              # Vite bundler configuration
```

---

## 📜 Available Scripts

| Script | Command | Description |
| :--- | :--- | :--- |
| **Development** | `npm run dev` | Starts local Vite dev server with Hot Module Replacement (HMR) |
| **Build** | `npm run build` | Validates TypeScript types and builds optimized production bundle to `/dist` |
| **Type Check** | `npm run typecheck` | Runs standalone TypeScript validation (`tsc --noEmit`) |
| **Preview** | `npm run preview` | Runs local web server to test production build from `/dist` |
| **Catalog Seeder** | `npm run seed` | Seeds Supabase database with sample products, categories, reviews |

---

## 🔍 Pre-Rendering & SPA SEO Configuration

Because **NETRAVA InkFold** is built as a Single Page Application (SPA), search engine crawlers (Googlebot, Bingbot) and social media crawlers (WhatsApp, Facebook, Twitter Cards) benefit from pre-rendered static HTML snapshots for immediate indexing and rich link previews.

### Option A: Cloudflare Workers Pre-Rendering (Recommended)

When routing through Cloudflare DNS / Cloudflare Pages, deploy a lightweight Cloudflare Worker at the edge to detect search crawler User-Agents and return rendered snapshots from Prerender.io or Rendertron:

```javascript
// cloudflare-worker.js
const BOT_USER_AGENTS = [
  'googlebot', 'bingbot', 'yandex', 'duckduckbot', 'baiduspider',
  'twitterbot', 'facebookexternalhit', 'rogerbot', 'linkedinbot',
  'whatsapp', 'discordbot', 'telegrambot', 'pinterestbot'
];

export default {
  async fetch(request, env) {
    const userAgent = (request.headers.get('User-Agent') || '').toLowerCase();
    const isBot = BOT_USER_AGENTS.some(bot => userAgent.includes(bot));
    const url = new URL(request.url);

    // Skip static assets (.js, .css, .png, etc.)
    const isStaticAsset = /\.(js|css|xml|less|png|jpg|jpeg|gif|pdf|ico|svg|woff2)$/i.test(url.pathname);

    if (isBot && !isStaticAsset) {
      const prerenderUrl = `https://service.prerender.io/${request.url}`;
      return fetch(new Request(prerenderUrl, {
        headers: {
          'X-Prerender-Token': env.PRERENDER_TOKEN,
          'User-Agent': request.headers.get('User-Agent') || ''
        }
      }));
    }

    return fetch(request);
  }
};
```

---

## 🚀 Deployment

### Vercel / Netlify / Cloudflare Pages

1. Push your repository to GitHub / GitLab.
2. Link the repository to your hosting provider.
3. Configure build settings:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Install Command:** `npm install`
4. Set required Environment Variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_APP_URL`
5. Deploy and verify `/admin` and storefront routes.

---

## 📚 Documentation Index

- [GST & Records PRD Specification](file:///GST-PRD.md) — Normative tax rules, Rule 46 document structure, live register specifications, and automated filing architecture.
- [PRD Specification & Implementation Notes](file:///prd.md)
- [Admin Settings Guide](file:///docs/ADMIN_GUIDE.md) — Comprehensive guide to every admin settings tab, logo uploads, SEO engine, integrations, and CMS.
- [Theme Customization Architecture](file:///docs/THEME_CUSTOMIZATION.md) — In-depth guide to CSS variables, theme token propagation, and typography configuration.
