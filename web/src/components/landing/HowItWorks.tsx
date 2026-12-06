"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { CheckCircle2, ClipboardCheck, Lock, Send, Sparkles, UserCheck } from "lucide-react";

const STEPS = [
  {
    id: "prevent",
    num: "01",
    title: "Prevent before sending",
    subtitle: "Per-client readiness checklist",
    desc: "Before an invoice leaves your desk, SettleFlow checks that client's rules: Is a PO required? Is the AP contact verified? Are your W-9, COI, GST, and TDS docs on file? Incomplete invoices are flagged while the relationship is warm.",
    icon: ClipboardCheck,
    preview: {
      badge: "PRE-SEND CHECKLIST • 75% READY",
      headline: "INV-4091 — Northstar Logistics ($6,400)",
      rows: [
        { label: "AP Contact Verified (ap@northstar.com)", ok: true },
        { label: "2026 W-9 / GST Certificate On File", ok: true },
        { label: "Vendor Portal Active", ok: true },
        { label: "Client PO # Missing — Flagged Before Send", ok: false },
      ],
      note: "Human Task: Ask your account manager for Northstar's PO # before sending.",
    },
  },
  {
    id: "resolve",
    num: "02",
    title: "Resolve when AP replies",
    subtitle: "Draft + human action task",
    desc: "When a finance team replies with an excuse, SettleFlow classifies the blocker, drafts a polite response with exact amounts locked from your ledger, attaches the requested docs, and tells you who to ask if human input is needed.",
    icon: Sparkles,
    preview: {
      badge: "BLOCKER CLASSIFIED • W-9 / GST NEEDED",
      headline: "INV-IN-209 — Kaveri Cloud (₹3,40,000)",
      rows: [
        { label: "Classified reply: Missing GST & PO #PO-7741", ok: true },
        { label: "Amount locked from ledger: ₹3,40,000", ok: true },
        { label: "Drafted reply + attached gst-cert.pdf", ok: true },
      ],
      note: "Human Task: Verify PO #PO-7741 with project sponsor, then click Approve.",
    },
  },
  {
    id: "approve",
    num: "03",
    title: "You approve every send",
    subtitle: "Human-in-the-loop control",
    desc: "Nothing goes out without your sign-off. Review the drafted reply, verify the attached documents, and click Approve & Send from your own inbox—with your existing Stripe, QuickBooks, ACH, or UPI/NEFT payment link.",
    icon: Send,
    preview: {
      badge: "HUMAN APPROVAL • SAFE-20% GUARDRAIL",
      headline: "Ready to dispatch from your inbox",
      rows: [
        { label: "Tax docs & bank details never auto-sent", ok: true },
        { label: "Dispute keywords pause all follow-ups", ok: true },
        { label: "Direct settlement link embedded", ok: true },
      ],
      note: "1-Click Approve & Send — zero funds ever held by SettleFlow.",
    },
  },
];

export function HowItWorks() {
  const [activeIndex, setActiveIndex] = useState(0);
  const current = STEPS[activeIndex];

  return (
    <section
      id="how-it-works"
      className="max-w-6xl mx-auto px-4 py-20 md:py-28 space-y-12"
    >
      <div className="max-w-2xl space-y-3">
        <p className="font-mono text-xs uppercase tracking-widest text-[var(--accent)]">
          02 / How It Works
        </p>
        <h2 className="font-display text-3xl md:text-5xl font-semibold tracking-tight text-[var(--text-ink)] leading-[1.1]">
          Prevent. Resolve. Approve.
        </h2>
        <p className="text-sm md:text-base text-[var(--text-muted)]">
          Three calm steps that keep your invoices moving without risking your
          client relationships.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Step Triggers (Scrollytelling via viewport enter + click) */}
        <div className="lg:col-span-5 space-y-4">
          {STEPS.map((step, idx) => {
            const Icon = step.icon;
            const isActive = idx === activeIndex;
            return (
              <motion.button
                key={step.id}
                type="button"
                onViewportEnter={() => setActiveIndex(idx)}
                viewport={{ amount: 0.65 }}
                onClick={() => setActiveIndex(idx)}
                className={`w-full text-left p-6 rounded-2xl border transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                  isActive
                    ? "bg-[var(--bg-elevated)] border-[var(--border-strong)] shadow-[var(--shadow-card)]"
                    : "bg-transparent border-[var(--border-hairline)] opacity-70 hover:opacity-100"
                }`}
              >
                <div className="flex items-center gap-3 mb-2">
                  <span
                    className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-mono font-bold ${
                      isActive
                        ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                        : "bg-[var(--bg-muted)] text-[var(--text-muted)]"
                    }`}
                  >
                    {step.num}
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[var(--text-ink)]">
                      {step.title}
                    </h3>
                    <p className="text-xs text-[var(--text-subtle)]">{step.subtitle}</p>
                  </div>
                  <Icon className="w-4 h-4 ml-auto text-[var(--accent)]" />
                </div>
                <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                  {step.desc}
                </p>
              </motion.button>
            );
          })}
        </div>

        {/* Right: Sticky Live Mockup */}
        <div className="lg:col-span-7 lg:sticky lg:top-28">
          <div
            className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 sm:p-8"
            style={{ boxShadow: "var(--shadow-float)" }}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
                className="space-y-5"
              >
                <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-4">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                    {current.preview.badge}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[var(--text-subtle)]">
                    <Lock className="w-3 h-3" />
                    Ledger-locked
                  </span>
                </div>

                <h4 className="font-display text-xl font-semibold text-[var(--text-ink)]">
                  {current.preview.headline}
                </h4>

                <div className="space-y-2.5">
                  {current.preview.rows.map((row) => (
                    <div
                      key={row.label}
                      className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-xs sm:text-sm ${
                        row.ok
                          ? "bg-[var(--accent-soft)] border-[var(--border-hairline)] text-[var(--text-ink)]"
                          : "bg-amber-500/10 border-amber-600/25 text-amber-900 dark:text-amber-200"
                      }`}
                    >
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 ${
                          row.ok ? "text-[var(--accent)]" : "text-amber-600"
                        }`}
                      />
                      <span>{row.label}</span>
                    </div>
                  ))}
                </div>

                <div className="flex items-start gap-2.5 p-4 rounded-2xl bg-[var(--bg-muted)] border border-[var(--border-hairline)] text-xs text-[var(--text-muted)]">
                  <UserCheck className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                  <span>{current.preview.note}</span>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
