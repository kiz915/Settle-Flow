import { NextRequest } from "next/server";
import { errJson, okJson } from "@/lib/contracts/api-responses";
import { CreateInvoiceDraftSchema } from "@/lib/contracts/schemas";
import { requireOrgMembership } from "@/lib/dal/auth";
import { getOrgEntitlements } from "@/lib/billing/plan-limits";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ orgId: string }> }
) {
  const { orgId } = await context.params;
  const access = await requireOrgMembership(orgId);
  if (!access.ok) {
    return errJson(access.code, "Access denied.", access.status);
  }

  const { data, error } = await access.auth.supabase
    .from("invoices")
    .select(
      "id, client_id, invoice_number, currency, subtotal, tax_total, total, issue_date, due_date, po_number, workflow_status, readiness_state, payment_status, created_at"
    )
    .eq("organization_id", orgId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return errJson("QUERY_FAILED", error.message, 500);
  }

  return okJson(data ?? []);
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
    "ar_specialist",
  ]);
  if (!access.ok) {
    return errJson(access.code, "You do not have permission to create invoices.", access.status);
  }

  const entitlements = await getOrgEntitlements(access.auth.supabase, orgId);
  if (entitlements.trialExpired) {
    return errJson(
      "PLAN_UPGRADE_REQUIRED",
      "Your 14-day trial has ended. Upgrade to Pro or Team at /checkout to create more invoices.",
      402
    );
  }
  if (entitlements.maxInvoices !== null) {
    const { count } = await access.auth.supabase
      .from("invoices")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", orgId);
    if ((count ?? 0) >= entitlements.maxInvoices) {
      return errJson(
        "PLAN_LIMIT_REACHED",
        `Trial plan is limited to ${entitlements.maxInvoices} invoices. Upgrade to Pro for unlimited invoices.`,
        402
      );
    }
  }

  const idempotencyKey = req.headers.get("Idempotency-Key");
  if (!idempotencyKey) {
    return errJson("IDEMPOTENCY_KEY_REQUIRED", "Idempotency-Key header is required.", 400);
  }

  const body = await req.json().catch(() => null);
  const parsed = CreateInvoiceDraftSchema.safeParse(body);
  if (!parsed.success) {
    return errJson("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid invoice", 400);
  }

  const d = parsed.data;
  const { data: invoiceId, error } = await access.auth.supabase.rpc("create_invoice_draft", {
    p_org_id: orgId,
    p_client_id: d.client_id,
    p_invoice_number: d.invoice_number,
    p_currency: d.currency,
    p_subtotal: d.subtotal,
    p_tax_total: d.tax_total,
    p_total: d.total,
    p_issue_date: d.issue_date,
    p_due_date: d.due_date,
    p_po_number: d.po_number ?? null,
    p_description: d.description ?? null,
  });

  if (error) {
    return errJson("CREATE_INVOICE_FAILED", error.message, 400);
  }

  return okJson({ id: invoiceId, invoice_number: d.invoice_number }, 201);
}
