import React from "react";
import Link from "next/link";

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#f6f6f7] py-12 px-4">
      <div className="max-w-3xl mx-auto rounded-3xl bg-white border border-zinc-200/80 p-8 shadow-[var(--shadow-card)] space-y-5 text-xs sm:text-sm text-zinc-600 leading-relaxed">
        <Link href="/" className="text-xs font-semibold text-zinc-500 hover:text-zinc-950">
          ← Back to SettleFlow
        </Link>
        <h1 className="text-2xl font-bold text-zinc-950">Privacy Policy</h1>
        <p className="text-xs font-mono text-zinc-400">Effective Date: December 6, 2026</p>
        <p>
          SettleFlow (&quot;we&quot;, &quot;our&quot;) provides B2B accounts receivable workflow and compliance automation software. Each customer organization operates in an isolated tenant database enforced by PostgreSQL Row Level Security (RLS).
        </p>
        <h2 className="text-base font-bold text-zinc-950 pt-2">1. Information We Collect</h2>
        <p>
          We collect account authentication details (work email, display name), organization metadata, and B2B invoice/compliance records you upload into your workspace.
        </p>
        <h2 className="text-base font-bold text-zinc-950 pt-2">2. Data Security &amp; Custody</h2>
        <p>
          SettleFlow never holds customer funds and never modifies bank account details automatically. Documents uploaded to your private vault are encrypted at rest and accessed only via short-lived signed URLs.
        </p>
        <h2 className="text-base font-bold text-zinc-950 pt-2">3. Contact</h2>
        <p>
          For privacy requests or data deletion, contact us via <Link href="/contact" className="underline text-zinc-950 font-semibold">/contact</Link>.
        </p>
      </div>
    </div>
  );
}
