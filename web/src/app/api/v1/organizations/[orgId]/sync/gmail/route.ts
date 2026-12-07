import { NextRequest } from "next/server";
import { classifyBlocker, generateReplyDraft } from "@/lib/ai-engine";
import { errJson, okJson } from "@/lib/contracts/api-responses";
import { requireOrgMembership } from "@/lib/dal/auth";
import { getGmailConfig, refreshGmailAccessToken } from "@/lib/integrations/gmail";
import { dispatchOrgWebhook } from "@/lib/integrations/webhook-dispatch";
import { DEFAULT_SETTINGS } from "@/lib/seed-data";

interface GmailMessageHeader {
  name?: string;
  value?: string;
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ orgId: string }> }
) {
  const { orgId } = await context.params;
  const access = await requireOrgMembership(orgId, [
    "owner",
    "admin",
    "finance_manager",
  ]);
  if (!access.ok) {
    return errJson(access.code, "Admin or Finance Manager role required.", access.status);
  }

  const cfg = getGmailConfig(req.nextUrl.origin);
  if (!cfg.clientId || !cfg.clientSecret) {
    return errJson("GMAIL_NOT_CONFIGURED", "Google OAuth credentials missing.", 503);
  }

  const db = access.auth.supabase;
  const { data: integration } = await db
    .from("organization_integrations")
    .select("status, config")
    .eq("organization_id", orgId)
    .eq("provider", "gmail")
    .maybeSingle();

  const gmailCfg = (integration?.config ?? {}) as {
    refresh_token?: string;
    email?: string;
  };

  if (!integration || integration.status !== "connected" || !gmailCfg.refresh_token) {
    return errJson(
      "GMAIL_NOT_CONNECTED",
      "Connect Gmail via OAuth before syncing.",
      400
    );
  }

  const accessToken = await refreshGmailAccessToken({
    refreshToken: gmailCfg.refresh_token,
    clientId: cfg.clientId,
    clientSecret: cfg.clientSecret,
  });

  if (!accessToken) {
    return errJson(
      "GMAIL_TOKEN_EXPIRED",
      "Could not refresh Gmail access token. Reconnect Gmail.",
      401
    );
  }

  const listRes = await fetch(
    "https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=10&q=" +
      encodeURIComponent("in:inbox -from:me"),
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );

  const listJson = (await listRes.json().catch(() => null)) as {
    messages?: Array<{ id: string }>;
    error?: { message?: string };
  } | null;

  if (!listRes.ok) {
    return errJson(
      "GMAIL_SYNC_FAILED",
      listJson?.error?.message ?? "Failed to list Gmail messages.",
      502
    );
  }

  const [{ data: invoices }, { data: clients }] = await Promise.all([
    db
      .from("invoices")
      .select("id, invoice_number, client_id, total, due_date, po_number, payment_status")
      .eq("organization_id", orgId)
      .neq("payment_status", "paid")
      .order("created_at", { ascending: false })
      .limit(50),
    db
      .from("clients")
      .select("id, name, contact_email")
      .eq("organization_id", orgId),
  ]);

  const msgIds = listJson?.messages ?? [];
  let createdBlockers = 0;

  for (const item of msgIds) {
    const msgRes = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(
        item.id
      )}?format=metadata&metadataHeaders=From&metadataHeaders=Subject`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (!msgRes.ok) continue;

    const msg = (await msgRes.json().catch(() => null)) as {
      snippet?: string;
      payload?: { headers?: GmailMessageHeader[] };
    } | null;

    const headers = msg?.payload?.headers ?? [];
    const fromHeader =
      headers.find((h) => h.name?.toLowerCase() === "from")?.value ?? "";
    const subjectHeader =
      headers.find((h) => h.name?.toLowerCase() === "subject")?.value ?? "";
    const snippet = msg?.snippet ?? "";
    const combinedText = `${subjectHeader} ${snippet}`.trim();
    if (!combinedText) continue;

    const emailMatch = fromHeader.match(/[\w.+-]+@[\w.-]+\.\w+/);
    const senderEmail = emailMatch?.[0]?.toLowerCase();

    let matchedInvoice = (invoices ?? []).find(
      (inv) =>
        inv.invoice_number &&
        combinedText.toLowerCase().includes(inv.invoice_number.toLowerCase())
    );

    if (!matchedInvoice && senderEmail) {
      const matchedClient = (clients ?? []).find(
        (c) => c.contact_email?.toLowerCase() === senderEmail
      );
      if (matchedClient) {
        matchedInvoice = (invoices ?? []).find(
          (inv) => inv.client_id === matchedClient.id
        );
      }
    }

    if (!matchedInvoice) continue;

    const summary = `[Gmail] ${subjectHeader}: ${snippet}`.slice(0, 280);
    const { data: dup } = await db
      .from("blockers")
      .select("id")
      .eq("organization_id", orgId)
      .eq("invoice_id", matchedInvoice.id)
      .eq("summary", summary)
      .maybeSingle();

    if (dup) continue;

    const clientName =
      (clients ?? []).find((c) => c.id === matchedInvoice.client_id)?.name ??
      "Client";
    const category = classifyBlocker(combinedText);
    const draft = generateReplyDraft(
      {
        invoiceNumber: matchedInvoice.invoice_number,
        clientName,
        contactName: "AP Team",
        amount: Number(matchedInvoice.total),
        dueDate: matchedInvoice.due_date,
        daysOverdue: Math.max(
          1,
          Math.round(
            (Date.now() - new Date(matchedInvoice.due_date).getTime()) / 86400000
          )
        ),
        blocker: category,
        poNumber: matchedInvoice.po_number ?? undefined,
      },
      "polite",
      DEFAULT_SETTINGS
    );

    const { data: blocker } = await db
      .from("blockers")
      .insert({
        organization_id: orgId,
        invoice_id: matchedInvoice.id,
        category,
        status: "open",
        summary,
        draft_subject: draft.subject,
        draft_body: draft.body,
      })
      .select("id")
      .single();

    if (blocker?.id) {
      createdBlockers += 1;
      await db.from("tasks").insert({
        organization_id: orgId,
        invoice_id: matchedInvoice.id,
        blocker_id: blocker.id,
        title: "Review & approve Gmail AP reply draft",
        status: "open",
      });
    }
  }

  await db
    .from("organization_integrations")
    .update({ last_synced_at: new Date().toISOString() })
    .eq("organization_id", orgId)
    .eq("provider", "gmail");

  await dispatchOrgWebhook(db, orgId, "gmail.sync.completed", {
    checked: msgIds.length,
    blockers_created: createdBlockers,
  });

  return okJson({
    checked: msgIds.length,
    blockers_created: createdBlockers,
  });
}
