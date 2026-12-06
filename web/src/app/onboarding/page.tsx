"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, CheckSquare } from "lucide-react";

export default function OnboardingPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [country, setCountry] = useState("IN");
  const [currency, setCurrency] = useState("INR");
  const [businessType, setBusinessType] = useState("b2b_agency");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [existingOrgName, setExistingOrgName] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function checkSession() {
      try {
        const res = await fetch("/api/v1/me", { cache: "no-store" });
        if (res.status === 401) {
          router.replace("/login");
          return;
        }
        if (!res.ok || !active) return;
        const json = (await res.json()) as {
          data?: {
            memberships?: Array<{ organizations?: { name?: string } | null }>;
          };
        };
        const firstOrg = json.data?.memberships?.find((m) => m.organizations)?.organizations;
        if (firstOrg?.name && active) {
          setExistingOrgName(firstOrg.name);
        }
      } catch {
        // Ignore transient network errors on initial check
      }
    }
    void checkSession();
    return () => {
      active = false;
    };
  }, [router]);

  async function handleCreateOrg(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    try {
      const res = await fetch("/api/v1/organizations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug: slug || `org-${Date.now()}`,
          country,
          default_currency: currency,
          business_type: businessType,
        }),
      });
      const json = (await res.json()) as {
        error?: { message?: string };
      };
      if (!res.ok) {
        setError(json.error?.message ?? "Failed to create workspace");
        return;
      }
      router.push("/app");
      router.refresh();
    } catch {
      setError("Network error while creating organization.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f6f6f7] flex items-center justify-center p-4">
      <div className="aurora-frame rounded-[2rem] p-4 w-full max-w-lg">
        <div className="rounded-3xl bg-white border border-zinc-200/80 p-7 shadow-[var(--shadow-float)] space-y-6">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-[#c5f542] flex items-center justify-center text-zinc-950">
                <CheckSquare className="w-4 h-4" />
              </span>
              <span className="font-bold text-base text-zinc-950">SettleFlow</span>
            </Link>
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-zinc-500">
              <Building2 className="w-3.5 h-3.5" />
              Step 1: Workspace
            </span>
          </div>

          <div>
            <h1 className="text-2xl font-bold text-zinc-950">
              Create your company workspace
            </h1>
            <p className="text-xs text-zinc-500 mt-1">
              Set up tenant isolation, default currency, and pre-send compliance rules.
            </p>
          </div>

          {existingOrgName && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
              <span className="text-emerald-900">
                Existing workspace ready: <strong>{existingOrgName}</strong>
              </span>
              <Link
                href="/app"
                className="shrink-0 px-3 py-1 rounded-full bg-zinc-950 text-white font-semibold"
              >
                Open Workspace →
              </Link>
            </div>
          )}

          <form onSubmit={handleCreateOrg} className="space-y-4">
            <label className="block space-y-1 text-xs">
              <span className="text-zinc-500 font-medium">Company name</span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="TechNova Solutions Pvt Ltd"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200 text-zinc-950 focus:outline-none focus:border-zinc-950"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1 text-xs">
                <span className="text-zinc-500 font-medium">Country</span>
                <select
                  value={country}
                  onChange={(e) => {
                    const c = e.target.value;
                    setCountry(c);
                    setCurrency(c === "IN" ? "INR" : "USD");
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200 text-zinc-950"
                >
                  <option value="IN">India (GST / TDS)</option>
                  <option value="US">United States (W-9 / COI)</option>
                </select>
              </label>

              <label className="block space-y-1 text-xs">
                <span className="text-zinc-500 font-medium">Currency</span>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200 text-zinc-950"
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                </select>
              </label>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="text-zinc-500 font-medium">Business type</span>
              <select
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200 text-zinc-950"
              >
                <option value="b2b_agency">B2B Agency / Consulting</option>
                <option value="it_msp">IT Managed Service Provider (MSP)</option>
                <option value="staffing">Staffing &amp; Recruiting</option>
              </select>
            </label>

            {error && (
              <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              {submitting ? "Creating workspace..." : "Create workspace & continue"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
