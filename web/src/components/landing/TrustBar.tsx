"use client";

import { motion } from "motion/react";
import { CheckCircle2, Globe, Lock, ShieldCheck } from "lucide-react";

const integrations = [
  { name: "QuickBooks", icon: "QB" },
  { name: "Xero", icon: "XR" },
  { name: "Zoho Books", icon: "ZB" },
  { name: "Gmail", icon: "GM" },
  { name: "Outlook", icon: "OT" },
  { name: "Stripe", icon: "ST" },
];

const trustItems = [
  { icon: ShieldCheck, label: "PostgreSQL RLS", desc: "Per-org isolation" },
  { icon: Lock, label: "Ledger-Locked", desc: "Amounts never drift" },
  { icon: CheckCircle2, label: "Human Approval", desc: "Zero auto-sends" },
  { icon: Globe, label: "IN & US Ready", desc: "GST/TDS • W-9/COI" },
];

export function TrustBar() {
  return (
    <section className="py-10 border-y border-zinc-200/60 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
          className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8"
        >
          {trustItems.map((item, i) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: i * 0.06 }}
              className="flex items-center gap-3 p-4 rounded-3xl bg-slate-50/70 border border-zinc-200/70 shadow-[var(--shadow-card)]"
            >
              <span className="w-10 h-10 rounded-2xl bg-[#c5f542] text-zinc-950 flex items-center justify-center shrink-0">
                <item.icon className="w-5 h-5" />
              </span>
              <div>
                <p className="font-semibold text-zinc-950 text-sm">{item.label}</p>
                <p className="text-[11px] text-zinc-500 font-mono">{item.desc}</p>
              </div>
            </motion.div>
          ))}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="pt-6 border-t border-zinc-200/60 flex flex-col sm:flex-row items-center justify-between gap-4"
        >
          <p className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
            Designed for your AR stack
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {integrations.map((int) => (
              <motion.span
                key={int.name}
                whileHover={{ y: -2 }}
                transition={{ type: "spring", stiffness: 320, damping: 22 }}
                className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-zinc-200/80 text-xs font-semibold text-zinc-700"
              >
                <span className="w-5 h-5 rounded-full bg-zinc-950 text-white flex items-center justify-center font-mono text-[9px]">
                  {int.icon}
                </span>
                <span>{int.name}</span>
              </motion.span>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
