"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, ShieldCheck } from "lucide-react";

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
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/v1/me")
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          json: {
            data?: {
              user?: { email?: string };
              memberships?: Array<{ organizations?: OrgProfile }>;
            };
          } | null
        ) => {
          if (json?.data?.user?.email) setUserEmail(json.data.user.email);
          const firstOrg = json?.data?.memberships?.[0]?.organizations ?? null;
          setOrg(firstOrg);
        }
      )
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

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
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
