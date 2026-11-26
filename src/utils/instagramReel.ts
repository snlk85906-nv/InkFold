export interface InstagramReelMeta {
  shortcode: string;
  thumbnail_url?: string;
  creator_name?: string;
  creator_handle?: string;
  title?: string;
  caption?: string;
  likes_count?: string;
  views_count?: string;
}

const LOGIN_WALL_PATTERNS = [
  /^login\s*[•·-]\s*instagram$/i,
  /^instagram$/i,
  /create an account or log in to instagram/i,
  /welcome back to instagram/i,
];

function isLoginWallText(text?: string): boolean {
  if (!text) return false;
  const trimmed = text.trim();
  return LOGIN_WALL_PATTERNS.some((re) => re.test(trimmed));
}

/**
 * Extracts the Instagram shortcode from `/reel/CODE`, `/reels/CODE`, or `/p/CODE` URLs.
 */
export function extractInstagramShortcode(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  const match = rawUrl.match(
    /(?:https?:\/\/)?(?:www\.)?instagram\.com\/(?:reel|reels|p)\/([A-Za-z0-9_-]+)/i
  );
  return match?.[1] || null;
}

/**
 * Returns the official Instagram iframe embed URL for a reel/post URL, or null.
 */
export function getInstagramEmbedUrl(rawUrl?: string): string | null {
  const shortcode = extractInstagramShortcode(rawUrl);
  if (!shortcode) return null;
  return `https://www.instagram.com/reel/${shortcode}/embed/?autoplay=1`;
}

/**
 * Checks whether a URL points directly to a playable video file.
 */
export function isDirectVideoUrl(rawUrl?: string): boolean {
  if (!rawUrl) return false;
  return /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(rawUrl);
}

function parseInstagramMetadata(
  rawTitle?: string,
  rawAuthor?: string,
  rawDescription?: string
): Omit<InstagramReelMeta, "shortcode" | "thumbnail_url"> {
  const safeTitle = isLoginWallText(rawTitle) ? undefined : rawTitle?.trim();
  const safeDesc = isLoginWallText(rawDescription) ? undefined : rawDescription?.trim();

  let creatorName = rawAuthor?.replace(/^@/, "").trim() || "";
  let creatorHandle = rawAuthor
    ? rawAuthor.startsWith("@")
      ? rawAuthor.trim()
      : `@${rawAuthor.trim()}`
    : "";
  let caption = "";
  let title = "";
  let likesCount = "";
  let viewsCount = "";

  // Parse Instagram OG description format:
  // e.g. `12.4K likes, 85 comments - journalwithaarav on May 1, 2025: "Caption text..."`
  if (safeDesc) {
    const likesMatch = safeDesc.match(/([\d.,]+\s*[KMB]?)\s*likes?/i);
    if (likesMatch?.[1]) likesCount = likesMatch[1].replace(/\s+/g, "");

    const viewsMatch = safeDesc.match(/([\d.,]+\s*[KMB]?)\s*(?:views?|plays?)/i);
    if (viewsMatch?.[1]) viewsCount = viewsMatch[1].replace(/\s+/g, "");

    const igDescMatch = safeDesc.match(
      /-\s*([A-Za-z0-9._]+)\s+on\s+[^:]+:\s*["“]?([\s\S]+?)["”]?$/i
    );
    if (igDescMatch) {
      if (!creatorHandle) creatorHandle = `@${igDescMatch[1].trim()}`;
      if (!creatorName) creatorName = igDescMatch[1].trim();
      caption = igDescMatch[2].trim();
    } else {
      caption = safeDesc;
    }
  }

  // Parse Instagram OG title format:
  // e.g. `Aarav Mehta (@journalwithaarav) on Instagram: "Caption..."`
  if (safeTitle) {
    const onIgMatch = safeTitle.match(/^(.+?)\s+on Instagram:\s*["“]?([\s\S]+?)["”]?$/i);
    if (onIgMatch) {
      const who = onIgMatch[1].trim();
      const extractedCaption = onIgMatch[2].trim();
      const handleInParens = who.match(/^(.+?)\s*\(@([^)]+)\)$/);
      if (handleInParens) {
        creatorName = creatorName || handleInParens[1].trim();
        creatorHandle = creatorHandle || `@${handleInParens[2].trim()}`;
      } else {
        creatorName = creatorName || who;
      }
      if (!caption) caption = extractedCaption;
    } else {
      title = safeTitle.replace(/\s*[•|]\s*Instagram.*$/i, "").trim();
    }
  }

  if (!title && caption) {
    const firstLine = caption.split(/\r?\n/)[0].trim();
    title = firstLine.length > 72 ? `${firstLine.slice(0, 69)}...` : firstLine;
  }

  return {
    creator_name: creatorName || undefined,
    creator_handle: creatorHandle || undefined,
    title: title || undefined,
    caption: caption || undefined,
    likes_count: likesCount || undefined,
    views_count: viewsCount || undefined,
  };
}

async function fetchWithTimeout(url: string, timeoutMs = 5000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fetches public OpenGraph / oEmbed metadata for an official Instagram Reel URL.
 */
export async function fetchInstagramReelMeta(rawUrl: string): Promise<InstagramReelMeta> {
  const shortcode = extractInstagramShortcode(rawUrl);
  if (!shortcode) {
    throw new Error(
      "Please enter a valid Instagram Reel URL (e.g. https://www.instagram.com/reel/...)."
    );
  }

  const canonicalUrl = `https://www.instagram.com/reel/${shortcode}/`;

  // 1. Try Microlink public OpenGraph extractor (5s timeout)
  try {
    const res = await fetchWithTimeout(
      `https://api.microlink.io/?url=${encodeURIComponent(canonicalUrl)}&meta=true`,
      5000
    );
    if (res.ok) {
      const json = await res.json();
      const data = json?.data;
      if (data) {
        const parsed = parseInstagramMetadata(
          data.title,
          data.author,
          data.description
        );
        const thumbnailUrl =
          data.image?.url && !/instagram\.com\/static/i.test(data.image.url)
            ? data.image.url
            : undefined;
        if (
          thumbnailUrl ||
          parsed.caption ||
          parsed.creator_name ||
          parsed.creator_handle ||
          parsed.likes_count
        ) {
          return {
            shortcode,
            thumbnail_url: thumbnailUrl,
            ...parsed,
          };
        }
      }
    }
  } catch {
    // Fall through to secondary extractor
  }

  // 2. Fallback to jsonlink OpenGraph extractor (5s timeout)
  try {
    const res = await fetchWithTimeout(
      `https://jsonlink.io/api/extract?url=${encodeURIComponent(canonicalUrl)}`,
      5000
    );
    if (res.ok) {
      const data = await res.json();
      if (data) {
        const parsed = parseInstagramMetadata(
          data.title,
          undefined,
          data.description
        );
        const thumbnailUrl = Array.isArray(data.images) ? data.images[0] : undefined;
        if (thumbnailUrl || parsed.caption || parsed.creator_handle) {
          return {
            shortcode,
            thumbnail_url: thumbnailUrl,
            ...parsed,
          };
        }
      }
    }
  } catch {
    // Fall through
  }

  throw new Error(
    "Instagram blocked public metadata scraping (login wall). The official Instagram Reel embed will still play on the storefront; please enter the caption, views, and role manually."
  );
}
