"use client";

import { useState, useCallback, useMemo, useRef, useEffect } from "react";
import { PanelRightClose, Sparkles, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlobalControl } from "@/components/GlobalControl";
import { InsightPanel, type InsightId, type InsightItem } from "@/components/dashboard/InsightPanel";
import { DataTable } from "@/components/table/DataTable";
import { UndoToast } from "@/components/ui/undo-toast";
import { ExportSuccessDialog } from "@/components/ui/export-success-dialog";
import { generateLargeDataset } from "@/data/initialData";
import {
  getDiffKey,
  simulateFillEmpty,
  simulateFormatting,
  diagnoseTable,
} from "@/lib/diffSimulation";
import { buildCsv, downloadCsv } from "@/lib/csvExport";
import type { TableRow, TableColumn, DiffState, FocusMode } from "@/types/table";

function buildDisplayRows(
  baseRows: TableRow[],
  diffState: DiffState | null
): TableRow[] {
  if (!diffState) return baseRows;
  return diffState.rows.map((row, rowIndex) => {
    const original = diffState.originalRows[rowIndex];
    const rowCopy = { ...row };
    diffState.diffs.forEach((d) => {
      if (d.rowIndex !== rowIndex) return;
      const key = getDiffKey(rowIndex, d.column);
      if (diffState.acceptMap[key] === "rejected") {
        (rowCopy as Record<string, string>)[d.column] = original[d.column];
      }
    });
    return rowCopy;
  });
}

