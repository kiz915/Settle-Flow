"use client";

import React from "react";
import { motion } from "motion/react";
import {
  CheckSquare,
  FileCheck2,
  Link2,
  Lock,
  PauseCircle,
  Tag,
} from "lucide-react";

export function BentoCapabilities() {
  return (
    <section
      id="capabilities"
      className="max-w-6xl mx-auto px-4 py-20 md:py-28 space-y-12 scroll-reveal"
    >
      <div className="max-w-2xl space-y-3">
        <p className="font-mono text-xs uppercase tracking-widest text-[var(--accent)]">
          03 / Capabilities
        </p>
        <h2 className="font-display text-3xl md:text-5xl font-semibold tracking-tight text-[var(--text-ink)] leading-[1.1]">
          Six guardrails built for real finance teams.
        </h2>
        <p className="text-sm md:text-base text-[var(--text-muted)]">
          Every tile below solves a specific reason B2B invoices stall—without
          handing control of your inbox or bank account to a bot.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
        {/* Tile 1 (3 cols): Blocker Classification */}
        <div
          className="md:col-span-3 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 sm:p-7 flex flex-col justify-between gap-6"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <div className="space-y-2">
            <span className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
              <Tag className="w-4 h-4" />
            </span>
            <h3 className="font-display text-xl font-semibold text-[var(--text-ink)]">
              Blocker Classification
            </h3>
            <p className="text-xs sm:text-sm text-[var(--text-muted)]">
              Reads AP replies and tags Missing PO#, W-9/COI/GST Needed, Wrong
              Contact, Pay Run Pending, or Dispute.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {["Missing PO#", "W-9 / GSTIN", "Wrong Contact", "Pay Run Friday"].map(
              (tag, i) => (
                <motion.span
                  key={tag}
                  animate={{ opacity: [0.65, 1, 0.65] }}
                  transition={{ duration: 2.8, delay: i * 0.45, repeat: Infinity }}
                  className="px-3 py-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-muted)] text-xs font-mono text-[var(--text-ink)]"
                >
                  {tag}
                </motion.span>
              )
            )}
          </div>
        </div>

        {/* Tile 2 (3 cols): Pre-Send Checklist */}
        <div
          className="md:col-span-3 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 sm:p-7 flex flex-col justify-between gap-6"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <div className="space-y-2">
            <span className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
              <CheckSquare className="w-4 h-4" />
            </span>
            <h3 className="font-display text-xl font-semibold text-[var(--text-ink)]">
              Pre-Send Readiness Checklist
            </h3>
            <p className="text-xs sm:text-sm text-[var(--text-muted)]">
              Flags missing PO numbers, unverified AP emails, or missing tax docs
              before the invoice leaves your desk.
            </p>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-mono text-[var(--text-muted)]">
              <span>Readiness Score</span>
              <span className="text-[var(--accent)] font-semibold">4 / 4 Ready</span>
            </div>
            <div className="h-2 rounded-full bg-[var(--bg-muted)] overflow-hidden">
              <motion.div
                animate={{ width: ["65%", "100%", "100%", "65%"] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
                className="h-full rounded-full"
                style={{ backgroundColor: "var(--accent)" }}
              />
            </div>
          </div>
        </div>

        {/* Tile 3 (2 cols): Ledger-Locked Amounts */}
        <div
          className="md:col-span-2 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 flex flex-col justify-between gap-5"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <div className="space-y-2">
            <span className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </span>
            <h3 className="font-display text-lg font-semibold text-[var(--text-ink)]">
              Ledger-Locked Amounts
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Invoice IDs and amounts come straight from your CSV or ledger—never
              guessed by AI.
            </p>
          </div>
          <div className="p-3 rounded-xl bg-[var(--bg-muted)] border border-[var(--border-hairline)] flex items-center justify-between">
            <span className="font-mono text-xs text-[var(--text-muted)]">
              INV-4082
            </span>
            <span className="font-mono tabular-money text-sm font-bold text-[var(--text-ink)]">
              $8,450 / ₹3,40,000
            </span>
          </div>
        </div>

        {/* Tile 4 (2 cols): Dispute Auto-Pause */}
        <div
          className="md:col-span-2 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 flex flex-col justify-between gap-5"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <div className="space-y-2">
            <span className="w-9 h-9 rounded-xl bg-rose-500/10 text-rose-700 dark:text-rose-400 flex items-center justify-center">
              <PauseCircle className="w-4 h-4" />
            </span>
            <h3 className="font-display text-lg font-semibold text-[var(--text-ink)]">
              Dispute Auto-Pause
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Any mention of incomplete work or quality pauses reminders and alerts
              the founder immediately.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-rose-500/10 text-rose-700 dark:text-rose-300 text-xs font-medium self-start">
            <motion.span
              animate={{ scale: [1, 1.25, 1] }}
              transition={{ duration: 1.8, repeat: Infinity }}
              className="w-2 h-2 rounded-full bg-rose-600"
            />
            Paused for human review
          </div>
        </div>

        {/* Tile 5 (2 cols): W-9 / COI / GST Rules */}
        <div
          className="md:col-span-2 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 flex flex-col justify-between gap-5"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <div className="space-y-2">
            <span className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
              <FileCheck2 className="w-4 h-4" />
            </span>
            <h3 className="font-display text-lg font-semibold text-[var(--text-ink)]">
              W-9, COI &amp; GST Rules
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Stages your signed W-9, COI, or GST/TDS files in the draft—ready for
              your explicit approval.
            </p>
          </div>
          <div className="flex gap-1.5 font-mono text-[11px] text-[var(--text-muted)]">
            <span className="px-2 py-1 rounded-lg bg-[var(--bg-muted)]">W-9</span>
            <span className="px-2 py-1 rounded-lg bg-[var(--bg-muted)]">COI</span>
            <span className="px-2 py-1 rounded-lg bg-[var(--bg-muted)]">GST / TDS</span>
          </div>
        </div>

        {/* Tile 6 (6 cols): Direct Payment Links */}
        <div
          className="md:col-span-6 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <div className="flex items-start gap-4">
            <span className="w-10 h-10 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
              <Link2 className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-display text-lg font-semibold text-[var(--text-ink)]">
                Your Existing Payment Links Only
              </h3>
              <p className="text-xs sm:text-sm text-[var(--text-muted)]">
                Embeds your Stripe, QuickBooks, ACH, Razorpay, or UPI/NEFT link.
                Money goes straight to your bank account.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 font-mono text-xs text-[var(--text-muted)] shrink-0">
            <span className="px-3 py-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-muted)]">
              Stripe / ACH
            </span>
            <span className="px-3 py-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-muted)]">
              QuickBooks
            </span>
            <span className="px-3 py-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-muted)]">
              Razorpay / NEFT
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
