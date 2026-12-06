import { NextRequest } from "next/server";
import { errJson, okJson } from "@/lib/contracts/api-responses";
import { CreateClientSchema } from "@/lib/contracts/schemas";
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

  const { data, error } = await access.auth.supabase
    .from("clients")
    .select("id, name, tax_id, payment_terms_days, portal_url, created_at")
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
    return errJson(access.code, "You do not have permission to create clients.", access.status);
  }

  const body = await req.json().catch(() => null);
  const parsed = CreateClientSchema.safeParse(body);
  if (!parsed.success) {
    return errJson("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid client", 400);
  }

  const { data, error } = await access.auth.supabase
    .from("clients")
    .insert({
      organization_id: orgId,
      ...parsed.data,
    })
    .select("id, name, tax_id, payment_terms_days, portal_url, created_at")
    .single();

  if (error) {
    return errJson("CREATE_CLIENT_FAILED", error.message, 400);
  }

  return okJson(data, 201);
}
