"use client";

import React from "react";
import Link from "next/link";

export default function ResetPasswordError({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-[#f6f6f7] flex items-center justify-center p-4">
      <div className="max-w-md w-full rounded-3xl bg-white border border-zinc-200 p-7 text-center space-y-4">
        <h1 className="text-lg font-bold text-zinc-950">Password reset error</h1>
        <p className="text-xs text-rose-600">{error.message}</p>
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="px-4 py-2 rounded-full bg-zinc-950 text-white text-xs font-semibold cursor-pointer"
          >
            Try again
          </button>
          <Link
            href="/auth/forgot-password"
            className="px-4 py-2 rounded-full bg-zinc-100 text-zinc-800 text-xs font-semibold"
          >
            Request new link
          </Link>
        </div>
      </div>
    </div>
  );
}
