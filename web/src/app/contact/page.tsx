"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Building2, CheckCircle2, CheckSquare } from "lucide-react";
import { useToast } from "@/components/ui/Toast";

export default function ContactSalesPage() {
  const toast = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [entities, setEntities] = useState("2-5 entities");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, company, entities, notes }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        const msg = json.error?.message ?? "Failed to submit inquiry.";
        setError(msg);
        toast.error(msg);
        return;
      }
      setSubmitted(true);
      toast.success("Enterprise inquiry saved! We will follow up shortly.");
    } catch {
      setError("Network error submitting inquiry.");
      toast.error("Network error submitting inquiry.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f6f6f7] flex items-center justify-center p-4">
      <div className="aurora-frame rounded-[2rem] p-4 w-full max-w-lg">
        <div className="rounded-3xl bg-white border border-zinc-200/80 p-7 shadow-[var(--shadow-float)] space-y-6">
          <div className="flex items-center justify-between">
            <Link
              href="/#pricing"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-950"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to pricing
            </Link>
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-zinc-500">
              <Building2 className="w-3.5 h-3.5" />
              Enterprise
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-[#c5f542] flex items-center justify-center text-zinc-950">
              <CheckSquare className="w-4 h-4" />
            </span>
            <div>
              <h1 className="text-xl font-bold text-zinc-950">Contact Enterprise Sales</h1>
              <p className="text-xs text-zinc-500">
                SSO/SCIM, multi-entity consolidation, and custom SLAs.
              </p>
            </div>
          </div>

          {submitted ? (
            <div className="py-6 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <h2 className="text-lg font-bold text-zinc-950">Request saved</h2>
              <p className="text-xs text-zinc-500">
                Thanks {name || "there"} — our team will reach out to{" "}
                <span className="font-mono text-zinc-800">{email}</span>.
              </p>
              <Link
                href="/"
                className="inline-block px-5 py-2.5 rounded-full bg-zinc-950 text-white text-xs font-semibold"
              >
                Return home
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Work email"
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Company name"
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200"
                />
                <select
                  value={entities}
                  onChange={(e) => setEntities(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200"
                >
                  <option value="2-5 entities">2–5 entities</option>
                  <option value="6-15 entities">6–15 entities</option>
                  <option value="15+ entities">15+ entities</option>
                </select>
              </div>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Tell us about your ERP stack (QuickBooks, Zoho Books, NetSuite), SSO, or compliance needs..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200"
              />
              {error && (
                <p className="text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white font-semibold cursor-pointer disabled:opacity-50"
              >
                {submitting ? "Submitting..." : "Request Enterprise Demo →"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
