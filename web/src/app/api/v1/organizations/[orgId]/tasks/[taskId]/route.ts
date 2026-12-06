import { NextRequest } from "next/server";
import { z } from "zod";
import { errJson, okJson } from "@/lib/contracts/api-responses";
import { requireOrgMembership } from "@/lib/dal/auth";

const UpdateTaskSchema = z.object({
  status: z.enum(["open", "done"]),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ orgId: string; taskId: string }> }
) {
  const { orgId, taskId } = await context.params;
  const access = await requireOrgMembership(orgId, [
    "owner",
    "admin",
    "finance_manager",
    "ar_specialist",
    "account_manager",
  ]);
  if (!access.ok) {
    return errJson(access.code, "Access denied.", access.status);
  }

  const body = await req.json().catch(() => null);
  const parsed = UpdateTaskSchema.safeParse(body);
  if (!parsed.success) {
    return errJson("VALIDATION_ERROR", "Invalid task status", 400);
  }

  const { data, error } = await access.auth.supabase
    .from("tasks")
    .update({ status: parsed.data.status })
    .eq("id", taskId)
    .eq("organization_id", orgId)
    .select("id, title, status")
    .single();

  if (error) {
    return errJson("TASK_UPDATE_FAILED", error.message, 400);
  }

  return okJson(data);
}
