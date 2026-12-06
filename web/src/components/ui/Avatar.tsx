"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, LayoutDashboard, LogOut, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

export function getInitials(name?: string | null): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

export function getAvatarColor(name?: string | null): string {
  if (!name) return "bg-zinc-400";
  const colors = [
    "bg-violet-500",
    "bg-indigo-500",
    "bg-blue-500",
    "bg-sky-500",
    "bg-cyan-500",
    "bg-teal-500",
    "bg-emerald-500",
    "bg-green-500",
    "bg-lime-500",
    "bg-amber-500",
    "bg-orange-500",
    "bg-rose-500",
    "bg-pink-500",
    "bg-fuchsia-500",
    "bg-purple-500",
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

interface AvatarProps {
  name?: string | null;
  email?: string | null;
  avatarUrl?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  showTooltip?: boolean;
}

const sizeClasses = {
  sm: "w-6 h-6 text-[10px]",
  md: "w-8 h-8 text-xs",
  lg: "w-10 h-10 text-sm",
  xl: "w-12 h-12 text-base",
};

export function Avatar({
  name,
  email,
  avatarUrl,
  size = "md",
  className = "",
  showTooltip = true,
}: AvatarProps) {
  const initials = getInitials(name ?? email);
  const colorClass = getAvatarColor(name ?? email);

  if (avatarUrl) {
    return (
      <div className={cn("relative inline-flex shrink-0 overflow-hidden rounded-full", sizeClasses[size], className)}>
        <img
          src={avatarUrl}
          alt={name ?? "User avatar"}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "inline-flex items-center justify-center font-semibold text-white select-none shrink-0 rounded-full",
        sizeClasses[size],
        colorClass,
        className
      )}
      title={showTooltip ? (name ?? email ?? "User") : undefined}
    >
      {initials}
    </div>
  );
}

interface UserAvatarProps {
  user?: {
    name?: string | null;
    email?: string | null;
    avatar_url?: string | null;
  } | null;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

export function UserAvatar({ user, size = "md", className = "" }: UserAvatarProps) {
  return (
    <Avatar
      name={user?.name}
      email={user?.email}
      avatarUrl={user?.avatar_url}
      size={size}
      className={className}
    />
  );
}

interface UserMenuProps {
  user?: {
    name?: string | null;
    email?: string | null;
    avatar_url?: string | null;
  } | null;
  onSignOut?: () => void;
  onProfileClick?: () => void;
  className?: string;
}

export function UserMenu({
  user,
  onSignOut,
  onProfileClick,
  className = "",
}: UserMenuProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const displayLabel = user?.name?.trim() || user?.email?.split("@")[0] || "Account";

  return (
    <div ref={menuRef} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-white border border-zinc-200/90 hover:border-zinc-300 shadow-xs transition-colors cursor-pointer"
      >
        <span className="w-7 h-7 rounded-full bg-[#c5f542] text-zinc-950 text-[11px] font-bold flex items-center justify-center shrink-0">
          {getInitials(user?.name ?? user?.email)}
        </span>
        <span className="hidden md:inline-block max-w-[130px] truncate text-xs font-semibold text-zinc-800">
          {displayLabel}
        </span>
        <ChevronDown
          className={cn(
            "w-3.5 h-3.5 text-zinc-400 transition-transform",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-zinc-200/80 shadow-[var(--shadow-float)] p-1.5 z-50"
        >
          <div className="px-3 py-2 border-b border-zinc-100">
            <p className="text-[11px] font-medium text-zinc-400">Signed in as</p>
            <p className="text-xs font-semibold text-zinc-950 truncate">
              {user?.email ?? "Workspace User"}
            </p>
          </div>

          <div className="py-1 space-y-0.5 text-xs">
            <Link
              href="/app"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 font-medium"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              Workspace
            </Link>

            {onProfileClick && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onProfileClick();
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 font-medium text-left cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5" />
                Account &amp; 2FA Settings
              </button>
            )}

            {onSignOut && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onSignOut();
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-rose-600 hover:bg-rose-50 font-medium text-left cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign out
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}