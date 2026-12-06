import React from "react";

export default function ResetPasswordLoading() {
  return (
    <div className="min-h-screen bg-[#f6f6f7] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-white border border-zinc-200 p-7 space-y-4 animate-pulse">
        <div className="h-6 w-32 bg-zinc-200 rounded-full" />
        <div className="h-7 w-48 bg-zinc-200 rounded-xl" />
        <div className="h-10 w-full bg-zinc-100 rounded-xl" />
        <div className="h-10 w-full bg-zinc-100 rounded-xl" />
        <div className="h-10 w-full bg-zinc-200 rounded-full" />
      </div>
    </div>
  );
}
