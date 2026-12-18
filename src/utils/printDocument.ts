/**
 * Document Print Engine.
 * Opens an isolated print preview iframe or triggers clean printing without any UI chrome.
 * Configured with exact physical CSS @page rules for standard thermal & sheet sizes.
 */

import {
  escapeHtml,
  sanitizePrintTemplateCss,
  sanitizePrintTemplateHtml,
} from "./sanitize";

export type LabelPageSize = "4x6" | "4x4" | "6x4" | "A5" | "A4" | "letter";
export type InvoicePageSize = "A4" | "letter" | "A5" | "4x6" | "80mm";
export type PrintPageSize = LabelPageSize | InvoicePageSize | "thermal";

export interface PageSizeSpec {
  id: Exclude<PrintPageSize, "thermal">;
  label: string;
  dimensionsText: string;
  description: string;
  cssSize: string;
  margin: string;
  isThermal: boolean;
  /** Preview width in CSS (physical units so preview matches print aspect ratio) */
  previewWidth: string;
  /** Optional fixed preview height for thermal/label formats */
  previewHeight?: string;
  defaultZoom: number;
}

export const PRINT_PAGE_SIZES: Record<Exclude<PrintPageSize, "thermal">, PageSizeSpec> = {
  "4x6": {
    id: "4x6",
    label: '4" × 6" Thermal Roll',
    dimensionsText: "101.6 × 152.4 mm",
    description: "Standard courier roll (Zebra, TSC, TVS, Rollo, Shiprocket)",
    cssSize: "4in 6in",
    margin: "0mm",
    isThermal: true,
    previewWidth: "4in",
    previewHeight: "6in",
    defaultZoom: 100,
  },
  "4x4": {
    id: "4x4",
    label: '4" × 4" Square Thermal',
    dimensionsText: "101.6 × 101.6 mm",
    description: "Compact square shipping & warehouse sticker roll",
    cssSize: "4in 4in",
    margin: "0mm",
    isThermal: true,
    previewWidth: "4in",
    previewHeight: "4in",
    defaultZoom: 100,
  },
  "6x4": {
    id: "6x4",
    label: '6" × 4" Landscape Thermal',
    dimensionsText: "152.4 × 101.6 mm",
    description: "Wide-format landscape courier & freight label",
    cssSize: "6in 4in",
    margin: "0mm",
    isThermal: true,
    previewWidth: "6in",
    previewHeight: "4in",
    defaultZoom: 95,
  },
  "80mm": {
    id: "80mm",
    label: '80mm (3.15") Thermal Receipt',
    dimensionsText: "80 × auto mm",
    description: "POS thermal receipt roll (Epson TM-T82, TVS, Star)",
    cssSize: "80mm auto",
    margin: "0mm",
    isThermal: true,
    previewWidth: "80mm",
    defaultZoom: 100,
  },
  A5: {
    id: "A5",
    label: "A5 Half-Sheet",
    dimensionsText: "148 × 210 mm",
    description: "Compact half-A4 sheet for laser/inkjet pouch slips",
    cssSize: "A5 portrait",
    margin: "6mm",
    isThermal: false,
    previewWidth: "148mm",
    defaultZoom: 95,
  },
  A4: {
    id: "A4",
    label: "Standard A4 Sheet",
    dimensionsText: "210 × 297 mm",
    description: "Standard Indian/ISO office laser & inkjet paper",
    cssSize: "A4 portrait",
    margin: "8mm",
    isThermal: false,
    previewWidth: "210mm",
    defaultZoom: 80,
  },
  letter: {
    id: "letter",
    label: "US Letter",
    dimensionsText: '8.5" × 11" (215.9 × 279.4 mm)',
    description: "North American standard office laser & inkjet paper",
    cssSize: "letter portrait",
    margin: "8mm",
    isThermal: false,
    previewWidth: "8.5in",
    defaultZoom: 80,
  },
};

export const LABEL_SIZE_OPTIONS: LabelPageSize[] = ["4x6", "4x4", "6x4", "A5", "A4", "letter"];
export const INVOICE_SIZE_OPTIONS: InvoicePageSize[] = ["A4", "letter", "A5", "4x6", "80mm"];

export interface PrintOptions {
  pageSize?: PrintPageSize;
  landscape?: boolean;
}

function resolvePageRule(pageSize: PrintPageSize = "A4"): string {
  const normalized = pageSize === "thermal" ? "4x6" : pageSize;
  const spec = PRINT_PAGE_SIZES[normalized] || PRINT_PAGE_SIZES.A4;
  return `@page { size: ${spec.cssSize}; margin: ${spec.margin}; }`;
}

