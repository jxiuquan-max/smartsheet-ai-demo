"use client";

import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { useAutoAnimate } from "@formkit/auto-animate/react";
import { cn } from "@/lib/utils";
import { DiffCell } from "./DiffCell";
import { GhostCell } from "./GhostCell";
import type { TableRow, TableColumn, DiffState, FocusMode } from "@/types/table";
import {
  getDiffKey,
  getCellFormatSuggestions,
  predictNextRowFromLastRow,
  nextRowDisplayId,
} from "@/lib/diffSimulation";
import { CorrectionCell } from "./CorrectionCell";
import { FocusModeBanner } from "./FocusModeBanner";

const COLUMN_LABELS: Record<TableColumn, string> = {
  id: "ID",
  productName: "商品名",
  sales: "销售额",
  status: "状态",
  remark: "备注",
};

const COLUMNS: TableColumn[] = ["id", "productName", "sales", "status", "remark"];

function isEmpty(val: string): boolean {
  return val === undefined || val === null || String(val).trim() === "";
}

const CELL_BASE = "h-8 border-[0.5px] border-gray-200 px-2 text-sm";
const HEADER_BASE = "bg-gray-100 text-gray-600";

interface DataTableProps {
  rows: TableRow[];
  diffState: DiffState | null;
  /** 聚焦模式：仅展示空值行(INFERENCE)或格式问题行(FORMAT)，null 为全部 */
  focusMode?: FocusMode | null;
  onFocusModeChange?: (mode: FocusMode) => void;
  /** 在聚焦视图中对当前可见行执行「全部修复」 */
  onFixAllInFocusMode?: (mode: "INFERENCE" | "FORMAT", rowIndices: number[]) => void;
  onAcceptCell: (rowIndex: number, column: TableColumn) => void;
  onRejectCell: (rowIndex: number, column: TableColumn) => void;
  onCellChange?: (rowIndex: number, column: TableColumn, value: string) => void;
  onAddRow?: (predicted: Omit<TableRow, "id">) => void;
  /** 实体化后需聚焦商品名的行索引，由页面设置后 DataTable 聚焦并清空 */
  focusProductNameAtRow?: number | null;
  spreadsheetMode?: boolean;
}

