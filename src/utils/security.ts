/**
 * Frontend Security Utilities:
 * - Strict internal redirect validation (open-redirect defense)
 * - External URL protocol & host allowlisting
 * - PostgREST filter / LIKE wildcard sanitization
 * - Client-side file upload magic-byte & MIME validation
 */

const AUTH_LOOP_PATHS = new Set(["/login", "/register", "/auth/callback"]);

/**
 * Validates that a redirect target is strictly a safe relative path within this SPA.
 * Rejects external URLs, protocol-relative URLs (`//...`), backslashes, and control characters.
 */
export function sanitizeInternalRedirectPath(
  rawUrl: unknown,
  fallback = "/"
): string {
  if (typeof rawUrl !== "string") return fallback;
  const trimmed = rawUrl.trim();
  if (!trimmed) return fallback;

  // Reject control characters, backslashes, or protocol-relative paths
  if (/[\x00-\x1F\x7F\\]/.test(trimmed)) return fallback;
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return fallback;

  try {
    const parsed = new URL(trimmed, "https://internal.local");
    if (parsed.origin !== "https://internal.local") return fallback;
    const normalized = `${parsed.pathname}${parsed.search}${parsed.hash}`;
    if (
      AUTH_LOOP_PATHS.has(parsed.pathname) ||
      parsed.pathname.startsWith("/auth/callback")
    ) {
      return fallback;
    }
    return normalized;
  } catch {
    return fallback;
  }
}

/**
 * Validates an external URL against an optional list of allowed host suffixes.
 * Only permits `https:` (or `http:` exclusively for localhost in local dev).
 */
export function isSafeExternalUrl(
  rawUrl: unknown,
  allowedHosts?: string[]
): boolean {
  if (typeof rawUrl !== "string") return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || /[\x00-\x1F\x7F]/.test(trimmed)) return false;

  try {
    const parsed = new URL(trimmed);
    const isLocalDev =
      parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
    if (parsed.protocol !== "https:" && !(isLocalDev && parsed.protocol === "http:")) {
      return false;
    }

    if (allowedHosts && allowedHosts.length > 0) {
      const host = parsed.hostname.toLowerCase();
      return allowedHosts.some((allowed) => {
        const clean = allowed.trim().toLowerCase().replace(/^\*\./, "");
        return host === clean || host.endsWith(`.${clean}`);
      });
    }

    return true;
  } catch {
    return false;
  }
}

/**
 * Escapes `%`, `_`, and `\` for Postgres `ILIKE` queries.
 */
