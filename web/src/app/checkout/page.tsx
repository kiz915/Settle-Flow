"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Check, CheckSquare, Lock, ShieldCheck } from "lucide-react";
import { useToast } from "@/components/ui/Toast";

const PLANS = {
  pro: { name: "Pro", monthlyUsd: 99, annualUsd: 79, monthlyInr: 8250, annualInr: 6600 },
  team: { name: "Team", monthlyUsd: 249, annualUsd: 199, monthlyInr: 20625, annualInr: 16500 },
} as const;

interface OrgOption {
  id: string;
  name: string;
  plan?: string;
  billing_status?: string;
}

function CheckoutContent() {
  const searchParams = useSearchParams();
  const toast = useToast();

  const initialPlan = searchParams.get("plan") === "pro" ? "pro" : "team";
  const initialBilling = searchParams.get("billing") === "annual" ? "annual" : "monthly";
  const initialCurrency = searchParams.get("currency") === "INR" ? "INR" : "USD";

  const [plan, setPlan] = useState<"pro" | "team">(initialPlan);
  const [billing, setBilling] = useState<"monthly" | "annual">(initialBilling);
  const [currency, setCurrency] = useState<"USD" | "INR">(initialCurrency);

  const [authChecked, setAuthChecked] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [orgs, setOrgs] = useState<OrgOption[]>([]);
  const [selectedOrgId, setSelectedOrgId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/me", { cache: "no-store" })
      .then(async (res) => {
        if (!active) return;
        if (res.status === 401) {
          setSignedIn(false);
          return;
        }
        setSignedIn(true);
        const json = (await res.json()) as {
          data?: { memberships?: Array<{ organizations?: OrgOption | null }> };
        };
        const list = (json.data?.memberships ?? [])
          .map((m) => m.organizations)
          .filter((o): o is OrgOption => Boolean(o));
        setOrgs(list);
        if (list[0]) {
          const saved =
            typeof window !== "undefined"
              ? localStorage.getItem("settleflow_last_org_id")
              : null;
          const match = list.find((o) => o.id === saved) ?? list[0];
          setSelectedOrgId(match.id);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setAuthChecked(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const selected = PLANS[plan];
  const price =
    currency === "USD"
      ? billing === "annual"
        ? selected.annualUsd
        : selected.monthlyUsd
      : billing === "annual"
        ? selected.annualInr
        : selected.monthlyInr;

  const formatted =
    currency === "USD"
      ? `$${price.toLocaleString("en-US")}`
      : `₹${price.toLocaleString("en-IN")}`;

  async function handleCheckout() {
    if (!selectedOrgId) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/v1/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          org_id: selectedOrgId,
          plan,
          billing,
          currency,
        }),
      });
      const json = (await res.json()) as {
        data?: { checkout_url?: string };
        error?: { message?: string };
      };
      if (!res.ok || !json.data?.checkout_url) {
        const msg =
          json.error?.message ??
          "Payment could not be started. Plan remains unchanged.";
        setErrorMsg(msg);
        toast.error(msg);
        return;
      }
      window.location.href = json.data.checkout_url;
    } catch {
      setErrorMsg("Network error starting payment session.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f6f6f7] flex items-center justify-center p-4">
      <div className="aurora-frame rounded-[2rem] p-4 w-full max-w-lg">
        <div className="rounded-3xl bg-white border border-zinc-200/80 p-7 shadow-[var(--shadow-float)] space-y-6">
          <div className="flex items-center justify-between">
            <Link
              href="/#pricing"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-950"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to pricing
            </Link>
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-700">
              <ShieldCheck className="w-3.5 h-3.5" />
              Webhook-Verified Billing
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-[#c5f542] flex items-center justify-center text-zinc-950">
              <CheckSquare className="w-4 h-4" />
            </span>
            <div>
              <h1 className="text-xl font-bold text-zinc-950">
                Upgrade to SettleFlow {selected.name}
              </h1>
              <p className="text-xs text-zinc-500">
                Paid plans activate only after verified payment confirmation.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            {(["pro", "team"] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPlan(p)}
                className={`py-2.5 rounded-2xl border font-semibold cursor-pointer ${
                  plan === p
                    ? "bg-zinc-950 text-white border-zinc-950"
                    : "bg-slate-50 text-zinc-700 border-zinc-200"
                }`}
              >
                {PLANS[p].name}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="inline-flex p-1 rounded-full bg-zinc-100">
              {(["monthly", "annual"] as const).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBilling(b)}
                  className={`px-3 py-1 rounded-full font-semibold capitalize cursor-pointer ${
                    billing === b ? "bg-white text-zinc-950 shadow-xs" : "text-zinc-500"
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
            <div className="inline-flex p-1 rounded-full bg-zinc-100 font-mono">
              {(["USD", "INR"] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCurrency(c)}
                  className={`px-3 py-1 rounded-full font-semibold cursor-pointer ${
                    currency === c ? "bg-white text-zinc-950 shadow-xs" : "text-zinc-500"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-zinc-200/80 space-y-2">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-medium text-zinc-500">Plan total</span>
              <span className="font-mono text-2xl font-bold text-zinc-950">
                {formatted}
                <span className="text-xs font-normal text-zinc-500">/month</span>
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              Includes unlimited invoices, RLS isolation, and human-approved drafts.
            </p>
          </div>

          {!authChecked ? (
            <p className="text-xs text-zinc-500 text-center">Checking account...</p>
          ) : !signedIn ? (
            <div className="space-y-2">
              <Link
                href="/login"
                className="w-full py-3 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5" />
                Sign in to Subscribe →
              </Link>
              <p className="text-[11px] text-center text-zinc-500">
                New to SettleFlow?{" "}
                <Link href="/signup" className="underline font-semibold text-zinc-900">
                  Create account (14-day trial)
                </Link>
              </p>
            </div>
          ) : orgs.length === 0 ? (
            <Link
              href="/onboarding"
              className="w-full py-3 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold flex items-center justify-center"
            >
              Create Company Workspace First →
            </Link>
          ) : (
            <div className="space-y-3">
              <label className="block space-y-1 text-xs">
                <span className="text-zinc-500 font-medium">Organization to upgrade</span>
                <select
                  value={selectedOrgId}
                  onChange={(e) => setSelectedOrgId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200 text-zinc-950"
                >
                  {orgs.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name} (Current: {o.plan ?? "trial"})
                    </option>
                  ))}
                </select>
              </label>

              {errorMsg && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  {errorMsg}
                </p>
              )}

              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleCheckout()}
                className="w-full py-3 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {submitting ? "Creating payment session..." : `Pay ${formatted}/mo & Activate ${selected.name}`}
              </button>

              <Link
                href="/app"
                className="block text-center text-xs font-semibold text-zinc-500 hover:text-zinc-950"
              >
                Continue with 14-day Trial Workspace →
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f6f6f7] flex items-center justify-center text-xs text-zinc-500">
          Loading plan checkout...
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}
