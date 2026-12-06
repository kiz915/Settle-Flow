"use client";

import React, { useMemo, useState } from "react";
import { BarChart3, CheckCircle2, ShieldAlert } from "lucide-react";

interface InvoiceRow {
  id: string;
  client_id: string;
  invoice_number: string;
  currency: string;
  total: string;
  due_date: string;
  payment_status: string;
}

interface BlockerRow {
  id: string;
  category: string;
  status: string;
}

interface ClientRow {
  id: string;
  name: string;
}

interface PaymentRow {
  id: string;
  currency: string;
  amount: string;
  reference: string | null;
}

export function AnalyticsPanel({
  orgId,
  currencySymbol,
  currencyCode,
  clients,
  invoices,
  blockers,
  payments,
  onRecordedPayment,
}: {
  orgId: string;
  currencySymbol: string;
  currencyCode: string;
  clients: ClientRow[];
  invoices: InvoiceRow[];
  blockers: BlockerRow[];
  payments: PaymentRow[];
  onRecordedPayment: () => Promise<void>;
}) {
  const [payClientId, setPayClientId] = useState(clients[0]?.id ?? "");
  const [payAmount, setPayAmount] = useState("");
  const [payRef, setPayRef] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [todayMs] = useState(() => Date.now());

  const metrics = useMemo(() => {
    const today = todayMs;
    const buckets = {
      current: 0,
      d1_30: 0,
      d31_60: 0,
      d61_90: 0,
      d90_plus: 0,
    };
    let overdueDaysSum = 0;
    let overdueCount = 0;

    for (const inv of invoices) {
      if (inv.payment_status === "paid") continue;
      const amt = Number(inv.total || 0);
      const dueMs = new Date(inv.due_date).getTime();
      const daysPast = Math.floor((today - dueMs) / (1000 * 60 * 60 * 24));
      if (daysPast <= 0) {
        buckets.current += amt;
      } else if (daysPast <= 30) {
        buckets.d1_30 += amt;
        overdueDaysSum += daysPast;
        overdueCount++;
      } else if (daysPast <= 60) {
        buckets.d31_60 += amt;
        overdueDaysSum += daysPast;
        overdueCount++;
      } else if (daysPast <= 90) {
        buckets.d61_90 += amt;
        overdueDaysSum += daysPast;
        overdueCount++;
      } else {
        buckets.d90_plus += amt;
        overdueDaysSum += daysPast;
        overdueCount++;
      }
    }

    const avgOverdue = overdueCount > 0 ? Math.round(overdueDaysSum / overdueCount) : 0;

    const blockerCounts = new Map<string, number>();
    for (const b of blockers) {
      blockerCounts.set(b.category, (blockerCounts.get(b.category) ?? 0) + 1);
    }

    const clientExposure = clients.map((c) => {
      const openInv = invoices.filter(
        (i) => i.client_id === c.id && i.payment_status !== "paid"
      );
      const openTotal = openInv.reduce((s, i) => s + Number(i.total || 0), 0);
      return { id: c.id, name: c.name, openCount: openInv.length, openTotal };
    });

    return {
      buckets,
      avgOverdue,
      blockerCounts: Array.from(blockerCounts.entries()),
      clientExposure,
    };
  }, [invoices, blockers, clients, todayMs]);

  async function handleRecordPayment(e: React.FormEvent) {
    e.preventDefault();
    const targetClient = payClientId || clients[0]?.id;
    if (!targetClient || !payAmount) return;
    setSubmitting(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/v1/organizations/${orgId}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_id: targetClient,
          currency: currencyCode,
          amount: payAmount,
          reference: payRef.trim() || null,
        }),
      });
      if (res.ok) {
        setPayAmount("");
        setPayRef("");
        setMsg("Payment recorded and added to reconciliation ledger.");
        await onRecordedPayment();
      } else {
        const j = (await res.json()) as { error?: { message?: string } };
        setMsg(j.error?.message ?? "Failed to record payment.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  const maxBucket = Math.max(
    1,
    metrics.buckets.current,
    metrics.buckets.d1_30,
    metrics.buckets.d31_60,
    metrics.buckets.d61_90,
    metrics.buckets.d90_plus
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 rounded-3xl bg-white border border-zinc-200/80 p-6 shadow-[var(--shadow-card)] space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-zinc-950 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-violet-600" />
              AR Aging Buckets
            </h3>
            <p className="text-xs text-zinc-500">
              Computed live from open invoices in your organization database
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-slate-100 text-xs font-mono font-semibold">
            Avg Overdue: {metrics.avgOverdue}d
          </span>
        </div>

        <div className="space-y-3 text-xs">
          {[
            { label: "Current", value: metrics.buckets.current, color: "bg-emerald-500" },
            { label: "1–30 Days", value: metrics.buckets.d1_30, color: "bg-[#c5f542]" },
            { label: "31–60 Days", value: metrics.buckets.d31_60, color: "bg-amber-400" },
            { label: "61–90 Days", value: metrics.buckets.d61_90, color: "bg-orange-500" },
            { label: "90+ Days", value: metrics.buckets.d90_plus, color: "bg-rose-500" },
          ].map((row) => (
            <div key={row.label} className="space-y-1">
              <div className="flex justify-between">
                <span className="font-medium text-zinc-700">{row.label}</span>
                <span className="font-mono font-semibold">
                  {currencySymbol}
                  {row.value.toLocaleString("en-US", { maximumFractionDigits: 0 })}
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-zinc-100 overflow-hidden">
                <div
                  className={`h-full rounded-full ${row.color}`}
                  style={{ width: `${Math.round((row.value / maxBucket) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="lg:col-span-5 rounded-3xl bg-white border border-zinc-200/80 p-6 shadow-[var(--shadow-card)] space-y-4">
        <h3 className="text-sm font-bold text-zinc-950 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-rose-500" />
          Blocker Heatmap
        </h3>
        {metrics.blockerCounts.length === 0 ? (
          <p className="text-xs text-zinc-400">
            No blockers recorded yet. Classify AP replies in Blockers &amp; Tasks.
          </p>
        ) : (
          <div className="space-y-2 text-xs">
            {metrics.blockerCounts.map(([cat, count]) => (
              <div
                key={cat}
                className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-zinc-200/70"
              >
                <span className="font-mono font-semibold text-zinc-800">{cat}</span>
                <span className="px-2.5 py-0.5 rounded-full bg-violet-100 text-violet-800 font-mono font-bold">
                  {count}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="pt-3 border-t border-zinc-100 space-y-2">
          <h4 className="text-xs font-bold text-zinc-950">Client Exposure</h4>
          {metrics.clientExposure.length === 0 ? (
            <p className="text-xs text-zinc-400">No clients yet.</p>
          ) : (
            metrics.clientExposure.slice(0, 4).map((c) => (
              <div key={c.id} className="flex justify-between text-xs">
                <span className="text-zinc-700 truncate">{c.name}</span>
                <span className="font-mono font-semibold">
                  {currencySymbol}
                  {c.openTotal.toLocaleString("en-US", { maximumFractionDigits: 0 })} ({c.openCount})
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="lg:col-span-12 rounded-3xl bg-white border border-zinc-200/80 p-6 shadow-[var(--shadow-card)] grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleRecordPayment} className="lg:col-span-5 space-y-3">
          <h3 className="text-sm font-bold text-zinc-950">
            Record &amp; Reconcile Payment
          </h3>
          <select
            value={payClientId || clients[0]?.id || ""}
            onChange={(e) => setPayClientId(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-zinc-200 text-xs"
          >
            {clients.length === 0 && <option value="">Add a client first</option>}
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input
              required
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              placeholder={`Amount (${currencyCode})`}
              className="px-3.5 py-2 rounded-xl bg-slate-50 border border-zinc-200 text-xs font-mono"
            />
            <input
              value={payRef}
              onChange={(e) => setPayRef(e.target.value)}
              placeholder="UTR / ACH Ref"
              className="px-3.5 py-2 rounded-xl bg-slate-50 border border-zinc-200 text-xs"
            />
          </div>
          {msg && <p className="text-xs text-emerald-700">{msg}</p>}
          <button
            type="submit"
            disabled={submitting || clients.length === 0}
            className="px-5 py-2 rounded-full bg-zinc-950 text-white text-xs font-semibold cursor-pointer disabled:opacity-40"
          >
            {submitting ? "Recording..." : "Record Payment"}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-2">
          <h4 className="text-xs font-bold text-zinc-950">Recent Reconciled Payments</h4>
          {payments.length === 0 ? (
            <p className="text-xs text-zinc-400">No payments recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {payments.slice(0, 5).map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-zinc-200/70 text-xs"
                >
                  <span className="inline-flex items-center gap-2 font-medium text-zinc-800">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    {p.reference ?? "Bank Settlement"}
                  </span>
                  <span className="font-mono font-bold">
                    {currencySymbol}
                    {Number(p.amount).toLocaleString("en-US")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
