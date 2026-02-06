import type { TableRow, TableColumn, CellDiff, GhostSuggestion } from "@/types/table";

function isEmpty(val: string | undefined | null): boolean {
  return val === undefined || val === null || String(val).trim() === "";
}

export function getDiffKey(rowIndex: number, column: TableColumn): string {
  return `${rowIndex}-${column}`;
}

// ---------- 原子动作 1：仅填充空值 ----------
const EMPTY_FILL_COLUMNS = ["status", "remark"] as const;
const FILL_VALUE = "待确认";

/**
 * 仅针对空单元格填充，不修改格式（货币、大小写等）。
 * 返回的 diff 全部为 category: 'INFERENCE'。
 */
export function simulateFillEmpty(
  rows: TableRow[]
): { nextRows: TableRow[]; diffs: CellDiff[] } {
  const diffs: CellDiff[] = [];
  const nextRows: TableRow[] = rows.map((row, rowIndex) => {
    const next: TableRow = { ...row };
    EMPTY_FILL_COLUMNS.forEach((col) => {
      const val = row[col];
      if (isEmpty(val)) {
        (next as Record<string, string>)[col] = FILL_VALUE;
        diffs.push({
          column: col,
          rowIndex,
          oldValue: val ?? "",
          newValue: FILL_VALUE,
          kind: "added",
          category: "INFERENCE",
        });
      }
    });
    return next;
  });
  return { nextRows, diffs };
}

// ---------- 原子动作 2：仅格式化 ----------
function toTitleCase(str: string): string {
  if (!str.trim()) return str;
  return str
    .toLowerCase()
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

// ---------- Smart Correction：非空单元格的格式建议（拼写检查式） ----------
export interface FormatSuggestion {
  value: string;
  type: "correction";
}

/**
 * 扫描表格，返回需要格式修正的非空单元格及其建议值。
 * 用于「悬停即改」：波浪下划线 + 悬停显示 Fix 提示 + 点击应用。
 */
export function getCellFormatSuggestions(
  rows: TableRow[]
): Array<{ rowIndex: number; column: TableColumn; currentValue: string; suggestion: FormatSuggestion }> {
  const out: Array<{ rowIndex: number; column: TableColumn; currentValue: string; suggestion: FormatSuggestion }> = [];
  rows.forEach((row, rowIndex) => {
    const salesVal = row.sales.trim();
    if (salesVal && !salesVal.startsWith("¥")) {
      out.push({
        rowIndex,
        column: "sales",
        currentValue: row.sales,
        suggestion: { value: `¥${salesVal}`, type: "correction" },
      });
    }
    const nameVal = row.productName.trim();
    if (nameVal) {
      const newName = toTitleCase(row.productName);
      if (newName !== row.productName) {
        out.push({
          rowIndex,
          column: "productName",
          currentValue: row.productName,
          suggestion: { value: newName, type: "correction" },
        });
      }
    }
  });
  return out;
}

/**
 * 仅针对格式：销售额加 ¥、商品名首字母大写。不填充空值。
 * 返回的 diff 全部为 category: 'FORMAT'。
 */
export function simulateFormatting(
  rows: TableRow[]
): { nextRows: TableRow[]; diffs: CellDiff[] } {
  const diffs: CellDiff[] = [];
  const nextRows: TableRow[] = rows.map((row, rowIndex) => {
    const next: TableRow = { ...row };

    const salesVal = row.sales.trim();
    if (salesVal && !salesVal.startsWith("¥")) {
      const newSales = `¥${salesVal}`;
      next.sales = newSales;
      diffs.push({
        column: "sales",
        rowIndex,
        oldValue: row.sales,
        newValue: newSales,
        kind: "modified",
        category: "FORMAT",
      });
    }

    const nameVal = row.productName.trim();
    if (nameVal) {
      const newName = toTitleCase(row.productName);
      if (newName !== row.productName) {
        next.productName = newName;
        diffs.push({
          column: "productName",
          rowIndex,
          oldValue: row.productName,
          newValue: newName,
          kind: "modified",
          category: "FORMAT",
        });
      }
    }

    return next;
  });
  return { nextRows, diffs };
}

// ---------- 诊断：统计问题数量（供 InsightPanel 展示） ----------
export function diagnoseTable(rows: TableRow[]): {
  missingCount: number;
  formatCount: number;
} {
  let missingCount = 0;
  let formatCount = 0;
  rows.forEach((row) => {
    EMPTY_FILL_COLUMNS.forEach((col) => {
      if (isEmpty(row[col])) missingCount++;
    });
    const salesVal = row.sales.trim();
    if (salesVal && !salesVal.startsWith("¥")) formatCount++;
    const nameVal = row.productName.trim();
    if (nameVal && toTitleCase(row.productName) !== row.productName) formatCount++;
  });
  return { missingCount, formatCount };
}

// ---------- Ghost Fill 建议（多选 / 单选） ----------
/**
 * 状态列：多选（待处理 / 已完成）；备注列：单选。
 */
export function getGhostSuggestion(column: "status" | "remark"): GhostSuggestion {
  if (column === "status") {
    return { options: ["待处理", "已完成"] };
  }
  return { value: "AI 自动生成备注..." };
}

// ---------- Smart Entry：新行预测 ----------
/**
 * 根据用户在新行第一列（如 ID）的输入，预测该行其余列的建议值。
 * 用于 Ghost Row 的占位展示，Tab 采纳后由调用方合并 id 写入真实数据。
 */
export function predictNextRow(firstCellInput: string): Omit<TableRow, "id"> {
  return {
    productName: "New Item...",
    sales: "¥0",
    status: "待确认",
    remark: "Created via AI",
  };
}

// ---------- Phantom Row：悬停预测（基于上一行） ----------
/**
 * 根据最后一行预测下一行（ID 递增、状态默认、商品名留空提示、价格 ¥0）。
 * 用于悬停新行区域时展示幽灵行，点击后实体化。
 */
export function predictNextRowFromLastRow(lastRow: TableRow | null): Omit<TableRow, "id"> {
  return {
    productName: "",
    sales: "¥0",
    status: "待确认",
    remark: "",
  };
}

/** 计算下一行展示用 ID（上一行 ID + 1，无上一行则为 1） */
export function nextRowDisplayId(lastRow: TableRow | null): number {
  return lastRow ? lastRow.id + 1 : 1;
}
