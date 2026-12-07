import { NextRequest, NextResponse } from "next/server";
import { requireOrgMembership } from "@/lib/dal/auth";
import { getZohoConfig, verifyZohoState } from "@/lib/integrations/zoho";

export async function GET(req: NextRequest) {
  const cfg = getZohoConfig(req.nextUrl.origin);
  const failRedirect = (reason: string) =>
    NextResponse.redirect(
      `${cfg.appUrl}/app?tab=team&zoho=error&reason=${encodeURIComponent(reason)}`
    );

  const code = req.nextUrl.searchParams.get("code")?.trim();
  const state = req.nextUrl.searchParams.get("state")?.trim();
  const accountsServer = (
    req.nextUrl.searchParams.get("accounts-server")?.trim() || cfg.accountsUrl
  ).replace(/\/+$/, "");

  if (!code || !state || !cfg.clientId || !cfg.clientSecret) {
    return failRedirect("missing_code_or_config");
  }

  const verified = verifyZohoState(state, cfg.clientSecret);
  if (!verified.valid || !verified.orgId) {
    return failRedirect("invalid_state");
  }

  const orgId = verified.orgId;
  const access = await requireOrgMembership(orgId, [
    "owner",
    "admin",
    "finance_manager",
  ]);
  if (!access.ok) {
    return failRedirect("unauthorized");
  }

  const tokenBody = new URLSearchParams({
    code,
    client_id: cfg.clientId,
    client_secret: cfg.clientSecret,
    redirect_uri: cfg.redirectUri,
    grant_type: "authorization_code",
  });

  const tokenRes = await fetch(`${accountsServer}/oauth/v2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: tokenBody.toString(),
  });

  const tokenJson = (await tokenRes.json().catch(() => null)) as {
    access_token?: string;
    refresh_token?: string;
    api_domain?: string;
    error?: string;
  } | null;

  if (!tokenRes.ok || !tokenJson?.access_token) {
    return failRedirect(tokenJson?.error ?? "token_exchange_failed");
  }

  const apiDomain = (tokenJson.api_domain || "https://www.zohoapis.in").replace(
    /\/+$/,
    ""
  );

  let zohoOrgId: string | null = null;
  let zohoOrgName: string | null = null;
  try {
    const orgsRes = await fetch(`${apiDomain}/books/v3/organizations`, {
      headers: { Authorization: `Zoho-oauthtoken ${tokenJson.access_token}` },
    });
    const orgsJson = (await orgsRes.json().catch(() => null)) as {
      organizations?: Array<{ organization_id?: string; name?: string }>;
    } | null;
    const firstOrg = orgsJson?.organizations?.[0];
    zohoOrgId = firstOrg?.organization_id ?? null;
    zohoOrgName = firstOrg?.name ?? null;
  } catch {
    // Non-fatal: org ID can also be resolved during sync
  }

  const { data: existing } = await access.auth.supabase
    .from("organization_integrations")
    .select("config")
    .eq("organization_id", orgId)
    .eq("provider", "zoho_books")
    .maybeSingle();

  const existingCfg = (existing?.config ?? {}) as Record<string, unknown>;
  const refreshToken =
    tokenJson.refresh_token || (existingCfg.refresh_token as string | undefined);

  await access.auth.supabase.from("organization_integrations").upsert(
    {
      organization_id: orgId,
      provider: "zoho_books",
      status: "connected",
      config: {
        refresh_token: refreshToken ?? null,
        api_domain: apiDomain,
        accounts_server: accountsServer,
        zoho_org_id: zohoOrgId,
        zoho_org_name: zohoOrgName,
      },
      last_synced_at: new Date().toISOString(),
    },
    { onConflict: "organization_id,provider" }
  );

  return NextResponse.redirect(`${cfg.appUrl}/app?tab=team&zoho=connected`);
}
