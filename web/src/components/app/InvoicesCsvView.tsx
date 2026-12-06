"use client";

import React, { useState } from "react";
import { CheckCircle2, FileSpreadsheet, Plus, Search, Upload } from "lucide-react";
import { BLOCKER_LABELS } from "@/lib/ai-engine";
import { SAMPLE_CSV } from "@/lib/seed-data";
import { InvoiceItem } from "@/lib/types";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

interface InvoicesCsvViewProps {
  invoices: InvoiceItem[];
  onImportCsv: (csvText: string) => Promise<number>;
  onAddManual: (input: {
    invoiceNumber: string;
    clientName: string;
    contactName: string;
    contactEmail: string;
    amount: number;
    dueDate: string;
  }) => Promise<void> | void;
  onMarkPaid: (id: string) => Promise<void> | void;
}

export function InvoicesCsvView({
  invoices,
  onImportCsv,
  onAddManual,
  onMarkPaid,
}: InvoicesCsvViewProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "open" | "paid">("all");
  const [csvText, setCsvText] = useState("");
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  const [invNum, setInvNum] = useState("INV-4110");
  const [client, setClient] = useState("");
  const [contact, setContact] = useState("");
  const [email, setEmail] = useState("");
  const [amount, setAmount] = useState("4500");
  const [dueDate, setDueDate] = useState("2026-11-15");

  const filtered = invoices.filter((inv) => {
    const matchesSearch =
      inv.clientName.toLowerCase().includes(search.toLowerCase()) ||
      inv.invoiceNumber.toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;
    if (statusFilter === "paid") return inv.status === "paid";
    if (statusFilter === "open") return inv.status !== "paid";
    return true;
  });

  async function handleImport() {
    if (!csvText.trim()) return;
    const count = await onImportCsv(csvText);
    setImportNotice(
      count > 0
        ? `Imported ${count} invoice(s) and generated AI drafts.`
        : "Could not parse rows. Ensure header + comma-separated values."
    );
    if (count > 0) setCsvText("");
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(String(reader.result || ""));
    };
    reader.readAsText(file);
  }

  const [addError, setAddError] = useState<string | null>(null);

  function handleAddSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAddError(null);
    if (!client.trim()) {
      setAddError("Client name is required");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim()) && email.trim()) {
      setAddError("Valid email is required");
      return;
    }
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0 || amt > 10_000_000) {
      setAddError("Amount must be a positive number up to 10,000,000");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
      setAddError("Due date must be in YYYY-MM-DD format");
      return;
    }
    try {
      onAddManual({
        invoiceNumber: invNum.trim() || `INV-${Math.floor(4100 + Math.random() * 800)}`,
        clientName: client.trim(),
        contactName: contact.trim() || "AP Team",
        contactEmail: email.trim() || "ap@client.com",
        amount: amt,
        dueDate,
      });
      setClient("");
      setContact("");
      setEmail("");
      setShowAdd(false);
    } catch (err) {
      setAddError(err instanceof Error ? err.message : "Failed to add invoice");
    }
  }

  return (
    <div className="space-y-6">
      {/* CSV Importer */}
      <div className="rounded-3xl bg-white border border-zinc-200/80 p-6 shadow-[var(--shadow-card)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-violet-100 text-violet-700 flex items-center justify-center">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-zinc-950">
                1-Click CSV Ledger Importer
              </h3>
              <p className="text-xs text-zinc-500">
                Export overdue invoices from QuickBooks/Xero and drop or paste below.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCsvText(SAMPLE_CSV)}
              className="px-3.5 py-1.5 rounded-full bg-zinc-100 hover:bg-zinc-200 text-xs font-semibold text-zinc-700 cursor-pointer"
            >
              Load Sample CSV
            </button>
            <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-zinc-100 hover:bg-zinc-200 text-xs font-semibold text-zinc-700 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>Upload .csv</span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <textarea
          rows={3}
          aria-label="CSV input"
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          placeholder="invoice_number,client_name,contact_name,contact_email,amount,due_date"
          className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-zinc-200 font-mono text-xs text-zinc-800 focus:outline-none focus:border-zinc-950"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          {importNotice ? (
            <span className="text-xs font-medium text-emerald-700">{importNotice}</span>
          ) : (
            <span className="text-xs text-zinc-400">
              Auto-generates verified polite follow-up drafts on import.
            </span>
          )}
          <button
            type="button"
            onClick={handleImport}
            disabled={!csvText.trim()}
            className="px-5 py-2 rounded-full bg-zinc-950 hover:bg-zinc-800 disabled:opacity-40 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Import &amp; Draft Replies
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-[240px] max-w-md relative">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5" />
          <input
            type="text"
            aria-label="Search invoices"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search client or invoice #..."
            className="w-full pl-9 pr-3.5 py-2 rounded-full bg-white border border-zinc-200 text-xs md:text-sm text-zinc-950 focus:outline-none focus:border-zinc-950"
          />
        </div>

        <div className="flex items-center gap-2">
          {(["all", "open", "paid"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={cn(
                "px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize transition-colors cursor-pointer",
                statusFilter === tab
                  ? "bg-zinc-950 text-white"
                  : "bg-zinc-100 text-zinc-600 hover:text-zinc-950"
              )}
            >
              {tab}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowAdd((s) => !s)}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Invoice</span>
          </button>
        </div>
      </div>

      {showAdd && (
        <form
          onSubmit={handleAddSubmit}
          className="rounded-3xl bg-white border border-violet-200 p-5 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-3"
        >
          {addError && (
            <div className="sm:col-span-3 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-[11px] text-rose-800">
              {addError}
            </div>
          )}
          <input
            value={invNum}
            onChange={(e) => setInvNum(e.target.value)}
            placeholder="Invoice #"
            className="px-3 py-2 rounded-xl bg-slate-50 border border-zinc-200 text-xs text-zinc-950"
          />
          <input
            required
            value={client}
            onChange={(e) => setClient(e.target.value)}
            placeholder="Client Company *"
            className="px-3 py-2 rounded-xl bg-slate-50 border border-zinc-200 text-xs text-zinc-950"
          />
          <input
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="AP Contact Name"
            className="px-3 py-2 rounded-xl bg-slate-50 border border-zinc-200 text-xs text-zinc-950"
          />
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="AP Email"
            className="px-3 py-2 rounded-xl bg-slate-50 border border-zinc-200 text-xs text-zinc-950"
          />
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Amount USD"
            className="px-3 py-2 rounded-xl bg-slate-50 border border-zinc-200 text-xs text-zinc-950"
          />
          <div className="flex gap-2">
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="flex-1 px-3 py-2 rounded-xl bg-slate-50 border border-zinc-200 text-xs text-zinc-950"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-full bg-zinc-950 text-white font-semibold text-xs cursor-pointer"
            >
              Save
            </button>
          </div>
        </form>
      )}

      {/* Table */}
      <div className="rounded-3xl bg-white border border-zinc-200/80 shadow-[var(--shadow-card)] overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs md:text-sm">
          <thead>
            <tr className="border-b border-zinc-100 text-[11px] font-mono uppercase text-zinc-400">
              <th className="py-3.5 px-4">Invoice</th>
              <th className="py-3.5 px-4">Client</th>
              <th className="py-3.5 px-4">Amount</th>
              <th className="py-3.5 px-4">Due Date</th>
              <th className="py-3.5 px-4">Blocker / Status</th>
              <th className="py-3.5 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {filtered.map((inv) => {
              const meta = BLOCKER_LABELS[inv.blocker];
              return (
                <tr key={inv.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-4 font-mono text-zinc-700">
                    {inv.invoiceNumber}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-zinc-950">{inv.clientName}</div>
                    <div className="text-[11px] text-zinc-400">{inv.contactEmail}</div>
                  </td>
                  <td className="py-3.5 px-4 font-mono tabular-money font-semibold text-zinc-950">
                    {formatCurrency(inv.amount)}
                  </td>
                  <td className="py-3.5 px-4 text-zinc-500">
                    {formatDate(inv.dueDate)}
                  </td>
                  <td className="py-3.5 px-4">
                    {inv.status === "paid" ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                        <CheckCircle2 className="w-3 h-3" />
                        Paid
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-violet-100 text-violet-800">
                        {meta.label}
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {inv.status !== "paid" ? (
                      <button
                        type="button"
                        onClick={() => onMarkPaid(inv.id)}
                        className="px-3.5 py-1 rounded-full bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-xs font-semibold cursor-pointer"
                      >
                        Mark Paid
                      </button>
                    ) : (
                      <span className="text-xs text-zinc-400">Settled</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
