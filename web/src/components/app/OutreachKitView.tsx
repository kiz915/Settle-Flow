"use client";

import React, { useState } from "react";
import { Check, Copy, DollarSign, Rocket } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

const COLD_EMAIL = `Subject: Quick question on {{Company}} unpaid invoices

Hi {{FirstName}},

Noticed you run a growing {{Niche — e.g., B2B agency / IT MSP}} and wanted to ask:

How many hours a month does your team spend chasing "missing PO#", resending W-9/GST docs, or fixing wrong AP contacts on overdue invoices?

We built SettleFlow — it checks invoices before they go out, drafts blocker-resolving replies when AP writes back, and tells you who to ask (with 1-click approval).

Zero-risk pilot: Give me 10 overdue invoices. If we don't collect them faster than your baseline, you pay $0.

Worth a 5-minute look this week?`;

const LINKEDIN_DM = `Hey {{FirstName}} — quick one: if you have 5–10 overdue B2B invoices sitting in QuickBooks/Xero right now, I'll run them through our AR Unblocker for free for 14 days. It catches missing PO/W-9/GST blockers and drafts 1-click replies. Pay $0 unless it collects faster. Open to testing it on 10 invoices?`;

export function OutreachKitView() {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [clients, setClients] = useState(15);
  const [price, setPrice] = useState(299);

  function copyText(id: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  const mrr = clients * price;
  const arr = mrr * 12;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-3xl bg-white border border-zinc-200/80 p-6 shadow-[var(--shadow-card)] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[11px] font-mono text-violet-600 uppercase font-semibold">
                Day 1–3 Outbound
              </span>
              <h3 className="text-base font-bold text-zinc-950">
                Zero-Risk Pilot Cold Email
              </h3>
            </div>
            <button
              type="button"
              onClick={() => copyText("email", COLD_EMAIL)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-zinc-100 hover:bg-zinc-200 text-xs font-semibold text-zinc-700 cursor-pointer"
            >
              {copiedId === "email" ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Script</span>
                </>
              )}
            </button>
          </div>
          <pre className="p-4 rounded-2xl bg-slate-50 border border-zinc-200/70 text-xs text-zinc-700 whitespace-pre-wrap font-sans leading-relaxed">
            {COLD_EMAIL}
          </pre>
        </div>

        <div className="lg:col-span-5 rounded-3xl bg-white border border-zinc-200/80 p-6 shadow-[var(--shadow-card)] flex flex-col justify-between space-y-5">
          <div className="space-y-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
            <h3 className="text-base font-bold text-zinc-950">
              Revenue Simulator
            </h3>
            <p className="text-xs text-zinc-500">
              Convert pilot clients to monthly SaaS retainers.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-zinc-500">Paying B2B Clients</span>
                <span className="font-mono text-zinc-950 font-bold">{clients}</span>
              </div>
              <input
                type="range"
                min={1}
                max={200}
                value={clients}
                onChange={(e) => setClients(Number(e.target.value))}
                className="w-full accent-zinc-950"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-zinc-500">Monthly Plan Price</span>
                <span className="font-mono text-zinc-950 font-bold">${price}/mo</span>
              </div>
              <input
                type="range"
                min={99}
                max={999}
                step={50}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full accent-emerald-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-zinc-200/70">
              <span className="text-[10px] font-mono text-zinc-400">MRR</span>
              <p className="text-xl font-bold font-mono tabular-money text-zinc-950 mt-0.5">
                {formatCurrency(mrr)}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200">
              <span className="text-[10px] font-mono text-emerald-700">ARR</span>
              <p className="text-xl font-bold font-mono tabular-money text-emerald-700 mt-0.5">
                {formatCurrency(arr)}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-3xl bg-white border border-zinc-200/80 p-6 shadow-[var(--shadow-card)] space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Rocket className="w-4 h-4 text-violet-600" />
            <h3 className="text-sm font-bold text-zinc-950">
              LinkedIn DM Follow-Up (Founders / Controllers at 10–100 Person Firms)
            </h3>
          </div>
          <button
            type="button"
            onClick={() => copyText("dm", LINKEDIN_DM)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-zinc-100 hover:bg-zinc-200 text-xs font-semibold text-zinc-700 cursor-pointer"
          >
            {copiedId === "dm" ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy DM</span>
              </>
            )}
          </button>
        </div>
        <p className="p-4 rounded-2xl bg-slate-50 border border-zinc-200/70 text-xs md:text-sm text-zinc-700 leading-relaxed">
          {LINKEDIN_DM}
        </p>
      </div>
    </div>
  );
}
