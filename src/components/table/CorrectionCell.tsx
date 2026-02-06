"use client";

import { useState, useCallback, useEffect } from "react";
import { cn } from "@/lib/utils";

interface CorrectionCellProps {
  value: string;
  suggestedValue: string;
  onApply: (newValue: string) => void;
  className?: string;
}

export function CorrectionCell({
  value,
  suggestedValue,
  onApply,
  className,
}: CorrectionCellProps) {
  const [showTooltip, setShowTooltip] = useState(false);
  const [justApplied, setJustApplied] = useState(false);

  useEffect(() => {
    if (!justApplied) return;
    const t = setTimeout(() => setJustApplied(false), 600);
    return () => clearTimeout(t);
  }, [justApplied]);

  const handleClick = useCallback(() => {
    onApply(suggestedValue);
    setJustApplied(true);
  }, [onApply, suggestedValue]);

  return (
    <td
      className={cn(
        "relative align-middle cursor-pointer",
        className
      )}
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
      onClick={handleClick}
    >
      <span
        className={cn(
          "underline decoration-wavy decoration-yellow-400 transition-colors duration-300",
          justApplied && "text-green-600 decoration-green-400"
        )}
      >
        {value}
      </span>
      {showTooltip && (
        <div
          className="absolute bottom-full left-0 z-20 mb-1 whitespace-nowrap rounded-md border border-yellow-200 bg-white px-2 py-1.5 text-sm shadow-lg"
          role="tooltip"
        >
          Fix: {suggestedValue}
        </div>
      )}
    </td>
  );
}
