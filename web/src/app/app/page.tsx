"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import {
  AlertTriangle,
  CheckSquare,
  Link2,
  Plus,
  Search,
} from "lucide-react";
import { ApprovalQueueView } from "@/components/app/ApprovalQueueView";
import { InvoicesCsvView } from "@/components/app/InvoicesCsvView";
import { OutreachKitView } from "@/components/app/OutreachKitView";
import { PlaybooksView } from "@/components/app/PlaybooksView";
import {
  apiAddManualInvoice,
  apiApproveInvoice,
  apiImportCsv,
  apiMarkInvoicePaid,
  apiRegenerateDraft,
  apiResetWorkspace,
  apiRunAutopilot,
  apiSimulateReply,
  apiUpdateChecklist,
  apiUpdateSettings,
  fetchWorkspace,
} from "@/lib/api-client";
import {
  classifyBlocker,
  generateReplyDraft,
  parseCsvInvoices,
} from "@/lib/ai-engine";
import {
  createSeedInvoices,
  DEFAULT_SETTINGS,
  SEED_ACTIVITIES,
} from "@/lib/seed-data";
import {
  ActivityLog,
  InvoiceItem,
  PlaybookSettings,
  ToneMode,
} from "@/lib/types";
import { cn, formatCurrency } from "@/lib/utils";
import {
  logChecklistUpdate,
  logHumanTaskUpdate,
  logDraftApproved,
  logMarkPaid,
  logToneChange,
  logSimulateReply,
} from "@/lib/audit";
import { secureGetItem, secureSetItem, secureRemoveItem, STORAGE_KEYS } from "@/lib/secure-storage";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";

type TabId = "overview" | "queue" | "invoices" | "outreach" | "playbooks";

