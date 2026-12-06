"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, LogIn } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { UserMenu } from "@/components/ui/Avatar";

export function Navbar() {
  const [user, setUser] = useState<{ name?: string | null; email?: string | null; avatar_url?: string | null } | null>(null);

  useEffect(() => {
    fetch("/api/v1/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { data?: { user?: { name?: string; email?: string; avatar_url?: string } } } | null) => {
        if (json?.data?.user) {
          setUser({
            name: json.data.user.name,
            email: json.data.user.email,
            avatar_url: json.data.user.avatar_url,
          });
        }
      })
      .catch(() => {});
  }, []);

  async function handleSignOut() {
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
      setUser(null);
      window.location.href = "/login";
    } catch {
      window.location.href = "/login";
    }
  }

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
        </nav>

        <div className="flex items-center gap-2.5">
          {user ? (
            <>
              <Link
                href="/app"
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold transition-colors"
              >
                <span>Open Workspace</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <UserMenu
                user={user}
                onSignOut={handleSignOut}
                onProfileClick={() => (window.location.href = "/profile")}
              />
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-900 text-xs font-semibold transition-colors"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign in</span>
              </Link>
              <Link
                href="/login"
                className="px-4 py-2 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold transition-colors"
              >
                Start free pilot
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
