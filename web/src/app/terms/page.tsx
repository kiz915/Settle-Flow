import React from "react";
import Link from "next/link";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#f6f6f7] py-12 px-4">
      <div className="max-w-3xl mx-auto rounded-3xl bg-white border border-zinc-200/80 p-8 shadow-[var(--shadow-card)] space-y-5 text-xs sm:text-sm text-zinc-600 leading-relaxed">
        <Link href="/" className="text-xs font-semibold text-zinc-500 hover:text-zinc-950">
          ← Back to SettleFlow
        </Link>
        <h1 className="text-2xl font-bold text-zinc-950">Terms of Service</h1>
        <p className="text-xs font-mono text-zinc-400">Effective Date: December 6, 2026</p>
        <p>
          By subscribing to SettleFlow (Pro, Team, or Enterprise), you agree to use the service solely for lawful B2B accounts receivable management and compliance workflows.
        </p>
        <h2 className="text-base font-bold text-zinc-950 pt-2">1. Subscriptions &amp; Billing</h2>
        <p>
          Subscriptions are billed monthly or annually in USD or INR according to your selected plan on the Pricing page. You may cancel or change plans anytime before the next billing cycle.
        </p>
        <h2 className="text-base font-bold text-zinc-950 pt-2">2. Human Approval Responsibility</h2>
        <p>
          SettleFlow drafts replies and flags blockers for review; your team remains responsible for approving outbound communications and verifying invoice details prior to dispatch.
        </p>
      </div>
    </div>
  );
}
