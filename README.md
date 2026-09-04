# Cervical Pro — E-Commerce Platform

A fast, modern e-commerce storefront, product landing page, and management system for **Cervical Pro**, built with React 19, TypeScript, Tailwind CSS v4, Supabase, and Shopify Storefront API.

---

## ✨ Features

- ⚡ **High-Converting Product Experience**: Fast-loading landing pages with optimized hero, product comparison, sticky buy bars, and dynamic variant selector.
- 🗄️ **Supabase Backend**: Fully relational schema with Categories, Products, Variants, Images, Bundles, Profiles, Addresses, Orders, Reviews, Coupons, and Store Settings with Row Level Security (RLS).
- 🛍️ **Hybrid E-Commerce Support**: Direct checkout and hybrid Shopify Storefront API integration.
- 💳 **Multi-Gateway Ready**: Architected for Razorpay, Stripe, and Cashfree payment flows.
- 🛡️ **Admin Dashboard**: Store configuration, product management, orders, review moderation, and third-party integrations (GA4, Pixel, GSC, logistics).
- 📱 **Mobile-First & Responsive**: Crafted with Tailwind CSS v4 for seamless browsing across mobile, tablet, and desktop devices.
- 🔍 **SEO & Social Optimization**: Dynamic OpenGraph tags, JSON-LD structured data, Google Site Verification, and meta tags via `react-helmet-async`.

---

## 🛠️ Tech Stack

