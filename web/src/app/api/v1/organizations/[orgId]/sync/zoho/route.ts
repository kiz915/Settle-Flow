import { NextRequest } from "next/server";
import { errJson, okJson } from "@/lib/contracts/api-responses";
import { requireOrgMembership } from "@/lib/dal/auth";
import { dispatchOrgWebhook } from "@/lib/integrations/webhook-dispatch";
import { getZohoConfig, refreshZohoAccessToken } from "@/lib/integrations/zoho";

interface ZohoInvoiceItem {
  invoice_id: string;
  invoice_number: string;
  customer_id: string;
  customer_name: string;
  email?: string;
  currency_code?: string;
  sub_total?: number;
  tax_total?: number;
  total: number;
  date: string;
  due_date: string;
  reference_number?: string;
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

  const cfg = getZohoConfig(req.nextUrl.origin);
  if (!cfg.clientId || !cfg.clientSecret) {
    return errJson("ZOHO_NOT_CONFIGURED", "Zoho OAuth credentials missing.", 503);
  }

  const db = access.auth.supabase;
  const { data: integration } = await db
    .from("organization_integrations")
    .select("status, config")
    .eq("organization_id", orgId)
    .eq("provider", "zoho_books")
    .maybeSingle();

  const zohoCfg = (integration?.config ?? {}) as {
    refresh_token?: string;
    api_domain?: string;
    accounts_server?: string;
    zoho_org_id?: string;
  };

  if (!integration || integration.status !== "connected" || !zohoCfg.refresh_token) {
    return errJson(
      "ZOHO_NOT_CONNECTED",
      "Connect Zoho Books via OAuth before syncing.",
      400
    );
  }

  const refreshed = await refreshZohoAccessToken({
    refreshToken: zohoCfg.refresh_token,
    accountsServer: zohoCfg.accounts_server || cfg.accountsUrl,
    clientId: cfg.clientId,
    clientSecret: cfg.clientSecret,
  });

  if (!refreshed) {
    return errJson(
      "ZOHO_TOKEN_EXPIRED",
      "Could not refresh Zoho access token. Reconnect Zoho Books.",
      401
    );
  }

  let zohoOrgId = zohoCfg.zoho_org_id;
  if (!zohoOrgId) {
    const orgsRes = await fetch(`${refreshed.apiDomain}/books/v3/organizations`, {
      headers: { Authorization: `Zoho-oauthtoken ${refreshed.accessToken}` },
    });
    const orgsJson = (await orgsRes.json().catch(() => null)) as {
      organizations?: Array<{ organization_id?: string }>;
    } | null;
    zohoOrgId = orgsJson?.organizations?.[0]?.organization_id;
  }

  if (!zohoOrgId) {
    return errJson(
      "ZOHO_ORG_NOT_FOUND",
      "No Zoho Books organization found on this Zoho account.",
      404
    );
  }

  const invRes = await fetch(
    `${refreshed.apiDomain}/books/v3/invoices?organization_id=${encodeURIComponent(
      zohoOrgId
    )}&status=unpaid&per_page=50`,
    {
      headers: { Authorization: `Zoho-oauthtoken ${refreshed.accessToken}` },
    }
  );

  const invJson = (await invRes.json().catch(() => null)) as {
    invoices?: ZohoInvoiceItem[];
    message?: string;
  } | null;

  if (!invRes.ok) {
    return errJson(
      "ZOHO_SYNC_FAILED",
      invJson?.message ?? "Failed to fetch Zoho Books invoices.",
      502
    );
  }

  const zohoInvoices = invJson?.invoices ?? [];
  let importedInvoices = 0;

  for (const zInv of zohoInvoices) {
    if (!zInv.invoice_number || !zInv.customer_name) continue;

    const { data: existingInv } = await db
      .from("invoices")
      .select("id")
      .eq("organization_id", orgId)
      .eq("invoice_number", zInv.invoice_number)
      .maybeSingle();

    if (existingInv) continue;

    let clientId: string | null = null;
    const { data: existingClient } = await db
      .from("clients")
      .select("id")
      .eq("organization_id", orgId)
      .eq("name", zInv.customer_name)
      .maybeSingle();

    if (existingClient?.id) {
      clientId = existingClient.id;
    } else {
      const { data: createdClient } = await db
        .from("clients")
        .insert({
          organization_id: orgId,
          name: zInv.customer_name,
          contact_email: zInv.email || null,
          billing_currency: zInv.currency_code || "USD",
        })
        .select("id")
        .single();
      clientId = createdClient?.id ?? null;
    }

    if (!clientId) continue;

    const { error: createErr } = await db.rpc("create_invoice_draft", {
      p_org_id: orgId,
      p_client_id: clientId,
      p_invoice_number: zInv.invoice_number,
      p_currency: zInv.currency_code || "USD",
      p_subtotal: Number(zInv.sub_total ?? zInv.total ?? 0),
      p_tax_total: Number(zInv.tax_total ?? 0),
      p_total: Number(zInv.total ?? 0),
      p_issue_date: zInv.date || new Date().toISOString().slice(0, 10),
      p_due_date: zInv.due_date || new Date().toISOString().slice(0, 10),
      p_po_number: zInv.reference_number || null,
      p_description: "Imported from Zoho Books",
    });

    if (!createErr) {
      importedInvoices += 1;
    }
  }

  await db
    .from("organization_integrations")
    .update({ last_synced_at: new Date().toISOString() })
    .eq("organization_id", orgId)
    .eq("provider", "zoho_books");

  await dispatchOrgWebhook(db, orgId, "zoho.sync.completed", {
    fetched: zohoInvoices.length,
    imported: importedInvoices,
  });

  return okJson({
    fetched: zohoInvoices.length,
    imported: importedInvoices,
  });
}