export function printHtmlElement(
  elementId: string,
  documentTitle: string = "Document",
  options: PrintOptions = {}
) {
  const element = document.getElementById(elementId);
  if (!element) {
    window.print();
    return;
  }

  // Create an iframe to print strictly the target element
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.title = documentTitle;
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    window.print();
    return;
  }

  // Collect stylesheet links and inline style tags from current document
  let stylesHtml = "";
  document.querySelectorAll("link[rel='stylesheet'], style").forEach((node) => {
    stylesHtml += node.outerHTML;
  });

  const pageRule = resolvePageRule(options.pageSize);

  doc.open();
  doc.write(`
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>${escapeHtml(documentTitle)}</title>
        ${stylesHtml}
        <style>
          ${pageRule}
          html, body {
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            color: #000000 !important;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          * {
            box-sizing: border-box;
          }
          @media print {
            html, body {
              width: 100%;
              height: auto;
              padding: 0 !important;
              margin: 0 !important;
            }
            .print-sheet-wrapper {
              box-shadow: none !important;
              border-radius: 0 !important;
              background: #fff !important;
            }
            .no-print {
              display: none !important;
            }
          }
        </style>
      </head>
      <body>
        ${element.outerHTML}
      </body>
    </html>
  `);
  doc.close();

  iframe.contentWindow?.focus();
  setTimeout(() => {
    iframe.contentWindow?.print();
    // Remove iframe after print dialog is closed
    setTimeout(() => {
      document.body.removeChild(iframe);
    }, 1500);
  }, 400);
}

/**
 * Opens document in a dedicated standalone browser window.
 */
export function openStandalonePrintWindow(
  elementId: string,
  documentTitle: string = "Print Document",
  options: PrintOptions = {}
) {
  const element = document.getElementById(elementId);
  if (!element) return;

  const win = window.open("", "_blank", "width=850,height=950,menubar=0,toolbar=0,status=0");
  if (!win) return;
  win.opener = null;

  let stylesHtml = "";
  document.querySelectorAll("link[rel='stylesheet'], style").forEach((node) => {
    stylesHtml += node.outerHTML;
  });

  const pageRule = resolvePageRule(options.pageSize);

  win.document.open();
  win.document.write(`
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <title>${escapeHtml(documentTitle)}</title>
        ${stylesHtml}
        <style>
          ${pageRule}
          body {
            margin: 0;
            padding: 20px;
            background: #f1f5f9;
            display: flex;
            justify-content: center;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          }
          @media print {
            html, body {
              padding: 0 !important;
              margin: 0 !important;
              background: #fff !important;
            }
            .standalone-print-frame {
              box-shadow: none !important;
              border-radius: 0 !important;
              background: #fff !important;
            }
          }
        </style>
      </head>
      <body>
        <div class="standalone-print-frame" style="background:#fff; box-shadow:0 10px 25px rgba(0,0,0,0.15); border-radius:4px;">
          ${element.outerHTML}
        </div>
      </body>
    </html>
  `);
  win.document.close();
  win.focus();
}

/**
 * Builds an isolated HTML document string for custom uploaded HTML/CSS templates.
 */
export function buildCustomTemplateDocument(
  renderedHtml: string,
  customCss: string,
  documentTitle: string = "Document",
  options: PrintOptions = {},
  standalonePreview: boolean = false
): string {
  const pageRule = resolvePageRule(options.pageSize);
  const safeTitle = escapeHtml(documentTitle);
  const safeHtml = sanitizePrintTemplateHtml(renderedHtml);
  const safeCss = sanitizePrintTemplateCss(customCss);

  const bodyWrapper = standalonePreview
    ? `<div class="standalone-print-frame" style="background:#fff; box-shadow:0 10px 25px rgba(0,0,0,0.15); border-radius:4px;">${safeHtml}</div>`
    : safeHtml;

  const baseBodyCss = standalonePreview
    ? `body { margin: 0; padding: 20px; background: #f1f5f9; display: flex; justify-content: center; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }`
    : `html, body { margin: 0 !important; padding: 0 !important; background: #ffffff !important; color: #000000 !important; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }`;

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${safeTitle}</title>
    <style>
      ${pageRule}
      * { box-sizing: border-box; }
      ${baseBodyCss}
      @media print {
        html, body {
          width: 100%;
          height: auto;
          padding: 0 !important;
          margin: 0 !important;
          background: #ffffff !important;
        }
        .standalone-print-frame {
          box-shadow: none !important;
          border-radius: 0 !important;
          background: #ffffff !important;
        }
        .no-print { display: none !important; }
      }
      ${safeCss}
    </style>
  </head>
  <body>
    ${bodyWrapper}
  </body>
</html>`;
}

/**
 * Prints a custom HTML/CSS template inside an isolated iframe without inheriting app Tailwind styles.
 */
export function printCustomHtmlDocument(
  renderedHtml: string,
  customCss: string,
  documentTitle: string = "Document",
  options: PrintOptions = {}
) {
  const iframe = document.createElement("iframe");
  iframe.setAttribute("sandbox", "allow-same-origin allow-modals");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.title = documentTitle;
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(
    buildCustomTemplateDocument(renderedHtml, customCss, documentTitle, options, false)
  );
  doc.close();

  iframe.contentWindow?.focus();
  setTimeout(() => {
    iframe.contentWindow?.print();
    setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 1500);
  }, 350);
}

/**
 * Opens a custom HTML/CSS template in a standalone browser window.
 */
export function openCustomStandalonePrintWindow(
  renderedHtml: string,
  customCss: string,
  documentTitle: string = "Print Document",
  options: PrintOptions = {}
) {
  const win = window.open("", "_blank", "width=850,height=950,menubar=0,toolbar=0,status=0");
  if (!win) return;
  win.opener = null;

  win.document.open();
  win.document.write(
    buildCustomTemplateDocument(renderedHtml, customCss, documentTitle, options, true)
  );
  win.document.close();
  win.focus();
}
