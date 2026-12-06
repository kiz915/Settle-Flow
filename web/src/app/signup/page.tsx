"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckSquare, Lock } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/Toast";

export default function SignupPage() {
  const router = useRouter();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [orgName, setOrgName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error: signUpErr } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/verify-email`,
          data: { full_name: orgName.trim() },
        },
      });

      if (signUpErr) {
        setError(signUpErr.message);
        toast.error(signUpErr.message);
        return;
      }

      if (data.session) {
        toast.success("Account created! Setting up your workspace...");
        router.push("/onboarding");
        router.refresh();
      } else {
        toast.info("Verification email sent. Check your inbox.");
        router.push(`/auth/verify-email?email=${encodeURIComponent(email.trim())}`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to sign up.";
      setError(msg);
      toast.error(msg);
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
              Start Free Pilot
            </span>
          </div>

          <div>
            <h1 className="text-2xl font-bold text-zinc-950">Create your account</h1>
            <p className="text-xs text-zinc-500 mt-1">
              Isolated tenant database with human-approved AR outreach.
            </p>
          </div>

          <form onSubmit={handleSignup} className="space-y-3.5">
            <label className="block space-y-1 text-xs">
              <span className="text-zinc-500 font-medium">Company or Full Name</span>
              <input
                id="signup-name"
                required
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder="TechNova Solutions"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200 text-zinc-950 focus:outline-none focus:border-zinc-950"
              />
            </label>

            <label className="block space-y-1 text-xs">
              <span className="text-zinc-500 font-medium">Work email</span>
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="founder@company.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200 text-zinc-950 focus:outline-none focus:border-zinc-950"
              />
            </label>

            <label className="block space-y-1 text-xs">
              <span className="text-zinc-500 font-medium">Password (8+ chars)</span>
              <input
                id="signup-password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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
              className="w-full py-2.5 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              {loading ? "Creating account..." : "Create account"}
            </button>
          </form>

          <p className="text-center text-xs text-zinc-500">
            Already have an account?{" "}
            <Link href="/login" className="text-zinc-950 font-semibold underline underline-offset-2">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
