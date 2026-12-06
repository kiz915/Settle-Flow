"use client";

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
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <Avatar
        name={user?.name}
        email={user?.email}
        avatarUrl={user?.avatar_url}
        size="md"
      />
      <span className="hidden lg:inline-flex items-center gap-1 text-xs font-mono text-zinc-500">
        {user?.email ?? "User"}
      </span>
      <div className="flex items-center gap-1.5">
        {onProfileClick && (
          <button
            type="button"
            onClick={onProfileClick}
            className="p-1.5 rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-600 transition-colors cursor-pointer"
            aria-label="Profile"
            title="Profile"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </button>
        )}
        {onSignOut && (
          <button
            type="button"
            onClick={onSignOut}
            className="p-1.5 rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-600 transition-colors cursor-pointer"
            aria-label="Sign out"
            title="Sign out"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}