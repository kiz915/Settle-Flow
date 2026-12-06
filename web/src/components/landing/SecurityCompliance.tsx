"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Database, FileLock2, KeyRound, ShieldCheck } from "lucide-react";

const securityItems = [
  {
    icon: Database,
    title: "PostgreSQL Row Level Security (RLS)",
    desc: "Every organization's clients, invoices, blockers, and tasks are isolated at the database layer. Tenants never mix.",
  },
  {
    icon: FileLock2,
    title: "Private Vault + Signed URLs",
    desc: "PDF invoices, W-9s, COIs, and GST certificates live in private per-org buckets (`settleflow-private`) with short-lived signed links.",
  },
  {
    icon: KeyRound,
    title: "2FA (TOTP) & Immutable Audit Logs",
    desc: "Enable authenticator 2FA in your profile and export every approval, invite, and upload event from the immutable audit log.",
  },
  {
    icon: ShieldCheck,
    title: "What SettleFlow Will Never Do",
    desc: "Never auto-sends tax docs, never edits invoice amounts from the ledger, never modifies bank details, and never holds funds.",
  },
];

const guardrails = [
  { label: "Ledger-Locked Totals", desc: "Invoice amounts cannot be altered by drafts" },
  { label: "Human Approval Gate", desc: "Every outbound email requires explicit review" },
  { label: "Dispute Auto-Pause", desc: "Quality disputes halt automated follow-ups" },
  { label: "CSV Audit Export", desc: "Download full org event history anytime" },
];

export function SecurityCompliance() {
  return (
    <section id="security" className="py-20 bg-white border-t border-zinc-200/60">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-2xl mx-auto mb-14"
        >
          <span className="inline-block px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold mb-4">
            Safety &amp; Tenant Isolation
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950 leading-[1.12]">
            Strict guardrails built into every workspace
          </h2>
          <p className="text-xs sm:text-sm text-zinc-500 mt-3 leading-relaxed">
            SettleFlow drafts the fix, attaches approved docs, and tells you who to ask — you stay in control of every send.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
          {securityItems.map((item, i) => (
            <motion.article
              key={item.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: i * 0.08 }}
              whileHover={{ y: -3 }}
              className="p-6 rounded-3xl bg-white border border-zinc-200/80 shadow-[var(--shadow-card)] flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <span className="w-10 h-10 rounded-2xl bg-[#c5f542] text-zinc-950 flex items-center justify-center shrink-0">
                    <item.icon className="w-5 h-5" />
                  </span>
                  <h3 className="font-semibold text-zinc-950 text-base">{item.title}</h3>
                </div>
                <p className="text-xs sm:text-sm text-zinc-500 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </motion.article>
          ))}
        </div>

        <div className="aurora-frame rounded-3xl p-4">
          <div className="rounded-2xl bg-white border border-zinc-200/80 p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 flex-1 w-full">
              {guardrails.map((g) => (
                <div key={g.label} className="space-y-1">
                  <p className="text-xs font-bold text-zinc-950">{g.label}</p>
                  <p className="text-[11px] text-zinc-500">{g.desc}</p>
                </div>
              ))}
            </div>
            <Link
              href="/signup"
              className="shrink-0 px-5 py-2.5 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold transition-colors"
            >
              Start free pilot →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
