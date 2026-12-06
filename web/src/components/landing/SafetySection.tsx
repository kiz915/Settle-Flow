"use client";

import React from "react";
import { ShieldOff } from "lucide-react";

const NEVER_LIST = [
  {
    title: "Never auto-sends tax documents",
    detail:
      "W-9s, GST certificates, COIs, and TDS records are staged in your draft for human review—never blasted automatically.",
  },
  {
    title: "Never touches bank details",
    detail:
      "SettleFlow never edits, generates, or swaps bank routing numbers, IBANs, or IFSC codes.",
  },
  {
    title: "Never holds your funds",
    detail:
      "We are workflow software, not a payment processor or lender. Clients pay directly through your existing Stripe, QuickBooks, ACH, or bank link.",
  },
];

export function SafetySection() {
  return (
    <section
      id="safety"
      className="max-w-6xl mx-auto px-4 py-20 md:py-24 scroll-reveal"
    >
      <div
        className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-7 sm:p-10 space-y-8"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        <div className="max-w-2xl space-y-3">
          <p className="font-mono text-xs uppercase tracking-widest text-[var(--accent)]">
            04 / Safety &amp; Trust
          </p>
          <h2 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-[var(--text-ink)]">
            What SettleFlow will never do.
          </h2>
          <p className="text-sm md:text-base text-[var(--text-muted)]">
            Finance workflows demand strict boundaries. Every guardrail is built
            into the product—not buried in fine print.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {NEVER_LIST.map((item) => (
            <div
              key={item.title}
              className="p-5 rounded-2xl bg-[var(--bg-muted)]/60 border border-[var(--border-hairline)] space-y-2.5"
            >
              <ShieldOff className="w-5 h-5 text-[var(--accent)]" />
              <h3 className="font-display text-lg font-semibold text-[var(--text-ink)]">
                {item.title}
              </h3>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
