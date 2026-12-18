/**
 * GST Register Export Utility (CSV, XLSX, JSON)
 * Reference: GST-PRD.md Section 4 F4 & Section 7
 * Generates WYSIWYG export files matching active visible columns and applied filters.
 */

import * as XLSX from "xlsx";

export interface ExportColumnDef {
  key: string;
  label: string;
  formatter?: (val: any, row: any) => string | number;
}

/**
 * Neutralizes spreadsheet formula injection (CSV/Excel DDE) in string cells.
 */
function sanitizeSpreadsheetCell(value: unknown): string {
  const str = String(value ?? "");
  if (str !== "-" && /^([=+@\t\r]|-(?!\d+(\.\d+)?$))/.test(str)) {
    return `'${str}`;
  }
  return str;
}

/**
 * Triggers a native browser file download.
 */
export function triggerDownload(content: BlobPart, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.setAttribute("download", filename);
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Exports data rows to CSV with UTF-8 BOM for perfect Excel compatibility.
 */
export function exportGstToCsv(
  rows: any[],
  columns: ExportColumnDef[],
  filename: string = `gst_register_${new Date().toISOString().split("T")[0]}.csv`
) {
  if (rows.length === 0 || columns.length === 0) return;

  // Header row
  const headerLine = columns
    .map((col) => `"${(col.label || col.key).replace(/"/g, '""')}"`)
    .join(",");

  // Data rows
  const dataLines = rows.map((row) =>
    columns
      .map((col) => {
        let val = col.formatter ? col.formatter(row[col.key], row) : row[col.key];
        if (val === null || val === undefined) val = "";
        const rawSafe = typeof val === "number" ? String(val) : sanitizeSpreadsheetCell(val);
        const strVal = rawSafe.replace(/"/g, '""');
        return `"${strVal}"`;
      })
      .join(",")
  );

  // Prepend UTF-8 Byte Order Mark (\uFEFF)
  const csvContent = "\uFEFF" + [headerLine, ...dataLines].join("\r\n");
  triggerDownload(csvContent, filename, "text/csv;charset=utf-8;");
}

/**
 * Exports data rows to formatted JSON.
 */
export function exportGstToJson(
  rows: any[],
  columns: ExportColumnDef[],
  filename: string = `gst_register_${new Date().toISOString().split("T")[0]}.json`
) {
  if (rows.length === 0) return;

  const exportedData = rows.map((row) => {
    const obj: Record<string, any> = {};
    columns.forEach((col) => {
      obj[col.label || col.key] = col.formatter
        ? col.formatter(row[col.key], row)
        : row[col.key];
    });
    return obj;
  });

  const jsonContent = JSON.stringify(exportedData, null, 2);
  triggerDownload(jsonContent, filename, "application/json;charset=utf-8;");
}

/**
 * Exports data rows to native Excel format.
 * Generates an Excel-compliant XML spreadsheet that opens natively in Microsoft Excel, Google Sheets, & Numbers.
 */
export function exportGstToXlsx(
  rows: any[],
  columns: ExportColumnDef[],
  filename: string = `gst_register_${new Date().toISOString().split("T")[0]}.xlsx`
) {
  if (rows.length === 0) return;

  // Generate XML-based SpreadsheetML supported by all versions of Excel
  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:html="http://www.w3.org/TR/REC-html40">
 <Styles>
  <Style ss:ID="Default" ss:Name="Normal">
   <Alignment ss:Vertical="Center"/>
   <Borders/>
   <Font ss:FontName="Calibri" ss:Size="11" ss:Color="#000000"/>
  </Style>
  <Style ss:ID="Header">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1"/>
   </Borders>
   <Font ss:FontName="Calibri" ss:Size="11" ss:Color="#FFFFFF" ss:Bold="1"/>
   <Interior ss:Color="#0F766E" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="Currency">
   <NumberFormat ss:Format="₹#,##0.00"/>
  </Style>
  <Style ss:ID="Number">
   <NumberFormat ss:Format="#,##0"/>
  </Style>
  <Style ss:ID="BoldTotal">
   <Font ss:FontName="Calibri" ss:Size="11" ss:Color="#000000" ss:Bold="1"/>
   <NumberFormat ss:Format="₹#,##0.00"/>
   <Interior ss:Color="#F1F5F9" ss:Pattern="Solid"/>
  </Style>
 </Styles>
 <Worksheet ss:Name="GST Register">
  <Table ss:DefaultColumnWidth="120">
`;

  // Header
  xml += '   <Row ss:Height="24">\n';
  columns.forEach((col) => {
    const label = (col.label || col.key).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    xml += `    <Cell ss:StyleID="Header"><Data ss:Type="String">${label}</Data></Cell>\n`;
  });
  xml += "   </Row>\n";

  // Rows
  rows.forEach((row) => {
    xml += '   <Row ss:Height="20">\n';
    columns.forEach((col) => {
      let val = col.formatter ? col.formatter(row[col.key], row) : row[col.key];
      if (val === null || val === undefined) val = "";

      const isNumeric = typeof val === "number" && !isNaN(val);
      const isCur = isNumeric && (col.key.includes("amount") || col.key.includes("value") || col.key.includes("total") || col.key.includes("tax"));

      if (isNumeric) {
        xml += `    <Cell ss:StyleID="${isCur ? "Currency" : "Number"}"><Data ss:Type="Number">${val}</Data></Cell>\n`;
      } else {
        const cleanStr = sanitizeSpreadsheetCell(val)
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;");
        xml += `    <Cell><Data ss:Type="String">${cleanStr}</Data></Cell>\n`;
      }
    });
    xml += "   </Row>\n";
  });

  xml += `  </Table>
 </Worksheet>
</Workbook>`;

  triggerDownload(xml, filename, "application/vnd.ms-excel;charset=utf-8;");
}

export interface MultiSheetDef {
  name: string;
  rows: any[];
  columns: ExportColumnDef[];
}

/**
 * Exports multiple sections into a single XLSX workbook with one sheet per report section.
 * Uses SheetJS to generate genuine binary .xlsx workbooks.
 */
export function exportMultiSheetXlsx(
  sheets: MultiSheetDef[],
  filename: string = `gst_compliance_reports_${new Date().toISOString().split("T")[0]}.xlsx`
) {
  if (!sheets || sheets.length === 0) return;

  const wb = XLSX.utils.book_new();

  sheets.forEach((sheet) => {
    const formattedData = sheet.rows.map((row) => {
      const obj: Record<string, any> = {};
      sheet.columns.forEach((col) => {
        const val = col.formatter ? col.formatter(row[col.key], row) : row[col.key];
        if (val === undefined || val === null) {
          obj[col.label || col.key] = "";
        } else if (typeof val === "number") {
          obj[col.label || col.key] = val;
        } else {
          obj[col.label || col.key] = sanitizeSpreadsheetCell(val);
        }
      });
      return obj;
    });

    const ws = XLSX.utils.json_to_sheet(formattedData.length > 0 ? formattedData : [{}]);
    // Sheet name max length in Excel is 31 characters
    const cleanSheetName = sheet.name.replace(/[\\/?*[\]]/g, "_").slice(0, 31);
    XLSX.utils.book_append_sheet(wb, ws, cleanSheetName);
  });

  XLSX.writeFile(wb, filename);
}
