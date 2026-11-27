/* eslint-disable no-restricted-globals */
/**
 * Inkfold Production Service Worker
 *
 * Caching Architecture:
 * - App Shell (pre-cached): /, /index.html, /offline.html, /manifest.webmanifest, /favicon.svg, /icons/*
 * - Immutable Build Assets (/assets/*): Cache-First
 * - Fonts (Google Fonts): Stale-While-Revalidate
 * - Product & Storefront Images: Stale-While-Revalidate (capped at 120 entries)
 * - Public Catalog API (Supabase GET for products/categories/store_settings/pages/reviews): Network-First with timeout
 * - Navigation (SPA): Network-First -> cached /index.html -> /offline.html
 * - Auth, Admin, Checkout & Private User Data: Network-Only (never cached)
 */

const CACHE_VERSION = "v1";
const SHELL_CACHE = `inkfold-shell-${CACHE_VERSION}`;
const ASSET_CACHE = `inkfold-assets-${CACHE_VERSION}`;
const IMAGE_CACHE = `inkfold-images-${CACHE_VERSION}`;
const API_CACHE = `inkfold-api-${CACHE_VERSION}`;

const ACTIVE_CACHES = new Set([SHELL_CACHE, ASSET_CACHE, IMAGE_CACHE, API_CACHE]);

const MAX_IMAGE_ENTRIES = 120;
const MAX_API_ENTRIES = 60;
const NETWORK_TIMEOUT_MS = 4500;

const PRECACHE_URLS = [
  "/",
  "/index.html",
  "/offline.html",
  "/manifest.webmanifest",
  "/favicon.svg",
  "/icons/icon-192.svg",
  "/icons/icon-512.svg",
  "/icons/icon-maskable.svg",
];

// Public, non-sensitive Supabase REST resources safe for offline catalog browsing
const PUBLIC_API_RESOURCES = [
  "/rest/v1/products",
  "/rest/v1/categories",
  "/rest/v1/store_settings",
  "/rest/v1/pages",
  "/rest/v1/reviews",
  "/rest/v1/banners",
];

const NEVER_CACHE_PATH_PREFIXES = [
  "/admin",
  "/auth/",
  "/functions/v1/",
  "/rest/v1/orders",
  "/rest/v1/order_items",
  "/rest/v1/addresses",
  "/rest/v1/profiles",
  "/rest/v1/customers",
  "/rest/v1/cart_items",
  "/rest/v1/coupons",
  "/rest/v1/rto_",
  "/rest/v1/gst_",
];

// ─── Install ─────────────────────────────────────────────────────────────────

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(async (cache) => {
      await Promise.allSettled(
        PRECACHE_URLS.map((url) =>
          cache.add(new Request(url, { cache: "reload" }))
        )
      );
    })
  );
});

// ─── Activate ────────────────────────────────────────────────────────────────

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      // Remove outdated caches from previous versions
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith("inkfold-") && !ACTIVE_CACHES.has(key))
          .map((key) => caches.delete(key))
      );

      if (self.registration.navigationPreload) {
        try {
          await self.registration.navigationPreload.enable();
        } catch {
          // Ignore if navigationPreload is not supported in this context
        }
      }

      await self.clients.claim();
    })()
  );
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

