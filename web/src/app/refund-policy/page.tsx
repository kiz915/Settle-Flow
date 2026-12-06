import React from "react";
import Link from "next/link";

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen bg-[#f6f6f7] py-12 px-4">
      <div className="max-w-3xl mx-auto rounded-3xl bg-white border border-zinc-200/80 p-8 shadow-[var(--shadow-card)] space-y-5 text-xs sm:text-sm text-zinc-600 leading-relaxed">
        <Link href="/" className="text-xs font-semibold text-zinc-500 hover:text-zinc-950">
          ← Back to SettleFlow
        </Link>
        <h1 className="text-2xl font-bold text-zinc-950">
          Cancellation &amp; Refund Policy
        </h1>
        <p className="text-xs font-mono text-zinc-400">Effective Date: December 6, 2026</p>
        <p>
          You can cancel your SettleFlow Pro or Team subscription at any time. Cancellations stop future recurring charges immediately while keeping access active through the end of the current billing period.
        </p>
        <p>
          If you experience a billing error or duplicate charge, contact us within 14 days via <Link href="/contact" className="underline text-zinc-950 font-semibold">/contact</Link> for a prompt review and refund to your original payment method.
        </p>
      </div>
    </div>
  );
}
