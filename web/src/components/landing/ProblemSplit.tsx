"use client";

import React, { useRef, useState } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { AlertCircle, CheckCircle2, MailX, ShieldCheck } from "lucide-react";

const CHAOS_EMAILS = [
  {
    id: "INV-4076",
    amount: "$14,200",
    subject: "Rejected: Missing PO #",
    detail: "Day 29 overdue — ERP blocked invoice without PO #8841.",
  },
  {
    id: "INV-IN-209",
    amount: "₹3,40,000",
    subject: "GSTIN & TDS cert pending",
    detail: "Day 18 overdue — Finance team missing updated GST doc.",
  },
  {
    id: "INV-4082",
    amount: "$8,450",
    subject: "Re: Wrong AP contact",
    detail: "Day 21 overdue — Sent to project lead instead of ap@.",
  },
];

const RESOLVED_EMAILS = [
  {
    id: "INV-4076",
    amount: "$14,200",
    fix: "Pre-send check caught PO #8841",
    detail: "Verified before send. Cleared first Friday pay run.",
  },
  {
    id: "INV-IN-209",
    amount: "₹3,40,000",
    fix: "GSTIN & TDS attached via rules",
    detail: "Drafted fix + human check approved in 1 click.",
  },
  {
    id: "INV-4082",
    amount: "$8,450",
    fix: "Routed to verified AP inbox",
    detail: "Ledger-locked link sent to Claire Bennett (AP).",
  },
];

export function ProblemSplit() {
  const sectionRef = useRef<HTMLElement>(null);
  const [viewMode, setViewMode] = useState<"split" | "before" | "after">("split");

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });

  const beforeX = useTransform(scrollYProgress, [0.1, 0.55], [-18, 0]);
  const afterX = useTransform(scrollYProgress, [0.1, 0.55], [18, 0]);

  return (
    <section
      id="problem"
      ref={sectionRef}
      className="max-w-6xl mx-auto px-4 py-20 md:py-28 space-y-10 scroll-reveal"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="max-w-2xl space-y-3">
          <p className="font-mono text-xs uppercase tracking-widest text-[var(--accent)]">
            01 / The Problem
          </p>
          <h2 className="font-display text-3xl md:text-5xl font-semibold tracking-tight text-[var(--text-ink)] leading-[1.1]">
            Invoices don&apos;t stall on unwillingness. They stall on paperwork.
          </h2>
          <p className="text-sm md:text-base text-[var(--text-muted)]">
            Chasing missing POs, W-9s, GST details, and wrong contacts on Day 45 is the
            expensive way. Here is what changes when you catch blockers upfront.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] self-start">
          {(["split", "before", "after"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setViewMode(m)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors cursor-pointer ${
                viewMode === m
                  ? "bg-[var(--text-ink)] text-[var(--bg-paper)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-ink)]"
              }`}
            >
              {m === "split" ? "Side-by-side" : m}
            </button>
          ))}
        </div>
      </div>

      <div
        className={`grid gap-6 ${
          viewMode === "split" ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1 max-w-3xl mx-auto"
        }`}
      >
        {/* Before: Chaotic Inbox */}
        {(viewMode === "split" || viewMode === "before") && (
          <motion.div
            style={{ x: viewMode === "split" ? beforeX : 0 }}
            className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-muted)]/60 p-6 sm:p-8 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
              <div className="flex items-center gap-2 text-rose-700 dark:text-rose-400">
                <MailX className="w-4 h-4" />
                <span className="font-semibold text-sm">Before SettleFlow</span>
              </div>
              <span className="font-mono text-xs text-[var(--text-subtle)]">
                Day 45 inbox chaos
              </span>
            </div>

            <div className="space-y-3">
              {CHAOS_EMAILS.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 dark:text-rose-400">
                      <AlertCircle className="w-3.5 h-3.5" />
                      {item.subject}
                    </span>
                    <span className="font-mono tabular-money text-xs font-semibold text-[var(--text-ink)]">
                      {item.amount}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)]">{item.detail}</p>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* After: Resolved Ledger */}
        {(viewMode === "split" || viewMode === "after") && (
          <motion.div
            style={{ x: viewMode === "split" ? afterX : 0 }}
            className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 sm:p-8 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
              <div className="flex items-center gap-2 text-[var(--accent)]">
                <ShieldCheck className="w-4 h-4" />
                <span className="font-semibold text-sm">With SettleFlow</span>
              </div>
              <span className="font-mono text-xs text-[var(--accent)]">
                Unblocked before send
              </span>
            </div>

            <div className="space-y-3">
              {RESOLVED_EMAILS.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl bg-[var(--accent-soft)] border border-[var(--border-hairline)] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)]">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {item.fix}
                    </span>
                    <span className="font-mono tabular-money text-xs font-semibold text-[var(--text-ink)]">
                      {item.amount}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)]">{item.detail}</p>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
}
