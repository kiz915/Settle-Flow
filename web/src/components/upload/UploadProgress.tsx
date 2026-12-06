"use client";

import React from "react";
import { CheckCircle2, FileText, RotateCw, X, AlertCircle } from "lucide-react";

export interface UploadTaskItem {
  id: string;
  fileName: string;
  progress: number;
  status: "uploading" | "done" | "error";
  error?: string;
}

export function UploadProgress({
  items,
  onRetry,
  onCancel,
}: {
  items: UploadTaskItem[];
  onRetry?: (id: string) => void;
  onCancel?: (id: string) => void;
}) {
  if (items.length === 0) return null;

  return (
    <div className="space-y-2">
      {items.map((item) => (
        <div
          key={item.id}
          className="rounded-2xl bg-slate-50 border border-zinc-200/80 p-3 text-xs space-y-1.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {item.status === "done" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : item.status === "error" ? (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              ) : (
                <FileText className="w-4 h-4 text-violet-600 shrink-0" />
              )}
              <span className="font-medium text-zinc-900 truncate">
                {item.fileName}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {item.status === "error" && onRetry && (
                <button
                  type="button"
                  onClick={() => onRetry(item.id)}
                  className="p-1 rounded-full hover:bg-zinc-200 text-zinc-700 cursor-pointer"
                  aria-label="Retry upload"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
              )}
              {onCancel && (
                <button
                  type="button"
                  onClick={() => onCancel(item.id)}
                  className="p-1 rounded-full hover:bg-zinc-200 text-zinc-500 cursor-pointer"
                  aria-label="Remove upload item"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="h-1.5 rounded-full bg-zinc-200 overflow-hidden">
            <div
              className={`h-full transition-all ${
                item.status === "error"
                  ? "bg-rose-500"
                  : item.status === "done"
                    ? "bg-emerald-500"
                    : "bg-zinc-950"
              }`}
              style={{ width: `${item.progress}%` }}
            />
          </div>

          {item.error && <p className="text-[11px] text-rose-600">{item.error}</p>}
        </div>
      ))}
    </div>
  );
}
