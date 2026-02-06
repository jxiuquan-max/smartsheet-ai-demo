"use client";

import { memo } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { DataTable } from "@/components/table/DataTable";
import type { TableRow, TableColumn, DiffState } from "@/types/table";

export interface TableNodeData {
  displayRows: TableRow[];
  diffState: DiffState | null;
  onAcceptCell: (rowIndex: number, column: TableColumn) => void;
  onRejectCell: (rowIndex: number, column: TableColumn) => void;
  onCellChange: (rowIndex: number, column: TableColumn, value: string) => void;
}

function TableNodeComponent({ data }: NodeProps<TableNodeData>) {
  const {
    displayRows,
    diffState,
    onAcceptCell,
    onRejectCell,
    onCellChange,
  } = data;

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-2xl ring-1 ring-black/5">
      <Handle type="target" position={Position.Top} className="invisible" />
      <div className="cursor-grab active:cursor-grabbing border-b border-border bg-muted/40 px-4 py-2.5 text-sm font-medium text-muted-foreground">
        Sales Data - Q1
      </div>
      <div className="nopan nodrag min-w-[520px] p-0">
        <DataTable
          rows={displayRows}
          diffState={diffState}
          onAcceptCell={onAcceptCell}
          onRejectCell={onRejectCell}
          onCellChange={onCellChange}
        />
      </div>
      <Handle type="source" position={Position.Bottom} className="invisible" />
    </div>
  );
}

export const TableNode = memo(TableNodeComponent);
