"use client";

import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type InsightId = "missing" | "format";

export interface InsightItem {
  id: InsightId;
  title: string;
  description: string;
  severity: "high" | "low";
  /** 问题数量，用于按钮文案 "Review (N)" */
  count?: number;
  resolved?: boolean;
}

export type FocusModeAction = "INFERENCE" | "FORMAT";

interface InsightPanelProps {
  issues: InsightItem[];
  /** 点击「Review」时进入聚焦视图，不再直接应用修复 */
  onEnterFocusMode: (mode: FocusModeAction) => void;
  onClose?: () => void;
  className?: string;
}

const severityConfig = {
  high: {
    icon: AlertCircle,
    label: "高",
    className: "text-amber-600 dark:text-amber-400",
  },
  low: {
    icon: Info,
    label: "低",
    className: "text-sky-600 dark:text-sky-400",
  },
};

export function InsightPanel({
  issues,
  onEnterFocusMode,
  onClose,
  className,
}: InsightPanelProps) {
  return (
    <div
      className={cn(
        "flex h-full flex-col bg-white",
        className
      )}
    >
      {/* Header: title + close */}
      <div className="flex shrink-0 items-center justify-between border-b border-gray-200 px-4 py-3">
        <h2 className="text-sm font-semibold text-gray-900">AI Data Inspector</h2>
        {onClose && (
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-gray-500 hover:text-gray-700"
            onClick={onClose}
            aria-label="关闭面板"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Body: issues list */}
      <div className="min-h-0 flex-1 overflow-auto">
        <p className="border-b border-gray-100 px-4 py-2 text-xs text-gray-500">
          选择一项进入聚焦视图，仅显示问题行
        </p>
        <div className="divide-y divide-gray-100">
          {issues.map((issue) => {
            const config = severityConfig[issue.severity];
            const Icon = issue.resolved ? CheckCircle2 : config.icon;
            const focusMode = issue.id === "missing" ? "INFERENCE" : "FORMAT";
            const reviewLabel =
              issue.count != null && issue.count > 0
                ? `Review (${issue.count})`
                : "Review Issues";
            return (
              <div
                key={issue.id}
                className={cn(
                  "flex items-center justify-between gap-3 px-4 py-3 transition-colors",
                  issue.resolved && "bg-gray-50/80"
                )}
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <Icon
                    className={cn(
                      "mt-0.5 h-5 w-5 shrink-0",
                      issue.resolved ? "text-emerald-600" : config.className
                    )}
                    aria-hidden
                  />
                  <div className="min-w-0">
                    <p
                      className={cn(
                        "text-sm font-medium text-gray-900",
                        issue.resolved && "text-gray-500 line-through"
                      )}
                    >
                      {issue.title}
                    </p>
                    <p className="text-xs text-gray-500">
                      {issue.resolved ? "已修复" : `严重程度：${config.label}`}
                    </p>
                  </div>
                </div>
                {!issue.resolved && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onEnterFocusMode(focusMode)}
                    className="shrink-0 border-gray-200"
                  >
                    {reviewLabel}
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
