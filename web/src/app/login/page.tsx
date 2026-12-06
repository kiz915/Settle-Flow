"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckSquare, Lock } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const resetSuccess = searchParams.get("reset") === "success";
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setStatus(null);

    try {
      const supabase = createSupabaseBrowserClient();
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
          },
        });
        if (error) {
          setStatus(error.message);
        } else if (data.session) {
          router.push("/onboarding");
          router.refresh();
        } else {
          router.push(`/auth/verify-email?email=${encodeURIComponent(email)}`);
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) {
          setStatus(error.message);
        } else {
          const meRes = await fetch("/api/v1/me", { cache: "no-store" });
          const meJson = meRes.ok
            ? ((await meRes.json()) as {
                data?: { memberships?: Array<{ organization_id?: string }> };
              })
            : null;
          const hasOrg = (meJson?.data?.memberships?.length ?? 0) > 0;
          router.push(hasOrg ? "/app" : "/onboarding");
          router.refresh();
        }
      }
    } catch (err) {
      setStatus(
        err instanceof Error
          ? err.message
          : "Configure NEXT_PUBLIC_SUPABASE_URL & KEY in .env.local first."
      );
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
              <Lock className="w-3 h-3" />
              Supabase Auth
            </span>
          </div>

          <div>
            <h1 className="text-2xl font-bold text-zinc-950">
              {mode === "signin" ? "Sign in to workspace" : "Create account"}
            </h1>
            <p className="text-xs text-zinc-500 mt-1">
              Multi-tenant organization access with Row Level Security.
            </p>
          </div>

          {resetSuccess && (
            <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
              Password updated successfully. Sign in with your new password.
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <label className="block space-y-1 text-xs">
              <span className="text-zinc-500 font-medium">Work email</span>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="founder@company.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200 text-zinc-950 focus:outline-none focus:border-zinc-950"
              />
            </label>

            <div className="space-y-1 text-xs">
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className="text-zinc-500 font-medium">
                  Password
                </label>
                {mode === "signin" && (
                  <Link
                    href="/auth/forgot-password"
                    className="text-[11px] font-medium text-zinc-500 hover:text-zinc-950 underline underline-offset-2"
                  >
                    Forgot password?
                  </Link>
                )}
              </div>
              <input
                id="login-password"
                type="password"
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200 text-zinc-950 focus:outline-none focus:border-zinc-950"
              />
            </div>

            {status && (
              <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                {status}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              {loading
                ? "Authenticating..."
                : mode === "signin"
                  ? "Sign in"
                  : "Create account"}
            </button>
          </form>

          <div className="text-center text-xs text-zinc-500">
            {mode === "signin" ? (
              <button
                type="button"
                onClick={() => setMode("signup")}
                className="hover:text-zinc-950 underline underline-offset-2 cursor-pointer"
              >
                Need an account? Sign up
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setMode("signin")}
                className="hover:text-zinc-950 underline underline-offset-2 cursor-pointer"
              >
                Already have an account? Sign in
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f6f6f7] flex items-center justify-center text-xs text-zinc-500">
          Loading sign in...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
