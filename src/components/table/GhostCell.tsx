"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import type { TableColumn } from "@/types/table";
import { getGhostSuggestion } from "@/lib/diffSimulation";

interface GhostCellProps {
  value: string;
  column: "status" | "remark";
  rowIndex: number;
  onCellChange: (rowIndex: number, column: TableColumn, value: string) => void;
  onFocusNext: (rowIndex: number, column: TableColumn) => void;
  inputRef?: (el: HTMLInputElement | null) => void;
  className?: string;
  spreadsheetMode?: boolean;
}

function applySuggestion(
  rowIndex: number,
  column: TableColumn,
  chosenValue: string,
  onCellChange: GhostCellProps["onCellChange"],
  onFocusNext: GhostCellProps["onFocusNext"]
) {
  onCellChange(rowIndex, column, chosenValue);
  onFocusNext(rowIndex, column);
}

export function GhostCell({
  value,
  column,
  rowIndex,
  onCellChange,
  onFocusNext,
  inputRef: inputRefCallback,
  className,
  spreadsheetMode = false,
}: GhostCellProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [userTyping, setUserTyping] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);

  const suggestion = getGhostSuggestion(column);
  const hasOptions = suggestion.options && suggestion.options.length > 0;
  const singleValue = suggestion.value;
  const isEmpty = value === undefined || value === null || String(value).trim() === "";

  const showGhostHint = isEmpty && (isHovered || isFocused) && !userTyping && !dropdownOpen;

  const displayText = hasOptions
    ? suggestion.options!.join(" / ")
    : singleValue ?? "";

  const badgeText = hasOptions ? "点击选择" : "Tab 或点击生成";

  const handleSingleAccept = useCallback(() => {
    if (!singleValue) return;
    applySuggestion(rowIndex, column, singleValue, onCellChange, onFocusNext);
  }, [rowIndex, column, singleValue, onCellChange, onFocusNext]);

  const handleTriggerClick = useCallback(() => {
    if (!showGhostHint) return;
    if (hasOptions) {
      setDropdownOpen(true);
    } else {
      handleSingleAccept();
    }
  }, [showGhostHint, hasOptions, handleSingleAccept]);

  const handleOptionSelect = useCallback(
    (option: string) => {
      setDropdownOpen(false);
      applySuggestion(rowIndex, column, option, onCellChange, onFocusNext);
    },
    [rowIndex, column, onCellChange, onFocusNext]
  );

  useEffect(() => {
    if (!dropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        dropdownRef.current?.contains(target) ||
        triggerRef.current?.contains(target)
      )
        return;
      setDropdownOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [dropdownOpen]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (!isEmpty) return;

      if (showGhostHint) {
        if (e.key === "Tab" || e.key === "Enter") {
          e.preventDefault();
          if (hasOptions) {
            setDropdownOpen(true);
          } else {
            handleSingleAccept();
          }
          return;
        }
        e.preventDefault();
        setUserTyping(true);
        if (e.key.length === 1) {
          onCellChange(rowIndex, column, e.key);
        }
        return;
      }

      if (e.key === "Tab" || e.key === "Enter") {
        e.preventDefault();
        const current = (e.target as HTMLInputElement).value;
        onCellChange(rowIndex, column, current);
        onFocusNext(rowIndex, column);
      }
    },
    [
      showGhostHint,
      isEmpty,
      hasOptions,
      handleSingleAccept,
      rowIndex,
      column,
      onCellChange,
      onFocusNext,
    ]
  );

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setUserTyping(true);
      onCellChange(rowIndex, column, e.target.value);
    },
    [rowIndex, column, onCellChange]
  );

  const handleFocus = useCallback(() => setIsFocused(true), []);
  const handleBlur = useCallback(() => {
    setIsFocused(false);
    setUserTyping(false);
  }, []);

  const baseTdClass = className ?? "relative border-b border-border px-4 py-3 text-sm";
  if (!isEmpty) {
    return (
      <td className={cn(baseTdClass, "align-middle")}>
        {value}
      </td>
    );
  }

  return (
    <td
      className={cn(
        baseTdClass,
        "transition-colors duration-200",
        isEmpty && "cursor-pointer",
        isEmpty && isHovered && "bg-purple-50/50 dark:bg-purple-950/20"
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className={cn("relative flex items-center", spreadsheetMode ? "min-h-6" : "min-h-[1.5rem]")}>
        {isEmpty && (
          <div
            ref={triggerRef}
            className={cn(
              "absolute inset-0 flex cursor-pointer items-center gap-2 transition-all duration-200",
              showGhostHint ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
            )}
            onClick={showGhostHint ? handleTriggerClick : undefined}
            onKeyDown={(e) => {
              if (showGhostHint && (e.key === "Enter" || e.key === " ")) {
                e.preventDefault();
                handleTriggerClick();
              }
            }}
            role={showGhostHint ? "button" : undefined}
            tabIndex={showGhostHint ? 0 : undefined}
            aria-haspopup={hasOptions ? "listbox" : undefined}
            aria-expanded={dropdownOpen}
            aria-label={hasOptions ? `选择：${displayText}` : `采纳建议：${displayText}`}
          >
            <span className="text-gray-400 dark:text-gray-500">
              {displayText}
            </span>
            <span
              className={cn(
                "shrink-0 rounded-full px-1.5 py-0.5 text-xs font-medium",
                "bg-purple-100 text-purple-600 dark:bg-purple-900/50 dark:text-purple-400"
              )}
            >
              {badgeText}
            </span>
          </div>
        )}

        {dropdownOpen && hasOptions && (
          <div
            ref={dropdownRef}
            className="absolute left-0 top-full z-50 mt-0.5 min-w-[8rem] rounded-lg border border-border bg-card py-1 shadow-lg ring-1 ring-black/5"
            role="listbox"
            onKeyDown={(e) => {
              if (e.key === "Escape") setDropdownOpen(false);
            }}
          >
            {suggestion.options!.map((opt) => (
              <button
                key={opt}
                type="button"
                role="option"
                className={cn(
                  "w-full px-3 py-2 text-left text-sm transition-colors",
                  "hover:bg-muted focus:bg-muted focus:outline-none"
                )}
                onClick={() => handleOptionSelect(opt)}
              >
                {opt}
              </button>
            ))}
          </div>
        )}

        <input
          ref={inputRefCallback}
          type="text"
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onFocus={handleFocus}
          onBlur={handleBlur}
          className={cn(
            "w-full min-w-0 rounded bg-transparent py-0.5 text-sm outline-none focus:ring-0 transition-all duration-200",
            showGhostHint && "caret-transparent text-transparent"
          )}
          aria-label={`${column === "status" ? "状态" : "备注"}，可选建议：${displayText}`}
        />
      </div>
    </td>
  );
}