- **Frontend:** [React 19](https://react.dev/), [TypeScript 5](https://www.typescriptlang.org/), [Vite 6](https://vitejs.dev/)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/)
- **State & Data Fetching:** [TanStack React Query v5](https://tanstack.com/query/latest), [React Hook Form](https://react-hook-form.com/) + [Zod](https://zod.dev/)
- **Backend & Database:** [Supabase](https://supabase.com/) (PostgreSQL with RLS & Migrations)
- **Icons & UI:** [Lucide React](https://lucide.dev/), [Sonner](https://sonner.emilkowal.ski/)

---

## 🚀 Getting Started

### 1. Prerequisites

- **Node.js**: `v18.0.0` or higher
- **npm**, **pnpm**, or **yarn**
- A **Supabase** project (free tier works great)

### 2. Clone & Install Dependencies

```bash
git clone https://github.com/<your-username>/cervicalpro.git
cd cervicalpro
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Open `.env` and fill in your Supabase credentials and optional service keys:

```env
# Core Backend (Supabase)
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key # (Optional: used for running seed script)

# Application Meta
VITE_APP_NAME="Cervical Pro"
VITE_APP_URL=http://localhost:5173
VITE_APP_ENV=development

# Shopify Storefront API (Optional)
VITE_SHOPIFY_SHOP_DOMAIN=cervicalpro.myshopify.com
VITE_SHOPIFY_STOREFRONT_ACCESS_TOKEN=your-storefront-token
VITE_SHOPIFY_PRODUCT_HANDLE=cervical-traction-pillow

# Contact Information
VITE_CONTACT_EMAIL=support@cervicalpro.com
VITE_CONTACT_PHONE="+91 98765 43210"
VITE_CONTACT_WHATSAPP=919876543210
```

### 4. Database Setup & Migrations

#### Option A: Using Supabase CLI / SQL Editor
Apply SQL migrations located in `supabase/migrations/` sequentially (001 through 018), or apply `supabase/seed.sql`.

#### Option B: Automated Seeder Script
Run the automated seed script to populate categories, products, variants, images, FAQs, reviews, and store settings:

```bash
npm run seed
```

### 5. Start Development Server

```bash
npm run dev
```

The application will be running at [http://localhost:5173](http://localhost:5173).

---

## 📜 Available Scripts

| Script | Description |
| :--- | :--- |
| `npm run dev` | Starts Vite local development server with HMR |
| `npm run build` | Runs TypeScript type check and builds optimized production bundle to `/dist` |
| `npm run typecheck` | Validates TypeScript types across the project (`tsc --noEmit`) |
| `npm run preview` | Locally preview the production build |
| `npm run seed` | Seeds Supabase database with sample products, categories, reviews, and settings |

---

## 📁 Project Structure

```
├── public/                 # Static assets, icons, and favicons
├── scripts/
│   └── seed-supabase.js    # Database seeding utility
├── src/
│   ├── assets/             # Images and local media
│   ├── components/         # Modular React components
│   │   ├── admin/          # Admin dashboard & settings modals
│   │   ├── cart/           # Slideover cart & quantity controls
│   │   ├── checkout/       # Checkout form & payment steps
│   │   ├── common/         # Buttons, badges, modals, fallbacks
│   │   ├── home/           # Landing page sections (hero, features, FAQs)
│   │   ├── layout/         # Header, footer, announcement bars, sticky bar
│   │   └── product/        # Product gallery, reviews, variant selectors
│   ├── config/             # Site configuration, constants, query keys
│   ├── context/            # React contexts (Cart, Auth, Theme)
│   ├── hooks/              # Custom React Query & UI hooks
│   ├── lib/                # Supabase client & utilities
│   ├── pages/              # Routed pages (Home, Product, Cart, Checkout, Admin)
│   ├── services/           # Shopify & backend API clients
│   ├── types/              # TypeScript interfaces & database schemas
│   ├── App.tsx             # Root application component & routes
│   ├── index.css           # Global Tailwind CSS styles
│   └── main.tsx            # Application entry point
├── supabase/
│   ├── migrations/         # 001-018 SQL database migration files
│   └── seed.sql            # Master database seed SQL script
├── .env.example            # Environment variables template
├── .gitattributes          # Line ending and binary handling configuration
├── .gitignore              # Git ignore rules
├── index.html              # HTML template with SEO meta tags
├── package.json            # Project dependencies and scripts
├── tsconfig.json           # TypeScript configuration
└── vite.config.ts          # Vite build and plugin configuration
```

---

## 🚀 Deployment

### Vercel / Netlify / Cloudflare Pages

1. Push your repository to GitHub / GitLab / Bitbucket.
2. Link the repository to your hosting provider.
3. Set build configuration:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Install Command:** `npm install`
4. Add environment variables from `.env.example` into your provider's dashboard settings.
5. Deploy!

---

## 🔍 Pre-Rendering & SPA SEO Configuration

Because **Cervical Pro** is built as a Single Page Application (SPA) with client-side React 19 routing, search engine crawlers (Googlebot, Bingbot) and social media scrapers (WhatsApp, Meta Pixel, Twitter Cards) benefit from pre-rendered static HTML snapshots for immediate indexing and rich link previews.

### Option A: Cloudflare Workers Pre-Rendering (Recommended)

When routing through Cloudflare DNS / Cloudflare Pages, deploy a lightweight Cloudflare Worker at the edge to detect search crawler User-Agents and return rendered snapshots:

```javascript
// cloudflare-worker.js
const BOT_USER_AGENTS = [
  'googlebot',
  'bingbot',
  'yandex',
  'duckduckbot',
  'baiduspider',
  'twitterbot',
  'facebookexternalhit',
  'rogerbot',
  'linkedinbot',
  'embedly',
  'quora link preview',
  'showyoubot',
  'outbrain',
  'pinterest/0.',
  'developers.google.com/+/web/snippet',
  'slackbot',
  'vkshare',
  'w3c_validator',
  'redditbot',
  'applebot',
  'whatsapp',
  'flipboard',
  'tumblr',
  'bitlybot',
  'skypeuripreview',
  'nuzzel',
  'discordbot',
  'qwantify',
  'pinterestbot',
  'bitrix link preview',
  'xing-contenttabreceiver',
  'telegrambot'
];

export default {
  async fetch(request, env) {
    const userAgent = (request.headers.get('User-Agent') || '').toLowerCase();
    const isBot = BOT_USER_AGENTS.some(bot => userAgent.includes(bot));
    const url = new URL(request.url);

    // Ignore static asset extensions (.js, .css, .jpg, .png, etc.)
    const isStaticAsset = /\.(js|css|xml|less|png|jpg|jpeg|gif|pdf|doc|txt|ico|rss|zip|mp3|rar|exe|wmv|doc|avi|ppt|mpg|mpeg|tif|wav|mov|psd|ai|xls|mp4|m4a|swf|dat|dmg|iso|flv|m4v|torrent|woff|woff2|ttf|svg|webmanifest)$/i.test(url.pathname);

    if (isBot && !isStaticAsset) {
      // Proxy to Prerender.io or your self-hosted Rendertron / Puppeteer endpoint
      const prerenderUrl = `https://service.prerender.io/${request.url}`;
      const prerenderReq = new Request(prerenderUrl, {
        headers: {
          'X-Prerender-Token': env.PRERENDER_TOKEN || 'YOUR_PRERENDER_TOKEN',
          'User-Agent': request.headers.get('User-Agent') || ''
        }
      });
      return fetch(prerenderReq);
    }

    // Serve standard SPA bundle to regular human visitors
    return fetch(request);
  }
};
```

### Option B: Prerender.io with Netlify / Vercel

If hosting on **Netlify**, create or append to `public/_redirects`:

```text
# Prerender bot traffic
/*  https://service.prerender.io/:splat  200!  User-Agent:googlebot|bingbot|yandex|duckduckbot|baiduspider|twitterbot|facebookexternalhit|whatsapp|linkedinbot

# Default SPA fallback
/*  /index.html  200
```

### How to Verify SPA Pre-Rendering

Test that bot requests receive static HTML containing `<title>`, `<meta>`, and `<script type="application/ld+json">`:

```bash
curl -A "Googlebot" -I https://cervicalpro.com/products/cervicalpro-traction-device
```

---

## 🔒 Security Best Practices

- Never commit `.env` or files containing live secret keys (`SUPABASE_SERVICE_ROLE_KEY`, private API keys) to version control.
- Ensure Supabase Row Level Security (RLS) is enabled on all tables in production environments.

