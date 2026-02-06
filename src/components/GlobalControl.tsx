"use client";

import { CheckCheck, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface GlobalControlProps {
  inferenceCount: number;
  formatCount: number;
  onAcceptAll: () => void;
  onRejectAll: () => void;
  className?: string;
}

export function GlobalControl({
  inferenceCount,
  formatCount,
  onAcceptAll,
  onRejectAll,
  className,
}: GlobalControlProps) {
  const total = inferenceCount + formatCount;
  if (total === 0) return null;

  const message =
    inferenceCount > 0 && formatCount > 0
      ? `AI 填充了 ${inferenceCount} 处空值，并格式化了 ${formatCount} 个单元格`
      : inferenceCount > 0
        ? `AI 填充了 ${inferenceCount} 处空值`
        : `AI 格式化了 ${formatCount} 个单元格`;

  return (
    <div
      className={cn(
        "flex items-center gap-4",
        className
      )}
    >
      <span className="text-sm text-muted-foreground">
        {message}
      </span>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="success"
          size="sm"
          onClick={onAcceptAll}
          className="gap-1.5"
        >
          <CheckCheck className="h-4 w-4" />
          全部采纳
        </Button>
        <Button
          type="button"
          variant="destructive"
          size="sm"
          onClick={onRejectAll}
          className="gap-1.5"
        >
          <XCircle className="h-4 w-4" />
          全部取消
        </Button>
      </div>
    </div>
  );
}
