"use client";

import React from "react";
import { CheckSquare, FileText, Search, ShieldAlert, Users } from "lucide-react";

export type EmptyVariant =
  | "no-invoices"
  | "no-clients"
  | "no-blockers"
  | "no-tasks"
  | "search-empty";

const VARIANT_META: Record<
  EmptyVariant,
  { title: string; description: string; icon: React.ComponentType<{ className?: string }> }
> = {
  "no-invoices": {
    title: "No invoices in this organization yet",
    description: "Add your first client and invoice draft to start pre-send validation.",
    icon: FileText,
  },
  "no-clients": {
    title: "No clients added yet",
    description: "Add a B2B client with payment terms and GST/W-9 requirements.",
    icon: Users,
  },
  "no-blockers": {
    title: "No blockers logged yet",
    description: "Paste an AP reply to classify PO, W-9, GST, or contact blockers.",
    icon: ShieldAlert,
  },
  "no-tasks": {
    title: "No open human tasks",
    description: "Tasks created by blocker classification or missing POs appear here.",
    icon: CheckSquare,
  },
  "search-empty": {
    title: "No matching invoices",
    description: "Try clearing your search filter or searching another invoice or PO number.",
    icon: Search,
  },
};

export function EmptyState({
  variant,
  actionLabel,
  onAction,
}: {
  variant: EmptyVariant;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const meta = VARIANT_META[variant];
  const Icon = meta.icon;

  return (
    <div className="rounded-2xl bg-slate-50 border border-dashed border-zinc-200 p-8 text-center space-y-3">
      <div className="w-10 h-10 rounded-2xl bg-white border border-zinc-200 flex items-center justify-center mx-auto text-zinc-500">
        <Icon className="w-5 h-5" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-bold text-zinc-950">{meta.title}</p>
        <p className="text-xs text-zinc-500 max-w-sm mx-auto">{meta.description}</p>
      </div>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="px-4 py-2 rounded-full bg-zinc-950 text-white text-xs font-semibold cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