function fetchWithTimeout(request, timeoutMs = NETWORK_TIMEOUT_MS) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("Network timeout"));
    }, timeoutMs);

    fetch(request)
      .then((response) => {
        clearTimeout(timer);
        resolve(response);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

async function trimCache(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= maxEntries) return;

  const excess = keys.length - maxEntries;
  await Promise.all(keys.slice(0, excess).map((req) => cache.delete(req)));
}

function isNeverCachedPath(pathname) {
  return NEVER_CACHE_PATH_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

function isPublicSupabaseGet(url) {
  return (
    url.pathname.startsWith("/rest/v1/") &&
    PUBLIC_API_RESOURCES.some((res) => url.pathname.startsWith(res))
  );
}

function isImageRequest(request, url) {
  if (request.destination === "image") return true;
  return /\.(png|jpe?g|webp|avif|gif|svg|ico)$/i.test(url.pathname);
}

function isFontRequest(request, url) {
  if (request.destination === "font") return true;
  return (
    url.hostname === "fonts.googleapis.com" ||
    url.hostname === "fonts.gstatic.com"
  );
}

// ─── Strategies ──────────────────────────────────────────────────────────────

async function handleNavigation(event) {
  const url = new URL(event.request.url);

  // Admin routes should always require live network; fallback only to offline page
  if (url.pathname.startsWith("/admin")) {
    try {
      const preload = await event.preloadResponse;
      if (preload) return preload;
      return await fetch(event.request);
    } catch {
      const offline = await caches.match("/offline.html");
      return offline || new Response("Offline", { status: 503 });
    }
  }

  try {
    const preload = await event.preloadResponse;
    const response = preload || (await fetchWithTimeout(event.request, 5000));
    if (response && response.ok) {
      const cache = await caches.open(SHELL_CACHE);
      cache.put("/index.html", response.clone()).catch(() => {});
    }
    return response;
  } catch {
    const cachedShell = await caches.match("/index.html");
    if (cachedShell) return cachedShell;

    const offlinePage = await caches.match("/offline.html");
    return (
      offlinePage ||
      new Response("You are currently offline.", {
        status: 503,
        headers: { "Content-Type": "text/plain" },
      })
    );
  }
}

async function cacheFirst(request, cacheName) {
  const cached = await caches.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response && response.ok) {
    const cache = await caches.open(cacheName);
    cache.put(request, response.clone()).catch(() => {});
  }
  return response;
}

async function staleWhileRevalidate(request, cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);

  const networkPromise = fetch(request)
    .then(async (response) => {
      if (response && (response.ok || response.type === "opaque")) {
        await cache.put(request, response.clone());
        if (maxEntries) {
          trimCache(cacheName, maxEntries).catch(() => {});
        }
      }
      return response;
    })
    .catch(() => null);

  if (cached) {
    return cached;
  }

  const networkResponse = await networkPromise;
  if (networkResponse) return networkResponse;

  return new Response("", { status: 504, statusText: "Gateway Timeout" });
}

async function networkFirstApi(request) {
  const cache = await caches.open(API_CACHE);
  try {
    const response = await fetchWithTimeout(request, NETWORK_TIMEOUT_MS);
    if (response && response.ok) {
      await cache.put(request, response.clone());
      trimCache(API_CACHE, MAX_API_ENTRIES).catch(() => {});
    }
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;

    return new Response(
      JSON.stringify({ error: "offline", message: "You are currently offline." }),
      {
        status: 503,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}

// ─── Fetch Listener ──────────────────────────────────────────────────────────

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Only handle GET requests over http/https
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.protocol !== "http:" && url.protocol !== "https:") return;

  // 1. SPA Page Navigations
  if (request.mode === "navigate") {
    event.respondWith(handleNavigation(event));
    return;
  }

  // 2. Skip private/sensitive endpoints
  if (isNeverCachedPath(url.pathname)) {
    return;
  }

  // 3. Immutable hashed Vite build assets
  if (url.origin === self.location.origin && url.pathname.startsWith("/assets/")) {
    event.respondWith(cacheFirst(request, ASSET_CACHE));
    return;
  }

  // 4. Google Fonts & local font files
  if (isFontRequest(request, url)) {
    event.respondWith(staleWhileRevalidate(request, ASSET_CACHE));
    return;
  }

  // 5. Public Supabase catalog GET requests
  if (isPublicSupabaseGet(url)) {
    event.respondWith(networkFirstApi(request));
    return;
  }

  // 6. Product & storefront images
  if (isImageRequest(request, url)) {
    event.respondWith(staleWhileRevalidate(request, IMAGE_CACHE, MAX_IMAGE_ENTRIES));
    return;
  }

  // 7. Same-origin static files (manifest, icons, robots, etc.)
  if (url.origin === self.location.origin) {
    event.respondWith(staleWhileRevalidate(request, SHELL_CACHE));
  }
});

// ─── Message Bridge ──────────────────────────────────────────────────────────

self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || typeof data !== "object") return;

  if (data.type === "SKIP_WAITING") {
    self.skipWaiting();
    return;
  }

  if (data.type === "CLEAR_CACHES") {
    event.waitUntil(
      (async () => {
        const keys = await caches.keys();
        await Promise.all(
          keys
            .filter((key) => key.startsWith("inkfold-"))
            .map((key) => caches.delete(key))
        );
        if (event.ports && event.ports[0]) {
          event.ports[0].postMessage({ cleared: true });
        }
      })()
    );
    return;
  }

  if (data.type === "GET_SW_STATUS") {
    event.waitUntil(
      (async () => {
        const counts = {};
        for (const cacheName of ACTIVE_CACHES) {
          const cache = await caches.open(cacheName);
          const keys = await cache.keys();
          counts[cacheName] = keys.length;
        }
        if (event.ports && event.ports[0]) {
          event.ports[0].postMessage({
            version: CACHE_VERSION,
            caches: counts,
          });
        }
      })()
    );
  }
});
