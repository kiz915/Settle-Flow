import { NextRequest } from "next/server";
import { z } from "zod";
import { errJson, okJson } from "@/lib/contracts/api-responses";
import { requireOrgMembership } from "@/lib/dal/auth";

const IntegrationSchema = z.object({
  provider: z.enum([
    "zoho_books",
    "gmail",
    "resend",
    "webhook",
    "quickbooks",
    "xero",
    "outlook",
  ]),
  status: z.enum(["connected", "disconnected"]),
  config: z.record(z.string(), z.unknown()).optional(),
});

const OAUTH_ONLY_PROVIDERS = new Set(["zoho_books", "gmail"]);
const COMING_SOON_PROVIDERS = new Set(["quickbooks", "xero", "outlook"]);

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

  const integrations = (data ?? []).map((row) => {
    const cfg = (row.config ?? {}) as Record<string, unknown>;
    const hasRefresh = typeof cfg.refresh_token === "string" && cfg.refresh_token.length > 0;
    const hasWebhookUrl = typeof cfg.url === "string" && /^https?:\/\//i.test(cfg.url);

    let effectiveStatus = row.status;
    let accountLabel: string | null = null;

    if (OAUTH_ONLY_PROVIDERS.has(row.provider)) {
      effectiveStatus = row.status === "connected" && hasRefresh ? "connected" : "disconnected";
      accountLabel =
        (typeof cfg.zoho_org_name === "string" && cfg.zoho_org_name) ||
        (typeof cfg.email === "string" && cfg.email) ||
        null;
    } else if (row.provider === "webhook") {
      effectiveStatus = row.status === "connected" && hasWebhookUrl ? "connected" : "disconnected";
      accountLabel = typeof cfg.url === "string" ? cfg.url : null;
    } else if (row.provider === "resend") {
      effectiveStatus =
        row.status === "connected" && Boolean(process.env.RESEND_API_KEY?.trim())
          ? "connected"
          : "disconnected";
    } else if (COMING_SOON_PROVIDERS.has(row.provider)) {
      effectiveStatus = "disconnected";
    }

    return {
      id: row.id,
      provider: row.provider,
      status: effectiveStatus,
      account_label: accountLabel,
      last_synced_at: row.last_synced_at,
      updated_at: row.updated_at,
    };
  });

  return okJson({ integrations });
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

  const { provider, status, config } = parsed.data;
  const db = access.auth.supabase;

  if (COMING_SOON_PROVIDERS.has(provider)) {
    return errJson(
      "PROVIDER_COMING_SOON",
      `${provider} OAuth integration is coming soon and cannot be toggled manually.`,
      400
    );
  }

  if (OAUTH_ONLY_PROVIDERS.has(provider) && status === "connected") {
    return errJson(
      "OAUTH_REQUIRED",
      `${provider} must be connected via its OAuth flow.`,
      400
    );
  }

  if (provider === "webhook" && status === "connected") {
    const url = typeof config?.url === "string" ? config.url.trim() : "";
    if (!url || !/^https?:\/\//i.test(url)) {
      return errJson(
        "INVALID_WEBHOOK_URL",
        "A valid https:// webhook URL is required.",
        400
      );
    }
  }

  if (provider === "resend" && status === "connected" && !process.env.RESEND_API_KEY?.trim()) {
    return errJson(
      "RESEND_NOT_CONFIGURED",
      "RESEND_API_KEY is not configured on the server.",
      503
    );
  }

  const nextConfig =
    status === "disconnected" && OAUTH_ONLY_PROVIDERS.has(provider)
      ? {}
      : config ?? {};

  const { data, error } = await db
    .from("organization_integrations")
    .upsert(
      {
        organization_id: orgId,
        provider,
        status,
        config: nextConfig,
        last_synced_at: status === "connected" ? new Date().toISOString() : null,
      },
      { onConflict: "organization_id,provider" }
    )
    .select("id, provider, status, last_synced_at")
    .single();

  if (error) {
    return errJson("UPSERT_FAILED", error.message, 500);
  }

  return okJson({ integration: data });
}
