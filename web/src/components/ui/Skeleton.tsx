"use client";

import { cn } from "@/lib/utils";

export function Skeleton({
  className,
  width = "100%",
  height = "1rem",
  radius = "rounded-xl",
  style,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  width?: string;
  height?: string;
  radius?: string;
}) {
  return (
    <div
      className={cn(radius, "bg-zinc-200/65 animate-pulse", className)}
      style={{ width, height, ...style }}
      {...props}
    />
  );
}

export function InvoiceRowSkeleton() {
  return (
    <div className="grid grid-cols-12 items-center py-3.5 px-4 divide-x divide-zinc-100 space-x-4">
      <Skeleton className="col-span-5 h-4 w-3/4" />
      <Skeleton className="col-span-2 h-4 w-1/2 font-mono" />
      <div className="col-span-3 flex items-center gap-2">
        <Skeleton className="w-8 h-4 font-mono" />
        <Skeleton className="flex-1 h-1.5 rounded-full" />
      </div>
      <Skeleton className="col-span-2 h-4 w-1/2 font-mono text-right" />
    </div>
  );
}

export function InvoiceTableSkeleton({ rows = 5 }) {
  return (
    <div className="divide-y divide-zinc-100">
      {Array.from({ length: rows }).map((_, i) => (
        <InvoiceRowSkeleton key={i} />
      ))}
    </div>
  );
}

export function ClientRowSkeleton() {
  return (
    <div className="grid grid-cols-12 items-center py-3.5 px-4 divide-x divide-zinc-100 space-x-4">
      <Skeleton className="col-span-3 h-4 w-3/4" />
      <Skeleton className="col-span-2 h-4 w-1/2 font-mono" />
      <Skeleton className="col-span-2 h-4 w-1/2" />
      <Skeleton className="col-span-2 h-4 w-1/2 font-mono" />
      <Skeleton className="col-span-2 h-4 w-1/2 text-right font-mono font-semibold" />
      <Skeleton className="col-span-1 h-4 w-1/2 text-right" />
    </div>
  );
}

export function ClientTableSkeleton({ rows = 5 }) {
  return (
    <div className="divide-y divide-zinc-100">
      {Array.from({ length: rows }).map((_, i) => (
        <ClientRowSkeleton key={i} />
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5, variant = "invoice" }) {
  if (variant === "client") {
    return <ClientTableSkeleton rows={rows} />;
  }
  return <InvoiceTableSkeleton rows={rows} />;
}

export function StatCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("rounded-3xl bg-white border border-zinc-200/80 p-6 shadow-[var(--shadow-card)] space-y-4", className)}>
      <Skeleton className="h-4 w-1/4" />
      <Skeleton className="h-10 w-1/3 font-mono" />
      <Skeleton className="h-3 w-1/2" />
      <div className="space-y-2 pt-2">
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-full" />
      </div>
    </div>
  );
}

export function DashboardStatsSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <StatCardSkeleton className="lg:col-span-5" />
      <div className="lg:col-span-7 flex flex-col gap-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <StatCardSkeleton className="min-h-[168px]" />
          <StatCardSkeleton className="min-h-[168px]" />
        </div>
        <StatCardSkeleton />
      </div>
    </div>
  );
}

