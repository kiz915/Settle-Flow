import { NextRequest } from "next/server";
import { errJson, okJson } from "@/lib/contracts/api-responses";
import { requireOrgMembership } from "@/lib/dal/auth";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ orgId: string }> }
) {
  const { orgId } = await context.params;
  const access = await requireOrgMembership(orgId);
  if (!access.ok) {
    return errJson(access.code, "Access denied.", access.status);
  }

  const db = access.auth.supabase;

  const [orgRes, clientsRes, invoicesRes, blockersRes, tasksRes, paymentsRes] =
    await Promise.all([
      db
        .from("organizations")
        .select("id, name, slug, country, default_currency, business_type")
        .eq("id", orgId)
        .single(),
      db
        .from("clients")
        .select("id, name, tax_id, payment_terms_days, portal_url, created_at")
        .eq("organization_id", orgId)
        .order("created_at", { ascending: false }),
      db
        .from("invoices")
        .select(
          "id, client_id, invoice_number, currency, subtotal, tax_total, total, issue_date, due_date, po_number, description, workflow_status, readiness_state, payment_status, created_at"
        )
        .eq("organization_id", orgId)
        .order("created_at", { ascending: false }),
      db
        .from("blockers")
        .select("id, invoice_id, category, status, summary, draft_subject, draft_body, created_at")
        .eq("organization_id", orgId)
        .order("created_at", { ascending: false }),
      db
        .from("tasks")
        .select("id, invoice_id, blocker_id, title, status, created_at")
        .eq("organization_id", orgId)
        .order("created_at", { ascending: false }),
      db
        .from("payments")
        .select("id, client_id, currency, amount, reference, received_at")
        .eq("organization_id", orgId)
        .order("received_at", { ascending: false }),
    ]);

  if (orgRes.error) {
    return errJson("ORG_NOT_FOUND", orgRes.error.message, 404);
  }

  return okJson({
    organization: orgRes.data,
    role: access.role,
    clients: clientsRes.data ?? [],
    invoices: invoicesRes.data ?? [],
    blockers: blockersRes.data ?? [],
    tasks: tasksRes.data ?? [],
    payments: paymentsRes.data ?? [],
  });
}
