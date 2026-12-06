"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform } from "motion/react";

const TILES = [
  "PO #",
  "W-9",
  "GST",
  "AP",
  "TDS",
  "COI",
  "ACH",
  "UPI",
];

export function CorebitHero() {
  const [readiness, setReadiness] = useState(72);
  const [activeTiles, setActiveTiles] = useState<number[]>([0, 1, 4, 5]);
  const { scrollY } = useScroll();

  // Scroll-triggered animations
  const heroOpacity = useTransform(scrollY, [0, 300], [1, 0]);
  const heroScale = useTransform(scrollY, [0, 300], [1, 0.95]);
  const auroraOpacity = useTransform(scrollY, [0, 400], [1, 0.3]);
  const cardStagger = useTransform(scrollY, [100, 500], [0, 1]);

  useEffect(() => {
    const timer = setInterval(() => {
      setReadiness((prev) => (prev === 72 ? 88 : prev === 88 ? 100 : 72));
      setActiveTiles((prev) =>
        prev.length === 4 ? [0, 1, 2, 4, 5, 6] : prev.length === 6 ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 1, 4, 5]
      );
    }, 2400);
    return () => clearInterval(timer);
  }, []);

  function toggleTile(idx: number) {
    setActiveTiles((prev) => {
      const next = prev.includes(idx)
        ? prev.filter((i) => i !== idx)
        : [...prev, idx];
      setReadiness(Math.round((next.length / TILES.length) * 100));
      return next;
    });
  }

  const circumference = 2 * Math.PI * 34;
  const strokeDashoffset = circumference - (readiness / 100) * circumference;

  return (
    <section id="product" className="relative pt-14 pb-20 px-4 overflow-hidden">
      {/* Subtle Pastel Aurora Side Glows matching Corebit MP4 */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-[420px] h-[420px] rounded-full bg-sky-200/45 blur-[110px]"
        style={{ opacity: auroraOpacity }}
        animate={{
          x: [0, 20, 0],
          y: [0, -15, 0]
        }}
        transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
      />
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -right-24 w-[420px] h-[420px] rounded-full bg-violet-200/45 blur-[110px]"
        style={{ opacity: auroraOpacity }}
        animate={{
          x: [0, -15, 0],
          y: [0, 20, 0]
        }}
        transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
      />

      <motion.div
        className="max-w-6xl mx-auto relative z-10 space-y-12"
        style={{ opacity: heroOpacity, scale: heroScale }}
      >
        {/* Centered Editorial Header */}
        <div className="text-center max-w-2xl mx-auto space-y-5">
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-[-0.03em] text-zinc-950 leading-[1.06]"
          >
            Less Chasing. Faster Cash.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="text-sm sm:text-base text-zinc-500 max-w-xl mx-auto leading-relaxed"
          >
            Stop invoices from getting stuck on missing POs, W-9/GST docs, or
            wrong AP contacts—with ledger-locked drafts and human approval.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="flex flex-wrap items-center justify-center gap-3 pt-1"
          >
            <motion.a
              href="/app"
              className="px-6 py-2.5 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white text-xs sm:text-sm font-semibold transition-all shadow-sm"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              Start free pilot
            </motion.a>
            <motion.a
              href="/app?tab=queue"
              className="px-6 py-2.5 rounded-full bg-white hover:bg-zinc-50 text-zinc-900 border border-zinc-200 text-xs sm:text-sm font-semibold transition-all"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              Explore product
            </motion.a>
          </motion.div>
        </div>

        {/* 3-Column Meadow Card Trio (matching 00:00–00:03 of MP4) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          {/* Left Meadow Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.25, ease: [0.25, 0.46, 0.45, 0.94] }}
            whileHover={{ y: -6, scale: 1.01, transition: { type: "spring", stiffness: 300, damping: 20 } }}
            className="md:col-span-3 relative rounded-3xl overflow-hidden h-64 flex items-center justify-center p-4 shadow-[var(--shadow-card)] border border-zinc-200/70"
          >
            <img
              src="/images/meadow-hills.jpg"
              alt="Pastel meadow hills"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="relative z-10 w-full rounded-2xl bg-white/95 backdrop-blur-md p-4 shadow-lg border border-white space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-zinc-500">
                  Blocker fix
                </span>
                <span className="px-2 py-0.5 rounded-full bg-violet-100 text-violet-700 text-[10px] font-semibold">
                  Verified
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <p className="text-[10px] text-zinc-400">Before</p>
                  <p className="font-mono tabular-money text-base font-bold text-zinc-950">
                    Day 45
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-zinc-400">With Check</p>
                  <p className="font-mono tabular-money text-base font-bold text-emerald-600">
                    Day 2
                  </p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Center Tall Focal Meadow Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
            whileHover={{ y: -6, scale: 1.01, transition: { type: "spring", stiffness: 300, damping: 20 } }}
            className="md:col-span-6 relative rounded-3xl overflow-hidden h-72 md:h-80 flex items-center justify-center p-5 sm:p-7 shadow-[var(--shadow-float)] border border-zinc-200/70"
          >
            <img
              src="/images/meadow-hills.jpg"
              alt="Pastel meadow hills"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="relative z-10 w-full rounded-2xl bg-white/95 backdrop-blur-md p-5 shadow-xl border border-white grid grid-cols-12 gap-4 items-center">
              {/* Left Radial Readiness Gauge */}
              <div className="col-span-5 flex flex-col items-center justify-center border-r border-zinc-100 pr-3">
                <span className="text-[11px] font-semibold text-zinc-500 mb-2">
                  Readiness
                </span>
                <div className="relative w-24 h-24 flex items-center justify-center">
                  <svg className="w-24 h-24 -rotate-90" viewBox="0 0 80 80">
                    <circle
                      cx="40"
                      cy="40"
                      r="34"
                      fill="none"
                      stroke="#f1f5f9"
                      strokeWidth="7"
                    />
                    <motion.circle
                      cx="40"
                      cy="40"
                      r="34"
                      fill="none"
                      stroke="#8b5cf6"
                      strokeWidth="7"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      animate={{ strokeDashoffset }}
                      transition={{ duration: 0.8, ease: [0.25, 0.46, 0.45, 0.94] }}
                    />
                  </svg>
                  <span className="absolute font-mono tabular-money text-lg font-bold text-zinc-950">
                    {readiness}%
                  </span>
                </div>
              </div>

              {/* Right 4x2 Interactive Check Grid */}
              <div className="col-span-7 space-y-2">
                <div className="grid grid-cols-4 gap-1.5">
                  {TILES.map((label, idx) => {
                    const active = activeTiles.includes(idx);
                    return (
                      <motion.button
                        key={label}
                        type="button"
                        onClick={() => toggleTile(idx)}
                        whileTap={{ scale: 0.92 }}
                        whileHover={{ scale: 1.05 }}
                        className={`h-10 rounded-xl text-[10px] font-mono font-semibold transition-all cursor-pointer ${
                          active
                            ? "bg-violet-300/75 text-violet-950 shadow-sm"
                            : "bg-zinc-100 text-zinc-400 hover:bg-zinc-200"
                        }`}
                      >
                        {label}
                      </motion.button>
                    );
                  })}
                </div>
                <p className="text-[10px] text-zinc-400 text-right font-mono">
                  Click tiles to test checklist
                </p>
              </div>
            </div>
          </motion.div>

          {/* Right Meadow Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.35, ease: [0.25, 0.46, 0.45, 0.94] }}
            whileHover={{ y: -6, scale: 1.01, transition: { type: "spring", stiffness: 300, damping: 20 } }}
            className="md:col-span-3 relative rounded-3xl overflow-hidden h-64 flex items-center justify-center p-4 shadow-[var(--shadow-card)] border border-zinc-200/70"
          >
            <img
              src="/images/meadow-hills.jpg"
              alt="Pastel meadow hills"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="relative z-10 w-full rounded-2xl bg-white/95 backdrop-blur-md p-4 shadow-lg border border-white space-y-2.5">
              <span className="text-[11px] font-medium text-zinc-500">
                Unblocked cash
              </span>
              <div className="flex items-baseline justify-between">
                <span className="font-mono tabular-money text-lg font-bold text-zinc-950">
                  $28,550
                </span>
                <span className="text-[10px] font-mono font-semibold text-emerald-600">
                  ₹3.4L
                </span>
              </div>
              <svg viewBox="0 0 120 36" className="w-full h-9 overflow-visible">
                <defs>
                  <linearGradient id="corebitArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path
                  d="M0 30 Q 25 22, 45 24 T 85 12 T 120 4 L 120 36 L 0 36 Z"
                  fill="url(#corebitArea)"
                />
                <motion.path
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 1.5, ease: [0.25, 0.46, 0.45, 0.94] }}
                  d="M0 30 Q 25 22, 45 24 T 85 12 T 120 4"
                  fill="none"
                  stroke="#8b5cf6"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
}
