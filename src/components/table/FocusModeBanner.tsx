"use client";

import { Button } from "@/components/ui/button";
interface FocusModeBannerProps {
  focusMode: "INFERENCE" | "FORMAT";
  visibleCount: number;
  isResolved?: boolean;
  onFixAll: () => void;
  onExitReview: () => void;
}

const FOCUS_LABELS: Record<"INFERENCE" | "FORMAT", string> = {
  INFERENCE: "Missing Values",
  FORMAT: "Formatting Issues",
};

export function FocusModeBanner({
  focusMode,
  visibleCount,
  isResolved = false,
  onFixAll,
  onExitReview,
}: FocusModeBannerProps) {
  const label = FOCUS_LABELS[focusMode];
  const message = isResolved
    ? `Resolved: ${visibleCount} rows with ${label}`
    : `Filter Active: Reviewing ${visibleCount} rows with ${label}`;

  return (
    <tr className="sticky top-8 z-10 border-b border-blue-200 bg-blue-50">
      <td colSpan={6} className="px-3 py-2">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-blue-900">{message}</span>
          <div className="flex items-center gap-2">
            {!isResolved && (
              <Button
                size="sm"
                className="bg-blue-600 hover:bg-blue-700 text-white"
                onClick={onFixAll}
              >
                Fix All Items
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={onExitReview}>
              Exit Review
            </Button>
          </div>
        </div>
      </td>
    </tr>
  );
}
