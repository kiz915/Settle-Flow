import { NextRequest } from "next/server";
import { errJson, okJson } from "@/lib/contracts/api-responses";
import { ApprovalDecisionSchema } from "@/lib/contracts/schemas";
import { requireOrgMembership } from "@/lib/dal/auth";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ orgId: string; approvalId: string }> }
) {
  const { orgId, approvalId } = await context.params;
  const access = await requireOrgMembership(orgId, [
    "owner",
    "admin",
    "finance_manager",
  ]);
  if (!access.ok) {
    return errJson(access.code, "You do not have permission to decide approvals.", access.status);
  }

  const body = await req.json().catch(() => null);
  const parsed = ApprovalDecisionSchema.safeParse(body);
  if (!parsed.success) {
    return errJson("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid decision", 400);
  }

  const { error } = await access.auth.supabase.rpc("decide_approval", {
    p_org_id: orgId,
    p_approval_id: approvalId,
    p_decision: parsed.data.decision,
    p_note: parsed.data.note ?? null,
  });

  if (error) {
    const code = error.message.includes("CANNOT_SELF_APPROVE")
      ? "CANNOT_SELF_APPROVE"
      : "APPROVAL_FAILED";
    return errJson(code, error.message, 400);
  }

  return okJson({ approval_id: approvalId, decision: parsed.data.decision });
}
