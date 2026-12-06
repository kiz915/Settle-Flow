"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  Mail,
  RefreshCw,
  Send,
  Sparkles,
} from "lucide-react";
import { BLOCKER_LABELS, classifyBlocker } from "@/lib/ai-engine";
import { InvoiceItem, ToneMode } from "@/lib/types";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import {
  logChecklistUpdate,
  logHumanTaskUpdate,
  logDraftApproved,
  logMarkPaid,
  logToneChange,
  logSimulateReply,
} from "@/lib/audit";

interface ApprovalQueueViewProps {
  invoices: InvoiceItem[];
  onApproveSend: (id: string, subject: string, body: string) => void;
  onMarkPaid: (id: string) => void;
  onRegenerateTone: (id: string, tone: ToneMode) => Promise<void>;
  onSimulateReply: (id: string, replyText: string) => void;
  onUpdateChecklist: (
    id: string,
    checklist: {
      poRequired: boolean;
      poVerified: boolean;
      apContactVerified: boolean;
      taxDocsOnFile: boolean;
      portalRegistered: boolean;
    }
  ) => void;
}

const SIMULATED_REPLIES = [
  {
    label: "Need W-9",
    text: "Our AP portal needs your 2026 W-9 and COI before we can release payment.",
  },
  {
    label: "Missing PO#",
    text: "Accounting rejected this invoice—please confirm the purchase order (PO#) on file.",
  },
  {
    label: "Pay Run Friday",
    text: "Scheduled for our ACH check run this Friday.",
  },
  {
    label: "Quality Dispute",
    text: "Holding payment—our team says the final deliverable was incomplete and needs review.",
  },
];

