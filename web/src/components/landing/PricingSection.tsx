"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { Check, Sparkles, Zap, Building2 } from "lucide-react";

function formatPrice(usd: number, inr: number, currency: "USD" | "INR") {
  if (currency === "USD") return `$${usd.toLocaleString("en-US")}`;
  return `₹${inr.toLocaleString("en-IN")}`;
}

export function PricingSection() {
  const [annual, setAnnual] = useState(false);
  const [currency, setCurrency] = useState<"USD" | "INR">("USD");

  const plans = [
    {
      name: "Pro",
      usd: annual ? 79 : 99,
      inr: annual ? 6600 : 8250,
      period: "/month",
      desc: "For growing B2B firms ready to automate AR workflows.",
      features: [
        "Unlimited invoices & CSV imports",
        "Pre-send readiness checklist (PO, W-9, GST)",
        "AI reply drafts + human task workflows",
        "Shareable Vendor Readiness Profile",
        "Email support (24h SLA)",
      ],
      cta: "Start Pro",
      highlight: false,
      icon: Sparkles,
    },
    {
      name: "Team",
      usd: annual ? 199 : 249,
      inr: annual ? 16500 : 20625,
      period: "/month",
      desc: "For finance teams needing collaboration & integrations.",
      features: [
        "Everything in Pro",
        "Team workspaces (5 seats included)",
        "QuickBooks / Xero / Zoho sync",
        "Gmail / Outlook mailbox connection",
        "Priority email support (4h SLA)",
        "Custom SMTP & webhook endpoints",
      ],
      cta: "Start Team",
      highlight: true,
      icon: Zap,
    },
    {
      name: "Enterprise",
      usd: annual ? 499 : 649,
      inr: annual ? 41500 : 54000,
      period: "/month",
      desc: "For multi-entity groups needing control & compliance.",
      features: [
        "Everything in Team",
        "Unlimited seats & workspaces",
        "Multi-entity consolidation",
        "Custom contracts & dedicated CSM",
        "SSO (SAML/OIDC) & SCIM provisioning",
        "Audit logs API & compliance exports",
        "Custom SLA & data residency",
      ],
      cta: "Contact Sales",
      highlight: false,
      icon: Building2,
    },
  ];

  return (
    <section id="pricing" className="max-w-6xl mx-auto px-4 py-20 space-y-10">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
        className="max-w-2xl mx-auto text-center space-y-4"
      >
        <span className="inline-block px-3 py-1 rounded-full bg-zinc-100 text-zinc-600 text-[11px] font-medium">
          Simple, Transparent Pricing
        </span>
        <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950 leading-[1.12]">
          Choose the plan that fits your AR team
        </h2>
        <p className="text-xs sm:text-sm text-zinc-500 max-w-lg mx-auto leading-relaxed">
          All plans include unlimited invoices, AI drafts, human approval guardrails, and real-time blocker resolution.
          No per-invoice fees. Cancel anytime.
        </p>
      </motion.div>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <div className="inline-flex p-1 rounded-full bg-zinc-100 border border-zinc-200/70">
            {(["USD", "INR"] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCurrency(c)}
                className={`px-3 py-1.5 rounded-full text-xs font-mono font-semibold cursor-pointer transition-colors ${
                  currency === c ? "bg-zinc-950 text-white" : "text-zinc-600 hover:text-zinc-950"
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
              className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                !annual ? "bg-zinc-950 text-white" : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setAnnual(true)}
              className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                annual ? "bg-zinc-950 text-white" : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              Annual · Save 20%
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((plan) => (
          <motion.div
            key={plan.name}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: plans.indexOf(plan) * 0.1, ease: [0.25, 0.46, 0.45, 0.94] }}
            whileHover={{ y: -8, transition: { type: "spring", stiffness: 300, damping: 20 } }}
            className={`relative rounded-3xl p-8 flex flex-col justify-between border transition-all ${
              plan.highlight
                ? "bg-white border-violet-300 shadow-[var(--shadow-float)] ring-1 ring-violet-200"
                : "bg-white border-zinc-200/80 shadow-[var(--shadow-card)]"
            }`}
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-xl bg-zinc-100 flex items-center justify-center shrink-0">
                    <plan.icon className="w-5 h-5 text-zinc-950" />
                  </span>
                  <h3 className="text-xl font-bold text-zinc-950">{plan.name}</h3>
                </div>
                {plan.highlight && (
                  <span className="px-3 py-1 rounded-full bg-violet-100 text-violet-700 text-[11px] font-semibold">
                    Most Popular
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
                    className="font-mono tabular-money text-5xl font-bold text-zinc-950"
                  >
                    {formatPrice(plan.usd, plan.inr, currency)}
                  </motion.span>
                </AnimatePresence>
                <span className="text-xs text-zinc-500">{plan.period}</span>
              </div>

              <p className="text-sm text-zinc-500 leading-relaxed">{plan.desc}</p>

              <ul className="space-y-3 pt-2">
                {plan.features.map((f, i) => (
                  <motion.li
                    key={f}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: 0.1 + i * 0.05, ease: [0.25, 0.46, 0.45, 0.94] }}
                    className="flex items-center gap-3 text-sm text-zinc-700"
                  >
                    <span className="w-5 h-5 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                    <span className="leading-relaxed">{f}</span>
                  </motion.li>
                ))}
              </ul>
            </div>

            <div className="pt-4">
              {plan.name === "Enterprise" ? (
                <Link
                  href="/contact"
                  className="w-full py-3 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2"
                >
                  Contact Sales
                  <span className="w-4 h-4" />
                </Link>
              ) : (
                <Link
                  href={`/checkout?plan=${plan.name.toLowerCase()}&billing=${annual ? "annual" : "monthly"}&currency=${currency}`}
                  className={`w-full py-3 rounded-full text-center text-sm font-semibold transition-colors flex items-center justify-center gap-2 ${
                    plan.highlight
                      ? "bg-zinc-950 hover:bg-zinc-800 text-white"
                      : "bg-zinc-100 hover:bg-zinc-200 text-zinc-900"
                  }`}
                >
                  {plan.cta}
                  <span className="w-4 h-4" />
                </Link>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}