"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { CellDiff, DiffAcceptState } from "@/types/table";

interface DiffCellProps {
  displayValue: string;
  diff: CellDiff | null;
  acceptState: DiffAcceptState;
  onAccept: () => void;
  onReject: () => void;
  className?: string;
}

export function DiffCell({
  displayValue,
  diff,
  acceptState,
  onAccept,
  onReject,
  className,
}: DiffCellProps) {
  const [showTooltip, setShowTooltip] = useState(false);
  const [showFormatHint, setShowFormatHint] = useState(false);
  const isInference = diff?.category === "INFERENCE";
  const isFormat = diff?.category === "FORMAT";
  const isPending = acceptState === "pending";
  const isRejected = acceptState === "rejected";

  const showHeavyUi = isInference && diff && isPending;
  const isModified = diff?.kind === "modified";
  const isAdded = diff?.kind === "added";

  const baseClass = className ?? "relative border-b border-border px-4 py-3 text-sm";
  return (
    <td
      className={cn(
        baseClass,
        showHeavyUi && isModified && "bg-emerald-50 dark:bg-[hsl(var(--diff-modified))] diff-cell-modified",
        showHeavyUi && isAdded && "bg-emerald-100/80 dark:bg-[hsl(var(--diff-added))]",
        isRejected && diff && isInference && "bg-red-50/60 dark:bg-red-950/30",
        isFormat && "text-green-600 dark:text-green-500",
        className
      )}
      onMouseEnter={() => {
        if (diff) setShowTooltip(isInference);
        if (isFormat) setShowFormatHint(true);
      }}
      onMouseLeave={() => {
        setShowTooltip(false);
        setShowFormatHint(false);
      }}
    >
      <div className="flex items-center gap-1.5">
        <span
          className={cn(
            isRejected && diff && isInference && "line-through text-muted-foreground"
          )}
        >
          {displayValue}
        </span>
        {showHeavyUi && (
          <span className="flex shrink-0 items-center gap-0.5">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="h-6 w-6 text-emerald-600 hover:bg-emerald-100 hover:text-emerald-700 dark:text-emerald-400 dark:hover:bg-emerald-900/50"
              onClick={(e) => {
                e.stopPropagation();
                onAccept();
              }}
              aria-label="采纳"
            >
              <Check className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="h-6 w-6 text-red-600 hover:bg-red-100 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-900/50"
              onClick={(e) => {
                e.stopPropagation();
                onReject();
              }}
              aria-label="拒绝"
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          </span>
        )}
        {isFormat && (
          <span
            className="relative flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-green-500/20"
            aria-label="AI 自动格式化"
          >
            <span className="h-1 w-1 rounded-full bg-green-600 dark:bg-green-400" />
            {showFormatHint && (
              <span
                className="absolute bottom-full left-1/2 z-50 mb-1 -translate-x-1/2 whitespace-nowrap rounded bg-muted-foreground/90 px-2 py-1 text-[10px] text-white"
                role="tooltip"
              >
                AI 自动格式化
              </span>
            )}
          </span>
        )}
      </div>
      {showTooltip && diff && isPending && isInference && (
        <div
          className="absolute left-0 top-full z-50 mt-1 max-w-xs rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-md"
          role="tooltip"
        >
          <span className="text-muted-foreground">原值: </span>
          <span className="line-through">{diff.oldValue || "(空)"}</span>
          <span className="mx-1 text-muted-foreground">→</span>
          <span className="font-medium text-emerald-700 dark:text-emerald-400">
            AI 建议: {diff.newValue}
          </span>
        </div>
      )}
    </td>
  );
}