export function ApprovalQueueView({
  invoices,
  onApproveSend,
  onMarkPaid,
  onRegenerateTone,
  onSimulateReply,
  onUpdateChecklist,
}: ApprovalQueueViewProps) {
  const queue = invoices.filter((inv) => inv.status !== "paid");
  const [selectedId, setSelectedId] = useState<string>(queue[0]?.id ?? "");
  const [draftSubject, setDraftSubject] = useState<string>("");
  const [draftBody, setDraftBody] = useState<string>("");
  const [editingId, setEditingId] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState(false);

  const selected = queue.find((i) => i.id === selectedId) ?? queue[0];

  if (selected && editingId !== selected.id) {
    setEditingId(selected.id);
    setDraftSubject(selected.draftSubject);
    setDraftBody(selected.draftBody);
  }

  async function handleToneChange(tone: ToneMode) {
    if (!selected) return;
    setIsGenerating(true);
    await onRegenerateTone(selected.id, tone);
    logToneChange(selected, tone);
    setIsGenerating(false);
    setEditingId("");
  }

  if (!selected) {
    return (
      <div className="rounded-3xl bg-white border border-zinc-200/80 p-12 text-center space-y-3 shadow-[var(--shadow-card)]">
        <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
        <h3 className="text-lg font-bold text-zinc-950">
          Inbox Zero — All Invoices Paid!
        </h3>
        <p className="text-sm text-zinc-500 max-w-md mx-auto">
          Import a new CSV or add an overdue invoice in Invoices &amp; CSV to
          test more blocker resolutions.
        </p>
      </div>
    );
  }

  const blockerMeta = BLOCKER_LABELS[selected.blocker];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left Queue List */}
      <div className="lg:col-span-4 space-y-2.5">
        <div className="flex items-center justify-between px-1 mb-2">
          <span className="text-xs font-mono uppercase tracking-wider text-zinc-500">
            Action Queue ({queue.length})
          </span>
          <span className="text-[11px] text-zinc-400">1-Click Approval</span>
        </div>

        <div className="space-y-2 max-h-[680px] overflow-y-auto pr-1">
          {queue.map((inv) => {
            const active = inv.id === selected.id;
            const meta = BLOCKER_LABELS[inv.blocker];
            return (
              <button
                key={inv.id}
                type="button"
                onClick={() => {
                  setSelectedId(inv.id);
                  setEditingId(inv.id);
                  setDraftSubject(inv.draftSubject);
                  setDraftBody(inv.draftBody);
                }}
                className={cn(
                  "w-full text-left p-4 rounded-2xl border transition-all cursor-pointer",
                  active
                    ? "bg-violet-50/80 border-violet-300 shadow-sm"
                    : "bg-white border-zinc-200/80 hover:border-zinc-300"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-zinc-950 truncate">
                    {inv.clientName}
                  </span>
                  <span className="text-sm font-mono tabular-money font-semibold text-zinc-950 shrink-0">
                    {formatCurrency(inv.amount)}
                  </span>
                </div>
                <div className="flex items-center justify-between mt-2 text-xs">
                  <span className="font-mono text-zinc-500">
                    {inv.invoiceNumber} • {inv.daysOverdue}d late
                  </span>
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded-full text-[10px] font-semibold",
                      inv.blocker === "dispute_flagged"
                        ? "bg-rose-100 text-rose-700"
                        : inv.status === "sent"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-violet-100 text-violet-700"
                    )}
                  >
                    {inv.status === "sent" ? "Follow-up Sent" : meta.label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Thread + Pre-Send Checklist + AI Draft */}
      <div className="lg:col-span-8 rounded-3xl bg-white border border-zinc-200/80 shadow-[var(--shadow-card)] overflow-hidden flex flex-col">
        <div className="p-5 border-b border-zinc-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
          <div>
            <div className="flex items-center gap-2.5">
              <h3 className="text-base font-bold text-zinc-950">
                {selected.clientName}
              </h3>
              <span className="text-xs font-mono text-zinc-500">
                {selected.invoiceNumber}
              </span>
              <span
                className={cn(
                  "px-2.5 py-0.5 rounded-full text-[11px] font-semibold",
                  selected.blocker === "dispute_flagged"
                    ? "bg-rose-100 text-rose-700"
                    : "bg-violet-100 text-violet-700"
                )}
              >
                {blockerMeta.label}
              </span>
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              {selected.contactName} ({selected.contactEmail}) • Due{" "}
              {formatDate(selected.dueDate)}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-lg font-mono tabular-money font-bold text-zinc-950 mr-2">
              {formatCurrency(selected.amount)}
            </span>
            <button
              type="button"
              onClick={() => onMarkPaid(selected.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-xs font-semibold transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Mark Paid</span>
            </button>
          </div>
        </div>

        {selected.blocker === "dispute_flagged" && (
          <div className="px-5 py-3 bg-rose-50 border-b border-rose-200 flex items-center gap-2.5 text-xs text-rose-800">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>
              <strong>Automation Paused:</strong> Client raised a
              deliverable/quality dispute. Review thread before sending.
            </span>
          </div>
        )}

        {/* Pre-Send Readiness Checklist + Human Task */}
        <div className="px-5 py-3.5 border-b border-zinc-100 bg-slate-50/40 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
                Pre-Send Readiness
              </span>
              <span
                className={cn(
                  "px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold",
                  (selected.readinessScore ?? 80) >= 100
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-amber-100 text-amber-800"
                )}
              >
                {selected.readinessScore ?? 80}% Ready
              </span>
            </div>
            <span className="text-[10px] font-mono text-zinc-500">
              {selected.blocker === "payment_schedule" ||
              (selected.blocker === "general_nudge" &&
                selected.apContactVerified !== false &&
                !selected.preSendBlocked)
                ? "Safe-20% Auto-Eligible"
                : "Human-Only Guardrail (Never Auto-Sent)"}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { key: "poVerified" as const, label: "PO # Verified", val: Boolean(selected.poVerified) },
              { key: "apContactVerified" as const, label: "AP Contact OK", val: selected.apContactVerified !== false },
              { key: "taxDocsOnFile" as const, label: "W-9 / GST On File", val: selected.taxDocsOnFile !== false },
              { key: "portalRegistered" as const, label: "Portal Active", val: selected.portalRegistered !== false },
            ].map((chk) => (
              <button
                key={chk.key}
                type="button"
                onClick={() => {
                  const newChecklist = {
                    poRequired: selected.poRequired ?? true,
                    poVerified: chk.key === "poVerified" ? !chk.val : Boolean(selected.poVerified),
                    apContactVerified: chk.key === "apContactVerified" ? !chk.val : selected.apContactVerified !== false,
                    taxDocsOnFile: chk.key === "taxDocsOnFile" ? !chk.val : selected.taxDocsOnFile !== false,
                    portalRegistered: chk.key === "portalRegistered" ? !chk.val : selected.portalRegistered !== false,
                  };
                  onUpdateChecklist(selected.id, newChecklist);
                  logChecklistUpdate(selected, newChecklist);
                }}
                className={cn(
                  "flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold transition-colors cursor-pointer",
                  chk.val
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : "bg-amber-50 border-amber-200 text-amber-800"
                )}
              >
                <span>{chk.val ? "✓" : "○"}</span>
                <span className="truncate">{chk.label}</span>
              </button>
            ))}
          </div>

          {selected.humanActionTask && (
            <div className="px-3 py-2 rounded-xl bg-violet-50 border border-violet-200/80 text-[11px] text-violet-900">
              <strong>Human Task:</strong> {selected.humanActionTask}
            </div>
          )}
        </div>

        {/* Thread History */}
        <div className="p-5 space-y-3 max-h-52 overflow-y-auto border-b border-zinc-100 bg-slate-50/40">
          {selected.thread.map((msg) => (
            <div
              key={msg.id}
              className={cn(
                "p-3.5 rounded-2xl border text-xs leading-relaxed",
                msg.sender === "client_ap"
                  ? "bg-white border-zinc-200 text-zinc-800"
                  : msg.sender === "ai_system"
                    ? "bg-violet-50/70 border-violet-200 text-violet-900"
                    : "bg-zinc-50 border-zinc-200 text-zinc-700"
              )}
            >
              <div className="flex items-center justify-between text-[11px] text-zinc-400 mb-1">
                <span className="font-semibold text-zinc-700 flex items-center gap-1.5">
                  <Mail className="w-3 h-3" />
                  {msg.senderName}
                </span>
                <span>{msg.timestamp}</span>
              </div>
              <p className="whitespace-pre-wrap">{msg.body}</p>
            </div>
          ))}
        </div>

        {/* Simulate AP Reply Bar */}
        <div className="px-5 py-2.5 border-b border-zinc-100 bg-white flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-mono text-zinc-400 mr-1">
            SIMULATE AP REPLY:
          </span>
          {SIMULATED_REPLIES.map((sim) => (
            <button
              key={sim.label}
              type="button"
              onClick={() => {
                onSimulateReply(selected.id, sim.text);
                logSimulateReply(selected, sim.text, classifyBlocker(sim.text));
                setEditingId("");
              }}
              className="px-2.5 py-1 rounded-full bg-zinc-100 hover:bg-zinc-200 text-[11px] font-medium text-zinc-700 transition-colors cursor-pointer"
            >
              {sim.label}
            </button>
          ))}
        </div>

        {/* AI Draft Editor */}
        <div className="p-5 space-y-3.5 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-700">
                <Sparkles className="w-3.5 h-3.5" />
                Reply Draft
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-semibold text-emerald-700">
                <Lock className="w-2.5 h-2.5" />
                {formatCurrency(selected.amount)} locked
              </span>
            </div>

            <div className="flex items-center gap-1 bg-zinc-100 p-1 rounded-full">
              {(["polite", "firm", "executive"] as ToneMode[]).map((tone) => (
                <button
                  key={tone}
                  type="button"
                  disabled={isGenerating}
                  onClick={() => handleToneChange(tone)}
                  className={cn(
                    "px-2.5 py-1 rounded-full text-[11px] font-semibold capitalize transition-colors cursor-pointer",
                    selected.draftTone === tone
                      ? "bg-zinc-950 text-white"
                      : "text-zinc-600 hover:text-zinc-950"
                  )}
                >
                  {tone}
                </button>
              ))}
            </div>
          </div>

          <input
            type="text"
            aria-label="Draft subject"
            value={draftSubject}
            onChange={(e) => setDraftSubject(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-zinc-200 text-xs md:text-sm text-zinc-950 focus:outline-none focus:border-zinc-950"
          />

          <textarea
            rows={6}
            aria-label="Draft body"
            value={draftBody}
            onChange={(e) => setDraftBody(e.target.value)}
            className="w-full px-3.5 py-3 rounded-xl bg-slate-50 border border-zinc-200 text-xs md:text-sm text-zinc-800 leading-relaxed focus:outline-none focus:border-zinc-950 resize-y"
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => handleToneChange(selected.draftTone)}
              disabled={isGenerating}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-zinc-100 hover:bg-zinc-200 text-xs font-semibold text-zinc-700 transition-colors cursor-pointer"
            >
              <RefreshCw
                className={cn("w-3.5 h-3.5", isGenerating && "animate-spin")}
              />
              <span>{isGenerating ? "Drafting..." : "Regenerate Draft"}</span>
            </button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => onApproveSend(selected.id, draftSubject, draftBody)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white text-xs md:text-sm font-semibold transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>1-Click Approve &amp; Send</span>
            </motion.button>
          </div>
        </div>
      </div>
    </div>
  );
}
