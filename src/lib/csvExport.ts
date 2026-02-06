import type { TableRow } from "@/types/table";

const CSV_HEADERS = ["ID", "商品名", "销售额", "状态", "备注"];

function escapeCsvField(value: string): string {
  const s = String(value);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/**
 * Builds a CSV string from table rows (UTF-8). Use with BOM for Excel: \uFEFF + csv.
 */
export function buildCsv(rows: TableRow[]): string {
  const headerRow = CSV_HEADERS.join(",");
  const dataRows = rows.map(
    (r) =>
      [
        r.id,
        escapeCsvField(r.productName),
        escapeCsvField(r.sales),
        escapeCsvField(r.status),
        escapeCsvField(r.remark),
      ].join(",")
  );
  return [headerRow, ...dataRows].join("\r\n");
}

export function downloadCsv(csvContent: string, filename: string): void {
  const bom = "\uFEFF";
  const blob = new Blob([bom + csvContent], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
