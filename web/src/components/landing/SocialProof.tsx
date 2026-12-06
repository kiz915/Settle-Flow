"use client";

import { motion } from "motion/react";
import { CheckCircle2, Clock, FileCheck2, ShieldAlert } from "lucide-react";

const workflowOutcomes = [
  { icon: FileCheck2, label: "Pre-Send PO & Tax Check", value: "Before send" },
  { icon: ShieldAlert, label: "Blocker Classification", value: "6 categories" },
  { icon: Clock, label: "Approval Control", value: "1-click human" },
  { icon: CheckCircle2, label: "Funds Custody", value: "Never held" },
];

const pilotPlaceholders = [
  {
    quote:
      "[Pilot Customer Quote Placeholder — Replace with verified agency founder feedback after pilot cohort.]",
    author: "Pilot Customer #1",
    role: "B2B Agency Founder",
    company: "India / US Services",
    metric: { label: "Target", value: "PO# Verified" },
    avatar: "P1",
  },
  {
    quote:
      "[Pilot Customer Quote Placeholder — Replace with verified IT MSP controller quote on blocker resolution.]",
    author: "Pilot Customer #2",
    role: "Finance Controller",
    company: "IT MSP Team",
    metric: { label: "Target", value: "W-9 / COI" },
    avatar: "P2",
  },
  {
    quote:
      "[Pilot Customer Quote Placeholder — Replace with verified staffing firm AR specialist quote.]",
    author: "Pilot Customer #3",
    role: "AR Specialist",
    company: "Staffing Firm",
    metric: { label: "Target", value: "0 Auto-Sends" },
    avatar: "P3",
  },
];

export function SocialProof() {
  return (
    <section id="social-proof" className="py-20 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-2xl mx-auto mb-12"
        >
          <span className="inline-block px-3 py-1 rounded-full bg-zinc-100 text-zinc-600 text-[11px] font-medium mb-4">
            Built for B2B Finance Teams
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950 leading-[1.12]">
            Clear blockers before they stall your cash flow
          </h2>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
          {workflowOutcomes.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: i * 0.06 }}
              className="p-6 rounded-3xl bg-white border border-zinc-200/80 shadow-[var(--shadow-card)] text-center"
            >
              <span className="w-10 h-10 rounded-2xl bg-[#c5f542] text-zinc-950 flex items-center justify-center mx-auto mb-3">
                <stat.icon className="w-5 h-5" />
              </span>
              <p className="font-mono tabular-money text-xl font-bold text-zinc-950">
                {stat.value}
              </p>
              <p className="text-[11px] text-zinc-500 font-medium mt-1">{stat.label}</p>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {pilotPlaceholders.map((t, i) => (
            <motion.article
              key={t.author}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: i * 0.08 }}
              className="p-6 rounded-3xl bg-slate-50/70 border border-zinc-200/80 shadow-[var(--shadow-card)] flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-white border border-zinc-200 text-[10px] font-mono font-semibold text-zinc-700">
                  {t.metric.label}: {t.metric.value}
                </span>
                <p className="text-xs text-zinc-600 leading-relaxed">{t.quote}</p>
              </div>

              <div className="flex items-center gap-3 pt-3 border-t border-zinc-200/70">
                <span className="w-9 h-9 rounded-full bg-zinc-950 text-white text-xs font-mono font-bold flex items-center justify-center shrink-0">
                  {t.avatar}
                </span>
                <div className="text-xs">
                  <p className="font-semibold text-zinc-950">{t.author}</p>
                  <p className="text-zinc-500">
                    {t.role} • {t.company}
                  </p>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
