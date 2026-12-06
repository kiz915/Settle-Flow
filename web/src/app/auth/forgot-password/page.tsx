"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckSquare, KeyRound } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    setIsError(false);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/callback?next=/auth/reset-password`,
      });
      if (error) {
        setIsError(true);
        setMessage(error.message);
      } else {
        setMessage(
          `Password reset link sent to ${email.trim()}. Open the link in your email to set a new password.`
        );
      }
    } catch (err) {
      setIsError(true);
      setMessage(err instanceof Error ? err.message : "Failed to send reset link.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f6f6f7] flex items-center justify-center p-4">
      <div className="aurora-frame rounded-[2rem] p-4 w-full max-w-md">
        <div className="rounded-3xl bg-white border border-zinc-200/80 p-7 shadow-[var(--shadow-float)] space-y-6">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-[#c5f542] flex items-center justify-center text-zinc-950">
                <CheckSquare className="w-4 h-4" />
              </span>
              <span className="font-bold text-base text-zinc-950">SettleFlow</span>
            </Link>
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-zinc-400">
              <KeyRound className="w-3 h-3" />
              Password Reset
            </span>
          </div>

          <div>
            <h1 className="text-2xl font-bold text-zinc-950">
              Reset your password
            </h1>
            <p className="text-xs text-zinc-500 mt-1">
              Enter your work email and we&apos;ll send a secure recovery link.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <label className="block space-y-1 text-xs">
              <span className="text-zinc-500 font-medium">Work email</span>
              <input
                id="forgot-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="founder@agency.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200 text-zinc-950 focus:outline-none focus:border-zinc-950"
              />
            </label>

            {message && (
              <p
                className={`text-xs rounded-xl px-3 py-2 border ${
                  isError
                    ? "text-rose-600 bg-rose-50 border-rose-200"
                    : "text-emerald-700 bg-emerald-50 border-emerald-200"
                }`}
              >
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {loading ? "Sending recovery link..." : "Send reset link"}
            </button>
          </form>

          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-600 hover:text-zinc-950"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
