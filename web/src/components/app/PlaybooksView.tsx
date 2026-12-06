"use client";

import React, { useState } from "react";
import { RotateCcw, Save, ShieldCheck } from "lucide-react";
import { PlaybookSettings } from "@/lib/types";

interface PlaybooksViewProps {
  settings: PlaybookSettings;
  onSave: (next: PlaybookSettings) => void;
  onResetDemo: () => void;
}

export function PlaybooksView({
  settings,
  onSave,
  onResetDemo,
}: PlaybooksViewProps) {
  const [form, setForm] = useState<PlaybookSettings>(settings);
  const [saved, setSaved] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSave(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-3xl rounded-3xl bg-white border border-zinc-200/80 p-6 sm:p-7 shadow-[var(--shadow-card)] space-y-6"
    >
      <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
        <div>
          <h3 className="text-base font-bold text-zinc-950">
            AR Playbooks &amp; Guardrails
          </h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            These links and sender details are deterministically injected into
            every draft.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-700">
          <ShieldCheck className="w-3.5 h-3.5" />
          Never Holds Funds
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="space-y-1.5 text-xs">
          <span className="text-zinc-500 font-medium">Company Name</span>
          <input
            value={form.companyName}
            onChange={(e) => setForm({ ...form, companyName: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200 text-zinc-950 focus:outline-none focus:border-zinc-950"
          />
        </label>
        <label className="space-y-1.5 text-xs">
          <span className="text-zinc-500 font-medium">Sender Name</span>
          <input
            value={form.senderName}
            onChange={(e) => setForm({ ...form, senderName: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200 text-zinc-950 focus:outline-none focus:border-zinc-950"
          />
        </label>
        <label className="space-y-1.5 text-xs">
          <span className="text-zinc-500 font-medium">Sender Title</span>
          <input
            value={form.senderTitle}
            onChange={(e) => setForm({ ...form, senderTitle: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200 text-zinc-950 focus:outline-none focus:border-zinc-950"
          />
        </label>
        <label className="space-y-1.5 text-xs">
          <span className="text-zinc-500 font-medium">
            Base Payment Link (Stripe / QB / ACH / UPI)
          </span>
          <input
            value={form.paymentLinkBase}
            onChange={(e) => setForm({ ...form, paymentLinkBase: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200 text-zinc-950 focus:outline-none focus:border-zinc-950"
          />
        </label>
        <label className="space-y-1.5 text-xs">
          <span className="text-zinc-500 font-medium">W-9 / GST PDF URL</span>
          <input
            value={form.w9Link}
            onChange={(e) => setForm({ ...form, w9Link: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200 text-zinc-950 focus:outline-none focus:border-zinc-950"
          />
        </label>
        <label className="space-y-1.5 text-xs">
          <span className="text-zinc-500 font-medium">
            COI (Insurance) PDF URL
          </span>
          <input
            value={form.coiLink}
            onChange={(e) => setForm({ ...form, coiLink: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200 text-zinc-950 focus:outline-none focus:border-zinc-950"
          />
        </label>
      </div>

      <div className="space-y-3 pt-2">
        <label className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-zinc-200/70 cursor-pointer">
          <div>
            <p className="text-xs font-semibold text-zinc-950">
              Safe-20% Auto-Pilot Mode (Verified Pay-Run Acknowledgements Only)
            </p>
            <p className="text-[11px] text-zinc-500">
              Never auto-sends tax docs, PO requests, or disputes.
            </p>
          </div>
          <input
            type="checkbox"
            checked={!form.requireOneClickApproval}
            onChange={(e) =>
              setForm({ ...form, requireOneClickApproval: !e.target.checked })
            }
            className="w-4 h-4 accent-zinc-950"
          />
        </label>

        <label className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-zinc-200/70 cursor-pointer">
          <div>
            <p className="text-xs font-semibold text-zinc-950">
              Auto-pause on quality/deliverable disputes
            </p>
            <p className="text-[11px] text-zinc-500">
              Flags disputes immediately for human founder review.
            </p>
          </div>
          <input
            type="checkbox"
            checked={form.autoFlagDisputes}
            onChange={(e) =>
              setForm({ ...form, autoFlagDisputes: e.target.checked })
            }
            className="w-4 h-4 accent-zinc-950"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={onResetDemo}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-zinc-100 hover:bg-zinc-200 text-xs font-semibold text-zinc-700 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Demo Data</span>
        </button>

        <button
          type="submit"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saved ? "Saved & Updated Drafts!" : "Save Playbook"}</span>
        </button>
      </div>
    </form>
  );
}
