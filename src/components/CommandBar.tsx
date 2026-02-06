"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface CommandBarProps {
  onExecute: (query: string) => void;
  isProcessing?: boolean;
  className?: string;
}

export function CommandBar({
  onExecute,
  isProcessing = false,
  className,
}: CommandBarProps) {
  const [query, setQuery] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim() || true) {
      onExecute(query.trim());
      setQuery("");
    }
  };

  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-xl border border-border bg-card/95 px-4 py-2 shadow-lg backdrop-blur supports-[backdrop-filter]:bg-card/80",
        className
      )}
    >
      <Sparkles className="h-5 w-5 shrink-0 text-primary" aria-hidden />
      <form onSubmit={handleSubmit} className="flex flex-1 items-center gap-2">
        <Input
          type="text"
          placeholder="输入指令，例如：格式化表格、补全空值..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="flex-1 border-0 bg-transparent shadow-none focus-visible:ring-0"
          disabled={isProcessing}
          aria-label="AI 指令输入"
        />
        <Button
          type="submit"
          size="sm"
          disabled={isProcessing}
          className="shrink-0"
        >
          {isProcessing ? "处理中…" : "执行"}
        </Button>
      </form>
    </div>
  );
}
