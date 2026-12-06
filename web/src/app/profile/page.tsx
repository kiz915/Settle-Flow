"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  FileText,
  ShieldCheck,
} from "lucide-react";
import { DEFAULT_SETTINGS } from "@/lib/seed-data";

interface VendorProfileData {
  companyName: string;
  senderName: string;
  senderTitle: string;
  w9Link: string;
  coiLink: string;
  paymentLinkBase: string;
  verifiedTaxDocs: boolean;
  poPolicy: string;
  payRunWindow: string;
}

export default function VendorProfilePage() {
  const [profile, setProfile] = useState<VendorProfileData>({
    companyName: DEFAULT_SETTINGS.companyName,
    senderName: DEFAULT_SETTINGS.senderName,
    senderTitle: DEFAULT_SETTINGS.senderTitle,
    w9Link: DEFAULT_SETTINGS.w9Link,
    coiLink: DEFAULT_SETTINGS.coiLink,
    paymentLinkBase: DEFAULT_SETTINGS.paymentLinkBase,
    verifiedTaxDocs: true,
    poPolicy: "PO number required on invoices > $2,500",
    payRunWindow: "Fridays 2:00 PM IST / EST",
  });

  useEffect(() => {
    const apiBase =
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1";
    fetch(`${apiBase}/vendor-profile`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: VendorProfileData | null) => {
        if (data && data.companyName) setProfile(data);
      })
      .catch(() => {});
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
            Verified Vendor Readiness Profile
          </span>
        </div>

        <div className="aurora-frame rounded-[2rem] p-4 sm:p-6">
          <div className="rounded-3xl bg-white border border-zinc-200/80 shadow-[var(--shadow-float)] overflow-hidden">
            {/* Meadow Banner Header */}
            <div className="relative h-32 overflow-hidden">
              <img
                src="/images/meadow-hills.jpg"
                alt="Pastel meadow hills"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-100 pb-6">
                <div>
                  <span className="text-xs font-bold text-violet-600">
                    SettleFlow+ Verified
                  </span>
                  <h1 className="text-2xl font-bold text-zinc-950 mt-0.5">
                    {profile.companyName}
                  </h1>
                  <p className="text-xs text-zinc-500 mt-1">
                    Billing Contact: {profile.senderName} ({profile.senderTitle})
                  </p>
                </div>

                <motion.a
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  href={profile.paymentLinkBase}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white font-semibold text-xs transition-colors"
                >
                  <span>Direct Settlement Portal</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </motion.a>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50 border border-zinc-200/70 space-y-2">
                  <span className="text-[10px] font-mono uppercase text-zinc-400">
                    Tax &amp; Compliance Docs
                  </span>
                  <div className="flex items-center gap-2 text-xs text-emerald-700 font-semibold">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>2026 W-9 / GST &amp; COI Verified</span>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <a
                      href={profile.w9Link}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-zinc-200 text-[11px] text-zinc-700 hover:bg-zinc-50"
                    >
                      <FileText className="w-3 h-3 text-violet-600" />
                      W-9 / Tax Doc
                    </a>
                    <a
                      href={profile.coiLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-zinc-200 text-[11px] text-zinc-700 hover:bg-zinc-50"
                    >
                      <FileText className="w-3 h-3 text-emerald-600" />
                      COI Insurance
                    </a>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-zinc-200/70 space-y-2">
                  <span className="text-[10px] font-mono uppercase text-zinc-400">
                    AP Rules &amp; Pay-Run Window
                  </span>
                  <p className="text-xs text-zinc-700">
                    <strong>PO Policy:</strong> {profile.poPolicy}
                  </p>
                  <p className="text-xs text-zinc-700">
                    <strong>Pay-Run Window:</strong> {profile.payRunWindow}
                  </p>
                </div>
              </div>

              <p className="text-[11px] text-zinc-400 text-center">
                Share this verified profile with your client&apos;s AP team so
                invoices never stall.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
