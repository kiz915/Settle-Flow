"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Bell, CheckCircle2, KeyRound, ShieldCheck } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface OrgProfile {
  id: string;
  name: string;
  slug: string;
  country: string;
  default_currency: string;
  business_type: string;
}

export default function VendorProfilePage() {
  const [org, setOrg] = useState<OrgProfile | null>(null);
  const [userEmail, setUserEmail] = useState<string>("");
  const [fullName, setFullName] = useState("");
  const [notifyBlockers, setNotifyBlockers] = useState(true);
  const [notifyApprovals, setNotifyApprovals] = useState(true);
  const [notifyPayments, setNotifyPayments] = useState(true);
  const [prefsMsg, setPrefsMsg] = useState<string | null>(null);

  // Supabase MFA TOTP
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [mfaFactorId, setMfaFactorId] = useState<string | null>(null);
  const [qrCodeUri, setQrCodeUri] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState("");
  const [mfaMsg, setMfaMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/v1/me", { cache: "no-store" });
        const json = res.ok
          ? ((await res.json()) as {
              data?: {
                user?: { email?: string };
                memberships?: Array<{ organizations?: OrgProfile }>;
              };
            })
          : null;
        if (json?.data?.user?.email) setUserEmail(json.data.user.email);
        const firstOrg = json?.data?.memberships?.[0]?.organizations ?? null;
        setOrg(firstOrg);

        const supabase = createSupabaseBrowserClient();
        const { data: userRes } = await supabase.auth.getUser();
        const meta = userRes.user?.user_metadata ?? {};
        if (typeof meta.full_name === "string") setFullName(meta.full_name);
        if (typeof meta.notify_blockers === "boolean") setNotifyBlockers(meta.notify_blockers);
        if (typeof meta.notify_approvals === "boolean") setNotifyApprovals(meta.notify_approvals);
        if (typeof meta.notify_payments === "boolean") setNotifyPayments(meta.notify_payments);

        const { data: factors } = await supabase.auth.mfa.listFactors();
        const verifiedTotp = factors?.totp?.find((f) => f.status === "verified");
        if (verifiedTotp) {
          setMfaEnabled(true);
          setMfaFactorId(verifiedTotp.id);
        }
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  async function handleSavePreferences(e: React.FormEvent) {
    e.preventDefault();
    setPrefsMsg(null);
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.updateUser({
      data: {
        full_name: fullName.trim(),
        notify_blockers: notifyBlockers,
        notify_approvals: notifyApprovals,
        notify_payments: notifyPayments,
      },
    });
    setPrefsMsg(error ? error.message : "Account preferences saved.");
  }

  async function handleStartMfa() {
    setMfaMsg(null);
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: "SettleFlow Authenticator",
    });
    if (error || !data) {
      setMfaMsg(error?.message ?? "Failed to start 2FA setup.");
      return;
    }
    setMfaFactorId(data.id);
    setQrCodeUri(data.totp.qr_code);
  }

  async function handleVerifyMfa(e: React.FormEvent) {
    e.preventDefault();
    if (!mfaFactorId || !totpCode.trim()) return;
    setMfaMsg(null);
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId: mfaFactorId,
      code: totpCode.trim(),
    });
    if (error) {
      setMfaMsg(error.message);
      return;
    }
    setMfaEnabled(true);
    setQrCodeUri(null);
    setTotpCode("");
    setMfaMsg("Two-factor authentication enabled.");
  }

  async function handleDisableMfa() {
    if (!mfaFactorId) return;
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.mfa.unenroll({ factorId: mfaFactorId });
    if (error) {
      setMfaMsg(error.message);
      return;
    }
    setMfaEnabled(false);
    setMfaFactorId(null);
    setMfaMsg("Two-factor authentication disabled.");
  }

  return (
    <div className="min-h-screen bg-white text-zinc-950 p-6 md:p-12">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/app"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-950 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Workspace
          </Link>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-700">
            <ShieldCheck className="w-3.5 h-3.5" />
            Dynamic Tenant Profile
          </span>
        </div>

        <div className="aurora-frame rounded-[2rem] p-4 sm:p-6">
          <div className="rounded-3xl bg-white border border-zinc-200/80 shadow-[var(--shadow-float)] overflow-hidden">
            <div className="relative h-32 overflow-hidden">
              <img
                src="/images/meadow-hills.jpg"
                alt="Pastel meadow hills"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              {loading ? (
                <p className="text-xs text-zinc-500">Loading organization profile...</p>
              ) : !org ? (
                <div className="space-y-3">
                  <h1 className="text-xl font-bold text-zinc-950">
                    Sign in to view your Vendor Readiness Profile
                  </h1>
                  <p className="text-xs text-zinc-500">
                    Each organization has its own isolated profile and private
                    Supabase Storage vault.
                  </p>
                  <Link
                    href="/login"
                    className="inline-block px-5 py-2.5 rounded-full bg-zinc-950 text-white text-xs font-semibold"
                  >
                    Sign in
                  </Link>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-100 pb-6">
                    <div>
                      <span className="text-xs font-bold text-violet-600">
                        SettleFlow+ Verified Organization
                      </span>
                      <h1 className="text-2xl font-bold text-zinc-950 mt-0.5">
                        {org.name}
                      </h1>
                      <p className="text-xs text-zinc-500 mt-1">
                        Owner: {userEmail} • Slug: <span className="font-mono">{org.slug}</span>
                      </p>
                    </div>

                    <span className="px-3 py-1.5 rounded-full bg-zinc-100 text-xs font-mono font-semibold text-zinc-800">
                      {org.country} / {org.default_currency}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl bg-slate-50 border border-zinc-200/70 space-y-2">
                      <span className="text-[10px] font-mono uppercase text-zinc-400">
                        Storage &amp; Isolation
                      </span>
                      <div className="flex items-center gap-2 text-xs text-emerald-700 font-semibold">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Private Org Bucket (`settleflow-private`)</span>
                      </div>
                      <p className="text-xs text-zinc-500">
                        Organization ID: <span className="font-mono">{org.id.slice(0, 8)}…</span>
                      </p>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 border border-zinc-200/70 space-y-2">
                      <span className="text-[10px] font-mono uppercase text-zinc-400">
                        Business Profile
                      </span>
                      <p className="text-xs text-zinc-700">
                        <strong>Type:</strong> {org.business_type}
                      </p>
                      <p className="text-xs text-zinc-700">
                        <strong>Default Currency:</strong> {org.default_currency}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-zinc-100">
                    <form onSubmit={handleSavePreferences} className="p-4 rounded-2xl bg-slate-50 border border-zinc-200/70 space-y-3 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-bold text-zinc-950">
                        <Bell className="w-3.5 h-3.5 text-violet-600" />
                        Profile &amp; Notifications
                      </span>
                      <input
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Your full name"
                        className="w-full px-3 py-2 rounded-xl bg-white border border-zinc-200"
                      />
                      <label className="flex items-center gap-2 text-zinc-700">
                        <input
                          type="checkbox"
                          checked={notifyBlockers}
                          onChange={(e) => setNotifyBlockers(e.target.checked)}
                        />
                        Alert on newly detected AR blockers
                      </label>
                      <label className="flex items-center gap-2 text-zinc-700">
                        <input
                          type="checkbox"
                          checked={notifyApprovals}
                          onChange={(e) => setNotifyApprovals(e.target.checked)}
                        />
                        Alert when draft approval is needed
                      </label>
                      <label className="flex items-center gap-2 text-zinc-700">
                        <input
                          type="checkbox"
                          checked={notifyPayments}
                          onChange={(e) => setNotifyPayments(e.target.checked)}
                        />
                        Alert on recorded payments
                      </label>
                      {prefsMsg && <p className="text-emerald-700">{prefsMsg}</p>}
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-full bg-zinc-950 text-white font-semibold cursor-pointer"
                      >
                        Save Preferences
                      </button>
                    </form>

                    <div className="p-4 rounded-2xl bg-slate-50 border border-zinc-200/70 space-y-3 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-bold text-zinc-950">
                        <KeyRound className="w-3.5 h-3.5 text-emerald-600" />
                        Two-Factor Authentication (2FA)
                      </span>
                      {mfaEnabled ? (
                        <div className="space-y-2">
                          <p className="text-emerald-700 font-semibold">
                            ✓ TOTP Authenticator is active on your account.
                          </p>
                          <button
                            type="button"
                            onClick={() => void handleDisableMfa()}
                            className="px-4 py-2 rounded-full bg-white border border-rose-200 text-rose-600 font-semibold cursor-pointer"
                          >
                            Disable 2FA
                          </button>
                        </div>
                      ) : qrCodeUri ? (
                        <form onSubmit={handleVerifyMfa} className="space-y-2">
                          <img src={qrCodeUri} alt="2FA QR Code" className="w-28 h-28 rounded-xl border border-zinc-200 bg-white p-1" />
                          <input
                            required
                            value={totpCode}
                            onChange={(e) => setTotpCode(e.target.value)}
                            placeholder="Enter 6-digit code"
                            className="w-full px-3 py-2 rounded-xl bg-white border border-zinc-200 font-mono"
                          />
                          <button
                            type="submit"
                            className="px-4 py-2 rounded-full bg-zinc-950 text-white font-semibold cursor-pointer"
                          >
                            Verify &amp; Enable
                          </button>
                        </form>
                      ) : (
                        <div className="space-y-2">
                          <p className="text-zinc-500">
                            Protect your organization ledger with TOTP authenticator verification.
                          </p>
                          <button
                            type="button"
                            onClick={() => void handleStartMfa()}
                            className="px-4 py-2 rounded-full bg-zinc-950 text-white font-semibold cursor-pointer"
                          >
                            Enable 2FA
                          </button>
                        </div>
                      )}
                      {mfaMsg && <p className="text-zinc-700">{mfaMsg}</p>}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
