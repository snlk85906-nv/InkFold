/**
 * Document Print Engine.
 * Opens an isolated print preview iframe or triggers clean printing without any UI chrome.
 * Configured with exact CSS @page rules for A4 and 4"x6" Thermal shipping rolls.
 */

export interface PrintOptions {
  pageSize?: "A4" | "thermal";
  landscape?: boolean;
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

  const pageRule =
    options.pageSize === "thermal"
      ? `@page { size: 100mm 150mm; margin: 0mm; }`
      : `@page { size: A4 portrait; margin: 6mm; }`;

  doc.open();
  doc.write(`
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>${documentTitle}</title>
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
            body {
              padding: 0 !important;
              margin: 0 !important;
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

  let stylesHtml = "";
  document.querySelectorAll("link[rel='stylesheet'], style").forEach((node) => {
    stylesHtml += node.outerHTML;
  });

  const pageRule =
    options.pageSize === "thermal"
      ? `@page { size: 100mm 150mm; margin: 0mm; }`
      : `@page { size: A4 portrait; margin: 6mm; }`;

  win.document.open();
  win.document.write(`
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <title>${documentTitle}</title>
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
            body {
              padding: 0 !important;
              background: #fff !important;
            }
          }
        </style>
      </head>
      <body>
        <div style="background:#fff; box-shadow:0 10px 25px rgba(0,0,0,0.15); border-radius:4px;">
          ${element.outerHTML}
        </div>
      </body>
    </html>
  `);
  win.document.close();
  win.focus();
}
