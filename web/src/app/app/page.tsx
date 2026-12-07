"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  CheckCircle2,
  CheckSquare,
  LogOut,
  Plus,
  Search,
  Sparkles,
  WifiOff,
} from "lucide-react";
import { UserMenu } from "@/components/ui/Avatar";
import { AnalyticsPanel } from "@/components/app/AnalyticsPanel";
import { DocumentsVaultPanel } from "@/components/app/DocumentsVaultPanel";
import { TeamIntegrationsPanel } from "@/components/app/TeamIntegrationsPanel";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatCardSkeleton, TableSkeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { FileUploadZone } from "@/components/upload/FileUploadZone";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type TabId =
  | "overview"
  | "invoices"
  | "blockers"
  | "documents"
  | "analytics"
  | "team";

interface OrgSummary {
  id: string;
  name: string;
  slug: string;
  country: string;
  default_currency: string;
  plan?: string;
  billing_status?: string;
}

interface ClientRow {
  id: string;
  name: string;
  tax_id: string | null;
  payment_terms_days: number;
}

interface InvoiceRow {
  id: string;
  client_id: string;
  invoice_number: string;
  currency: string;
  total: string;
  due_date: string;
  po_number: string | null;
  workflow_status: string;
  readiness_state: string;
  payment_status: string;
}

interface BlockerRow {
  id: string;
  invoice_id: string;
  category: string;
  status: string;
  summary: string;
  draft_subject: string | null;
  draft_body: string | null;
}

interface TaskRow {
  id: string;
  invoice_id: string;
  title: string;
  status: string;
}

interface PaymentRow {
  id: string;
  currency: string;
  amount: string;
  reference: string | null;
}

