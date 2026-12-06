"use client";

import React from "react";
import Link from "next/link";

export function ClosingMeadow() {
  return (
    <>
      <section className="max-w-6xl mx-auto px-4 pt-12 pb-16 space-y-10">
        <div className="text-center max-w-xl mx-auto space-y-4">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950 leading-[1.12]">
            Bring every invoice into focus as your team scales.
          </h2>
          <p className="text-xs sm:text-sm text-zinc-500">
            Catch missing POs, W-9/GST docs, and wrong contacts before Day 45.
          </p>
          <div className="pt-1">
            <Link
              href="/checkout"
              className="inline-block px-6 py-2.5 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              Get Started
            </Link>
          </div>
        </div>

        {/* Full-Width Rounded Meadow Banner matching 00:08–00:09 of MP4 */}
        <div className="rounded-[2rem] overflow-hidden h-56 sm:h-72 relative shadow-[var(--shadow-card)] border border-zinc-200/70">
          <img
            src="/images/meadow-hills.jpg"
            alt="Pastel rolling meadow hills"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      <footer className="border-t border-zinc-950/[0.06] py-8 px-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <span>© 2026 SettleFlow. All rights reserved.</span>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/app" className="hover:text-zinc-950 transition-colors">
              Workspace
            </Link>
            <a href="#pricing" className="hover:text-zinc-950 transition-colors">
              Pricing
            </a>
            <Link href="/contact" className="hover:text-zinc-950 transition-colors">
              Contact
            </Link>
            <Link href="/privacy" className="hover:text-zinc-950 transition-colors">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-zinc-950 transition-colors">
              Terms
            </Link>
            <Link href="/refund-policy" className="hover:text-zinc-950 transition-colors">
              Refund Policy
            </Link>
          </div>
        </div>
      </footer>
    </>
  );
}
