"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import {
  AlertTriangle,
  BarChart3,
  Bot,
  CheckCircle2,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { AnimatedCounter, BentoCard } from "@/components/ui/bento-card";

const BLOCKER_EXAMPLES = [
  {
    id: "po",
    label: "Missing PO #",
    reply: "\"ERP rejected INV-4076 — no PO number listed.\"",
    action: "Injects PO #8841 from CRM, regenerates PDF, and resends link.",
  },
  {
    id: "w9",
    label: "W-9 / COI",
    reply: "\"Our portal needs your 2026 W-9 before releasing payment.\"",
    action: "Attaches signed W-9 + COI PDFs + ACH link in 1 click.",
  },
  {
    id: "contact",
    label: "Wrong Contact",
    reply: "\"I moved to another team — send this to ap@company.com.\"",
    action: "Updates AP contact automatically and starts clean thread.",
  },
  {
    id: "dispute",
    label: "Quality Dispute",
    reply: "\"Holding $19,500 — Q4 deliverable wasn't signed off.\"",
    action: "Pauses automation immediately & alerts founder to step in.",
  },
];

const RECOVERY_BARS = [
  { week: "W1", amount: 14200, pct: 38 },
  { week: "W2", amount: 22800, pct: 56 },
  { week: "W3", amount: 19400, pct: 49 },
  { week: "W4", amount: 31500, pct: 76 },
  { week: "W5", amount: 28900, pct: 68 },
  { week: "W6", amount: 42600, pct: 100 },
];

export function BentoShowcase() {
  const [selectedBlocker, setSelectedBlocker] = useState(BLOCKER_EXAMPLES[0]);
  const [hoveredBar, setHoveredBar] = useState<number | null>(null);

  return (
    <section id="how-it-works" className="max-w-6xl mx-auto px-4 py-24 space-y-12">
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <motion.span
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.04] border border-white/10 text-xs text-indigo-300"
        >
          <Bot className="w-3.5 h-3.5" />
          <span>Beyond Dumb Reminder Templates</span>
        </motion.span>
        <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-white">
          Built for real AP inboxes, not spreadsheets.
        </h2>
        <p className="text-zinc-400 text-sm md:text-base">
          Legacy AR tools send robotic &ldquo;your invoice is overdue&rdquo; blasts.
          SettleFlow reads replies, unblocks paperwork, and protects client relationships.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Blocker-Aware Resolution */}
        <BentoCard className="md:col-span-2 p-7 flex flex-col justify-between gap-6">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <Bot className="w-5 h-5" />
            </div>
            <h3 className="text-xl font-semibold text-white">
              Blocker-Aware Inbox Resolution
            </h3>
            <p className="text-sm text-zinc-400 max-w-lg">
              Click a real AP excuse below to see how SettleFlow classifies the blocker
              and prepares a verified 1-click reply.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {BLOCKER_EXAMPLES.map((item) => {
                const active = selectedBlocker.id === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setSelectedBlocker(item)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                      active
                        ? "bg-indigo-500/20 border-indigo-400/50 text-white shadow-[0_0_20px_rgba(99,102,241,0.25)]"
                        : "bg-white/[0.03] border-white/[0.08] text-zinc-400 hover:text-white"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-4 rounded-xl bg-black/50 border border-white/[0.06] space-y-1.5">
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                  Client AP Says
                </span>
                <p className="text-xs md:text-sm text-zinc-200">{selectedBlocker.reply}</p>
              </div>
              <div className="p-4 rounded-xl bg-indigo-500/[0.07] border border-indigo-500/20 space-y-1.5">
                <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-300">
                  SettleFlow Action
                </span>
                <p className="text-xs md:text-sm text-zinc-100">{selectedBlocker.action}</p>
              </div>
            </div>
          </div>
        </BentoCard>

        {/* Card 2: Live Recovery Ticker */}
        <BentoCard
          className="p-7 flex flex-col justify-between gap-6"
          spotlightColor="rgba(16, 185, 129, 0.16)"
          delay={0.08}
        >
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <TrendingUp className="w-5 h-5" />
            </div>
            <h3 className="text-xl font-semibold text-white">Faster Cash Velocity</h3>
            <p className="text-sm text-zinc-400">
              Average pilot customer cuts Days Sales Outstanding (DSO) within 14 days.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <div className="p-4 rounded-2xl bg-black/45 border border-white/[0.06]">
              <p className="text-xs text-zinc-500 font-mono">RECOVERED BY PILOTS</p>
              <p className="text-3xl font-bold text-white mt-1">
                <AnimatedCounter value={142800} prefix="$" />
              </p>
            </div>
            <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
              <span className="text-xs text-emerald-300">Avg DSO Reduction</span>
              <span className="text-sm font-bold font-mono text-emerald-400">
                -11.4 days
              </span>
            </div>
          </div>
        </BentoCard>

        {/* Card 3: Zero Fintech / Hallucination Risk */}
        <BentoCard className="p-7 flex flex-col justify-between gap-6" delay={0.12}>
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-xl font-semibold text-white">Zero Guardrail Drift</h3>
            <p className="text-sm text-zinc-400">
              Numbers, invoice IDs, and payment links are injected deterministically—AI
              never invents dollar amounts.
            </p>
          </div>

          <div className="space-y-2.5 text-xs text-zinc-300">
            <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.05]">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Links straight to your Stripe / QuickBooks / ACH</span>
            </div>
            <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.05]">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>1-click human approval before any email sends</span>
            </div>
            <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.05]">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Auto-pauses on deliverable/quality disputes</span>
            </div>
          </div>
        </BentoCard>

        {/* Card 4: Cash Recovery Stream */}
        <BentoCard className="md:col-span-2 p-7 flex flex-col justify-between gap-6" delay={0.16}>
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
                <BarChart3 className="w-5 h-5" />
              </div>
              <h3 className="text-xl font-semibold text-white">
                6-Week Recovery Stream
              </h3>
              <p className="text-sm text-zinc-400">
                Hover each bar to inspect weekly collected overdue invoices.
              </p>
            </div>
            <div className="text-right">
              <span className="text-[11px] font-mono text-zinc-500">THIS WEEK</span>
              <p className="text-xl font-bold text-emerald-400 font-mono">+$42,600</p>
            </div>
          </div>

          <div className="grid grid-cols-6 gap-3 items-end h-36 pt-4">
            {RECOVERY_BARS.map((bar, i) => (
              <div
                key={bar.week}
                onMouseEnter={() => setHoveredBar(i)}
                onMouseLeave={() => setHoveredBar(null)}
                className="flex flex-col items-center gap-2 h-full justify-end cursor-pointer group"
              >
                <span
                  className={`text-[10px] font-mono transition-opacity ${
                    hoveredBar === i ? "opacity-100 text-white" : "opacity-0"
                  }`}
                >
                  ${(bar.amount / 1000).toFixed(1)}k
                </span>
                <motion.div
                  initial={{ height: "15%" }}
                  whileInView={{ height: `${bar.pct}%` }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.65, delay: i * 0.08, ease: "easeOut" }}
                  className="w-full rounded-t-xl bg-gradient-to-t from-indigo-600/40 via-indigo-500/80 to-emerald-400 group-hover:brightness-125 transition-all"
                />
                <span className="text-[11px] font-mono text-zinc-500">{bar.week}</span>
              </div>
            ))}
          </div>
        </BentoCard>
      </div>
    </section>
  );
}
