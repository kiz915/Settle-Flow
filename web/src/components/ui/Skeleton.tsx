import React from "react";

export function StatCardSkeleton() {
  return (
    <div className="rounded-3xl bg-white border border-zinc-200/80 p-6 space-y-4 animate-pulse">
      <div className="h-3.5 w-28 bg-zinc-200 rounded-full" />
      <div className="h-9 w-36 bg-zinc-200 rounded-xl" />
      <div className="h-3 w-24 bg-zinc-100 rounded-full" />
    </div>
  );
}

export function InvoiceRowSkeleton() {
  return (
    <div className="grid grid-cols-12 items-center py-3 gap-3 animate-pulse">
      <div className="col-span-3 h-4 bg-zinc-200 rounded-lg" />
      <div className="col-span-3 h-4 bg-zinc-100 rounded-lg" />
      <div className="col-span-2 h-4 bg-zinc-200 rounded-lg" />
      <div className="col-span-2 h-4 bg-zinc-100 rounded-lg" />
      <div className="col-span-2 h-6 bg-zinc-200 rounded-full" />
    </div>
  );
}

export function ClientRowSkeleton() {
  return (
    <div className="flex items-center justify-between py-3 px-4 rounded-2xl bg-slate-50 border border-zinc-200/60 animate-pulse">
      <div className="space-y-1.5">
        <div className="h-4 w-36 bg-zinc-200 rounded-lg" />
        <div className="h-3 w-24 bg-zinc-100 rounded-lg" />
      </div>
      <div className="h-6 w-20 bg-zinc-200 rounded-full" />
    </div>
  );
}

export function TableSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="rounded-3xl bg-white border border-zinc-200/80 p-6 divide-y divide-zinc-100">
      {Array.from({ length: rows }).map((_, i) => (
        <InvoiceRowSkeleton key={i} />
      ))}
    </div>
  );
}
