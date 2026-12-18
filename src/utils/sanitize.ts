/**
 * Production-grade HTML Sanitizer Utility for Safe Rich Text & CMS Rendering.
 * PRD Section 7 & OWASP A03:2021 Mitigation.
 * Uses browser DOMParser to strip executable scripts, event handlers, and dangerous URL protocols.
 */

const ALLOWED_TAGS = new Set([
  "a",
  "abbr",
  "article",
  "b",
  "blockquote",
  "br",
  "caption",
  "code",
  "dd",
  "del",
  "details",
  "div",
  "dl",
  "dt",
  "em",
  "figcaption",
  "figure",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "hr",
  "i",
  "img",
  "ins",
  "kbd",
  "li",
  "main",
  "mark",
  "ol",
  "p",
  "pre",
  "q",
  "s",
  "section",
  "small",
  "span",
  "strong",
  "sub",
  "summary",
  "sup",
  "table",
  "tbody",
  "td",
  "tfoot",
  "th",
  "thead",
  "tr",
  "u",
  "ul",
]);

const ALLOWED_ATTRS = new Set([
  "alt",
  "class",
  "colspan",
  "dir",
  "height",
  "href",
  "lang",
  "rel",
  "rowspan",
  "src",
  "target",
  "title",
  "width",
]);

const DANGEROUS_PROTOCOLS = /^(javascript|vbscript|data):/i;

export function escapeHtml(str?: string | null): string {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Sanitizes arbitrary HTML string before injecting via dangerouslySetInnerHTML.
 * Removes all script tags, iframe, object, on* event handlers, and dangerous schemes.
 */
export function sanitizeHtml(dirtyHtml?: string | null): string {
  if (!dirtyHtml || typeof dirtyHtml !== "string") return "";
  if (typeof window === "undefined" || !window.DOMParser) return escapeHtml(dirtyHtml);

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(dirtyHtml, "text/html");

    function cleanNode(node: Node) {
      const children = Array.from(node.childNodes);
      for (const child of children) {
        if (child.nodeType === Node.ELEMENT_NODE) {
          const el = child as HTMLElement;
          const tagName = el.tagName.toLowerCase();

          // If tag not allowed, remove element entirely
          if (!ALLOWED_TAGS.has(tagName)) {
            el.remove();
            continue;
          }

          // Clean attributes
          const attrNames = el.getAttributeNames();
          for (const attr of attrNames) {
            const lowerAttr = attr.toLowerCase();
            const attrVal = el.getAttribute(attr) || "";

            // 1. Remove all on* event handlers (e.g. onclick, onerror, onload)
            if (lowerAttr.startsWith("on")) {
              el.removeAttribute(attr);
              continue;
            }

            // 2. Remove non-allowed attributes
            if (!ALLOWED_ATTRS.has(lowerAttr)) {
              el.removeAttribute(attr);
              continue;
            }

            // 3. Remove dangerous protocols in links and images
            if (
              (lowerAttr === "href" || lowerAttr === "src") &&
              DANGEROUS_PROTOCOLS.test(attrVal.trim())
            ) {
              el.removeAttribute(attr);
              continue;
            }

            // 4. Force secure rel on external links
            if (lowerAttr === "href" && attrVal.startsWith("http")) {
              el.setAttribute("rel", "noopener noreferrer");
            }
          }

          cleanNode(el);
        } else if (child.nodeType === Node.COMMENT_NODE) {
          child.remove();
        }
      }
    }

    cleanNode(doc.body);
    return doc.body.innerHTML;
  } catch (err) {
    console.warn("[sanitizeHtml] Parsing fallback:", err);
    return "";
  }
}

const PRINT_ALLOWED_TAGS = new Set([
  ...ALLOWED_TAGS,
  "header",
  "footer",
  "aside",
  "nav",
  "colgroup",
  "col",
  "svg",
  "g",
  "rect",
  "path",
  "line",
  "circle",
  "polygon",
  "polyline",
  "text",
  "tspan",
]);

const PRINT_ALLOWED_ATTRS = new Set([
  ...ALLOWED_ATTRS,
  "xmlns",
  "viewbox",
  "preserveaspectratio",
  "x",
  "y",
  "x1",
  "y1",
  "x2",
  "y2",
  "rx",
  "ry",
  "cx",
  "cy",
  "r",
  "d",
  "points",
  "fill",
  "stroke",
  "stroke-width",
  "text-anchor",
  "font-size",
  "font-family",
  "font-weight",
  "letter-spacing",
  "transform",
  "align",
  "valign",
  "cellpadding",
  "cellspacing",
  "border",
]);

const PRINT_DANGEROUS_PROTOCOLS = /^(javascript|vbscript):/i;

/**
 * Sanitizes custom print template HTML while preserving SVG barcodes and safe data:image/* logos.
 */
export function sanitizePrintTemplateHtml(dirtyHtml?: string | null): string {
  if (!dirtyHtml || typeof dirtyHtml !== "string") return "";
  if (typeof window === "undefined" || !window.DOMParser) return dirtyHtml;

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(dirtyHtml, "text/html");

    function cleanNode(node: Node) {
      const children = Array.from(node.childNodes);
      for (const child of children) {
        if (child.nodeType === Node.ELEMENT_NODE) {
          const el = child as HTMLElement;
          const tagName = el.tagName.toLowerCase();

          if (!PRINT_ALLOWED_TAGS.has(tagName)) {
            el.remove();
            continue;
          }

          const attrNames = el.getAttributeNames();
          for (const attr of attrNames) {
            const lowerAttr = attr.toLowerCase();
            const attrVal = el.getAttribute(attr) || "";

            if (lowerAttr.startsWith("on")) {
              el.removeAttribute(attr);
              continue;
            }

            if (!PRINT_ALLOWED_ATTRS.has(lowerAttr)) {
              el.removeAttribute(attr);
              continue;
            }

            if (
              (lowerAttr === "href" || lowerAttr === "src") &&
              PRINT_DANGEROUS_PROTOCOLS.test(attrVal.trim())
            ) {
              el.removeAttribute(attr);
              continue;
            }

            if (
              lowerAttr === "src" &&
              attrVal.trim().toLowerCase().startsWith("data:") &&
              !/^data:image\/(png|jpeg|jpg|gif|webp);/i.test(attrVal.trim())
            ) {
              el.removeAttribute(attr);
              continue;
            }
          }

          cleanNode(el);
        } else if (child.nodeType === Node.COMMENT_NODE) {
          child.remove();
        }
      }
    }

    cleanNode(doc.body);
    return doc.body.innerHTML;
  } catch (err) {
    console.warn("[sanitizePrintTemplateHtml] Parsing fallback:", err);
    return "";
  }
}

/**
 * Sanitizes custom CSS for print templates by stripping script/style breakout vectors.
 */
export function sanitizePrintTemplateCss(dirtyCss?: string | null): string {
  if (!dirtyCss || typeof dirtyCss !== "string") return "";
  let cleaned = dirtyCss;
  let prev = "";
  while (cleaned !== prev) {
    prev = cleaned;
    cleaned = cleaned
      .replace(/<\/style[^>]*>/gi, "")
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
      .replace(/@import\b[^;\n]*;?/gi, "")
      .replace(/url\s*\([^)]*\)/gi, "")
      .replace(/expression\s*\([^)]*\)/gi, "")
      .replace(/javascript\s*:/gi, "")
      .replace(/vbscript\s*:/gi, "")
      .replace(/behavior\s*:[^;\n]*;?/gi, "");
  }
  return cleaned;
}