export function DataTable({
  rows,
  diffState,
  focusMode: focusModeProp = null,
  onFocusModeChange,
  onFixAllInFocusMode,
  onAcceptCell,
  onRejectCell,
  onCellChange,
  onAddRow,
  focusProductNameAtRow = null,
  spreadsheetMode = false,
}: DataTableProps) {
  const [isHoveringNewRow, setIsHoveringNewRow] = useState(false);
  const [focusModeInternal, setFocusModeInternal] = useState<FocusMode>(null);
  const [fixedRowIndices, setFixedRowIndices] = useState<number[] | null>(null);
  const focusMode = onFocusModeChange != null ? focusModeProp ?? null : focusModeInternal;
  const setFocusMode = onFocusModeChange ?? setFocusModeInternal;
  const ghostCellRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const productNameFocusRef = useRef<HTMLInputElement | null>(null);
  const [tbodyRef] = useAutoAnimate<HTMLTableSectionElement>({
    duration: 220,
    easing: "ease-out",
  });

  const formatRowIndices = useMemo(() => {
    const list = getCellFormatSuggestions(rows);
    return new Set(list.map((x) => x.rowIndex));
  }, [rows]);

  const visibleRowsWithIndex = useMemo(() => {
    if (focusMode === null) {
      return rows.map((row, i) => ({ row, originalIndex: i }));
    }
    if (fixedRowIndices != null) {
      return fixedRowIndices
        .filter((i) => i >= 0 && i < rows.length)
        .map((i) => ({ row: rows[i], originalIndex: i }));
    }
    if (focusMode === "INFERENCE") {
      return rows
        .map((row, i) => ({ row, originalIndex: i }))
        .filter(({ row }) => isEmpty(row.status) || isEmpty(row.remark));
    }
    return rows
      .map((row, i) => ({ row, originalIndex: i }))
      .filter((_, i) => formatRowIndices.has(i));
  }, [rows, focusMode, formatRowIndices, fixedRowIndices]);

  useEffect(() => {
    if (focusMode === null) setFixedRowIndices(null);
  }, [focusMode]);

  useEffect(() => {
    if (focusProductNameAtRow != null) {
      const t = setTimeout(() => {
        productNameFocusRef.current?.focus();
      }, 50);
      return () => clearTimeout(t);
    }
  }, [focusProductNameAtRow]);

  const ghostCellKeys = useRef<{ rowIndex: number; column: TableColumn }[]>([]);
  ghostCellKeys.current = rows.flatMap((row, ri) =>
    (["status", "remark"] as const).filter((col) => isEmpty(row[col])).map((column) => ({ rowIndex: ri, column }))
  );

  const formatSuggestionsMap = useMemo(() => {
    const list = getCellFormatSuggestions(rows);
    const map = new Map<string, { suggestedValue: string }>();
    list.forEach(({ rowIndex, column, suggestion }) => {
      map.set(getDiffKey(rowIndex, column), { suggestedValue: suggestion.value });
    });
    return map;
  }, [rows]);

  const focusNextGhostCell = useCallback(
    (currentRowIndex: number, currentCol: TableColumn) => {
      const list = ghostCellKeys.current;
      const idx = list.findIndex(
        (c) => c.rowIndex === currentRowIndex && c.column === currentCol
      );
      const next = idx >= 0 && idx < list.length - 1 ? list[idx + 1] : null;
      if (next) {
        const key = `${next.rowIndex}-${next.column}`;
        ghostCellRefs.current[key]?.focus();
      }
    },
    []
  );

  const setGhostCellRef = useCallback(
    (rowIndex: number, col: TableColumn) => (el: HTMLInputElement | null) => {
      const key = `${rowIndex}-${col}`;
      ghostCellRefs.current[key] = el;
    },
    []
  );

  const lastRow = rows.length > 0 ? rows[rows.length - 1] : null;
  const phantomPredicted = predictNextRowFromLastRow(lastRow);
  const phantomDisplayId = nextRowDisplayId(lastRow);

  const handlePhantomClick = useCallback(() => {
    if (!onAddRow) return;
    onAddRow(phantomPredicted);
  }, [onAddRow, phantomPredicted]);

  const handleExitReview = useCallback(() => {
    setFixedRowIndices(null);
    setFocusMode(null);
  }, [setFocusMode]);

  const handleFixAll = useCallback(() => {
    if (!onFixAllInFocusMode || focusMode === null) return;
    const indices = visibleRowsWithIndex.map(({ originalIndex }) => originalIndex);
    onFixAllInFocusMode(focusMode, indices);
    setFixedRowIndices(indices);
  }, [onFixAllInFocusMode, focusMode, visibleRowsWithIndex]);

  const isResolved = fixedRowIndices != null && fixedRowIndices.length > 0;

  // -------------------------------------------------------------------------
  // All hooks must be declared above. No useState/useEffect/useCallback/useMemo
  // or other hooks below this line. Early returns only, then final JSX.
  // -------------------------------------------------------------------------

  const renderDataCell = (row: TableRow, rowIndex: number, col: TableColumn) => {
    const value = row[col];
    const key = getDiffKey(rowIndex, col);
    const cellDiff = diffState?.diffs.find(
      (d) => d.rowIndex === rowIndex && d.column === col
    ) ?? null;
    const acceptState = diffState?.acceptMap[key] ?? "pending";

    if (diffState && cellDiff) {
      return (
        <DiffCell
          key={col}
          displayValue={String(value)}
          diff={cellDiff}
          acceptState={acceptState}
          onAccept={() => onAcceptCell(rowIndex, col)}
          onReject={() => onRejectCell(rowIndex, col)}
          className={cn(CELL_BASE, "relative", spreadsheetMode && "align-middle")}
        />
      );
    }

    if (
      !diffState &&
      onCellChange &&
      (col === "status" || col === "remark") &&
      isEmpty(String(value ?? ""))
    ) {
      return (
        <GhostCell
          key={col}
          value={String(value ?? "")}
          column={col}
          rowIndex={rowIndex}
          onCellChange={onCellChange}
          onFocusNext={focusNextGhostCell}
          inputRef={setGhostCellRef(rowIndex, col)}
          className={CELL_BASE}
          spreadsheetMode={spreadsheetMode}
        />
      );
    }

    const formatSuggestion = !diffState && onCellChange
      ? formatSuggestionsMap.get(getDiffKey(rowIndex, col))
      : undefined;
    if (formatSuggestion) {
      return (
        <CorrectionCell
          key={col}
          value={String(value ?? "")}
          suggestedValue={formatSuggestion.suggestedValue}
          onApply={(newValue) => onCellChange(rowIndex, col, newValue)}
          className={cn(CELL_BASE, "align-middle")}
        />
      );
    }

    return (
      <td key={col} className={cn(CELL_BASE, "align-middle")}>
        {value}
      </td>
    );
  };

  // Early return: must be after all hooks (see comment above).
  if (spreadsheetMode) {
    return (
      <table className="w-full min-w-max border-collapse text-left">
        <thead>
          <tr className="h-8">
            <th className={cn(CELL_BASE, HEADER_BASE, "sticky left-0 top-0 z-10 w-12 min-w-[48px] bg-gray-100")} />
            {COLUMNS.map((col) => (
              <th
                key={col}
                className={cn(CELL_BASE, HEADER_BASE, "sticky top-0 z-10 bg-gray-100 text-center font-medium")}
              >
                {COLUMN_LABELS[col]}
              </th>
            ))}
          </tr>
          {focusMode !== null && (
            <FocusModeBanner
              focusMode={focusMode}
              visibleCount={visibleRowsWithIndex.length}
              isResolved={isResolved}
              onFixAll={handleFixAll}
              onExitReview={handleExitReview}
            />
          )}
        </thead>
        <tbody ref={tbodyRef}>
          {visibleRowsWithIndex.map(({ row, originalIndex }, displayIndex) => (
            <tr
              key={row.id}
              className={cn(
                "h-8 transition-colors hover:bg-gray-50/80",
                isResolved && "bg-emerald-50/70"
              )}
            >
              <td
                className={cn(
                  CELL_BASE,
                  HEADER_BASE,
                  "sticky left-0 z-[1] w-12 min-w-[48px] bg-gray-100 text-right text-xs"
                )}
              >
                {displayIndex + 1}
              </td>
              {COLUMNS.map((col) => {
                if (col === "productName" && originalIndex === focusProductNameAtRow && onCellChange) {
                  return (
                    <td key={col} className={cn(CELL_BASE, "align-middle p-0")}>
                      <input
                        ref={productNameFocusRef}
                        type="text"
                        value={row.productName}
                        onChange={(e) => onCellChange(originalIndex, "productName", e.target.value)}
                        placeholder="Input Product Name..."
                        className="h-full w-full border-0 bg-transparent px-2 py-0 text-sm outline-none focus:ring-0 placeholder:text-gray-400"
                        aria-label="商品名"
                      />
                    </td>
                  );
                }
                return renderDataCell(row, originalIndex, col);
              })}
            </tr>
          ))}
          {/* Phantom Row area: hover to show predicted ghost row, click to materialize */}
          <tr
            className={cn(
              "h-8 transition-colors",
              isHoveringNewRow && "phantom-row-visible"
            )}
            onMouseEnter={() => setIsHoveringNewRow(true)}
            onMouseLeave={() => setIsHoveringNewRow(false)}
          >
            <td
              className={cn(
                CELL_BASE,
                HEADER_BASE,
                "sticky left-0 z-[1] w-12 min-w-[48px] bg-gray-100 text-right text-xs"
              )}
            >
              {rows.length + 1}
            </td>
            {isHoveringNewRow ? (
              COLUMNS.map((col) => (
                <td
                  key={col}
                  className={cn(
                    CELL_BASE,
                    "cursor-pointer bg-gray-50/50 text-gray-400 align-middle"
                  )}
                  onClick={handlePhantomClick}
                >
                  {col === "id"
                    ? phantomDisplayId
                    : col === "productName"
                      ? "Input Product Name..."
                      : phantomPredicted[col]}
                </td>
              ))
            ) : (
              COLUMNS.map((col) => (
                <td key={col} className={cn(CELL_BASE, "bg-gray-50/30 align-middle")} />
              ))
            )}
          </tr>
        </tbody>
      </table>
    );
  }

  return (
    <div className="w-full overflow-hidden rounded-2xl border border-border bg-card shadow-sm ring-1 ring-black/5">
      <div className="overflow-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              {COLUMNS.map((col) => (
                <th
                  key={col}
                  className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  {COLUMN_LABELS[col]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody ref={tbodyRef}>
            {visibleRowsWithIndex.map(({ row, originalIndex }) => (
              <tr
                key={row.id}
                className="border-b border-border/80 transition-colors hover:bg-muted/30"
              >
                {COLUMNS.map((col) => renderDataCell(row, originalIndex, col))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