function WorkspaceContent() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as TabId) || "overview";

  const [activeTab, setActiveTab] = useState<TabId>(
    ["overview", "queue", "invoices", "outreach", "playbooks"].includes(initialTab)
      ? initialTab
      : "overview"
  );
  const [settings, setSettings] = useState<PlaybookSettings>(DEFAULT_SETTINGS);
  const [invoices, setInvoices] = useState<InvoiceItem[]>(() =>
    createSeedInvoices(DEFAULT_SETTINGS)
  );
  const [activities, setActivities] = useState<ActivityLog[]>(SEED_ACTIVITIES);
  const [backendOnline, setBackendOnline] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  async function refreshFromBackend() {
    try {
      const snapshot = await fetchWorkspace();
      setSettings(snapshot.settings);
      setInvoices(snapshot.invoices);
      setActivities(snapshot.activities);
      setBackendOnline(true);
    } catch {
      // Keep current state
    }
  }

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const snapshot = await fetchWorkspace();
        if (!active) return;
        setSettings(snapshot.settings);
        setInvoices(snapshot.invoices);
        setActivities(snapshot.activities);
        setBackendOnline(true);
        setHydrated(true);
        return;
      } catch {
        // Fallback to secure localStorage
      }

      try {
        const stored = secureGetItem<{
          settings?: PlaybookSettings;
          invoices?: InvoiceItem[];
          activities?: ActivityLog[];
        }>(STORAGE_KEYS.WORKSPACE);
        if (stored && active) {
          if (stored.settings) setSettings(stored.settings);
          if (stored.invoices) setInvoices(stored.invoices);
          if (stored.activities) setActivities(stored.activities);
        }
      } catch {
        // Ignore
      }
      if (active) setHydrated(true);
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!backendOnline) return;
    const apiBase =
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1";
    const es = new EventSource(`${apiBase}/workspace/stream`);
    es.addEventListener("workspace-updated", () => {
      void refreshFromBackend();
    });
    return () => {
      es.close();
    };
  }, [backendOnline]);

  useEffect(() => {
    if (!hydrated || backendOnline) return;
    try {
      secureSetItem(STORAGE_KEYS.WORKSPACE, { settings, invoices, activities });
    } catch {
      // Ignore
    }
  }, [hydrated, backendOnline, settings, invoices, activities]);

  function pushActivity(entry: Omit<ActivityLog, "id" | "timestamp">) {
    setActivities((prev) => [
      { ...entry, id: `act-${Date.now()}`, timestamp: "Just now" },
      ...prev.slice(0, 14),
    ]);
  }

  async function handleApproveSend(id: string, subject: string, body: string) {
    if (backendOnline) {
      try {
        const updated = await apiApproveInvoice(id, subject, body);
        setInvoices((prev) => prev.map((inv) => (inv.id === id ? updated : inv)));
        await refreshFromBackend();
        return;
      } catch {
        // Fall through
      }
    }

    const targetInvoice = invoices.find((inv) => inv.id === id);
    if (targetInvoice) {
      logDraftApproved(targetInvoice, subject, body);
    }

    setInvoices((prev) =>
      prev.map((inv) => {
        if (inv.id !== id) return inv;
        pushActivity({
          type: "approved",
          title: `Approved & sent follow-up for ${inv.invoiceNumber}`,
          detail: `${inv.clientName} (${formatCurrency(inv.amount)})`,
          amount: inv.amount,
        });
        return {
          ...inv,
          status: "sent",
          draftSubject: subject,
          draftBody: body,
          thread: [
            ...inv.thread,
            {
              id: `msg-${Date.now()}`,
              sender: "vendor",
              senderName: `${settings.senderName} (Approved)`,
              timestamp: "Just now",
              body: `Subject: ${subject}\n\n${body}`,
            },
          ],
        };
      })
    );
  }

  async function handleMarkPaid(id: string) {
    if (backendOnline) {
      try {
        const updated = await apiMarkInvoicePaid(id);
        setInvoices((prev) => prev.map((inv) => (inv.id === id ? updated : inv)));
        await refreshFromBackend();
        return;
      } catch {
        // Fall through
      }
    }

    const targetInvoice = invoices.find((inv) => inv.id === id);
    if (targetInvoice) {
      logMarkPaid(targetInvoice);
    }

    setInvoices((prev) =>
      prev.map((inv) => {
        if (inv.id !== id) return inv;
        pushActivity({
          type: "paid",
          title: `${inv.invoiceNumber} marked Paid`,
          detail: `Collected ${formatCurrency(inv.amount)} from ${inv.clientName}`,
          amount: inv.amount,
        });
        return {
          ...inv,
          status: "paid",
          daysOverdue: 0,
          paidAt: "Just now",
          thread: [
            ...inv.thread,
            {
              id: `msg-${Date.now()}`,
              sender: "ai_system",
              senderName: "Payment Confirmed",
              timestamp: "Just now",
              body: `Payment settled: ${formatCurrency(inv.amount)} recorded.`,
            },
          ],
        };
      })
    );
  }

  async function handleRegenerateTone(id: string, tone: ToneMode) {
    if (backendOnline) {
      try {
        const updated = await apiRegenerateDraft(id, tone);
        setInvoices((prev) => prev.map((inv) => (inv.id === id ? updated : inv)));
        return;
      } catch {
        // Fall through
      }
    }

    const target = invoices.find((i) => i.id === id);
    if (!target) return;
    logToneChange(target, tone);
    const fallback = generateReplyDraft(target, tone, settings);
    setInvoices((prev) =>
      prev.map((inv) =>
        inv.id === id
          ? {
              ...inv,
              draftTone: tone,
              draftSubject: fallback.subject,
              draftBody: fallback.body,
              confidence: fallback.confidence,
            }
          : inv
      )
    );
  }

  async function handleSimulateReply(id: string, replyText: string) {
    if (backendOnline) {
      try {
        const updated = await apiSimulateReply(id, replyText);
        setInvoices((prev) => prev.map((inv) => (inv.id === id ? updated : inv)));
        await refreshFromBackend();
        return;
      } catch {
        // Fall through
      }
    }

    const blocker = classifyBlocker(replyText);
    const targetInvoice = invoices.find((inv) => inv.id === id);
    if (targetInvoice) {
      logSimulateReply(targetInvoice, replyText, blocker);
    }

    setInvoices((prev) =>
      prev.map((inv) => {
        if (inv.id !== id) return inv;
        const updated = { ...inv, blocker };
        const draft = generateReplyDraft(updated, inv.draftTone, settings);
        pushActivity({
          type: blocker === "dispute_flagged" ? "dispute_flagged" : "reply_received",
          title:
            blocker === "dispute_flagged"
              ? `Dispute flagged on ${inv.invoiceNumber}`
              : `AP reply classified on ${inv.invoiceNumber}`,
          detail: replyText,
          amount: inv.amount,
        });
        return {
          ...updated,
          status: blocker === "dispute_flagged" ? "escalated" : "pending_approval",
          draftSubject: draft.subject,
          draftBody: draft.body,
          confidence: draft.confidence,
          thread: [
            ...inv.thread,
            {
              id: `msg-${Date.now()}`,
              sender: "client_ap",
              senderName: `${inv.contactName} (Simulated AP)`,
              timestamp: "Just now",
              blockerDetected: blocker,
              body: replyText,
            },
          ],
        };
      })
    );
  }

  async function handleImportCsv(csvText: string): Promise<number> {
    if (backendOnline) {
      try {
        const res = await apiImportCsv(csvText);
        if (res.importedCount > 0) await refreshFromBackend();
        return res.importedCount;
      } catch {
        // Fall through
      }
    }

    const parsed = parseCsvInvoices(csvText, settings);
    if (parsed.length === 0) return 0;
    setInvoices((prev) => [...parsed, ...prev]);
    pushActivity({
      type: "imported",
      title: `Imported ${parsed.length} overdue invoice(s)`,
      detail: "Generated verified AI drafts ready for 1-click approval.",
    });
    return parsed.length;
  }

  function isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email) && email.length <= 254;
  }

  async function handleAddManual(input: {
    invoiceNumber: string;
    clientName: string;
    contactName: string;
    contactEmail: string;
    amount: number;
    dueDate: string;
  }) {
    // Client-side validation
    const trimmedInvoiceNumber = input.invoiceNumber.trim();
    const trimmedClientName = input.clientName.trim();
    const trimmedContactEmail = input.contactEmail.trim();

    if (!trimmedInvoiceNumber) throw new Error("Invoice number is required");
    if (!trimmedClientName) throw new Error("Client name is required");
    if (!isValidEmail(trimmedContactEmail)) throw new Error("Valid email is required");
    if (!Number.isFinite(input.amount) || input.amount <= 0 || input.amount > 10_000_000) {
      throw new Error("Amount must be a positive number up to 10,000,000");
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.dueDate)) {
      throw new Error("Due date must be in YYYY-MM-DD format");
    }

    // Check for duplicate invoice number
    const existingInvoice = invoices.find(
      (inv) => inv.invoiceNumber.toLowerCase() === trimmedInvoiceNumber.toLowerCase()
    );
    if (existingInvoice) {
      throw new Error(`Invoice ${trimmedInvoiceNumber} already exists`);
    }

    if (backendOnline) {
      try {
        await apiAddManualInvoice(input);
        await refreshFromBackend();
        return;
      } catch {
        // Fall through
      }
    }

    const daysOverdue = Math.max(
      1,
      Math.round((Date.now() - new Date(input.dueDate).getTime()) / 86400000)
    );
    const draft = generateReplyDraft(
      {
        ...input,
        daysOverdue: Number.isFinite(daysOverdue) ? daysOverdue : 14,
        blocker: "general_nudge",
      },
      "polite",
      settings
    );

    const newItem: InvoiceItem = {
      id: `manual-${Date.now()}`,
      ...input,
      invoiceNumber: trimmedInvoiceNumber,
      clientName: trimmedClientName,
      contactEmail: trimmedContactEmail,
      daysOverdue: Number.isFinite(daysOverdue) ? daysOverdue : 14,
      status: "pending_approval",
      blocker: "general_nudge",
      draftSubject: draft.subject,
      draftBody: draft.body,
      draftTone: "polite",
      confidence: draft.confidence,
      thread: [
        {
          id: `msg-${Date.now()}`,
          sender: "ai_system",
          senderName: "SettleFlow Ingestion",
          timestamp: "Just now",
          body: `Added ${trimmedInvoiceNumber} (${formatCurrency(input.amount)}). Drafted polite initial check-in.`,
        },
      ],
    };
    setInvoices((prev) => [newItem, ...prev]);
  }

  async function handleSaveSettings(next: PlaybookSettings) {
    if (backendOnline) {
      try {
        await apiUpdateSettings(next);
        await refreshFromBackend();
        return;
      } catch {
        // Fall through
      }
    }
    setSettings(next);
  }

  async function handleUpdateChecklist(
    id: string,
    checklist: {
      poRequired: boolean;
      poVerified: boolean;
      apContactVerified: boolean;
      taxDocsOnFile: boolean;
      portalRegistered: boolean;
    }
  ) {
    if (backendOnline) {
      try {
        const updated = await apiUpdateChecklist(id, checklist);
        setInvoices((prev) => prev.map((inv) => (inv.id === id ? updated : inv)));
        await refreshFromBackend();
        return;
      } catch {
        // Fall through
      }
    }

    const targetInvoice = invoices.find((inv) => inv.id === id);
    if (targetInvoice) {
      logChecklistUpdate(targetInvoice, checklist);
    }

    setInvoices((prev) =>
      prev.map((inv) => {
        if (inv.id !== id) return inv;
        const total = checklist.poRequired ? 4 : 3;
        let passed = 0;
        if (checklist.poRequired && checklist.poVerified) passed++;
        if (checklist.apContactVerified) passed++;
        if (checklist.taxDocsOnFile) passed++;
        if (checklist.portalRegistered) passed++;
        const score = Math.round((passed * 100) / total);
        return {
          ...inv,
          ...checklist,
          readinessScore: score,
          preSendBlocked: score < 100,
        };
      })
    );
  }

  async function handleResetDemo() {
    if (backendOnline) {
      try {
        const snapshot = await apiResetWorkspace();
        setSettings(snapshot.settings);
        setInvoices(snapshot.invoices);
        setActivities(snapshot.activities);
        return;
      } catch {
        // Fall through
      }
    }
    setSettings(DEFAULT_SETTINGS);
    setInvoices(createSeedInvoices(DEFAULT_SETTINGS));
    setActivities(SEED_ACTIVITIES);
    secureRemoveItem(STORAGE_KEYS.WORKSPACE);
  }

  async function handleRunAutopilot() {
    if (backendOnline) {
      try {
        await apiRunAutopilot();
        await refreshFromBackend();
        return;
      } catch {
        // Fall through
      }
    }
  }

  const openInvoices = invoices.filter((i) => i.status !== "paid");
  const paidInvoices = invoices.filter((i) => i.status === "paid");
  const totalOverdue = openInvoices.reduce((sum, i) => sum + i.amount, 0);
  const totalCollected = paidInvoices.reduce((sum, i) => sum + i.amount, 0);
  const readyCount = openInvoices.filter((i) => !i.preSendBlocked).length;

  const filteredOverviewInvoices = openInvoices.filter(
    (inv) =>
      inv.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inv.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const navItems: Array<{ id: TabId; label: string }> = [
    { id: "overview", label: "Overview" },
    { id: "queue", label: "Approval Queue" },
    { id: "invoices", label: "Invoices & CSV" },
    { id: "outreach", label: "Outreach" },
    { id: "playbooks", label: "Playbooks" },
  ];

  return (
    <div className="min-h-screen bg-[#f6f6f7] text-zinc-950">
      {/* Corebit Top Navigation Bar (matching Screen Recording MP4) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-zinc-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-[#c5f542] flex items-center justify-center text-zinc-950 shadow-xs">
                <CheckSquare className="w-4 h-4" />
              </span>
              <span className="font-bold text-base tracking-tight text-zinc-950">
                SettleFlow
              </span>
            </Link>
            <span
              className={cn(
                "hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold",
                backendOnline
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-amber-50 text-amber-700 border border-amber-200"
              )}
            >
              <span
                className={cn(
                  "w-1.5 h-1.5 rounded-full",
                  backendOnline ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
                )}
              />
              {backendOnline ? "LIVE SSE" : "LOCAL"}
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-zinc-500">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={cn(
                  "transition-colors cursor-pointer",
                  activeTab === item.id
                    ? "text-zinc-950 font-semibold"
                    : "hover:text-zinc-950"
                )}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/profile"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-100 hover:bg-zinc-200 text-xs font-semibold text-zinc-800 transition-colors"
            >
              <span>Vendor Profile</span>
            </Link>
            <button
              type="button"
              onClick={handleRunAutopilot}
              className="px-4 py-2 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Run Safe-20%
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Corebit Hero Split Header (matching 00:02 of MP4) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-4">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950">
              Every Invoice Counts
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500 max-w-xl leading-relaxed">
              See which blockers slow down your cash flow and where readiness is
              missing. Catch POs, W-9/GST docs, and wrong AP contacts before
              sending.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setActiveTab("queue")}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <span>Queue</span>
                <span className="w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] font-mono flex items-center justify-center">
                  {openInvoices.length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("queue")}
                className="px-4 py-2 rounded-full bg-[#c5f542] hover:brightness-95 text-zinc-950 text-xs font-semibold transition-all cursor-pointer"
              >
                View recommendations
              </button>
            </div>
          </div>

          {/* Right Blue/Periwinkle Hero Card (matching "+2.14k" Potential Savings card in MP4) */}
          <div className="lg:col-span-5">
            <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-sky-400 via-indigo-400 to-violet-400 p-6 text-white shadow-[var(--shadow-card)]">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold text-white/90">
                    Open Overdue AR
                  </p>
                  <p className="text-[11px] text-white/80 mt-0.5">
                    +{paidInvoices.length} settled • 100% ledger-locked
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-white/20 backdrop-blur-md text-[10px] font-mono font-semibold">
                  {settings.companyName}
                </span>
              </div>
              <p className="font-mono tabular-money text-4xl sm:text-5xl font-bold tracking-tight mt-6">
                {formatCurrency(totalOverdue)}
              </p>
            </div>
          </div>
        </div>

        {/* Sub-Tab Bar + Search (matching 00:02–00:03 of MP4) */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200/80 pb-3">
          <div className="flex items-center gap-6 overflow-x-auto">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={cn(
                    "relative pb-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer",
                    active ? "text-zinc-950" : "text-zinc-500 hover:text-zinc-950"
                  )}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="corebit-subtab"
                      className="absolute bottom-0 inset-x-0 h-0.5 bg-zinc-950 rounded-full"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              aria-label="Search invoices, clients, or PO"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search invoices, clients, or PO#..."
              className="w-full pl-9 pr-3.5 py-2 rounded-full bg-white border border-zinc-200 text-xs text-zinc-950 focus:outline-none focus:border-zinc-950"
            />
          </div>
        </div>

        {activeTab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Left Tall Card: Collected & Area Chart (matching Compute Spend card in MP4) */}
            <div className="lg:col-span-5 rounded-3xl bg-white border border-zinc-200/80 p-6 shadow-[var(--shadow-card)] flex flex-col justify-between space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-zinc-950">
                  Collected Cash
                </h2>
                <div className="flex items-center gap-1.5">
                  <Link
                    href="/profile"
                    aria-label="Vendor profile"
                    className="w-7 h-7 rounded-full bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center text-zinc-600"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                  </Link>
                  <button
                    type="button"
                    aria-label="Add invoice"
                    onClick={() => setActiveTab("invoices")}
                    className="w-7 h-7 rounded-full bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center text-zinc-600 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <p className="text-[11px] text-zinc-400">Total settled</p>
                <p className="font-mono tabular-money text-3xl sm:text-4xl font-bold text-zinc-950 mt-1">
                  {formatCurrency(totalCollected)}
                </p>
                <p className="text-xs text-emerald-600 font-semibold mt-1">
                  +{paidInvoices.length} invoices cleared cleanly
                </p>
              </div>

              {/* Pastel Pink-to-Sky Area Chart matching MP4 */}
              <div className="relative pt-4">
                <svg viewBox="0 0 280 90" className="w-full h-28 overflow-visible">
                  <defs>
                    <linearGradient id="corebitPinkSky" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#f9a8d4" stopOpacity="0.45" />
                      <stop offset="55%" stopColor="#c4b5fd" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0.45" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M0 72 Q 40 48, 75 58 T 145 36 T 215 44 T 280 20 L 280 90 L 0 90 Z"
                    fill="url(#corebitPinkSky)"
                  />
                  <motion.path
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 1.1, ease: "easeOut" }}
                    d="M0 72 Q 40 48, 75 58 T 145 36 T 215 44 T 280 20"
                    fill="none"
                    stroke="#18181b"
                    strokeWidth="2"
                  />
                  {[
                    { cx: 0, cy: 72 },
                    { cx: 75, cy: 58 },
                    { cx: 145, cy: 36 },
                    { cx: 215, cy: 44 },
                    { cx: 280, cy: 20 },
                  ].map((pt, i) => (
                    <circle
                      key={i}
                      cx={pt.cx}
                      cy={pt.cy}
                      r="3.5"
                      fill="#ffffff"
                      stroke="#18181b"
                      strokeWidth="2"
                    />
                  ))}
                </svg>
                <div className="flex justify-between text-[10px] font-mono text-zinc-400 pt-2">
                  <span>W1</span>
                  <span>W2</span>
                  <span>W3</span>
                  <span>W4</span>
                  <span>Now</span>
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-zinc-100 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-zinc-950">
                    {openInvoices.length}
                  </span>
                  <span className="text-zinc-500">Active overdue invoices</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-zinc-950">
                    {readyCount}
                  </span>
                  <span className="text-zinc-500">100% pre-send ready</span>
                </div>
              </div>
            </div>

            {/* Right Column: Top 2 Cards + Bottom Table (matching 00:03–00:08 of MP4) */}
            <div className="lg:col-span-7 flex flex-col gap-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Lavender Draft Activity Card */}
                <div className="rounded-3xl bg-gradient-to-br from-indigo-200/80 via-violet-200/80 to-purple-200/80 p-6 flex flex-col justify-between min-h-[168px]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-zinc-800">
                      Copilot Activity
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab("queue")}
                      aria-label="Open queue"
                      className="w-7 h-7 rounded-full bg-white/80 hover:bg-white flex items-center justify-center text-zinc-900 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex items-end justify-between gap-2 pt-4">
                    <div>
                      <p className="text-[11px] text-zinc-600">
                        Events logged
                      </p>
                      <p className="font-mono tabular-money text-3xl font-bold text-zinc-950 mt-0.5">
                        {activities.length}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-zinc-950 text-white text-[10px] font-mono font-semibold">
                      Safe-20%
                    </span>
                  </div>
                </div>

                {/* Lime-Green 6x2 Readiness Tile Grid (matching "7 GPUs Available to pause" in MP4) */}
                <div className="rounded-3xl bg-white border border-zinc-200/80 p-6 shadow-[var(--shadow-card)] flex flex-col justify-between min-h-[168px]">
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono tabular-money text-2xl font-bold text-zinc-950">
                      {readyCount} Ready
                    </span>
                    <span className="text-[11px] text-zinc-400">
                      Pre-send verified
                    </span>
                  </div>

                  <div className="grid grid-cols-6 gap-1.5 pt-3">
                    {Array.from({ length: 12 }).map((_, idx) => {
                      const inv = openInvoices[idx];
                      const isReady = inv ? !inv.preSendBlocked : false;
                      return (
                        <button
                          key={idx}
                          type="button"
                          title={
                            inv
                              ? `${inv.invoiceNumber}: ${inv.readinessScore ?? 80}%`
                              : "Empty slot"
                          }
                          onClick={() => setActiveTab("queue")}
                          className={cn(
                            "h-8 rounded-lg flex items-center justify-center transition-transform hover:scale-105 cursor-pointer",
                            isReady
                              ? "bg-[#c5f542]"
                              : inv
                                ? "bg-violet-100"
                                : "bg-zinc-100"
                          )}
                        >
                          <span
                            className={cn(
                              "w-2.5 h-2.5 rounded-xs border",
                              isReady
                                ? "border-zinc-800/30 bg-white/40"
                                : "border-zinc-300"
                            )}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Bottom Minimalist Readiness Table (matching Workload / Utilization / Cost table in MP4) */}
              <div className="rounded-3xl bg-white border border-zinc-200/80 p-6 shadow-[var(--shadow-card)] flex-1">
                <div className="grid grid-cols-12 text-[11px] font-medium text-zinc-400 pb-3 border-b border-zinc-100">
                  <span className="col-span-5">Client</span>
                  <span className="col-span-2">Invoice</span>
                  <span className="col-span-3">Readiness</span>
                  <span className="col-span-2 text-right">Amount</span>
                </div>

                <div className="divide-y divide-zinc-100">
                  {filteredOverviewInvoices.slice(0, 5).map((inv) => {
                    const score = inv.readinessScore ?? 80;
                    return (
                      <button
                        key={inv.id}
                        type="button"
                        onClick={() => setActiveTab("queue")}
                        className="w-full grid grid-cols-12 items-center py-3 text-left hover:bg-slate-50/80 transition-colors cursor-pointer"
                      >
                        <span className="col-span-5 text-xs font-semibold text-zinc-950 truncate pr-2">
                          {inv.clientName}
                        </span>
                        <span className="col-span-2 font-mono text-[11px] text-zinc-500">
                          {inv.invoiceNumber}
                        </span>
                        <div className="col-span-3 flex items-center gap-2 pr-2">
                          <span className="font-mono text-[11px] text-zinc-600 w-8">
                            {score}%
                          </span>
                          <div className="flex-1 h-1.5 rounded-full bg-zinc-100 overflow-hidden">
                            <div
                              className={cn(
                                "h-full rounded-full",
                                score >= 100
                                  ? "bg-[#9be31d]"
                                  : score >= 75
                                    ? "bg-amber-400"
                                    : "bg-rose-400"
                              )}
                              style={{ width: `${score}%` }}
                            />
                          </div>
                        </div>
                        <span className="col-span-2 text-right font-mono tabular-money text-xs font-semibold text-zinc-950">
                          {formatCurrency(inv.amount)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "queue" && (
          <ErrorBoundary
            fallback={
              <div className="rounded-3xl bg-white border border-zinc-200/80 p-8 text-center space-y-3 shadow-[var(--shadow-card)]">
                <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto" />
                <h3 className="text-lg font-bold text-zinc-950">Approval Queue Unavailable</h3>
                <p className="text-sm text-zinc-500">Unable to load the approval queue. Please try switching tabs or refreshing.</p>
              </div>
            }
          >
            <ApprovalQueueView
              invoices={invoices}
              onApproveSend={handleApproveSend}
              onMarkPaid={handleMarkPaid}
              onRegenerateTone={handleRegenerateTone}
              onSimulateReply={handleSimulateReply}
              onUpdateChecklist={handleUpdateChecklist}
            />
          </ErrorBoundary>
        )}

        {activeTab === "invoices" && (
          <ErrorBoundary
            fallback={
              <div className="rounded-3xl bg-white border border-zinc-200/80 p-8 text-center space-y-3 shadow-[var(--shadow-card)]">
                <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto" />
                <h3 className="text-lg font-bold text-zinc-950">Invoices View Unavailable</h3>
                <p className="text-sm text-zinc-500">Unable to load the invoices view. Please try switching tabs or refreshing.</p>
              </div>
            }
          >
            <InvoicesCsvView
              invoices={invoices}
              onImportCsv={handleImportCsv}
              onAddManual={handleAddManual}
              onMarkPaid={handleMarkPaid}
            />
          </ErrorBoundary>
        )}

        {activeTab === "outreach" && (
          <ErrorBoundary
            fallback={
              <div className="rounded-3xl bg-white border border-zinc-200/80 p-8 text-center space-y-3 shadow-[var(--shadow-card)]">
                <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto" />
                <h3 className="text-lg font-bold text-zinc-950">Outreach Kit Unavailable</h3>
                <p className="text-sm text-zinc-500">Unable to load the outreach kit. Please try switching tabs or refreshing.</p>
              </div>
            }
          >
            <OutreachKitView />
          </ErrorBoundary>
        )}

        {activeTab === "playbooks" && (
          <ErrorBoundary
            fallback={
              <div className="rounded-3xl bg-white border border-zinc-200/80 p-8 text-center space-y-3 shadow-[var(--shadow-card)]">
                <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto" />
                <h3 className="text-lg font-bold text-zinc-950">Playbooks Unavailable</h3>
                <p className="text-sm text-zinc-500">Unable to load playbooks. Please try switching tabs or refreshing.</p>
              </div>
            }
          >
            <PlaybooksView
              settings={settings}
              onSave={handleSaveSettings}
              onResetDemo={handleResetDemo}
            />
          </ErrorBoundary>
        )}
      </main>
    </div>
  );
}

export default function AppPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f6f6f7] flex items-center justify-center text-xs text-zinc-500">
          Loading SettleFlow Workspace...
        </div>
      }
    >
      <WorkspaceContent />
    </Suspense>
  );
}