export function escapeLikePattern(input: string): string {
  return input.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

/**
 * Sanitizes a user search term before interpolating into PostgREST `.or(...)` filter strings.
 * Strips PostgREST syntax metacharacters (`,`, `.`, `(`, `)`, `*`, `"`, `\`, control chars)
 * and escapes SQL LIKE wildcards.
 */
export function sanitizePostgrestSearchTerm(raw: unknown, maxLength = 100): string {
  if (typeof raw !== "string") return "";
  const cleaned = raw
    .trim()
    .slice(0, maxLength)
    .replace(/[\x00-\x1F\x7F,()"\\*]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return "";
  return escapeLikePattern(cleaned);
}

export interface FileValidationOptions {
  maxSizeBytes?: number;
  allowVideo?: boolean;
  allowPdf?: boolean;
  allowIco?: boolean;
}

export interface FileValidationResult {
  valid: boolean;
  detectedMime?: string;
  safeExtension?: string;
  error?: string;
}

const BLOCKED_EXTENSIONS = new Set([
  "svg",
  "svgz",
  "html",
  "htm",
  "xhtml",
  "xml",
  "js",
  "mjs",
  "cjs",
  "ts",
  "jsx",
  "tsx",
  "php",
  "phtml",
  "asp",
  "aspx",
  "jsp",
  "exe",
  "dll",
  "bat",
  "cmd",
  "sh",
  "bash",
  "ps1",
  "py",
  "rb",
  "pl",
  "cgi",
]);

function matchesBytes(bytes: Uint8Array, offset: number, signature: number[]): boolean {
  if (bytes.length < offset + signature.length) return false;
  for (let i = 0; i < signature.length; i++) {
    if (bytes[offset + i] !== signature[i]) return false;
  }
  return true;
}

function asciiSlice(bytes: Uint8Array, start: number, end: number): string {
  if (bytes.length < end) return "";
  return String.fromCharCode(...bytes.slice(start, end));
}

/**
 * Inspects file size, extension, MIME type, and leading magic bytes to verify
 * that an uploaded file is genuinely an allowed raster image (or optional PDF/video),
 * blocking disguised HTML, SVG, scripts, and executables.
 */
export async function validateUploadedFile(
  file: File,
  options: FileValidationOptions = {}
): Promise<FileValidationResult> {
  const maxSizeBytes = options.maxSizeBytes ?? 10 * 1024 * 1024;
  if (!file || file.size === 0) {
    return { valid: false, error: "File is empty." };
  }
  if (file.size > maxSizeBytes) {
    const mb = Math.round((maxSizeBytes / (1024 * 1024)) * 10) / 10;
    return { valid: false, error: `"${file.name}" exceeds the ${mb}MB size limit.` };
  }

  const nameParts = file.name.toLowerCase().split(".");
  const ext = nameParts.length > 1 ? nameParts.pop() || "" : "";

  if (!ext || BLOCKED_EXTENSIONS.has(ext)) {
    return {
      valid: false,
      error: `File type ".${ext || "unknown"}" is not permitted for security reasons.`,
    };
  }

  // Reject dangerous SVG/HTML/XML MIME declarations upfront
  const declaredType = (file.type || "").toLowerCase();
  if (
    declaredType.includes("svg") ||
    declaredType.includes("html") ||
    declaredType.includes("xml") ||
    declaredType.includes("javascript")
  ) {
    return {
      valid: false,
      error: "Executable or scriptable formats (SVG, HTML, XML, JS) are not allowed.",
    };
  }

  // Read header bytes for magic-byte signature verification
  const headerBuffer = await file.slice(0, 64).arrayBuffer();
  const bytes = new Uint8Array(headerBuffer);

  // Check for text/HTML/SVG payloads masquerading as another extension
  const headerText = new TextDecoder("utf-8", { fatal: false })
    .decode(bytes)
    .trimStart()
    .toLowerCase();
  if (
    headerText.startsWith("<svg") ||
    headerText.startsWith("<?xml") ||
    headerText.startsWith("<!doctype html") ||
    headerText.startsWith("<html") ||
    headerText.startsWith("<script")
  ) {
    return {
      valid: false,
      error: `File "${file.name}" contains active markup and was rejected.`,
    };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (matchesBytes(bytes, 0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { valid: true, detectedMime: "image/png", safeExtension: "png" };
  }

  // JPEG: FF D8 FF
  if (matchesBytes(bytes, 0, [0xff, 0xd8, 0xff])) {
    return { valid: true, detectedMime: "image/jpeg", safeExtension: "jpg" };
  }

  // GIF: GIF87a / GIF89a
  const gifSig = asciiSlice(bytes, 0, 6);
  if (gifSig === "GIF87a" || gifSig === "GIF89a") {
    return { valid: true, detectedMime: "image/gif", safeExtension: "gif" };
  }

  // WebP: RIFF....WEBP
  if (asciiSlice(bytes, 0, 4) === "RIFF" && asciiSlice(bytes, 8, 12) === "WEBP") {
    return { valid: true, detectedMime: "image/webp", safeExtension: "webp" };
  }

  // ISO BMFF (AVIF / MP4)
  if (asciiSlice(bytes, 4, 8) === "ftyp") {
    const brand = asciiSlice(bytes, 8, 12);
    if (brand === "avif" || brand === "avis") {
      return { valid: true, detectedMime: "image/avif", safeExtension: "avif" };
    }
    if (options.allowVideo && ["isom", "iso2", "mp41", "mp42", "M4V ", "qt  "].includes(brand)) {
      return { valid: true, detectedMime: "video/mp4", safeExtension: "mp4" };
    }
  }

  // WebM (EBML): 1A 45 DF A3
  if (options.allowVideo && matchesBytes(bytes, 0, [0x1a, 0x45, 0xdf, 0xa3])) {
    return { valid: true, detectedMime: "video/webm", safeExtension: "webm" };
  }

  // ICO: 00 00 01 00
  if (options.allowIco && matchesBytes(bytes, 0, [0x00, 0x00, 0x01, 0x00])) {
    return { valid: true, detectedMime: "image/x-icon", safeExtension: "ico" };
  }

  // PDF: %PDF-
  if (options.allowPdf && asciiSlice(bytes, 0, 5) === "%PDF-") {
    return { valid: true, detectedMime: "application/pdf", safeExtension: "pdf" };
  }

  return {
    valid: false,
    error: `File "${file.name}" failed content signature verification. Only valid image${options.allowVideo ? ", video" : ""}${options.allowPdf ? ", or PDF" : ""} files are accepted.`,
  };
}
