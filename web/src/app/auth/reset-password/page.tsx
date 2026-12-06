"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, CheckSquare, ShieldCheck } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [hasSession, setHasSession] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function checkRecoverySession() {
      const supabase = createSupabaseBrowserClient();
      const { data } = await supabase.auth.getSession();
      setHasSession(Boolean(data.session));
    }
    void checkRecoverySession();
  }, []);

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error: updateErr } = await supabase.auth.updateUser({ password });
      if (updateErr) {
        setError(updateErr.message);
        return;
      }
      setDone(true);
      setTimeout(() => {
        router.replace("/app");
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update password.");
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
              <ShieldCheck className="w-3 h-3" />
              New Password
            </span>
          </div>

          {hasSession === null ? (
            <p className="text-xs text-zinc-500">Validating reset token...</p>
          ) : !hasSession ? (
            <div className="space-y-3">
              <h1 className="text-xl font-bold text-zinc-950">
                Reset link expired or missing
              </h1>
              <p className="text-xs text-zinc-500">
                Please request a new password reset link from your work email.
              </p>
              <Link
                href="/auth/forgot-password"
                className="inline-flex w-full justify-center py-2.5 rounded-full bg-zinc-950 text-white text-xs font-semibold"
              >
                Request new reset link
              </Link>
            </div>
          ) : done ? (
            <div className="space-y-3 text-center py-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <h1 className="text-xl font-bold text-zinc-950">Password updated</h1>
              <p className="text-xs text-zinc-500">
                Redirecting you to your workspace...
              </p>
            </div>
          ) : (
            <form onSubmit={handleUpdate} className="space-y-3.5">
              <div>
                <h1 className="text-2xl font-bold text-zinc-950">
                  Set a new password
                </h1>
                <p className="text-xs text-zinc-500 mt-1">
                  Choose a strong password of at least 8 characters.
                </p>
              </div>

              <label className="block space-y-1 text-xs">
                <span className="text-zinc-500 font-medium">New password</span>
                <input
                  id="new-password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200 text-zinc-950 focus:outline-none focus:border-zinc-950"
                />
              </label>

              <label className="block space-y-1 text-xs">
                <span className="text-zinc-500 font-medium">Confirm password</span>
                <input
                  id="confirm-password"
                  type="password"
                  required
                  minLength={8}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200 text-zinc-950 focus:outline-none focus:border-zinc-950"
                />
              </label>

              {error && (
                <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {loading ? "Updating password..." : "Update password"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
