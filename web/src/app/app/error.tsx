"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { captureException } from "@/lib/observability";

export default function WorkspaceError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    captureException(error, { boundary: "workspace", digest: error.digest });
  }, [error]);
  return (
    <div className="min-h-screen bg-[#f6f6f7] flex items-center justify-center p-4">
      <div className="max-w-md w-full rounded-3xl bg-white border border-zinc-200 p-7 text-center space-y-4 shadow-[var(--shadow-card)]">
        <h2 className="text-lg font-bold text-zinc-950">
          Workspace connection interrupted
        </h2>
        <p className="text-xs text-rose-600">
          {error.message || "Unable to load workspace data."}
        </p>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="px-4 py-2 rounded-full bg-zinc-950 text-white text-xs font-semibold cursor-pointer"
          >
            Retry
          </button>
          <Link
            href="/onboarding"
            className="px-4 py-2 rounded-full bg-zinc-100 text-zinc-800 text-xs font-semibold"
          >
            Onboarding
          </Link>
        </div>
      </div>
    </div>
  );
}
