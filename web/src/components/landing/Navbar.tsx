"use client";

import React from "react";
import Link from "next/link";

export function Navbar() {
  return (
    <header className="sticky top-0 z-50 bg-white/85 backdrop-blur-md border-b border-zinc-950/[0.06]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link
          href="/"
          className="text-lg font-bold tracking-tight text-zinc-950 inline-flex items-center gap-0.5"
        >
          <span>SettleFlow</span>
          <span className="text-violet-600 text-xl leading-none">+</span>
        </Link>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-xs font-medium text-zinc-600"
        >
          <a href="#product" className="hover:text-zinc-950 transition-colors">
            Product
          </a>
          <a href="#how-it-works" className="hover:text-zinc-950 transition-colors">
            How It Works
          </a>
          <a href="#optimization" className="hover:text-zinc-950 transition-colors">
            Benefits
          </a>
          <a href="#pricing" className="hover:text-zinc-950 transition-colors">
            Pricing
          </a>
          <Link
            href="/profile"
            className="hover:text-zinc-950 transition-colors"
          >
            Vendor Profile
          </Link>
        </nav>

        <div className="flex items-center gap-2.5">
          <Link
            href="/app"
            className="px-4 py-2 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold transition-colors"
          >
            Open Workspace
          </Link>
        </div>
      </div>
    </header>
  );
}
