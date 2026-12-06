"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, CheckSquare, Loader2, Mail, RefreshCw } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/Toast";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const toast = useToast();
  const initialEmail = searchParams.get("email") ?? "";
  const tokenHash = searchParams.get("token_hash");
  const typeParam = searchParams.get("type");
  const verifiedParam = searchParams.get("verified") === "1";
  const errorParam = searchParams.get("error");

  const [email, setEmail] = useState(initialEmail);
  const [verifying, setVerifying] = useState(Boolean(tokenHash));
  const [verified, setVerified] = useState(verifiedParam);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<string | null>(errorParam ?? null);
  const [isError, setIsError] = useState(Boolean(errorParam));

  useEffect(() => {
    if (!tokenHash) return;
    let active = true;
    async function verifyToken() {
      setVerifying(true);
      try {
        const supabase = createSupabaseBrowserClient();
        const otpType =
          typeParam === "email" || typeParam === "signup" ? typeParam : "signup";
        const { error } = await supabase.auth.verifyOtp({
          token_hash: tokenHash!,
          type: otpType,
        });
        if (!active) return;
        if (error) {
          setIsError(true);
          setMessage(error.message);
          toast.error(error.message);
        } else {
          setVerified(true);
          setIsError(false);
          toast.success("Email verified successfully!");
        }
      } catch (err) {
        if (active) {
          const msg = err instanceof Error ? err.message : "Verification failed.";
          setIsError(true);
          setMessage(msg);
          toast.error(msg);
        }
      } finally {
        if (active) setVerifying(false);
      }
    }
    void verifyToken();
    return () => {
      active = false;
    };
  }, [tokenHash, typeParam, toast]);

  async function handleResend(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setSending(true);
    setMessage(null);
    setIsError(false);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/verify-email`,
        },
      });
      if (error) {
        setIsError(true);
        setMessage(error.message);
        toast.error(error.message);
      } else {
        const okMsg = `Verification link sent to ${email.trim()}. Check your inbox.`;
        setMessage(okMsg);
        toast.success(okMsg);
      }
    } catch (err) {
      setIsError(true);
      const msg = err instanceof Error ? err.message : "Failed to resend email.";
      setMessage(msg);
      toast.error(msg);
    } finally {
      setSending(false);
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
            <span className="text-[11px] font-mono text-zinc-400">
              Email Verification
            </span>
          </div>

          {verifying ? (
            <div className="space-y-3 text-center py-6">
              <Loader2 className="w-8 h-8 text-zinc-950 animate-spin mx-auto" />
              <p className="text-sm font-semibold text-zinc-950">
                Verifying your email token...
              </p>
            </div>
          ) : verified ? (
            <div className="space-y-4 text-center py-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <h1 className="text-xl font-bold text-zinc-950">Email verified</h1>
              <p className="text-xs text-zinc-500">
                Your email is confirmed. Continue to your dashboard or finish onboarding.
              </p>
              <Link
                href="/app"
                className="inline-flex w-full justify-center py-2.5 rounded-full bg-zinc-950 text-white text-xs font-semibold"
              >
                Go to Dashboard →
              </Link>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-2xl bg-violet-100 text-violet-700 flex items-center justify-center">
                  <Mail className="w-5 h-5" />
                </div>
                <h1 className="text-2xl font-bold text-zinc-950">
                  Verify your work email
                </h1>
                <p className="text-xs text-zinc-500 leading-relaxed">
                  Click the confirmation link sent to your inbox to activate your isolated SettleFlow workspace.
                </p>
              </div>

              <form onSubmit={handleResend} className="space-y-3">
                <label className="block space-y-1 text-xs">
                  <span className="text-zinc-500 font-medium">Work email</span>
                  <input
                    id="verify-email"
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
                  disabled={sending}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${sending ? "animate-spin" : ""}`} />
                  {sending ? "Sending link..." : "Resend verification link"}
                </button>
              </form>

              <div className="text-center pt-1">
                <Link
                  href="/login"
                  className="text-xs font-semibold text-zinc-600 hover:text-zinc-950"
                >
                  Already verified? Sign in →
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f6f6f7] flex items-center justify-center text-xs text-zinc-500">
          Loading verification status...
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
