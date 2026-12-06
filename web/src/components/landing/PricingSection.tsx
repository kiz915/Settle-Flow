"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { Check } from "lucide-react";

export function PricingSection() {
  const [annual, setAnnual] = useState(false);
  const [currency, setCurrency] = useState<"USD" | "INR">("USD");

  const plans = [
    {
      name: "Pilot",
      usd: 0,
      inr: 0,
      period: "for 10 invoices",
      desc: "Test SettleFlow on 10 overdue invoices. Pay $0 unless it unblocks cash faster.",
      features: [
        "Up to 10 invoices",
        "Pre-send readiness checklist",
        "AI reply drafts + human tasks",
      ],
      cta: "Start free pilot",
      highlight: false,
    },
    {
      name: "Growth",
      usd: annual ? 159 : 199,
      inr: annual ? 13200 : 16500,
      period: "/month",
      desc: "For B2B agencies, IT MSPs, and staffing firms clearing monthly invoicing.",
      features: [
        "Unlimited invoices & CSV imports",
        "Per-client blocker rules (PO, W-9, GST)",
        "Shareable Vendor Readiness Profile",
      ],
      cta: "Start free pilot",
      highlight: true,
    },
    {
      name: "Scale",
      usd: annual ? 399 : 499,
      inr: annual ? 33200 : 41500,
      period: "/month",
      desc: "Multi-entity finance teams with custom SMTP routing and SLA reporting.",
      features: [
        "Everything in Growth",
        "Multiple company sender profiles",
        "Custom SMTP & webhook endpoints",
      ],
      cta: "Open workspace",
      highlight: false,
    },
  ];

  function formatPrice(usd: number, inr: number) {
    if (currency === "USD") return `$${usd.toLocaleString("en-US")}`;
    return `₹${inr.toLocaleString("en-IN")}`;
  }

  return (
    <section id="pricing" className="max-w-6xl mx-auto px-4 py-16 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2">
          <span className="inline-block px-3 py-1 rounded-full bg-zinc-100 text-zinc-600 text-[11px] font-medium">
            Pricing
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950">
            Simple pricing in USD or INR.
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex p-1 rounded-full bg-zinc-100 border border-zinc-200/70">
            {(["USD", "INR"] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCurrency(c)}
                className={`px-3 py-1 rounded-full text-xs font-mono font-semibold cursor-pointer transition-colors ${
                  currency === c ? "bg-zinc-950 text-white" : "text-zinc-600"
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="inline-flex p-1 rounded-full bg-zinc-100 border border-zinc-200/70">
            <button
              type="button"
              onClick={() => setAnnual(false)}
              className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                !annual ? "bg-zinc-950 text-white" : "text-zinc-600"
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setAnnual(true)}
              className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                annual ? "bg-zinc-950 text-white" : "text-zinc-600"
              }`}
            >
              Annual -20%
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {plans.map((plan) => (
          <div
            key={plan.name}
            className={`rounded-3xl p-7 flex flex-col justify-between border transition-all ${
              plan.highlight
                ? "bg-white border-violet-300 shadow-[var(--shadow-float)] ring-1 ring-violet-200"
                : "bg-white border-zinc-200/80 shadow-[var(--shadow-card)]"
            }`}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-zinc-950">{plan.name}</h3>
                {plan.highlight && (
                  <span className="px-2.5 py-0.5 rounded-full bg-violet-100 text-violet-700 text-[11px] font-semibold">
                    Most popular
                  </span>
                )}
              </div>

              <div className="flex items-baseline gap-1.5">
                <AnimatePresence mode="wait">
                  <motion.span
                    key={`${plan.name}-${annual}-${currency}`}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.16 }}
                    className="font-mono tabular-money text-4xl font-bold text-zinc-950"
                  >
                    {formatPrice(plan.usd, plan.inr)}
                  </motion.span>
                </AnimatePresence>
                <span className="text-xs text-zinc-500">{plan.period}</span>
              </div>

              <p className="text-xs text-zinc-500 leading-relaxed">{plan.desc}</p>

              <ul className="space-y-2 pt-2">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-xs text-zinc-700">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              href="/app"
              className={`mt-7 w-full py-2.5 rounded-full text-center text-xs font-semibold transition-colors ${
                plan.highlight
                  ? "bg-zinc-950 hover:bg-zinc-800 text-white"
                  : "bg-zinc-100 hover:bg-zinc-200 text-zinc-900"
              }`}
            >
              {plan.cta}
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}
