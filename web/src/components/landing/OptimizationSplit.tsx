"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { Check, CheckCircle2, FileCheck2, ShieldCheck } from "lucide-react";

export function OptimizationSplit() {
  const [approved, setApproved] = useState(false);
  const [humanVerified, setHumanVerified] = useState(true);

  return (
    <section id="optimization" className="max-w-6xl mx-auto px-4 py-20">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left Feature Column (matching 00:06–00:07 of MP4) */}
        <div className="lg:col-span-6 space-y-6">
          <span className="inline-block px-3 py-1 rounded-full bg-zinc-100 text-zinc-600 text-[11px] font-medium">
            AR Optimization
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950 leading-[1.12]">
            See what drives your cash flow—and what blocks it.
          </h2>

          <div className="space-y-5 pt-2">
            <div className="flex items-start gap-3.5">
              <span className="w-8 h-8 rounded-xl bg-zinc-100 text-zinc-800 flex items-center justify-center shrink-0 mt-0.5">
                <FileCheck2 className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-zinc-950">
                  Blocker-aware reply drafts
                </h3>
                <p className="text-xs sm:text-sm text-zinc-500 mt-1 leading-relaxed">
                  Classifies AP replies (Missing PO#, W-9/GST, Wrong Contact)
                  and tells you exactly who to ask—with amounts locked from your
                  ledger.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <span className="w-8 h-8 rounded-xl bg-zinc-100 text-zinc-800 flex items-center justify-center shrink-0 mt-0.5">
                <ShieldCheck className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-zinc-950">
                  Safe-20% human-in-the-loop guardrails
                </h3>
                <p className="text-xs sm:text-sm text-zinc-500 mt-1 leading-relaxed">
                  Never auto-sends tax docs or touches bank details. Any quality
                  dispute pauses everything immediately.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Floating Comparison Card with Meadow Strip */}
        <div className="lg:col-span-6">
          <motion.div
            whileHover={{ y: -3 }}
            transition={{ duration: 0.2 }}
            className="rounded-3xl bg-white border border-zinc-200/80 p-6 sm:p-7 shadow-[var(--shadow-float)] space-y-5"
          >
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-[11px] text-zinc-400">Current status</p>
                <p className="font-mono tabular-money text-xl sm:text-2xl font-bold text-zinc-950 mt-0.5">
                  Day 29 Stuck
                </p>
              </div>
              <div>
                <p className="text-[11px] text-zinc-400">With PO #8841 check</p>
                <p className="font-mono tabular-money text-xl sm:text-2xl font-bold text-emerald-600 mt-0.5">
                  Friday Run
                </p>
              </div>
            </div>

            {/* Meadow Strip matching MP4 */}
            <div className="relative rounded-2xl overflow-hidden h-28 flex items-center justify-between px-5 text-white">
              <img
                src="/images/meadow-hills.jpg"
                alt="Pastel meadow hills"
                className="absolute inset-0 w-full h-full object-cover brightness-[0.82]"
              />
              <div className="relative z-10">
                <p className="text-[11px] font-medium text-white/90">
                  Unblocked invoice
                </p>
                <p className="font-mono tabular-money text-2xl sm:text-3xl font-bold">
                  $14,200
                </p>
              </div>
              <div className="relative z-10 text-right">
                <span className="px-2.5 py-1 rounded-full bg-white/25 backdrop-blur-md text-xs font-mono font-semibold">
                  PO #8841
                </span>
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-xs text-zinc-600 cursor-pointer">
              <button
                type="button"
                onClick={() => setHumanVerified((v) => !v)}
                className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
                  humanVerified
                    ? "bg-zinc-950 border-zinc-950 text-white"
                    : "border-zinc-300 bg-white"
                }`}
              >
                {humanVerified && <Check className="w-3 h-3" />}
              </button>
              <span>Amounts locked from ledger &amp; docs verified</span>
            </label>

            {!approved ? (
              <button
                type="button"
                onClick={() => setApproved(true)}
                className="w-full py-3 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                Approve &amp; send fix
              </button>
            ) : (
              <div className="w-full py-3 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>Approved &amp; dispatched</span>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
