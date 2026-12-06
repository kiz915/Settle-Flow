"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { captureException } from "@/lib/observability";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    captureException(error, { boundary: "global", digest: error.digest });
  }, [error]);
  return (
    <div className="min-h-screen bg-[#f6f6f7] flex items-center justify-center p-4">
      <div className="max-w-md w-full rounded-3xl bg-white border border-zinc-200 p-7 text-center space-y-4 shadow-[var(--shadow-card)]">
        <h1 className="text-xl font-bold text-zinc-950">Something went wrong</h1>
        <p className="text-xs text-zinc-500">
          {error.message || "An unexpected error occurred while rendering this view."}
        </p>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="px-4 py-2 rounded-full bg-zinc-950 text-white text-xs font-semibold cursor-pointer"
          >
            Try again
          </button>
          <Link
            href="/"
            className="px-4 py-2 rounded-full bg-zinc-100 text-zinc-800 text-xs font-semibold"
          >
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