export default function DynamicWorkspacePage() {
  const router = useRouter();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [uploadInvoiceId, setUploadInvoiceId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState("");
  const [orgs, setOrgs] = useState<OrgSummary[]>([]);
  const [activeOrgId, setActiveOrgId] = useState<string>("");
  const [role, setRole] = useState<string>("viewer");

  const [clients, setClients] = useState<ClientRow[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [blockers, setBlockers] = useState<BlockerRow[]>([]);
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);

  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [searchQuery, setSearchQuery] = useState("");
  const [showClientForm, setShowClientForm] = useState(false);
  const [showInvoiceForm, setShowInvoiceForm] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(true);
  const [realtimeLive, setRealtimeLive] = useState(false);

  // Forms
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientTaxId, setClientTaxId] = useState("");
  const [sendingInvoiceId, setSendingInvoiceId] = useState<string | null>(null);
  const [invClientId, setInvClientId] = useState("");
  const [invNumber, setInvNumber] = useState("INV-101");
  const [invTotal, setInvTotal] = useState("25000.00");
  const [invDueDate, setInvDueDate] = useState("2026-12-20");
  const [invPo, setInvPo] = useState("");

  const [replyInvoiceId, setReplyInvoiceId] = useState("");
  const [replyText, setReplyText] = useState("");
  const [editingBlockerId, setEditingBlockerId] = useState<string | null>(null);
  const [draftSubjectEdit, setDraftSubjectEdit] = useState("");
  const [draftBodyEdit, setDraftBodyEdit] = useState("");
  const [draftToEmail, setDraftToEmail] = useState("");
  const [sendingBlockerId, setSendingBlockerId] = useState<string | null>(null);

  const loadOverview = useCallback(async (orgId: string) => {
    const res = await fetch(`/api/v1/organizations/${orgId}/overview`);
    if (!res.ok) return;
    const json = (await res.json()) as {
      data?: {
        role: string;
        clients: ClientRow[];
        invoices: InvoiceRow[];
        blockers: BlockerRow[];
        tasks: TaskRow[];
        payments: PaymentRow[];
      };
    };
    if (!json.data) return;
    setRole(json.data.role);
    setClients(json.data.clients);
    setInvoices(json.data.invoices);
    setBlockers(json.data.blockers);
    setTasks(json.data.tasks);
    setPayments(json.data.payments);
    if (json.data.clients[0]) {
      setInvClientId((prev) => prev || json.data!.clients[0].id);
    }
    if (json.data.invoices[0]) {
      setReplyInvoiceId((prev) => prev || json.data!.invoices[0].id);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      try {
        setLoadError(null);
        const meRes = await fetch("/api/v1/me", { cache: "no-store" });
        if (meRes.status === 401) {
          router.replace("/login");
          return;
        }
        const meJson = (await meRes.json()) as {
          data?: {
            user?: { email?: string };
            memberships?: Array<{ organizations?: OrgSummary }>;
          };
          error?: { message?: string };
        };
        if (!active) return;

        if (!meRes.ok) {
          setLoadError(
            meJson.error?.message ?? "Failed to load your workspace memberships."
          );
          return;
        }

        const userOrgs = (meJson.data?.memberships ?? [])
          .map((m) => m.organizations)
          .filter((o): o is OrgSummary => Boolean(o));

        if (userOrgs.length === 0) {
          router.replace("/onboarding");
          return;
        }

        const lastOrgId =
          typeof window !== "undefined"
            ? localStorage.getItem("settleflow_last_org_id")
            : null;
        const initialOrg = userOrgs.find((o) => o.id === lastOrgId) ?? userOrgs[0];
        setUserEmail(meJson.data?.user?.email ?? "");
        setOrgs(userOrgs);
        setActiveOrgId(initialOrg.id);
        await loadOverview(initialOrg.id);
      } catch (err) {
        if (active) {
          setLoadError(
            err instanceof Error ? err.message : "Failed to load workspace."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void bootstrap();
    return () => {
      active = false;
    };
  }, [router, loadOverview]);

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  useEffect(() => {
    if (!activeOrgId) return;
    const supabase = createSupabaseBrowserClient();
    const channel = supabase
      .channel(`org-live-${activeOrgId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "invoices",
          filter: `organization_id=eq.${activeOrgId}`,
        },
        () => void loadOverview(activeOrgId)
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "blockers",
          filter: `organization_id=eq.${activeOrgId}`,
        },
        () => void loadOverview(activeOrgId)
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "tasks",
          filter: `organization_id=eq.${activeOrgId}`,
        },
        () => void loadOverview(activeOrgId)
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "payments",
          filter: `organization_id=eq.${activeOrgId}`,
        },
        () => void loadOverview(activeOrgId)
      )
      .subscribe((status) => {
        setRealtimeLive(status === "SUBSCRIBED");
      });

    return () => {
      void supabase.removeChannel(channel);
      setRealtimeLive(false);
    };
  }, [activeOrgId, loadOverview]);

  async function handleSignOut() {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.replace("/login");
  }

  async function handleCreateClient(e: React.FormEvent) {
    e.preventDefault();
    if (!activeOrgId || !clientName.trim()) return;
    const res = await fetch(`/api/v1/organizations/${activeOrgId}/clients`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: clientName.trim(),
        contact_email: clientEmail.trim() || null,
        tax_id: clientTaxId.trim() || null,
        payment_terms_days: 30,
      }),
    });
    if (res.ok) {
      setClientName("");
      setClientEmail("");
      setClientTaxId("");
      setShowClientForm(false);
      setNotice("Client added to your organization database.");
      toast.success("Client added to your organization database.");
      await loadOverview(activeOrgId);
    } else {
      const err = (await res.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;
      toast.error(err?.error?.message ?? "Failed to add client.");
    }
  }

  async function handleCreateInvoice(e: React.FormEvent) {
    e.preventDefault();
    if (!activeOrgId || !invClientId) return;
    const activeOrg = orgs.find((o) => o.id === activeOrgId);
    const res = await fetch(`/api/v1/organizations/${activeOrgId}/invoices`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": crypto.randomUUID(),
      },
      body: JSON.stringify({
        client_id: invClientId,
        invoice_number: invNumber.trim(),
        currency: activeOrg?.default_currency ?? "INR",
        subtotal: invTotal,
        tax_total: "0.00",
        total: invTotal,
        issue_date: new Date().toISOString().slice(0, 10),
        due_date: invDueDate,
        po_number: invPo.trim() || null,
      }),
    });
    if (res.ok) {
      setInvNumber(`INV-${Math.floor(102 + Math.random() * 800)}`);
      setInvPo("");
      setNotice("Invoice draft created via RPC & queued in event outbox.");
      toast.success("Invoice draft created.");
      await loadOverview(activeOrgId);
    } else {
      const err = (await res.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;
      const msg = err?.error?.message ?? "Failed to create invoice";
      setNotice(msg);
      toast.error(msg);
    }
  }

  async function handleValidateInvoice(invoiceId: string) {
    if (!activeOrgId) return;
    const res = await fetch(
      `/api/v1/organizations/${activeOrgId}/invoices/${invoiceId}/validate`,
      { method: "POST" }
    );
    if (res.ok) {
      setNotice("Validation queued (202 Accepted) via request_invoice_validation RPC.");
      toast.success("Validation queued.");
      await loadOverview(activeOrgId);
    } else {
      const err = (await res.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;
      toast.error(err?.error?.message ?? "Failed to queue validation.");
    }
  }

  async function handleIngestReply(e: React.FormEvent) {
    e.preventDefault();
    if (!activeOrgId || !replyInvoiceId || !replyText.trim()) return;
    const res = await fetch(
      `/api/v1/organizations/${activeOrgId}/emails/ingest-text`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoice_id: replyInvoiceId,
          reply_text: replyText.trim(),
        }),
      }
    );
    if (res.ok) {
      setReplyText("");
      setNotice("AP reply classified — blocker & human task saved.");
      toast.success("AP reply classified — blocker & human task saved.");
      await loadOverview(activeOrgId);
    }
  }

  async function handleToggleTask(task: TaskRow) {
    if (!activeOrgId) return;
    const nextStatus = task.status === "done" ? "open" : "done";
    await fetch(`/api/v1/organizations/${activeOrgId}/tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    toast.success(nextStatus === "done" ? "Task marked done" : "Task reopened");
    await loadOverview(activeOrgId);
  }

  async function handleSendInvoice(invoiceId: string) {
    if (!activeOrgId) return;
    setSendingInvoiceId(invoiceId);
    try {
      const res = await fetch(
        `/api/v1/organizations/${activeOrgId}/invoices/${invoiceId}/send`,
        { method: "POST" }
      );
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        data?: { email_delivery?: { provider?: string } };
        error?: { message?: string };
      } | null;
      if (!res.ok || !json?.ok) {
        toast.error(json?.error?.message ?? "Failed to send invoice email.");
        return;
      }
      toast.success(
        `Invoice sent via ${json.data?.email_delivery?.provider ?? "email"}.`
      );
      await loadOverview(activeOrgId);
    } finally {
      setSendingInvoiceId(null);
    }
  }

  async function handleBlockerAction(
    b: BlockerRow,
    action: "send" | "resolve"
  ) {
    if (!activeOrgId) return;
    setSendingBlockerId(b.id);
    setNotice(null);
    const isEditing = editingBlockerId === b.id;
    try {
      const res = await fetch(
        `/api/v1/organizations/${activeOrgId}/blockers/${b.id}/send`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action,
            subject: isEditing ? draftSubjectEdit : b.draft_subject ?? undefined,
            body: isEditing ? draftBodyEdit : b.draft_body ?? undefined,
            to_email: isEditing && draftToEmail.trim() ? draftToEmail.trim() : undefined,
          }),
        }
      );
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        data?: { email_delivery?: { provider?: string } };
        error?: { message?: string };
      } | null;
      if (!res.ok || !json?.ok) {
        toast.error(json?.error?.message ?? "Failed to process blocker draft.");
        if (json?.error?.message?.includes("contact email")) {
          setEditingBlockerId(b.id);
          setDraftSubjectEdit(b.draft_subject ?? "");
          setDraftBodyEdit(b.draft_body ?? "");
        }
        return;
      }
      toast.success(
        action === "send"
          ? `Reply sent via ${json.data?.email_delivery?.provider ?? "email"} & blocker resolved.`
          : "Blocker marked as resolved."
      );
      setEditingBlockerId(null);
      setDraftToEmail("");
      await loadOverview(activeOrgId);
    } finally {
      setSendingBlockerId(null);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f6f6f7] p-6 sm:p-10">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </div>
          <TableSkeleton rows={5} />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-[#f6f6f7] flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-3xl bg-white border border-zinc-200 p-6 text-center space-y-4 shadow-[var(--shadow-card)]">
          <h2 className="text-lg font-bold text-zinc-950">Unable to open workspace</h2>
          <p className="text-xs text-rose-600">{loadError}</p>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-full bg-zinc-950 text-white text-xs font-semibold cursor-pointer"
            >
              Retry
            </button>
            <Link
              href="/onboarding"
              className="px-4 py-2 rounded-full bg-zinc-100 text-zinc-800 text-xs font-semibold"
            >
              Back to Onboarding
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const activeOrg = orgs.find((o) => o.id === activeOrgId) ?? orgs[0];
  const currencySymbol = activeOrg?.default_currency === "INR" ? "₹" : "$";
  const openInvoices = invoices.filter((i) => i.payment_status !== "paid");
  const totalOpen = openInvoices.reduce((s, i) => s + Number(i.total || 0), 0);
  const totalCollected = payments.reduce((s, p) => s + Number(p.amount || 0), 0);
  const readyCount = openInvoices.filter((i) => i.po_number).length;

  const filteredInvoices = invoices.filter(
    (i) =>
      i.invoice_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (i.po_number ?? "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  const clientMap = Object.fromEntries(clients.map((c) => [c.id, c.name]));

  const openBlockersCount = blockers.filter((b) => b.status === "open").length;

  return (
    <div className="min-h-screen bg-[#f6f6f7] text-zinc-950">
      {/* Corebit Top Nav */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-zinc-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-[#c5f542] flex items-center justify-center text-zinc-950">
                <CheckSquare className="w-4 h-4" />
              </span>
              <span className="font-bold text-base tracking-tight text-zinc-950">
                SettleFlow
              </span>
            </Link>
            <span
              className={cn(
                "hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold border",
                realtimeLive
                  ? "bg-lime-50 text-zinc-800 border-lime-300"
                  : "bg-zinc-50 text-zinc-400 border-zinc-200"
              )}
            >
              <span
                className={cn(
                  "w-1.5 h-1.5 rounded-full",
                  realtimeLive ? "bg-emerald-500 animate-pulse" : "bg-zinc-300"
                )}
              />
              {realtimeLive ? "Live Sync" : "Connecting"}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <select
              aria-label="Select organization"
              value={activeOrgId}
              onChange={(e) => {
                setActiveOrgId(e.target.value);
                try {
                  localStorage.setItem("settleflow_last_org_id", e.target.value);
                } catch {
                  // ignore
                }
                void loadOverview(e.target.value);
              }}
              className="px-3 py-1.5 rounded-full bg-zinc-100 text-xs font-semibold text-zinc-900"
            >
              {orgs.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name} ({o.default_currency})
                </option>
              ))}
            </select>
            <Link
              href="/onboarding"
              className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-zinc-100 hover:bg-zinc-200 text-xs font-semibold text-zinc-800"
            >
              <Plus className="w-3.5 h-3.5" />
              New Org
            </Link>
            <Link
              href="/profile"
              className="hidden sm:inline-flex px-3 py-1.5 rounded-full bg-zinc-100 hover:bg-zinc-200 text-xs font-semibold text-zinc-800"
            >
              Profile
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {!isOnline && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs font-medium text-amber-900 flex items-center gap-2">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>You appear to be offline. Changes will not save until your connection returns.</span>
          </div>
        )}

        {notice && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-medium text-emerald-800 flex items-center justify-between"
          >
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-emerald-700 font-bold cursor-pointer"
            >
              ×
            </button>
          </motion.div>
        )}

        {/* Corebit Editorial Hero */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
        >
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-zinc-200/80 text-[11px] font-medium text-zinc-600 shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-violet-600" />
              <span>AI Accounts Receivable Workspace</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950">
              {activeOrg?.name}
            </h1>
            <div className="text-xs sm:text-sm text-zinc-500 max-w-xl leading-relaxed flex items-center gap-2.5">
              <UserMenu
                user={{ name: null, email: userEmail, avatar_url: null }}
                onSignOut={handleSignOut}
                onProfileClick={() => setActiveTab("team")}
              />
              <span>
                Track open receivables, resolve AP blockers, and send client follow-ups from one place.
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <motion.button
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={() => setActiveTab("blockers")}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-zinc-950 text-white text-xs font-semibold cursor-pointer"
              >
                <span>Open Blockers</span>
                <span className="w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] font-mono flex items-center justify-center">
                  {openBlockersCount}
                </span>
              </motion.button>
              <motion.button
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={() => {
                  setActiveTab("invoices");
                  setShowInvoiceForm(true);
                  setShowClientForm(false);
                }}
                className="px-4 py-2 rounded-full bg-[#c5f542] text-zinc-950 text-xs font-semibold cursor-pointer"
              >
                + New Invoice
              </motion.button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <motion.div
              whileHover={{ y: -4 }}
              transition={{ type: "spring", stiffness: 300, damping: 22 }}
              className="rounded-3xl bg-gradient-to-br from-sky-400 via-indigo-400 to-violet-400 p-6 text-white shadow-[var(--shadow-card)]"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold text-white/90">
                    Open Receivables
                  </p>
                  <p className="text-[11px] text-white/80 mt-0.5">
                    {openInvoices.length} open • {clients.length} client(s)
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-white/20 text-[10px] font-mono font-semibold">
                  {activeOrg?.default_currency}
                </span>
              </div>
              <p className="font-mono tabular-money text-4xl sm:text-5xl font-bold tracking-tight mt-6">
                {currencySymbol}
                {totalOpen.toLocaleString("en-US", { maximumFractionDigits: 0 })}
              </p>
            </motion.div>
          </div>
        </motion.div>

        {/* Sub-Tab Bar + Search */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200/80 pb-3">
          <div className="flex items-center gap-6 overflow-x-auto">
            {(
              [
                { id: "overview", label: "Overview" },
                { id: "invoices", label: "Clients & Invoices" },
                { id: "blockers", label: "Blockers & Tasks" },
                { id: "documents", label: "Documents Vault" },
                { id: "analytics", label: "Analytics & Cash" },
                { id: "team", label: "Team & Integrations" },
              ] as Array<{ id: TabId; label: string }>
            ).map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={cn(
                    "relative pb-2 text-xs font-semibold whitespace-nowrap cursor-pointer",
                    active ? "text-zinc-950" : "text-zinc-500 hover:text-zinc-950"
                  )}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="corebit-dynamic-tab"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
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
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search invoice # or PO#..."
              className="w-full pl-9 pr-3.5 py-2 rounded-full bg-white border border-zinc-200 text-xs text-zinc-950 focus:outline-none focus:border-zinc-950"
            />
          </div>
        </div>

        <AnimatePresence mode="wait">
        {activeTab === "overview" && (
          <motion.div
            key="tab-overview"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-5"
          >
            <motion.div
              whileHover={{ y: -4 }}
              transition={{ type: "spring", stiffness: 300, damping: 24 }}
              className="lg:col-span-5 rounded-3xl bg-white border border-zinc-200/80 p-6 shadow-[var(--shadow-card)] flex flex-col justify-between space-y-5"
            >
              <div>
                <p className="text-xs font-semibold text-zinc-500">Collected Cash</p>
                <p className="font-mono tabular-money text-3xl font-bold text-zinc-950 mt-1">
                  {currencySymbol}
                  {totalCollected.toLocaleString("en-US", { maximumFractionDigits: 0 })}
                </p>
                <p className="text-xs text-emerald-600 font-semibold mt-1">
                  {payments.length} recorded payment(s)
                </p>
              </div>
              <div className="space-y-2.5 pt-3 border-t border-zinc-100 text-xs">
                <div className="flex justify-between">
                  <span className="font-mono font-bold">{clients.length}</span>
                  <span className="text-zinc-500">Active clients</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-mono font-bold">
                    {tasks.filter((t) => t.status === "open").length}
                  </span>
                  <span className="text-zinc-500">Open action tasks</span>
                </div>
              </div>
            </motion.div>

            <div className="lg:col-span-7 flex flex-col gap-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <motion.div
                  whileHover={{ y: -4 }}
                  transition={{ type: "spring", stiffness: 300, damping: 24 }}
                  className="rounded-3xl bg-gradient-to-br from-indigo-200/80 via-violet-200/80 to-purple-200/80 p-6 flex flex-col justify-between min-h-[150px]"
                >
                  <span className="text-xs font-semibold text-zinc-800">
                    Active Blockers
                  </span>
                  <p className="font-mono tabular-money text-3xl font-bold text-zinc-950">
                    {openBlockersCount}
                  </p>
                </motion.div>

                <motion.div
                  whileHover={{ y: -4 }}
                  transition={{ type: "spring", stiffness: 300, damping: 24 }}
                  className="rounded-3xl bg-white border border-zinc-200/80 p-6 shadow-[var(--shadow-card)] flex flex-col justify-between min-h-[150px]"
                >
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono tabular-money text-2xl font-bold text-zinc-950">
                      {readyCount} Ready
                    </span>
                    <span className="text-[11px] text-zinc-400">with PO#</span>
                  </div>
                  <p className="text-xs text-zinc-500">
                    {openInvoices.length - readyCount} open invoice(s) still missing a PO number.
                  </p>
                </motion.div>
              </div>

              <div className="rounded-3xl bg-white border border-zinc-200/80 p-6 shadow-[var(--shadow-card)]">
                {filteredInvoices.length === 0 ? (
                  <div className="text-center py-6 space-y-2">
                    <p className="text-sm font-semibold text-zinc-950">No invoices yet</p>
                    <p className="text-xs text-zinc-500">
                      Add your first client and invoice in Clients &amp; Invoices or sync from Zoho Books.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-zinc-100">
                    {filteredInvoices.slice(0, 5).map((inv) => (
                      <div
                        key={inv.id}
                        className="grid grid-cols-12 items-center py-2.5 text-xs"
                      >
                        <span className="col-span-5 font-semibold text-zinc-950 truncate">
                          {clientMap[inv.client_id] ?? "Client"}
                        </span>
                        <span className="col-span-3 font-mono text-zinc-500">
                          {inv.invoice_number}
                        </span>
                        <span className="col-span-2 text-zinc-600">
                          {inv.po_number ? "PO Ready" : "No PO"}
                        </span>
                        <span className="col-span-2 text-right font-mono tabular-money font-semibold">
                          {currencySymbol}
                          {Number(inv.total).toLocaleString("en-US")}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === "invoices" && (
          <motion.div
            key="tab-invoices"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
            className="space-y-5"
          >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-zinc-500">
                  {filteredInvoices.length} invoice(s) • {clients.length} client(s)
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowClientForm((v) => !v);
                      setShowInvoiceForm(false);
                    }}
                    className={cn(
                      "px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer",
                      showClientForm
                        ? "bg-zinc-950 text-white border-zinc-950"
                        : "bg-white text-zinc-800 border-zinc-200 hover:bg-zinc-50"
                    )}
                  >
                    + Add Client
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowInvoiceForm((v) => !v);
                      setShowClientForm(false);
                    }}
                    className={cn(
                      "px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer",
                      showInvoiceForm
                        ? "bg-zinc-950 text-white"
                        : "bg-[#c5f542] text-zinc-950 hover:brightness-95"
                    )}
                  >
                    + Create Invoice
                  </button>
                </div>
              </div>

              {showClientForm && (
                <form
                  onSubmit={handleCreateClient}
                  className="rounded-2xl bg-white border border-zinc-200/80 p-5 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-zinc-950">Add Client</h3>
                    <button
                      type="button"
                      onClick={() => setShowClientForm(false)}
                      className="text-xs text-zinc-400 hover:text-zinc-700 cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      required
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="Client company name *"
                      className="px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs"
                    />
                    <input
                      type="email"
                      value={clientEmail}
                      onChange={(e) => setClientEmail(e.target.value)}
                      placeholder="AP Contact Email"
                      className="px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs"
                    />
                    <input
                      value={clientTaxId}
                      onChange={(e) => setClientTaxId(e.target.value)}
                      placeholder="GSTIN / Tax ID (optional)"
                      className="px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-zinc-950 text-white text-xs font-semibold cursor-pointer"
                  >
                    Save Client
                  </button>
                </form>
              )}

              {showInvoiceForm && (
                <form
                  onSubmit={handleCreateInvoice}
                  className="rounded-2xl bg-white border border-zinc-200/80 p-5 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-zinc-950">New Invoice Draft</h3>
                    <button
                      type="button"
                      onClick={() => setShowInvoiceForm(false)}
                      className="text-xs text-zinc-400 hover:text-zinc-700 cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <select
                      required
                      value={invClientId}
                      onChange={(e) => setInvClientId(e.target.value)}
                      className="px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs"
                    >
                      <option value="">Select client...</option>
                      {clients.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <input
                      required
                      value={invNumber}
                      onChange={(e) => setInvNumber(e.target.value)}
                      placeholder="Invoice #"
                      className="px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs"
                    />
                    <input
                      required
                      value={invTotal}
                      onChange={(e) => setInvTotal(e.target.value)}
                      placeholder="Amount (e.g. 25000.00)"
                      className="px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs"
                    />
                    <input
                      type="date"
                      required
                      value={invDueDate}
                      onChange={(e) => setInvDueDate(e.target.value)}
                      className="px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs"
                    />
                    <input
                      value={invPo}
                      onChange={(e) => setInvPo(e.target.value)}
                      placeholder="PO Number (optional)"
                      className="px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs sm:col-span-2"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={clients.length === 0}
                    className="px-4 py-2 rounded-xl bg-zinc-950 text-white text-xs font-semibold cursor-pointer disabled:opacity-40"
                  >
                    Create Invoice
                  </button>
                </form>
              )}

              <div className="rounded-2xl bg-white border border-zinc-200/80 p-5 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-100 text-zinc-400 font-mono uppercase">
                    <th className="py-2.5">Invoice</th>
                    <th className="py-2.5">Client</th>
                    <th className="py-2.5">Amount</th>
                    <th className="py-2.5">Due</th>
                    <th className="py-2.5">PO</th>
                    <th className="py-2.5 text-right">Validation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {filteredInvoices.map((inv) => (
                    <tr key={inv.id}>
                      <td className="py-3 font-mono font-semibold">{inv.invoice_number}</td>
                      <td className="py-3">{clientMap[inv.client_id] ?? "Client"}</td>
                      <td className="py-3 font-mono tabular-money font-semibold">
                        {currencySymbol}
                        {Number(inv.total).toLocaleString("en-US")}
                      </td>
                      <td className="py-3 text-zinc-500">{inv.due_date}</td>
                      <td className="py-3">{inv.po_number ?? "Missing"}</td>
                      <td className="py-3 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() =>
                            setUploadInvoiceId((prev) =>
                              prev === inv.id ? null : inv.id
                            )
                          }
                          className="px-3 py-1 rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-800 font-semibold cursor-pointer"
                        >
                          Upload PDF
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleValidateInvoice(inv.id)}
                          className="px-3 py-1 rounded-full bg-violet-100 hover:bg-violet-200 text-violet-800 font-semibold cursor-pointer"
                        >
                          Queue Validation
                        </button>
                        <button
                          type="button"
                          disabled={sendingInvoiceId === inv.id}
                          onClick={() => void handleSendInvoice(inv.id)}
                          className="px-3 py-1 rounded-full bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-semibold cursor-pointer disabled:opacity-50"
                        >
                          {sendingInvoiceId === inv.id ? "Sending…" : "Send Email"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredInvoices.length === 0 && (
                <div className="pt-4">
                  <EmptyState
                    variant={searchQuery ? "search-empty" : "no-invoices"}
                  />
                </div>
              )}
              {uploadInvoiceId && (
                <div className="mt-4 pt-4 border-t border-zinc-100">
                  <FileUploadZone
                    orgId={activeOrgId}
                    invoiceId={uploadInvoiceId}
                    label="Upload PDF for selected invoice"
                    onUploaded={() => {
                      setUploadInvoiceId(null);
                      void loadOverview(activeOrgId);
                    }}
                  />
                </div>
              )}
            </div>
          </motion.div>
        )}

        {activeTab === "blockers" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleIngestReply}
              className="lg:col-span-5 rounded-3xl bg-white border border-zinc-200/80 p-6 shadow-[var(--shadow-card)] space-y-3"
            >
              <h3 className="text-sm font-bold text-zinc-950">
                Paste AP Reply &amp; Classify Blocker
              </h3>
              <select
                required
                value={replyInvoiceId}
                onChange={(e) => setReplyInvoiceId(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-zinc-200 text-xs"
              >
                <option value="">Select invoice...</option>
                {invoices.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.invoice_number} ({currencySymbol}
                    {i.total})
                  </option>
                ))}
              </select>
              <textarea
                required
                rows={4}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Paste client AP email reply (e.g., Missing PO# or Need GST doc)..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200 text-xs"
              />
              <button
                type="submit"
                disabled={invoices.length === 0}
                className="px-5 py-2 rounded-full bg-zinc-950 text-white text-xs font-semibold cursor-pointer disabled:opacity-40"
              >
                Classify &amp; Draft Fix
              </button>
            </form>

            <div className="lg:col-span-7 space-y-4">
              <div className="rounded-3xl bg-white border border-zinc-200/80 p-6 shadow-[var(--shadow-card)] space-y-3">
                <h3 className="text-sm font-bold text-zinc-950">Human Action Tasks</h3>
                {tasks.length === 0 ? (
                  <EmptyState variant="no-tasks" />
                ) : (
                  tasks.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => void handleToggleTask(t)}
                      className="w-full flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-zinc-200/70 text-left text-xs cursor-pointer"
                    >
                      <span
                        className={cn(
                          "font-medium",
                          t.status === "done" && "line-through text-zinc-400"
                        )}
                      >
                        {t.title}
                      </span>
                      <CheckCircle2
                        className={cn(
                          "w-4 h-4 shrink-0",
                          t.status === "done" ? "text-emerald-600" : "text-zinc-300"
                        )}
                      />
                    </button>
                  ))
                )}
              </div>

              <div className="rounded-3xl bg-white border border-zinc-200/80 p-6 shadow-[var(--shadow-card)] space-y-3">
                <h3 className="text-sm font-bold text-zinc-950">Drafted Blocker Fixes</h3>
                {blockers.length === 0 ? (
                  <EmptyState variant="no-blockers" />
                ) : (
                  blockers.map((b) => {
                    const isEditing = editingBlockerId === b.id;
                    const isResolved = b.status === "resolved";
                    const busy = sendingBlockerId === b.id;
                    return (
                      <div
                        key={b.id}
                        className="p-4 rounded-2xl bg-slate-50 border border-zinc-200/70 space-y-2 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-violet-700">
                            {b.category}
                          </span>
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase",
                              isResolved
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-amber-100 text-amber-800"
                            )}
                          >
                            {b.status}
                          </span>
                        </div>
                        {isEditing ? (
                          <div className="space-y-2">
                            <input
                              type="email"
                              value={draftToEmail}
                              onChange={(e) => setDraftToEmail(e.target.value)}
                              placeholder="Recipient email (optional if client has email)"
                              className="w-full px-3 py-1.5 rounded-xl bg-white border border-zinc-200 text-xs"
                            />
                            <input
                              type="text"
                              value={draftSubjectEdit}
                              onChange={(e) => setDraftSubjectEdit(e.target.value)}
                              className="w-full px-3 py-1.5 rounded-xl bg-white border border-zinc-200 text-xs font-semibold"
                            />
                            <textarea
                              rows={4}
                              value={draftBodyEdit}
                              onChange={(e) => setDraftBodyEdit(e.target.value)}
                              className="w-full px-3 py-1.5 rounded-xl bg-white border border-zinc-200 text-xs"
                            />
                          </div>
                        ) : (
                          <>
                            <p className="font-semibold text-zinc-950">{b.draft_subject}</p>
                            <p className="text-zinc-600 whitespace-pre-wrap">{b.draft_body}</p>
                          </>
                        )}
                        {!isResolved && (
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleBlockerAction(b, "send")}
                              className="px-3.5 py-1.5 rounded-full bg-zinc-950 text-white text-[11px] font-semibold hover:bg-zinc-800 cursor-pointer disabled:opacity-50"
                            >
                              {busy ? "Sending…" : "Approve & Send"}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                if (isEditing) {
                                  setEditingBlockerId(null);
                                } else {
                                  setEditingBlockerId(b.id);
                                  setDraftSubjectEdit(b.draft_subject ?? "");
                                  setDraftBodyEdit(b.draft_body ?? "");
                                }
                              }}
                              className="px-3 py-1.5 rounded-full bg-white border border-zinc-200 text-zinc-700 text-[11px] font-semibold hover:bg-zinc-100 cursor-pointer"
                            >
                              {isEditing ? "Cancel Edit" : "Edit Draft"}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleBlockerAction(b, "resolve")}
                              className="px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold hover:bg-emerald-100 cursor-pointer"
                            >
                              Mark Resolved
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === "documents" && (
          <DocumentsVaultPanel
            orgId={activeOrgId}
            canDelete={role === "owner" || role === "admin" || role === "finance_manager"}
          />
        )}

        {activeTab === "analytics" && (
          <AnalyticsPanel
            orgId={activeOrgId}
            currencySymbol={currencySymbol}
            currencyCode={activeOrg?.default_currency ?? "INR"}
            clients={clients}
            invoices={invoices}
            blockers={blockers}
            payments={payments}
            onRecordedPayment={() => loadOverview(activeOrgId)}
          />
        )}

        {activeTab === "team" && (
          <TeamIntegrationsPanel orgId={activeOrgId} currentRole={role} />
        )}
        </AnimatePresence>
      </main>
    </div>
  );
}
