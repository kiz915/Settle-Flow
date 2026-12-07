import { NextRequest, NextResponse } from "next/server";
import { requireOrgMembership } from "@/lib/dal/auth";
import { getGmailConfig, verifyGmailState } from "@/lib/integrations/gmail";

export async function GET(req: NextRequest) {
  const cfg = getGmailConfig(req.nextUrl.origin);
  const failRedirect = (reason: string) =>
    NextResponse.redirect(
      `${cfg.appUrl}/app?tab=team&gmail=error&reason=${encodeURIComponent(reason)}`
    );

  const code = req.nextUrl.searchParams.get("code")?.trim();
  const state = req.nextUrl.searchParams.get("state")?.trim();
  if (!code || !state || !cfg.clientId || !cfg.clientSecret) {
    return failRedirect("missing_code_or_config");
  }

  const verified = verifyGmailState(state, cfg.clientSecret);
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

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      redirect_uri: cfg.redirectUri,
      grant_type: "authorization_code",
    }).toString(),
  });

  const tokenJson = (await tokenRes.json().catch(() => null)) as {
    access_token?: string;
    refresh_token?: string;
    error?: string;
  } | null;

  if (!tokenRes.ok || !tokenJson?.access_token) {
    return failRedirect(tokenJson?.error ?? "token_exchange_failed");
  }

  let gmailEmail: string | null = null;
  try {
    const profRes = await fetch(
      "https://gmail.googleapis.com/gmail/v1/users/me/profile",
      {
        headers: { Authorization: `Bearer ${tokenJson.access_token}` },
      }
    );
    const profJson = (await profRes.json().catch(() => null)) as {
      emailAddress?: string;
    } | null;
    gmailEmail = profJson?.emailAddress ?? null;
  } catch {
    // Non-fatal
  }

  const { data: existing } = await access.auth.supabase
    .from("organization_integrations")
    .select("config")
    .eq("organization_id", orgId)
    .eq("provider", "gmail")
    .maybeSingle();

  const existingCfg = (existing?.config ?? {}) as Record<string, unknown>;
  const refreshToken =
    tokenJson.refresh_token || (existingCfg.refresh_token as string | undefined);

  await access.auth.supabase.from("organization_integrations").upsert(
    {
      organization_id: orgId,
      provider: "gmail",
      status: "connected",
      config: {
        refresh_token: refreshToken ?? null,
        email: gmailEmail,
      },
      last_synced_at: new Date().toISOString(),
    },
    { onConflict: "organization_id,provider" }
  );

  return NextResponse.redirect(`${cfg.appUrl}/app?tab=team&gmail=connected`);
}
