"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Download, PlugZap, ShieldCheck, Trash2, UserPlus, Users } from "lucide-react";

interface MemberRow {
  user_id: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

interface InviteRow {
  id: string;
  email: string;
  role: string;
  status: string;
  created_at: string;
}

interface IntegrationRow {
  id: string;
  provider: string;
  status: string;
  last_synced_at: string | null;
}

interface AuditRow {
  id: string;
  action: string;
  target_type: string;
  created_at: string;
}

const PROVIDERS = [
  { id: "zoho_books", label: "Zoho Books", group: "Accounting", comingSoon: false },
  { id: "gmail", label: "Gmail AP Inbox", group: "Mailbox", comingSoon: false },
  { id: "stripe", label: "Stripe Payments", group: "Payments", comingSoon: false },
  { id: "resend", label: "Resend Email Alerts", group: "Notifications", comingSoon: false },
  { id: "webhook", label: "Outbound Webhooks", group: "API", comingSoon: false },
  { id: "quickbooks", label: "QuickBooks Online", group: "Accounting", comingSoon: true },
  { id: "xero", label: "Xero", group: "Accounting", comingSoon: true },
  { id: "outlook", label: "Outlook 365 Inbox", group: "Mailbox", comingSoon: true },
] as const;

export function TeamIntegrationsPanel({
  orgId,
  currentRole,
}: {
  orgId: string;
  currentRole: string;
}) {
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [invitations, setInvitations] = useState<InviteRow[]>([]);
  const [integrations, setIntegrations] = useState<IntegrationRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditRow[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("ar_specialist");
  const [webhookUrl, setWebhookUrl] = useState("");
  const [syncingZoho, setSyncingZoho] = useState(false);
  const [syncingGmail, setSyncingGmail] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const canManage = currentRole === "owner" || currentRole === "admin";

  const loadAll = useCallback(async () => {
    const [teamRes, intRes, auditRes] = await Promise.all([
      fetch(`/api/v1/organizations/${orgId}/invitations`),
      fetch(`/api/v1/organizations/${orgId}/integrations`),
      fetch(`/api/v1/organizations/${orgId}/audit-logs`),
    ]);

    if (teamRes.ok) {
      const tj = (await teamRes.json()) as {
        data?: { members: MemberRow[]; invitations: InviteRow[] };
      };
      setMembers(tj.data?.members ?? []);
      setInvitations(tj.data?.invitations ?? []);
    }
    if (intRes.ok) {
      const ij = (await intRes.json()) as {
        data?: { integrations: IntegrationRow[] };
      };
      setIntegrations(ij.data?.integrations ?? []);
    }
    if (auditRes.ok) {
      const aj = (await auditRes.json()) as { data?: { logs: AuditRow[] } };
      setAuditLogs(aj.data?.logs ?? []);
    }
  }, [orgId]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`/api/v1/organizations/${orgId}/invitations`),
      fetch(`/api/v1/organizations/${orgId}/integrations`),
      fetch(`/api/v1/organizations/${orgId}/audit-logs`),
    ])
      .then(async ([teamRes, intRes, auditRes]) => {
        if (!active) return;
        if (teamRes.ok) {
          const tj = (await teamRes.json()) as {
            data?: { members: MemberRow[]; invitations: InviteRow[] };
          };
          if (active) {
            setMembers(tj.data?.members ?? []);
            setInvitations(tj.data?.invitations ?? []);
          }
        }
        if (intRes.ok) {
          const ij = (await intRes.json()) as {
            data?: { integrations: IntegrationRow[] };
          };
          if (active) setIntegrations(ij.data?.integrations ?? []);
        }
        if (auditRes.ok) {
          const aj = (await auditRes.json()) as { data?: { logs: AuditRow[] } };
          if (active) setAuditLogs(aj.data?.logs ?? []);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [orgId]);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setNotice(null);
    const res = await fetch(`/api/v1/organizations/${orgId}/invitations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: inviteEmail.trim(), role: inviteRole }),
    });
    if (res.ok) {
      setInviteEmail("");
      setNotice("Invitation recorded for your organization.");
      await loadAll();
    }
  }

  async function handleRevokeInvite(id: string) {
    await fetch(`/api/v1/organizations/${orgId}/invitations`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "revoke_invite", invitation_id: id }),
    });
    await loadAll();
  }

  async function handleToggleProvider(provider: string, currentlyConnected: boolean) {
    if (provider === "webhook" && !currentlyConnected) {
      const target = webhookUrl.trim();
      if (!target || !/^https?:\/\//i.test(target)) {
        setNotice("Enter a valid https:// webhook URL before connecting.");
        return;
      }
      await fetch(`/api/v1/organizations/${orgId}/integrations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: "webhook",
          status: "connected",
          config: { url: target },
        }),
      });
      setNotice("Outbound webhook endpoint saved and active.");
      await loadAll();
      return;
    }
    await fetch(`/api/v1/organizations/${orgId}/integrations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        provider,
        status: currentlyConnected ? "disconnected" : "connected",
      }),
    });
    await loadAll();
  }

  async function handleSyncZoho() {
    setSyncingZoho(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/v1/organizations/${orgId}/sync/zoho`, {
        method: "POST",
      });
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        data?: { fetched?: number; imported?: number };
        error?: { message?: string };
      } | null;
      if (!res.ok || !json?.ok) {
        setNotice(json?.error?.message ?? "Zoho Books sync failed.");
      } else {
        setNotice(
          `Zoho Books synced: ${json.data?.imported ?? 0} new invoice(s) imported (${json.data?.fetched ?? 0} checked).`
        );
        await loadAll();
      }
    } finally {
      setSyncingZoho(false);
    }
  }

  async function handleSyncGmail() {
    setSyncingGmail(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/v1/organizations/${orgId}/sync/gmail`, {
        method: "POST",
      });
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        data?: { checked?: number; blockers_created?: number };
        error?: { message?: string };
      } | null;
      if (!res.ok || !json?.ok) {
        setNotice(json?.error?.message ?? "Gmail inbox sync failed.");
      } else {
        setNotice(
          `Gmail synced: ${json.data?.blockers_created ?? 0} new AP blocker(s) detected (${json.data?.checked ?? 0} messages checked).`
        );
        await loadAll();
      }
    } finally {
      setSyncingGmail(false);
    }
  }

  async function handleManageBilling() {
    setNotice(null);
    const res = await fetch("/api/v1/billing/portal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ org_id: orgId }),
    });
    const json = (await res.json().catch(() => null)) as {
      ok?: boolean;
      data?: { url?: string };
    } | null;
    if (res.ok && json?.data?.url) {
      window.location.href = json.data.url;
      return;
    }
    window.location.href = "/checkout";
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-6 rounded-3xl bg-white border border-zinc-200/80 p-6 shadow-[var(--shadow-card)] space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-zinc-950 flex items-center gap-2">
            <Users className="w-4 h-4 text-violet-600" />
            Team &amp; Invitations
          </h3>
          <span className="text-[11px] font-mono text-zinc-400">
            {members.filter((m) => m.is_active).length} active
          </span>
        </div>

        {canManage && (
          <form onSubmit={handleInvite} className="flex flex-wrap gap-2">
            <input
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="teammate@company.com"
              className="flex-1 min-w-[180px] px-3.5 py-2 rounded-xl bg-slate-50 border border-zinc-200 text-xs"
            />
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 border border-zinc-200 text-xs"
            >
              <option value="finance_manager">Finance Manager</option>
              <option value="ar_specialist">AR Specialist</option>
              <option value="account_manager">Account Manager</option>
              <option value="admin">Admin</option>
              <option value="viewer">Viewer</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-zinc-950 text-white text-xs font-semibold cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Invite
            </button>
          </form>
        )}

        {notice && <p className="text-xs text-emerald-700">{notice}</p>}

        <div className="space-y-2 text-xs">
          {invitations.map((inv) => (
            <div
              key={inv.id}
              className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-zinc-200/70"
            >
              <div>
                <p className="font-semibold text-zinc-950">{inv.email}</p>
                <p className="text-[11px] font-mono text-zinc-500">
                  {inv.role} • {inv.status}
                </p>
              </div>
              {canManage && inv.status === "pending" && (
                <button
                  type="button"
                  onClick={() => void handleRevokeInvite(inv.id)}
                  className="p-1.5 rounded-full hover:bg-rose-50 text-rose-600 cursor-pointer"
                  aria-label="Revoke invitation"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="lg:col-span-6 rounded-3xl bg-white border border-zinc-200/80 p-6 shadow-[var(--shadow-card)] space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-zinc-950 flex items-center gap-2">
            <PlugZap className="w-4 h-4 text-emerald-600" />
            Integrations &amp; Notifications
          </h3>
          {canManage && (
            <button
              type="button"
              onClick={() => void handleManageBilling()}
              className="px-3 py-1 rounded-full bg-zinc-950 text-white text-[11px] font-semibold hover:bg-zinc-800 cursor-pointer"
            >
              Manage Billing
            </button>
          )}
        </div>
        <div className="space-y-2 text-xs">
          {PROVIDERS.map((p) => {
            const found = integrations.find((i) => i.provider === p.id);
            const stripeConfigured =
              p.id === "stripe" &&
              Boolean(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY);
            const connected = found?.status === "connected" || stripeConfigured;
            return (
              <div
                key={p.id}
                className="px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-zinc-200/70 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-zinc-950">{p.label}</p>
                    <p className="text-[11px] text-zinc-500">
                      {p.group}
                      {stripeConfigured ? " • Stripe Connected" : ""}
                      {found?.last_synced_at
                        ? ` • Synced ${new Date(found.last_synced_at).toLocaleDateString()}`
                        : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {p.id === "zoho_books" && connected && (
                      <button
                        type="button"
                        disabled={syncingZoho}
                        onClick={() => void handleSyncZoho()}
                        className="px-2.5 py-1 rounded-full bg-zinc-950 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                      >
                        {syncingZoho ? "Syncing…" : "Sync Now"}
                      </button>
                    )}
                    {p.id === "gmail" && connected && (
                      <button
                        type="button"
                        disabled={syncingGmail}
                        onClick={() => void handleSyncGmail()}
                        className="px-2.5 py-1 rounded-full bg-zinc-950 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                      >
                        {syncingGmail ? "Syncing…" : "Sync Inbox"}
                      </button>
                    )}
                    {p.comingSoon ? (
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-zinc-200/70 text-zinc-500">
                        Coming Soon
                      </span>
                    ) : (p.id === "zoho_books" || p.id === "gmail") && !connected ? (
                      <a
                        href={`/api/v1/integrations/${
                          p.id === "zoho_books" ? "zoho" : "gmail"
                        }/connect?orgId=${encodeURIComponent(orgId)}`}
                        className="px-3 py-1 rounded-full text-[11px] font-semibold bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-100"
                      >
                        Connect
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          p.id === "stripe" && canManage
                            ? void handleManageBilling()
                            : void handleToggleProvider(p.id, connected)
                        }
                        className={`px-3 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                          connected
                            ? "bg-[#c5f542] text-zinc-950"
                            : "bg-white border border-zinc-200 text-zinc-700"
                        }`}
                      >
                        {p.id === "stripe" && stripeConfigured
                          ? "Connected"
                          : connected
                          ? "Connected"
                          : "Connect"}
                      </button>
                    )}
                  </div>
                </div>
                {p.id === "webhook" && !connected && (
                  <input
                    type="url"
                    value={webhookUrl}
                    onChange={(e) => setWebhookUrl(e.target.value)}
                    placeholder="https://your-endpoint.com/webhooks/settleflow"
                    className="w-full h-8 px-2.5 rounded-xl bg-white border border-zinc-200 text-[11px] text-zinc-800 outline-none"
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-12 rounded-3xl bg-white border border-zinc-200/80 p-6 shadow-[var(--shadow-card)] space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-zinc-950 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Immutable Audit Log
          </h3>
          <a
            href={`/api/v1/organizations/${orgId}/audit-logs?format=csv`}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-zinc-950 text-white text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </a>
        </div>
        {auditLogs.length === 0 ? (
          <p className="text-xs text-zinc-400">No audit events recorded yet.</p>
        ) : (
          <div className="divide-y divide-zinc-100 text-xs">
            {auditLogs.slice(0, 8).map((log) => (
              <div key={log.id} className="flex items-center justify-between py-2">
                <span className="font-mono font-semibold text-zinc-800">
                  {log.action}
                </span>
                <span className="text-zinc-400">
                  {new Date(log.created_at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
