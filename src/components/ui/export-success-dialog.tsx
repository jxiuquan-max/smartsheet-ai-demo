"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ExportSuccessDialogProps {
  open: boolean;
  onClose: () => void;
  fixesCount: number;
  className?: string;
}

export function ExportSuccessDialog({
  open,
  onClose,
  fixesCount,
  className,
}: ExportSuccessDialogProps) {
  if (!open) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-black/40"
        aria-hidden
        onClick={onClose}
      />
      <div
        className={cn(
          "fixed left-1/2 top-1/2 z-50 w-full max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-xl border border-gray-200 bg-white p-6 shadow-xl",
          className
        )}
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-success-title"
      >
        <h2
          id="export-success-title"
          className="text-lg font-semibold text-gray-900"
        >
          Export Successful!
        </h2>
        <p className="mt-2 text-sm text-gray-600">
          You cleaned {fixesCount} {fixesCount === 1 ? "issue" : "issues"} today.
        </p>
        <div className="mt-4 flex justify-end">
          <Button onClick={onClose}>Close</Button>
        </div>
      </div>
    </>
  );
}
