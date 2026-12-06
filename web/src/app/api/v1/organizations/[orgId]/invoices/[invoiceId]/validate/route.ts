import { NextRequest } from "next/server";
import { errJson, okJson } from "@/lib/contracts/api-responses";
import { requireOrgMembership } from "@/lib/dal/auth";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ orgId: string; invoiceId: string }> }
) {
  const { orgId, invoiceId } = await context.params;
  const access = await requireOrgMembership(orgId, [
    "owner",
    "admin",
    "finance_manager",
    "ar_specialist",
  ]);
  if (!access.ok) {
    return errJson(access.code, "You do not have permission to validate invoices.", access.status);
  }

  const { data: runId, error } = await access.auth.supabase.rpc(
    "request_invoice_validation",
    {
      p_org_id: orgId,
      p_invoice_id: invoiceId,
    }
  );

  if (error) {
    return errJson("VALIDATION_QUEUE_FAILED", error.message, 400);
  }

  return okJson(
    {
      workflow_run_id: runId,
      invoice_id: invoiceId,
      status: "queued",
    },
    202
  );
}
