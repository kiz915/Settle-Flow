"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { ArrowRight, ChevronDown, CheckSquare } from "lucide-react";
import { MagneticButton } from "@/components/landing/MagneticButton";

const FAQS = [
  {
    q: "Does SettleFlow send emails without my permission?",
    a: "No. SettleFlow drafts the reply, attaches your staged W-9/COI/GST links, and tells you who to ask if something is missing—you approve every send with one click. Tax documents and bank details are never auto-sent.",
  },
  {
    q: "Do I need to connect QuickBooks or Xero on day one?",
    a: "No. You can export a CSV of overdue invoices in 10 seconds and upload or paste it directly into SettleFlow. Amounts and invoice numbers are locked from your CSV.",
  },
  {
    q: "Does it work for both India (GST/TDS) and US (W-9/COI) B2B firms?",
    a: "Yes. You can configure your W-9, COI, or GST/TDS certificate links in Playbooks, and SettleFlow handles PO numbers, GSTIN/TDS requests, and ACH/NEFT/UPI pay-run confirmations.",
  },
  {
    q: "What happens if a client disputes the quality of work?",
    a: "SettleFlow detects dispute keywords immediately, pauses all follow-up automation, and flags the thread for human founder review.",
  },
];

export function FaqAndCta() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <>
      {/* Section 7: FAQ + Final CTA */}
      <section
        id="faq"
        className="max-w-4xl mx-auto px-4 py-20 md:py-24 space-y-16 scroll-reveal"
      >
        <div className="space-y-8">
          <div className="space-y-3">
            <p className="font-mono text-xs uppercase tracking-widest text-[var(--accent)]">
              06 / FAQ
            </p>
            <h2 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-[var(--text-ink)]">
              Common questions.
            </h2>
          </div>

          <div className="divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
            {FAQS.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div key={item.q} className="py-4">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 text-left py-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-lg"
                  >
                    <span className="font-medium text-sm sm:text-base text-[var(--text-ink)]">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[var(--text-muted)] shrink-0 transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        className="overflow-hidden"
                      >
                        <p className="pt-2 pb-1 text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>

        {/* Final CTA Band */}
        <div
          className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-8 sm:p-12 text-center space-y-5"
          style={{ boxShadow: "var(--shadow-float)" }}
        >
          <h2 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-[var(--text-ink)]">
            Stop chasing blockers on Day 45.
          </h2>
          <p className="text-sm sm:text-base text-[var(--text-muted)] max-w-xl mx-auto">
            Upload 10 overdue invoices or check your next batch before sending.
            Pay \$0 until it collects faster than your baseline.
          </p>
          <div className="pt-2">
            <MagneticButton href="/app">
              <span>Start free pilot</span>
              <ArrowRight className="w-4 h-4" />
            </MagneticButton>
          </div>
        </div>
      </section>

      {/* Section 8: Footer */}
      <footer className="border-t border-[var(--border-hairline)] py-10 px-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
          <div className="flex items-center gap-2">
            <span
              className="w-6 h-6 rounded-lg flex items-center justify-center text-white"
              style={{ backgroundColor: "var(--accent)" }}
            >
              <CheckSquare className="w-3.5 h-3.5" />
            </span>
            <span className="font-display font-semibold text-[var(--text-ink)]">
              SettleFlow
            </span>
            <span>• AR Unblocker for B2B Agencies, MSPs &amp; Staffing Firms</span>
          </div>

          <div className="flex items-center gap-5">
            <Link href="/app" className="hover:text-[var(--text-ink)] transition-colors">
              Workspace
            </Link>
            <Link href="/profile" className="hover:text-[var(--text-ink)] transition-colors">
              Vendor Profile
            </Link>
            <a href="#safety" className="hover:text-[var(--text-ink)] transition-colors">
              Safety
            </a>
            <a href="#pricing" className="hover:text-[var(--text-ink)] transition-colors">
              Pricing
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
