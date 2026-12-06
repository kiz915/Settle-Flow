"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform } from "motion/react";

export function AuroraVisibility() {
  const [readySet, setReadySet] = useState<number[]>([0, 1, 4, 5, 6, 8, 9, 10, 11]);
  const { scrollY } = useScroll();
  const cardReveal = useTransform(scrollY, [600, 1000], [0, 1]);

  useEffect(() => {
    const timer = setInterval(() => {
      setReadySet((prev) =>
        prev.length === 9 ? [0, 1, 2, 4, 5, 6, 8, 9, 10, 11] : [0, 1, 4, 5, 6, 8, 9, 10, 11]
      );
    }, 2600);
    return () => clearInterval(timer);
  }, []);

  function toggleCell(i: number) {
    setReadySet((prev) =>
      prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]
    );
  }

  return (
    <section id="how-it-works" className="max-w-6xl mx-auto px-4 py-12">
      <motion.div
        className="aurora-frame rounded-[2rem] p-4 sm:p-8 md:p-10"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.25, 0.46, 0.45, 0.94] }}
        style={{ opacity: cardReveal }}
      >
        <motion.div
          className="rounded-3xl bg-white p-6 sm:p-10 shadow-[var(--shadow-card)] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2, ease: [0.25, 0.46, 0.45, 0.94] }}
        >
          {/* Left Copy */}
          <motion.div
            className="lg:col-span-5 space-y-4"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.25, ease: [0.25, 0.46, 0.45, 0.94] }}
          >
            <span className="inline-block px-3 py-1 rounded-full bg-zinc-100 text-zinc-600 text-[11px] font-medium">
              AR Visibility
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950 leading-[1.12]">
              See what blocks your invoices.
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500 leading-relaxed">
              Track readiness across every client before you send. Spot missing
              PO numbers, W-9/GST docs, and unverified AP contacts in real time.
            </p>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.35, ease: [0.25, 0.46, 0.45, 0.94] }}
              className="pt-2"
            >
              <motion.a
                href="/app"
                className="inline-block px-5 py-2.5 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold transition-colors"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                Explore visibility
              </motion.a>
            </motion.div>
          </motion.div>

          {/* Right Interactive Invoice Cluster Grid */}
          <motion.div
            className="lg:col-span-7 space-y-4"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-zinc-950">
                  Uncover blocked invoices
                </h3>
                <p className="text-xs text-zinc-400">
                  See which invoices are ready and which fail pre-send checks.
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-zinc-500">
                <span className="inline-flex items-center gap-1.5">
                  <motion.span
                    className="w-2 h-2 rounded-full bg-violet-400"
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                  />
                  Ready
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-zinc-200" />
                  Blocked
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch">
              <motion.div
                className="sm:col-span-8 grid grid-cols-4 gap-2"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.4, staggerChildren: 0.05 }}
              >
                {Array.from({ length: 12 }).map((_, i) => {
                  const isReady = readySet.includes(i);
                  return (
                    <motion.button
                      key={i}
                      type="button"
                      whileTap={{ scale: 0.92 }}
                      whileHover={{ scale: 1.02 }}
                      onClick={() => toggleCell(i)}
                      aria-label={`Invoice ${i + 1} ${isReady ? "Ready" : "Blocked"}`}
                      className={`h-14 rounded-2xl border flex items-center justify-center transition-colors cursor-pointer ${
                        isReady
                          ? "bg-violet-100/90 border-violet-200"
                          : "bg-zinc-50 border-zinc-200/80 hover:bg-zinc-100"
                      }`}
                    >
                      <motion.span
                        className={`w-4 h-4 rounded-md border border-dashed ${
                          isReady ? "border-violet-400" : "border-zinc-300"
                        }`}
                        animate={isReady ? { rotate: [0, 5, -5, 0] } : {}}
                        transition={isReady ? { duration: 1, repeat: Infinity } : {}}
                      />
                    </motion.button>
                  );
                })}
              </motion.div>

              <motion.div
                className="sm:col-span-4 rounded-2xl bg-emerald-100/75 border border-emerald-200/80 p-4 flex flex-col justify-between text-center"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
              >
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-800">
                  Ready to Send
                </span>
                <motion.p
                  className="font-mono tabular-money text-4xl font-bold text-zinc-950 my-2"
                  initial={{ scale: 0.8 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 0.6, delay: 0.5, type: "spring", stiffness: 200, damping: 15 }}
                >
                  {readySet.length}
                </motion.p>
                <span className="text-[11px] font-medium text-emerald-900">
                  of 12 Invoices
                </span>
              </motion.div>
            </div>
          </motion.div>
        </motion.div>
      </motion.div>
    </section>
  );
}