export function ApprovalQueueSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left Queue List */}
      <div className="lg:col-span-4 space-y-2.5">
        <div className="flex items-center justify-between px-1 mb-2">
          <Skeleton className="h-4 w-1/3 font-mono" />
          <Skeleton className="h-3 w-1/4" />
        </div>
        <div className="space-y-2 max-h-[680px] overflow-y-auto pr-1">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="w-full text-left p-4 rounded-2xl border bg-white border-zinc-200/80"
            >
              <div className="flex items-center justify-between gap-2">
                <Skeleton className="h-5 w-1/2 font-semibold" />
                <Skeleton className="h-5 w-1/4 font-mono font-semibold shrink-0" />
              </div>
              <div className="flex items-center justify-between mt-2">
                <Skeleton className="h-3 w-1/3 font-mono" />
                <Skeleton className="h-4 w-1/4 font-semibold" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right Thread + Checklist + Draft */}
      <div className="lg:col-span-8 rounded-3xl bg-white border border-zinc-200/80 shadow-[var(--shadow-card)] overflow-hidden flex flex-col">
        <div className="p-5 border-b border-zinc-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
          <div>
            <Skeleton className="h-6 w-1/3 font-bold" />
            <Skeleton className="h-3 w-1/4 font-mono mt-1" />
            <Skeleton className="h-5 w-1/4 mt-2" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-7 w-1/3 font-mono font-bold" />
            <Skeleton className="h-7 w-1/4" />
          </div>
        </div>

        {/* Checklist */}
        <div className="px-5 py-3.5 border-b border-zinc-100 bg-slate-50/40 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Skeleton className="h-3 w-1/4 font-mono" />
              <Skeleton className="h-5 w-1/4" />
            </div>
            <Skeleton className="h-4 w-1/5 font-mono" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full rounded-xl border" />
            ))}
          </div>
        </div>

        {/* Thread History */}
        <div className="p-5 space-y-3 max-h-52 overflow-y-auto border-b border-zinc-100 bg-slate-50/40">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="p-3.5 rounded-2xl border bg-white"
            >
              <div className="flex items-center justify-between mb-1">
                <Skeleton className="h-3 w-1/3 font-semibold" />
                <Skeleton className="h-3 w-1/6" />
              </div>
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          ))}
        </div>

        {/* Simulate Bar */}
        <div className="px-5 py-2.5 border-b border-zinc-100 bg-white flex flex-wrap items-center gap-2">
          <Skeleton className="h-3 w-1/4 font-mono" />
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-6 w-1/5 rounded-full" />
          ))}
        </div>

        {/* Draft Editor */}
        <div className="p-5 space-y-3.5 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-1/3" />
              <Skeleton className="h-5 w-1/4" />
            </div>
            <div className="flex items-center gap-1 bg-zinc-100 p-1 rounded-full">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-5 w-1/5 rounded-full" />
              ))}
            </div>
          </div>
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <Skeleton className="h-10 w-1/4 rounded-full" />
            <Skeleton className="h-10 w-1/3 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function OnboardingStepSkeleton() {
  return (
    <div className="rounded-3xl bg-white border border-zinc-200/80 p-7 shadow-[var(--shadow-float)] space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-6 w-1/3 font-bold" />
        <Skeleton className="h-5 w-1/5 font-mono" />
      </div>
      <div className="grid grid-cols-4 gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full rounded-xl border" />
        ))}
      </div>
      <div className="space-y-4">
        <Skeleton className="h-10 w-full rounded-xl" />
        <div className="grid grid-cols-2 gap-3">
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-10 w-full rounded-xl" />
        </div>
        <Skeleton className="h-10 w-full rounded-xl" />
        <div className="grid grid-cols-2 gap-3">
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-10 w-full rounded-xl" />
        </div>
      </div>
      <Skeleton className="h-12 w-full rounded-full" />
    </div>
  );
}

export function WorkspaceLoadingSkeleton() {
  return (
    <div className="min-h-screen bg-[#f6f6f7]">
      {/* Corebit Top Nav Skeleton */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-zinc-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Skeleton className="w-8 h-8" radius="rounded-xl" width="2rem" height="2rem" />
            <Skeleton className="h-5" width="5.5rem" />
            <Skeleton className="hidden sm:block h-5" radius="rounded-full" width="5rem" />
          </div>
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-8" radius="rounded-full" width="8.5rem" />
            <Skeleton className="hidden sm:block h-8" radius="rounded-full" width="5rem" />
            <Skeleton className="h-8" radius="rounded-full" width="5.5rem" />
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Hero Split Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-4">
            <Skeleton className="h-6" radius="rounded-full" width="12rem" />
            <Skeleton className="h-10" width="14rem" />
            <Skeleton className="h-4" width="75%" />
            <div className="flex items-center gap-2.5 pt-1">
              <Skeleton className="h-9" radius="rounded-full" width="8.5rem" />
              <Skeleton className="h-9" radius="rounded-full" width="7.5rem" />
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-gradient-to-br from-sky-200/70 via-indigo-200/70 to-violet-200/70 p-6 space-y-6 animate-pulse">
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <div className="h-3.5 w-28 rounded-lg bg-white/60" />
                  <div className="h-3 w-24 rounded-lg bg-white/50" />
                </div>
                <div className="h-5 w-12 rounded-full bg-white/60" />
              </div>
              <div className="h-11 w-40 rounded-xl bg-white/60" />
            </div>
          </div>
        </div>

        {/* Tab Bar + Search Skeleton */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200/80 pb-3">
          <div className="flex items-center gap-6 overflow-x-auto">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-4" width="5.25rem" />
            ))}
          </div>
          <Skeleton className="h-9" radius="rounded-full" width="18rem" />
        </div>

        {/* Overview 5/7 Split Skeleton */}
        <DashboardStatsSkeleton />
      </main>
    </div>
  );
}