export default function Home() {
  const [rows, setRows] = useState<TableRow[]>(() => generateLargeDataset(50));
  const [diffState, setDiffState] = useState<DiffState | null>(null);
  const [resolvedInsights, setResolvedInsights] = useState<Set<InsightId>>(new Set());
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [focusProductNameAtRow, setFocusProductNameAtRow] = useState<number | null>(null);
  const [focusMode, setFocusMode] = useState<FocusMode>(null);
  const [toast, setToast] = useState<{ message: string; fixCount?: number } | null>(null);
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [fixesAppliedToday, setFixesAppliedToday] = useState(0);
  const [isMounted, setIsMounted] = useState(false);
  const undoSnapshotRef = useRef<TableRow[] | null>(null);
  const lastFixCountRef = useRef<number>(0);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const displayRows = buildDisplayRows(rows, diffState);
  const inferenceCount = diffState?.diffs.filter((d) => d.category === "INFERENCE").length ?? 0;
  const formatCount = diffState?.diffs.filter((d) => d.category === "FORMAT").length ?? 0;

  const diagnosis = useMemo(() => diagnoseTable(rows), [rows]);
  const insightIssues: InsightItem[] = useMemo(
    () => [
      {
        id: "missing",
        title: `发现 ${diagnosis.missingCount} 处空值`,
        description: "状态或备注列为空",
        severity: "high",
        count: diagnosis.missingCount,
        resolved: resolvedInsights.has("missing"),
      },
      {
        id: "format",
        title: `发现 ${diagnosis.formatCount} 处格式不一致`,
        description: "销售额缺少货币符号、商品名大小写不统一",
        severity: "low",
        count: diagnosis.formatCount,
        resolved: resolvedInsights.has("format"),
      },
    ],
    [diagnosis, resolvedInsights]
  );

  const handleEnterFocusMode = useCallback((mode: "INFERENCE" | "FORMAT") => {
    setFocusMode(mode);
  }, []);

  const handleFixAllInFocusMode = useCallback(
    (mode: "INFERENCE" | "FORMAT", rowIndices: number[]) => {
      const snapshot = rows.map((r) => ({ ...r }));
      undoSnapshotRef.current = snapshot;
      lastFixCountRef.current = rowIndices.length;
      const indexSet = new Set(rowIndices);
      if (mode === "INFERENCE") {
        const { nextRows } = simulateFillEmpty(rows);
        setRows((prev) =>
          prev.map((row, i) => (indexSet.has(i) ? nextRows[i] : row))
        );
      } else {
        const { nextRows } = simulateFormatting(rows);
        setRows((prev) =>
          prev.map((row, i) => (indexSet.has(i) ? nextRows[i] : row))
        );
      }
      setFixesAppliedToday((n) => n + rowIndices.length);
      setToast({
        message: `Applied ${rowIndices.length} fixes.`,
        fixCount: rowIndices.length,
      });
    },
    [rows]
  );

  const handleUndo = useCallback(() => {
    if (undoSnapshotRef.current == null) return;
    setRows(undoSnapshotRef.current);
    const count = lastFixCountRef.current;
    undoSnapshotRef.current = null;
    lastFixCountRef.current = 0;
    setFixesAppliedToday((n) => Math.max(0, n - count));
    setToast({ message: "Changes reverted." });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "z") {
        e.preventDefault();
        if (undoSnapshotRef.current != null) handleUndo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleUndo]);

  useEffect(() => {
    if (!toast || toast.fixCount != null) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const handleExport = useCallback(() => {
    const csv = buildCsv(rows);
    const filename = `smartsheet-export-${new Date().toISOString().slice(0, 10)}.csv`;
    downloadCsv(csv, filename);
    setExportDialogOpen(true);
  }, [rows]);

  const handleFix = useCallback(
    (id: InsightId) => {
      if (id === "missing") {
        const { nextRows, diffs } = simulateFillEmpty(rows);
        if (diffs.length === 0) return;
        const acceptMap: Record<string, "pending" | "accepted" | "rejected"> = {};
        diffs.forEach((d) => {
          acceptMap[getDiffKey(d.rowIndex, d.column)] = "pending";
        });
        setDiffState({
          rows: nextRows,
          originalRows: rows.map((r) => ({ ...r })),
          acceptMap,
          diffs,
          actionType: "missing",
        });
      } else {
        const { nextRows, diffs } = simulateFormatting(rows);
        if (diffs.length === 0) return;
        const acceptMap: Record<string, "pending" | "accepted" | "rejected"> = {};
        diffs.forEach((d) => {
          acceptMap[getDiffKey(d.rowIndex, d.column)] = "pending";
        });
        setDiffState({
          rows: nextRows,
          originalRows: rows.map((r) => ({ ...r })),
          acceptMap,
          diffs,
          actionType: "format",
        });
      }
    },
    [rows]
  );

  const handleAcceptCell = useCallback((rowIndex: number, column: TableColumn) => {
    if (!diffState) return;
    const key = getDiffKey(rowIndex, column);
    setDiffState((prev) =>
      prev ? { ...prev, acceptMap: { ...prev.acceptMap, [key]: "accepted" } } : null
    );
  }, [diffState]);

  const handleRejectCell = useCallback((rowIndex: number, column: TableColumn) => {
    if (!diffState) return;
    const key = getDiffKey(rowIndex, column);
    setDiffState((prev) =>
      prev ? { ...prev, acceptMap: { ...prev.acceptMap, [key]: "rejected" } } : null
    );
  }, [diffState]);

  const handleAcceptAll = useCallback(() => {
    if (!diffState) return;
    setRows(diffState.rows);
    setResolvedInsights((prev) => new Set(prev).add(diffState.actionType));
    setDiffState(null);
  }, [diffState]);

  const handleRejectAll = useCallback(() => {
    setDiffState(null);
  }, []);

  const handleCellChange = useCallback(
    (rowIndex: number, column: TableColumn, value: string) => {
      setRows((prev) =>
        prev.map((row, i) =>
          i === rowIndex ? { ...row, [column]: value } : row
        )
      );
    },
    []
  );

  const handleAddRow = useCallback((predicted: Omit<TableRow, "id">) => {
    let newIndex = 0;
    setRows((prev) => {
      const nextId = Math.max(0, ...prev.map((r) => r.id)) + 1;
      newIndex = prev.length;
      return [...prev, { id: nextId, ...predicted }];
    });
    setTimeout(() => {
      setFocusProductNameAtRow(newIndex);
      setTimeout(() => setFocusProductNameAtRow(null), 200);
    }, 0);
  }, []);

  if (!isMounted) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-white">
        <div className="h-8 w-8 animate-pulse rounded-full bg-gray-200" aria-hidden />
      </div>
    );
  }

  return (
    <main className="flex h-screen w-screen overflow-hidden bg-white">
      {/* Left: Spreadsheet (main content) */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex shrink-0 items-center justify-between border-b border-gray-200 bg-white px-4 py-2">
          <h1 className="text-lg font-semibold text-gray-900">SmartSheet AI</h1>
          <div className="flex items-center gap-2">
            <GlobalControl
              inferenceCount={inferenceCount}
              formatCount={formatCount}
              onAcceptAll={handleAcceptAll}
              onRejectAll={handleRejectAll}
            />
            <Button
              size="sm"
              className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5"
              onClick={handleExport}
            >
              <Download className="h-4 w-4" />
              Export
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label={sidebarOpen ? "关闭 AI 面板" : "打开 AI 面板"}
              title={sidebarOpen ? "关闭 AI 面板" : "打开 AI 面板"}
            >
              {sidebarOpen ? (
                <PanelRightClose className="h-4 w-4 text-gray-600" />
              ) : (
                <Sparkles className="h-4 w-4 text-gray-600" />
              )}
            </Button>
          </div>
        </header>
        <div className="min-h-0 flex-1 overflow-auto relative">
          <DataTable
            rows={displayRows}
            diffState={diffState}
            focusMode={focusMode}
            onFocusModeChange={setFocusMode}
            onFixAllInFocusMode={handleFixAllInFocusMode}
            onAcceptCell={handleAcceptCell}
            onRejectCell={handleRejectCell}
            onCellChange={handleCellChange}
            onAddRow={handleAddRow}
            focusProductNameAtRow={focusProductNameAtRow}
            spreadsheetMode
          />
          {toast && (
            <UndoToast
              message={toast.message}
              fixCount={toast.fixCount}
              onUndo={toast.fixCount != null ? handleUndo : undefined}
              onDismiss={() => setToast(null)}
            />
          )}
        </div>
      </div>

      <ExportSuccessDialog
        open={exportDialogOpen}
        onClose={() => setExportDialogOpen(false)}
        fixesCount={fixesAppliedToday}
      />

      {/* Right: Docked sidebar (pushes content, no overlay) */}
      {sidebarOpen && (
        <aside className="flex h-full w-80 shrink-0 flex-col border-l border-gray-200 bg-white">
          <InsightPanel
            issues={insightIssues}
            onEnterFocusMode={handleEnterFocusMode}
            onClose={() => setSidebarOpen(false)}
          />
        </aside>
      )}
    </main>
  );
}
