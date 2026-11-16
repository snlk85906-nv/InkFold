# Cervical Pro — Theme Customization & Design System Architecture

This guide explains the internal architecture of the **Cervical Pro** theme system. It details how CSS custom properties, Tailwind CSS v4 `@theme` directives, Supabase storage, and React context synchronize to enable **zero-deployment, real-time storefront theming**.

---

## 📑 Table of Contents

1. [Architectural Overview](#1-architectural-overview)
2. [How the CSS Variable System Works](#2-how-the-css-variable-system-works)
   - [Tailwind CSS v4 `@theme` Directives](#tailwind-css-v4-theme-directives)
   - [CSS Custom Properties on `:root`](#css-custom-properties-on-root)
   - [Fallback Resilience Hierarchy](#fallback-resilience-hierarchy)
3. [The Color Propagation Pipeline](#3-the-color-propagation-pipeline)
   - [End-to-End Data Flow Diagram](#end-to-end-data-flow-diagram)
   - [Step-by-Step Lifecycle](#step-by-step-lifecycle)
4. [Typography System Architecture](#4-typography-system-architecture)
   - [Font Family Roles](#font-family-roles)
   - [Dynamic Google Fonts Loader](#dynamic-google-fonts-loader)
   - [Font Sizing & Weight Scale](#font-sizing--weight-scale)
5. [How to Add New Theme Tokens](#5-how-to-add-new-theme-tokens)
   - [Adding a New Color Token](#adding-a-new-color-token)
   - [Adding a New Border Radius Token](#adding-a-new-border-radius-token)
   - [Adding a New Shadow Token](#adding-a-new-shadow-token)
6. [Best Practices for Component Authors](#6-best-practices-for-component-authors)

---

## 1. Architectural Overview

Traditional e-commerce platforms hardcode brand colors into static CSS bundles or configure them in build-time configuration files (e.g., `tailwind.config.js`). Changing a primary brand color from Emerald green (`#00b67a`) to Royal Blue (`#2563eb`) would require a developer to edit code, commit to Git, run a build pipeline, and redeploy the application.

**Cervical Pro implements a dynamic token injection architecture:**

```
┌────────────────────────┐      ┌────────────────────────┐
│  Admin Settings UI     │      │   Supabase PostgreSQL  │
│  (/admin/settings)     ├─────►│   (store_settings)     │
└────────────────────────┘      └───────────┬────────────┘
                                            │
                                            ▼
┌────────────────────────┐      ┌────────────────────────┐
│  Storefront Components ◄──────┤  ThemeProvider         │
│  (Tailwind v4 classes) │      │  (DOM Style Injection) │
└────────────────────────┘      └────────────────────────┘
```

1. **Admin Edits**: Store administrators adjust color pickers, font selectors, and sliders in `/admin/settings`.
2. **Database Persistence**: Configuration is saved as structured JSON in the Supabase table `store_settings`.
3. **Reactive Injection**: The client-side `ThemeProvider` listens to configuration changes via TanStack React Query and writes values directly to `document.documentElement.style` as CSS custom properties.
4. **Tailwind Binding**: Tailwind CSS v4 `@theme` binds CSS custom properties directly to utility classes like `bg-primary`, `text-heading`, and `rounded-button`.

---

## 2. How the CSS Variable System Works

### Tailwind CSS v4 `@theme` Directives

In `src/index.css`, the `@theme` block defines the system tokens. Rather than hardcoding static hex values, each token references a CSS variable with a fallback default:

```css
/* src/index.css */
@theme {
  /* Typography Tokens */
  --font-sans: var(--font-body, 'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif);
  --font-heading: var(--font-heading, 'Montserrat', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif);
  --font-body: var(--font-body, 'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif);
  --font-mono: var(--font-mono, 'JetBrains Mono', monospace);

  /* Brand Colors with CSS Variable Fallbacks */
  --color-primary: var(--color-primary, #00b67a);
  --color-primary-hover: var(--color-primary-hover, #009a67);
  --color-primary-dark: var(--color-primary-dark, #008a5c);
  --color-primary-light: var(--color-primary-light, #e6f7f0);
  --color-primary-50: var(--color-primary-50, #e6f7f0);
  --color-primary-500: var(--color-primary-500, #00b67a);
  --color-primary-600: var(--color-primary-600, #009a67);

  --color-secondary: var(--color-secondary, #22c55e);
  --color-accent: var(--color-accent, #f59e0b);

  /* Semantic Feedback */
  --color-success: var(--color-success, #22c55e);
  --color-danger: var(--color-danger, #ef4444);
  --color-warning: var(--color-warning, #f59e0b);
  --color-info: var(--color-info, #3b82f6);

  /* Neutral & Text */
  --color-text-primary: var(--color-text-primary, #0f172a);
  --color-text-secondary: var(--color-text-secondary, #64748b);
  --color-text-muted: var(--color-text-muted, #94a3b8);
  --color-text-inverse: var(--color-text-inverse, #ffffff);

  --color-bg-primary: var(--color-bg-primary, #ffffff);
  --color-bg-secondary: var(--color-bg-secondary, #f8fafc);
  --color-bg-dark: var(--color-bg-dark, #020617);

  /* Radii Tokens */
  --radius-sm: var(--radius-sm, 8px);
  --radius-md: var(--radius-md, 12px);
  --radius-lg: var(--radius-lg, 16px);
  --radius-button: var(--radius-button, 12px);
  --radius-card: var(--radius-card, 16px);
  --radius-badge: var(--radius-badge, 9999px);

  /* Shadow Tokens */
  --shadow-sm: var(--shadow-sm, 0 1px 2px rgba(0, 0, 0, 0.05));
  --shadow-card: var(--shadow-card, 0 1px 3px rgba(0, 0, 0, 0.06));
  --shadow-button: var(--shadow-button, 0 4px 14px rgba(0, 182, 122, 0.4));
  --shadow-glow: var(--shadow-glow, 0 0 25px rgba(0, 182, 122, 0.25));
}
```

### CSS Custom Properties on `:root`

When the app starts or when a network call succeeds, CSS properties are mounted on the `:root` element (`document.documentElement`).

Because Tailwind CSS v4 resolves tokens using `var(--color-*)`, any dynamic assignment to the root style object:
```javascript
document.documentElement.style.setProperty('--color-primary', '#2563eb');
```
immediately recalculates all Tailwind utility classes (`bg-primary`, `text-primary`, `border-primary`, `ring-primary`) across the entire browser viewport in the next rendering frame (16ms).

### Fallback Resilience Hierarchy

The theme system utilizes a three-tier fallback hierarchy to guarantee the site never renders unstyled:

```
Tier 1: Supabase Database (Admin-Configured Value)
   │ (if null, loading, or network offline)
   ▼
Tier 2: CSS Token Fallback in index.css: var(--color-primary, #00b67a)
   │ (if CSS variable unassigned)
   ▼
Tier 3: Browser Default System Typography & Base Colors
```

---

## 3. The Color Propagation Pipeline

### End-to-End Data Flow Diagram

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Store Admin
    participant Tab as Admin BrandThemeTab
    participant Hook as useUpdateStoreSetting()
    participant DB as Supabase store_settings
    participant Query as TanStack React Query Cache
    participant TP as ThemeProvider
    participant DOM as document.documentElement
    participant UI as Storefront Components

    Admin->>Tab: Selects new primary color (#2563eb)
    Tab->>Tab: Computes WCAG Contrast & 50-900 Scale
    Admin->>Tab: Clicks "Save Changes"
    Tab->>Hook: mutate(themeConfig)
    Hook->>DB: UPDATE store_settings SET value = ... WHERE key = 'theme_config'
    DB-->>Hook: 200 OK
    Hook->>Query: invalidateQueries(['store-settings', 'theme_config'])
    Query->>TP: Delivers updated themeConfig
    TP->>DOM: root.style.setProperty('--color-primary', '#2563eb')
    TP->>DOM: root.style.setProperty('--color-primary-500', '#2563eb')
    DOM->>UI: Recalculates styles for .bg-primary, .text-primary, etc.
    UI-->>Admin: Instantaneous Visual Update across all pages (< 2s)
```

### Step-by-Step Lifecycle

1. **Admin Adjustment (`BrandThemeTab.tsx`)**:
   - The admin selects a color using the native color picker or enters a hex code.
   - The UI evaluates WCAG 2.1 contrast ratios (e.g. `4.8:1` AA Pass on white background).
   - Clicking **Generate Scale** calculates the 50–900 lightness distribution using HSL transformation math.
2. **Persistence (`useUpdateStoreSetting`)**:
   - The mutation updates the `theme_config` JSON document in the `public.store_settings` table.
   - Row Level Security (RLS) ensures only authenticated admins can write to `store_settings`.
3. **Query Invalidation**:
   - On mutation success, the React Query cache key `['store-settings', 'theme_config']` is invalidated.
4. **DOM Injection (`ThemeProvider.tsx`)**:
   - Inside `ThemeProvider`, a `useEffect` hook triggers whenever `themeConfig` changes:
   ```typescript
   useEffect(() => {
     if (!themeConfig) return;
     const root = document.documentElement;
     const { colors, border_radius, shadows } = themeConfig;

     if (colors) {
       Object.entries(colors).forEach(([key, value]) => {
         if (value) {
           root.style.setProperty(`--color-${key.replace(/_/g, "-")}`, value as string);
         }
       });
     }
   }, [themeConfig]);
   ```
5. **Component Repaint**:
   - Every component utilizing a class such as `bg-primary`, `text-primary`, or `border-primary` updates instantaneously.

---

## 4. Typography System Architecture

The typography system allows changing font families, heading scales, weights, and letter spacing across all storefront pages.

### Font Family Roles

| Token | CSS Variable | Intended Application | Default Font |
| :--- | :--- | :--- | :--- |
| `font-heading` | `--font-heading` | H1–H6 Headlines, Hero titles, Product titles, Section headers | `'Montserrat'` |
| `font-body` | `--font-body`, `--font-sans` | Paragraphs, Feature descriptions, Reviews, Specifications, Checkout fields | `'Inter'` |
| `font-accent` | `--font-accent` | Urgency countdown badges, doctor quotes, social proof callouts | `'Inter'` |
| `font-mono` | `--font-mono` | Order tracking numbers, SKUs, coupon discount codes, JSON-LD debug | `'JetBrains Mono'` |

### Dynamic Google Fonts Loader

When an administrator selects a Google Font in the admin dashboard:
1. `buildGoogleFontsUrl()` generates the canonical Google Fonts CSS2 URL including needed weights:
   ```text
   https://fonts.googleapis.com/css2?family=Montserrat:wght@600;700;800&family=Inter:wght@400;500;600;700&display=swap
   ```
2. `ThemeProvider` detects changes to `typographyConfig.google_fonts_import` and injects a stylesheet link into `<head>`:
   ```typescript
   useEffect(() => {
     if (!typographyConfig?.google_fonts_import) return;

     const existingLink = document.getElementById("dynamic-google-fonts");
     if (existingLink) {
       existingLink.remove();
     }

     const link = document.createElement("link");
     link.id = "dynamic-google-fonts";
     link.rel = "stylesheet";
     link.href = typographyConfig.google_fonts_import;
     document.head.appendChild(link);
   }, [typographyConfig?.google_fonts_import]);
   ```
3. Browsers download the requested woff2 font files in parallel, applying font-display: swap to prevent layout shifts.

### Font Sizing & Weight Scale

Typography sizes and weights are exposed as CSS custom properties:

- **Font Sizes:**
  - `--fs-h1`: 48px (Hero Main Title)
  - `--fs-h2`: 36px (Section Headlines)
  - `--fs-h3`: 30px (Subheads & Spotlight Titles)
  - `--fs-h4`: 24px (Feature Card Titles)
  - `--fs-h5`: 20px (Modal Headers & Card Titles)
  - `--fs-h6`: 18px (Small Subtitles)
  - `--fs-body`: 16px (Standard Paragraphs)
  - `--fs-button-md`: 14px (Button CTAs)
  - `--fs-badge`: 11px (Pills & Badges)
  - `--fs-price-large`: 32px (Product Price Tag)
- **Font Weights:**
  - `--fw-heading-primary`: 700 (Bold)
  - `--fw-heading-secondary`: 600 (Semibold)
  - `--fw-body-normal`: 400 (Regular)
  - `--fw-body-bold`: 600 (Semibold)
  - `--fw-button`: 600 (Semibold)

---

## 5. How to Add New Theme Tokens

Follow this guide whenever you need to add a new customizable design token to the platform.

### Adding a New Color Token

Suppose you want to add a configurable **Sale Badge Background Color** (`badge_sale`).

#### 1. Update TypeScript Schema
In [`src/types/storeSettings.ts`](file:///src/types/storeSettings.ts), add `badge_sale` to `ThemeConfig.colors`:

```typescript
export interface ThemeConfig {
  colors: {
    primary: string;
    // ... existing colors ...
    badge_sale?: string; // New token
  };
  // ...
}
```

#### 2. Provide Default Fallback Value
In [`src/config/defaultStoreSettings.ts`](file:///src/config/defaultStoreSettings.ts):

```typescript
export const DEFAULT_THEME_CONFIG: ThemeConfig = {
  colors: {
    // ...
    badge_sale: "#ef4444",
  },
  // ...
};
```

#### 3. Map to Tailwind CSS v4 in `index.css`
In [`src/index.css`](file:///src/index.css), add the token mapping to the `@theme` block:

```css
@theme {
  /* ... existing tokens ... */
  --color-badge-sale: var(--color-badge-sale, #ef4444);
}
```

#### 4. Add Color Picker in Admin Settings
In [`src/pages/admin/settings/BrandThemeTab.tsx`](file:///src/pages/admin/settings/BrandThemeTab.tsx), add a `ColorPickerField`:

```tsx
<ColorPickerField
  label="Sale Badge Color"
  description="Highlight color for product discount badges"
  value={theme.colors.badge_sale || "#ef4444"}
  onChange={(val) =>
    setTheme((prev) => ({
      ...prev,
      colors: { ...prev.colors, badge_sale: val },
    }))
  }
/>
```

#### 5. Use in UI Components
Now you can use the token in any JSX component:

```tsx
<span className="bg-badge-sale text-white text-xs font-bold px-2.5 py-1 rounded-badge">
  50% OFF
</span>
```

---

### Adding a New Border Radius Token

Suppose you want a configurable border radius for modal dialogs:

1. In `src/types/storeSettings.ts`: Add `modal?: string;` to `ThemeConfig.border_radius`.
2. In `src/config/defaultStoreSettings.ts`: Add `modal: "20px"` to `DEFAULT_THEME_CONFIG.border_radius`.
3. In `src/index.css`: Add `--radius-modal: var(--radius-modal, 20px);` inside `@theme`.
4. In `BrandThemeTab.tsx`: Add a text input or slider for modal radius.
5. In your modal component: Apply `className="rounded-modal"`.

---

### Adding a New Shadow Token

Suppose you want a special glowing button shadow:

1. In `src/types/storeSettings.ts`: Add `button_glow?: string;` to `ThemeConfig.shadows`.
2. In `src/index.css`: Add `--shadow-button-glow: var(--shadow-button-glow, 0 0 20px rgba(0, 182, 122, 0.5));` inside `@theme`.
3. In components: Apply `className="shadow-button-glow"`.

---

## 6. Best Practices for Component Authors

When developing new storefront components, adhere to these rules to maintain 100% theme configurability:

### ✅ DO:
- **Use semantic Tailwind color utilities**:
  `bg-primary`, `text-primary`, `bg-bg-secondary`, `text-text-primary`, `border-border-default`.
- **Use semantic radii tokens**:
  `rounded-button`, `rounded-card`, `rounded-badge`, `rounded-input`.
- **Use semantic font utilities**:
  `font-heading` for titles and `font-body` for text.
- **Use semantic shadow utilities**:
  `shadow-card`, `shadow-button`, `shadow-header`.

### ❌ DON'T:
- **Never hardcode raw Tailwind color shades**:
  Avoid `bg-emerald-600` or `text-slate-900`. Doing so bypasses the admin's theme settings!
- **Never write inline style hex colors**:
  Avoid `style={{ backgroundColor: '#00b67a' }}`. Always prefer CSS custom property classes or `var(--color-primary)`.
- **Never hardcode arbitrary border radii**:
  Avoid `rounded-[14px]`. Use `rounded-button` or `rounded-card`.
