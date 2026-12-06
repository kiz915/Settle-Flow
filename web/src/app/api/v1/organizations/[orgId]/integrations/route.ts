import { NextRequest } from "next/server";
import { z } from "zod";
import { errJson, okJson } from "@/lib/contracts/api-responses";
import { requireOrgMembership } from "@/lib/dal/auth";
import { getOrgEntitlements } from "@/lib/billing/plan-limits";

const IntegrationSchema = z.object({
  provider: z.enum([
    "quickbooks",
    "xero",
    "zoho_books",
    "gmail",
    "outlook",
    "stripe",
    "nvidia_nim",
    "resend",
    "webhook",
  ]),
  status: z.enum(["connected", "disconnected", "error"]),
  config: z.record(z.string(), z.unknown()).optional(),
});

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
    .from("organization_integrations")
    .select("id, provider, status, config, last_synced_at, updated_at")
    .eq("organization_id", orgId)
    .order("provider", { ascending: true });

  if (error) {
    return errJson("QUERY_FAILED", error.message, 500);
  }

  return okJson({ integrations: data ?? [] });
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

  const body = await req.json().catch(() => null);
  const parsed = IntegrationSchema.safeParse(body);
  if (!parsed.success) {
    return errJson(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid integration payload",
      400
    );
  }

  const db = access.auth.supabase;
  const partnerProviders = new Set([
    "quickbooks",
    "xero",
    "zoho_books",
    "gmail",
    "outlook",
    "webhook",
  ]);
  if (
    parsed.data.status === "connected" &&
    partnerProviders.has(parsed.data.provider)
  ) {
    const entitlements = await getOrgEntitlements(db, orgId);
    if (!entitlements.partnerIntegrationsAllowed) {
      return errJson(
        "PLAN_UPGRADE_REQUIRED",
        "Partner integrations (QuickBooks, Xero, Zoho, Gmail, Outlook, Webhooks) require Team or Enterprise plan.",
        402
      );
    }
  }
  const { data, error } = await db
    .from("organization_integrations")
    .upsert(
      {
        organization_id: orgId,
        provider: parsed.data.provider,
        status: parsed.data.status,
        config: parsed.data.config ?? {},
        last_synced_at:
          parsed.data.status === "connected" ? new Date().toISOString() : null,
        updated_by: access.auth.userId,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "organization_id,provider" }
    )
    .select("id, provider, status, config, last_synced_at, updated_at")
    .single();

  if (error) {
    return errJson("UPSERT_FAILED", error.message, 400);
  }

  await db.from("audit_logs").insert({
    organization_id: orgId,
    actor_user_id: access.auth.userId,
    action: "integration.updated",
    target_type: "organization_integration",
    target_id: data?.id ?? parsed.data.provider,
    metadata: { provider: parsed.data.provider, status: parsed.data.status },
  });

  return okJson({ integration: data });
}
