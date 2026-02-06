"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface UndoToastProps {
  message: string;
  fixCount?: number;
  onUndo?: () => void;
  onDismiss?: () => void;
  className?: string;
}

export function UndoToast({
  message,
  fixCount,
  onUndo,
  onDismiss,
  className,
}: UndoToastProps) {
  return (
    <div
      className={cn(
        "fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-lg border border-gray-200 bg-white px-4 py-3 shadow-lg",
        className
      )}
      role="status"
      aria-live="polite"
    >
      <span className="text-sm text-gray-800">{message}</span>
      {onUndo != null && fixCount != null && (
        <Button size="sm" variant="outline" onClick={onUndo} className="shrink-0">
          Undo
        </Button>
      )}
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="text-gray-400 hover:text-gray-600"
          aria-label="Dismiss"
        >
          ×
        </button>
      )}
    </div>
  );
}
