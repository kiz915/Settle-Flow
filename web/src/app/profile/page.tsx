"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Bell, CheckCircle2, KeyRound, ShieldCheck } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/Toast";

interface OrgProfile {
  id: string;
  name: string;
  slug: string;
  country: string;
  default_currency: string;
  business_type: string;
  plan?: string;
  billing_status?: string;
}

export default function VendorProfilePage() {
  const toast = useToast();
  const [org, setOrg] = useState<OrgProfile | null>(null);
  const [userEmail, setUserEmail] = useState<string>("");
  const [fullName, setFullName] = useState("");
  const [notifyBlockers, setNotifyBlockers] = useState(true);
  const [notifyApprovals, setNotifyApprovals] = useState(true);
  const [notifyPayments, setNotifyPayments] = useState(true);
  const [savingPrefs, setSavingPrefs] = useState(false);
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
        const orgList = (json?.data?.memberships ?? [])
          .map((m) => m.organizations)
          .filter((o): o is OrgProfile => Boolean(o));
        const savedOrgId =
          typeof window !== "undefined"
            ? localStorage.getItem("settleflow_last_org_id")
            : null;
        const firstOrg = orgList.find((o) => o.id === savedOrgId) ?? orgList[0] ?? null;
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
    setSavingPrefs(true);
    setPrefsMsg(null);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase.auth.updateUser({
        data: {
          full_name: fullName.trim(),
          notify_blockers: notifyBlockers,
          notify_approvals: notifyApprovals,
          notify_payments: notifyPayments,
        },
      });
      if (error) {
        setPrefsMsg(error.message);
        toast.error(error.message);
        return;
      }
      const meta = data.user?.user_metadata ?? {};
      if (typeof meta.full_name === "string") setFullName(meta.full_name);
      if (typeof meta.notify_blockers === "boolean") setNotifyBlockers(meta.notify_blockers);
      if (typeof meta.notify_approvals === "boolean") setNotifyApprovals(meta.notify_approvals);
      if (typeof meta.notify_payments === "boolean") setNotifyPayments(meta.notify_payments);
      setPrefsMsg("Preferences saved.");
      toast.success("Account preferences saved.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to save preferences.";
      setPrefsMsg(msg);
      toast.error(msg);
    } finally {
      setSavingPrefs(false);
    }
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
                      <p className="text-xs text-zinc-700">
                        <strong>Plan:</strong>{" "}
                        <span className="font-mono uppercase">{org.plan ?? "trial"}</span>{" "}
                        ({org.billing_status ?? "trialing"})
                      </p>
                      {(org.plan ?? "trial") === "trial" && (
                        <Link
                          href="/checkout"
                          className="inline-block mt-1 px-3 py-1 rounded-full bg-zinc-950 text-white text-[11px] font-semibold"
                        >
                          Upgrade Plan →
                        </Link>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-zinc-100">
                    <form
                      onSubmit={handleSavePreferences}
                      className="p-5 rounded-3xl bg-slate-50/80 border border-zinc-200/80 flex flex-col justify-between gap-4 text-xs"
                    >
                      <div className="space-y-3.5">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-2 font-bold text-zinc-950 text-sm">
                            <span className="w-7 h-7 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center">
                              <Bell className="w-3.5 h-3.5" />
                            </span>
                            Profile &amp; Notifications
                          </span>
                          {prefsMsg && (
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-semibold text-emerald-700">
                              {prefsMsg}
                            </span>
                          )}
                        </div>

                        <label className="block space-y-1">
                          <span className="text-[11px] font-medium text-zinc-500">
                            Display name
                          </span>
                          <input
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="Your full name"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-zinc-200 text-zinc-950 focus:outline-none focus:border-zinc-950"
                          />
                        </label>

                        <div className="space-y-2 pt-1">
                          {[
                            {
                              label: "Newly detected AR blockers",
                              checked: notifyBlockers,
                              onToggle: () => setNotifyBlockers((v) => !v),
                            },
                            {
                              label: "Draft approval required",
                              checked: notifyApprovals,
                              onToggle: () => setNotifyApprovals((v) => !v),
                            },
                            {
                              label: "Recorded customer payments",
                              checked: notifyPayments,
                              onToggle: () => setNotifyPayments((v) => !v),
                            },
                          ].map((item) => (
                            <button
                              key={item.label}
                              type="button"
                              role="switch"
                              aria-checked={item.checked}
                              onClick={item.onToggle}
                              className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white border border-zinc-200/80 text-left cursor-pointer"
                            >
                              <span className="text-zinc-700 font-medium">{item.label}</span>
                              <span
                                className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center ${
                                  item.checked ? "bg-zinc-950 justify-end" : "bg-zinc-200 justify-start"
                                }`}
                              >
                                <span
                                  className={`w-4 h-4 rounded-full ${
                                    item.checked ? "bg-[#c5f542]" : "bg-white"
                                  }`}
                                />
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={savingPrefs}
                        className="w-full py-2.5 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white font-semibold transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {savingPrefs ? "Saving..." : "Save Preferences"}
                      </button>
                    </form>

                    <div className="p-5 rounded-3xl bg-slate-50/80 border border-zinc-200/80 flex flex-col justify-between gap-4 text-xs">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-2 font-bold text-zinc-950 text-sm">
                            <span className="w-7 h-7 rounded-xl bg-[#c5f542] text-zinc-950 flex items-center justify-center">
                              <KeyRound className="w-3.5 h-3.5" />
                            </span>
                            Two-Factor Auth (2FA)
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold border ${
                              mfaEnabled
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-white text-zinc-500 border-zinc-200"
                            }`}
                          >
                            {mfaEnabled ? "Active" : "Optional"}
                          </span>
                        </div>

                        {mfaEnabled ? (
                          <p className="text-emerald-700 font-medium leading-relaxed">
                            ✓ TOTP Authenticator is active on your account and protects ledger approvals.
                          </p>
                        ) : qrCodeUri ? (
                          <form id="mfa-verify-form" onSubmit={handleVerifyMfa} className="space-y-2.5">
                            <img
                              src={qrCodeUri}
                              alt="2FA QR Code"
                              className="w-28 h-28 rounded-xl border border-zinc-200 bg-white p-1"
                            />
                            <input
                              required
                              value={totpCode}
                              onChange={(e) => setTotpCode(e.target.value)}
                              placeholder="Enter 6-digit code"
                              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-zinc-200 font-mono"
                            />
                          </form>
                        ) : (
                          <div className="space-y-2 text-zinc-500 leading-relaxed">
                            <p>
                              Protect your organization ledger, approvals, and private document vault with TOTP authenticator verification.
                            </p>
                            <ul className="space-y-1 text-[11px] text-zinc-600">
                              <li>• Works with Google Authenticator, 1Password, or Authy</li>
                              <li>• Enforced via Supabase MFA challenge verification</li>
                            </ul>
                          </div>
                        )}
                        {mfaMsg && <p className="text-zinc-700 font-medium">{mfaMsg}</p>}
                      </div>

                      {mfaEnabled ? (
                        <button
                          type="button"
                          onClick={() => void handleDisableMfa()}
                          className="w-full py-2.5 rounded-full bg-white border border-rose-200 hover:bg-rose-50 text-rose-600 font-semibold cursor-pointer"
                        >
                          Disable 2FA
                        </button>
                      ) : qrCodeUri ? (
                        <button
                          type="submit"
                          form="mfa-verify-form"
                          className="w-full py-2.5 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white font-semibold cursor-pointer"
                        >
                          Verify &amp; Enable 2FA
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleStartMfa()}
                          className="w-full py-2.5 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white font-semibold cursor-pointer"
                        >
                          Enable 2FA
                        </button>
                      )}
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
