"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  CheckCircle2,
  CheckSquare,
  FileText,
  PlugZap,
  Users,
} from "lucide-react";

import { useToast } from "@/components/ui/Toast";

type Step = 1 | 2 | 3 | 4;

export default function OnboardingPage() {
  const router = useRouter();
  const toast = useToast();
  const [step, setStep] = useState<Step>(1);
  const [createdOrgId, setCreatedOrgId] = useState<string>("");
  const [existingOrgName, setExistingOrgName] = useState<string | null>(null);

  // Step 1: Company details
  const [name, setName] = useState("");
  const [country, setCountry] = useState("IN");
  const [currency, setCurrency] = useState("INR");
  const [businessType, setBusinessType] = useState("b2b_agency");

  // Step 2: Invite team
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("ar_specialist");
  const [invitedList, setInvitedList] = useState<string[]>([]);

  // Step 3: Integrations
  const [accountingProvider, setAccountingProvider] = useState<
    "quickbooks" | "xero" | "zoho_books"
  >("zoho_books");
  const [mailboxProvider, setMailboxProvider] = useState<"gmail" | "outlook">(
    "gmail"
  );
  const [connectedProviders, setConnectedProviders] = useState<string[]>([]);

  // Step 4: First client & invoice
  const [clientName, setClientName] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("INV-1001");
  const [invoiceTotal, setInvoiceTotal] = useState("25000.00");
  const [dueDate, setDueDate] = useState("2026-12-30");
  const [poNumber, setPoNumber] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      try {
        const saved = localStorage.getItem("settleflow_onboarding_draft");
        if (saved) {
          const parsed = JSON.parse(saved) as {
            name?: string;
            country?: string;
            currency?: string;
            businessType?: string;
          };
          if (parsed.name) setName(parsed.name);
          if (parsed.country) setCountry(parsed.country);
          if (parsed.currency) setCurrency(parsed.currency);
          if (parsed.businessType) setBusinessType(parsed.businessType);
        }
      } catch {
        // ignore localStorage errors
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        "settleflow_onboarding_draft",
        JSON.stringify({ name, country, currency, businessType })
      );
    } catch {
      // ignore
    }
  }, [name, country, currency, businessType]);

  useEffect(() => {
    let active = true;
    async function checkSession() {
      try {
        const res = await fetch("/api/v1/me", { cache: "no-store" });
        if (res.status === 401) {
          router.replace("/login");
          return;
        }
        if (!res.ok || !active) return;
        const json = (await res.json()) as {
          data?: {
            memberships?: Array<{ organizations?: { name?: string } | null }>;
          };
        };
        const firstOrg = json.data?.memberships?.find((m) => m.organizations)
          ?.organizations;
        if (firstOrg?.name && active) {
          setExistingOrgName(firstOrg.name);
        }
      } catch {
        // Ignore transient network errors on initial check
      }
    }
    void checkSession();
    return () => {
      active = false;
    };
  }, [router]);

  async function handleCreateOrg(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    try {
      const res = await fetch("/api/v1/organizations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug: slug || `org-${Date.now()}`,
          country,
          default_currency: currency,
          business_type: businessType,
        }),
      });
      const json = (await res.json()) as {
        data?: { id?: string };
        error?: { message?: string };
      };
      if (!res.ok || !json.data?.id) {
        setError(json.error?.message ?? "Failed to create workspace");
        return;
      }
      setCreatedOrgId(json.data.id);
      try {
        localStorage.setItem("settleflow_last_org_id", json.data.id);
      } catch {
        // ignore
      }
      toast.success("Workspace created! Invite your team or continue.");
      setStep(2);
    } catch {
      setError("Network error while creating organization.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleInviteMember(e: React.FormEvent) {
    e.preventDefault();
    if (!createdOrgId || !inviteEmail.trim()) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(
        `/api/v1/organizations/${createdOrgId}/invitations`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: inviteEmail.trim(),
            role: inviteRole,
          }),
        }
      );
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setError(json.error?.message ?? "Failed to invite team member");
        return;
      }
      setInvitedList((prev) => [...prev, `${inviteEmail.trim()} (${inviteRole})`]);
      setInviteEmail("");
    } catch {
      setError("Network error while sending invitation.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveProvider(provider: string) {
    if (!createdOrgId) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(
        `/api/v1/organizations/${createdOrgId}/integrations`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            provider,
            status: "connected",
            config: { sync_cadence: "nightly", configured_in_onboarding: true },
          }),
        }
      );
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setError(json.error?.message ?? "Failed to save integration");
        return;
      }
      setConnectedProviders((prev) =>
        prev.includes(provider) ? prev : [...prev, provider]
      );
    } catch {
      setError("Network error while saving integration.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCreateFirstInvoice(e: React.FormEvent) {
    e.preventDefault();
    if (!createdOrgId || !clientName.trim()) return;
    setSubmitting(true);
    setError(null);

    try {
      const clientRes = await fetch(
        `/api/v1/organizations/${createdOrgId}/clients`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: clientName.trim(),
            payment_terms_days: 30,
          }),
        }
      );
      const clientJson = (await clientRes.json()) as {
        data?: { id?: string };
        error?: { message?: string };
      };
      if (!clientRes.ok || !clientJson.data?.id) {
        setError(clientJson.error?.message ?? "Failed to create client");
        return;
      }

      const invRes = await fetch(
        `/api/v1/organizations/${createdOrgId}/invoices`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": crypto.randomUUID(),
          },
          body: JSON.stringify({
            client_id: clientJson.data.id,
            invoice_number: invoiceNumber.trim(),
            currency,
            subtotal: invoiceTotal,
            tax_total: "0.00",
            total: invoiceTotal,
            issue_date: new Date().toISOString().slice(0, 10),
            due_date: dueDate,
            po_number: poNumber.trim() || null,
          }),
        }
      );
      const invJson = (await invRes.json()) as { error?: { message?: string } };
      if (!invRes.ok) {
        setError(invJson.error?.message ?? "Failed to create invoice");
        return;
      }

      localStorage.removeItem("settleflow_onboarding_draft");
      await fetch("/api/v1/organizations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organization_id: createdOrgId,
          onboarding_completed: true,
        }),
      }).catch(() => {});
      toast.success("First client & invoice created! Opening workspace...");
      router.push("/app");
      router.refresh();
    } catch {
      setError("Network error while creating first invoice.");
    } finally {
      setSubmitting(false);
    }
  }

  const stepsMeta = [
    { id: 1 as Step, label: "Company", icon: Building2 },
    { id: 2 as Step, label: "Team", icon: Users },
    { id: 3 as Step, label: "Connect", icon: PlugZap },
    { id: 4 as Step, label: "First Invoice", icon: FileText },
  ];

  return (
    <div className="min-h-screen bg-[#f6f6f7] flex items-center justify-center p-4">
      <div className="aurora-frame rounded-[2rem] p-4 w-full max-w-xl">
        <div className="rounded-3xl bg-white border border-zinc-200/80 p-7 shadow-[var(--shadow-float)] space-y-6">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-[#c5f542] flex items-center justify-center text-zinc-950">
                <CheckSquare className="w-4 h-4" />
              </span>
              <span className="font-bold text-base text-zinc-950">SettleFlow</span>
            </Link>
            <span className="text-[11px] font-mono text-zinc-500">
              Step {step} of 4
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {stepsMeta.map((item) => {
              const Icon = item.icon;
              const active = step === item.id;
              const done = step > item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={!done}
                  onClick={() => {
                    if (done) {
                      setError(null);
                      setStep(item.id);
                    }
                  }}
                  className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-[11px] font-semibold ${
                    active
                      ? "bg-zinc-950 text-white border-zinc-950"
                      : done
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200 cursor-pointer hover:bg-emerald-100"
                        : "bg-slate-50 text-zinc-400 border-zinc-200 cursor-default"
                  }`}
                >
                  {done ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          {existingOrgName && step === 1 && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
              <span className="text-emerald-900">
                Existing workspace ready: <strong>{existingOrgName}</strong>
              </span>
              <Link
                href="/app"
                className="shrink-0 px-3 py-1 rounded-full bg-zinc-950 text-white font-semibold"
              >
                Open Workspace →
              </Link>
            </div>
          )}

          {step === 1 && (
            <form onSubmit={handleCreateOrg} className="space-y-4">
              <div>
                <h1 className="text-2xl font-bold text-zinc-950">
                  Create your company workspace
                </h1>
                <p className="text-xs text-zinc-500 mt-1">
                  Set up tenant isolation, default currency, and pre-send compliance rules.
                </p>
              </div>

              <label className="block space-y-1 text-xs">
                <span className="text-zinc-500 font-medium">Company name</span>
                <input
                  id="org-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="TechNova Solutions Pvt Ltd"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200 text-zinc-950 focus:outline-none focus:border-zinc-950"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1 text-xs">
                  <span className="text-zinc-500 font-medium">Country</span>
                  <select
                    id="org-country"
                    value={country}
                    onChange={(e) => {
                      const c = e.target.value;
                      setCountry(c);
                      setCurrency(c === "IN" ? "INR" : "USD");
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200 text-zinc-950"
                  >
                    <option value="IN">India (GST / TDS)</option>
                    <option value="US">United States (W-9 / COI)</option>
                  </select>
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="text-zinc-500 font-medium">Currency</span>
                  <select
                    id="org-currency"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200 text-zinc-950"
                  >
                    <option value="INR">INR (₹)</option>
                    <option value="USD">USD ($)</option>
                  </select>
                </label>
              </div>

              <label className="block space-y-1 text-xs">
                <span className="text-zinc-500 font-medium">Business type</span>
                <select
                  id="org-type"
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200 text-zinc-950"
                >
                  <option value="b2b_agency">B2B Agency / Consulting</option>
                  <option value="it_msp">IT Managed Service Provider (MSP)</option>
                  <option value="staffing">Staffing &amp; Recruiting</option>
                </select>
              </label>

              {error && (
                <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                {submitting ? "Creating workspace..." : "Create workspace & continue"}
              </button>
            </form>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-2xl font-bold text-zinc-950">Invite your AR team</h2>
                <p className="text-xs text-zinc-500 mt-1">
                  Add finance managers or AR specialists with role-based permissions.
                </p>
              </div>

              <form onSubmit={handleInviteMember} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    id="invite-email"
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="finance@company.com"
                    className="sm:col-span-2 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200 text-xs"
                  />
                  <select
                    id="invite-role"
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value)}
                    className="px-3 py-2.5 rounded-xl bg-slate-50 border border-zinc-200 text-xs"
                  >
                    <option value="finance_manager">Finance Manager</option>
                    <option value="ar_specialist">AR Specialist</option>
                    <option value="admin">Admin</option>
                    <option value="viewer">Viewer</option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={submitting || !inviteEmail.trim()}
                  className="px-4 py-2 rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-900 text-xs font-semibold cursor-pointer disabled:opacity-40"
                >
                  + Add team invitation
                </button>
              </form>

              {invitedList.length > 0 && (
                <div className="rounded-2xl bg-slate-50 border border-zinc-200/70 p-3 space-y-1 text-xs">
                  {invitedList.map((item) => (
                    <p key={item} className="text-emerald-700 font-medium">
                      ✓ Queued invite: {item}
                    </p>
                  ))}
                </div>
              )}

              {error && (
                <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setStep(3);
                  }}
                  className="text-xs font-semibold text-zinc-500 hover:text-zinc-950 cursor-pointer"
                >
                  Skip for now
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setStep(3);
                  }}
                  className="px-5 py-2.5 rounded-full bg-zinc-950 text-white text-xs font-semibold cursor-pointer"
                >
                  Continue →
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-2xl font-bold text-zinc-950">
                  Connect accounting &amp; AP inbox
                </h2>
                <p className="text-xs text-zinc-500 mt-1">
                  Configure your ledger source and inbox sync preferences for this workspace.
                </p>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-4 rounded-2xl bg-slate-50 border border-zinc-200/80 flex items-center justify-between gap-3">
                  <div className="space-y-1">
                    <p className="font-semibold text-zinc-950">Accounting Ledger</p>
                    <select
                      value={accountingProvider}
                      onChange={(e) =>
                        setAccountingProvider(
                          e.target.value as "quickbooks" | "xero" | "zoho_books"
                        )
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-zinc-200 text-xs"
                    >
                      <option value="zoho_books">Zoho Books</option>
                      <option value="quickbooks">QuickBooks Online</option>
                      <option value="xero">Xero</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleSaveProvider(accountingProvider)}
                    className="px-4 py-2 rounded-full bg-zinc-950 text-white font-semibold cursor-pointer"
                  >
                    {connectedProviders.includes(accountingProvider)
                      ? "✓ Configured"
                      : "Enable Sync"}
                  </button>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-zinc-200/80 flex items-center justify-between gap-3">
                  <div className="space-y-1">
                    <p className="font-semibold text-zinc-950">AP Reply Mailbox</p>
                    <select
                      value={mailboxProvider}
                      onChange={(e) =>
                        setMailboxProvider(e.target.value as "gmail" | "outlook")
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-zinc-200 text-xs"
                    >
                      <option value="gmail">Google Workspace (Gmail)</option>
                      <option value="outlook">Microsoft 365 (Outlook)</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleSaveProvider(mailboxProvider)}
                    className="px-4 py-2 rounded-full bg-zinc-950 text-white font-semibold cursor-pointer"
                  >
                    {connectedProviders.includes(mailboxProvider)
                      ? "✓ Configured"
                      : "Enable Sync"}
                  </button>
                </div>
              </div>

              {error && (
                <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setStep(4);
                  }}
                  className="text-xs font-semibold text-zinc-500 hover:text-zinc-950 cursor-pointer"
                >
                  Skip for now
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setStep(4);
                  }}
                  className="px-5 py-2.5 rounded-full bg-zinc-950 text-white text-xs font-semibold cursor-pointer"
                >
                  Continue →
                </button>
              </div>
            </div>
          )}

          {step === 4 && (
            <form onSubmit={handleCreateFirstInvoice} className="space-y-4">
              <div>
                <h2 className="text-2xl font-bold text-zinc-950">
                  Add your first client &amp; invoice
                </h2>
                <p className="text-xs text-zinc-500 mt-1">
                  Ledger amounts are locked once created; every outreach requires human approval.
                </p>
              </div>

              <label className="block space-y-1 text-xs">
                <span className="text-zinc-500 font-medium">Client name</span>
                <input
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Acme Corp"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200"
                />
              </label>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <label className="block space-y-1">
                  <span className="text-zinc-500 font-medium">Invoice #</span>
                  <input
                    required
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-zinc-500 font-medium">Total ({currency})</span>
                  <input
                    required
                    value={invoiceTotal}
                    onChange={(e) => setInvoiceTotal(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200 font-mono"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <label className="block space-y-1">
                  <span className="text-zinc-500 font-medium">Due date</span>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-zinc-500 font-medium">PO # (optional)</span>
                  <input
                    value={poNumber}
                    onChange={(e) => setPoNumber(e.target.value)}
                    placeholder="PO-9921"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-zinc-200"
                  />
                </label>
              </div>

              {error && (
                <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => {
                    router.push("/app");
                    router.refresh();
                  }}
                  className="text-xs font-semibold text-zinc-500 hover:text-zinc-950 cursor-pointer"
                >
                  Skip &amp; open workspace
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-full bg-zinc-950 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  {submitting ? "Saving..." : "Create & open workspace →"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
