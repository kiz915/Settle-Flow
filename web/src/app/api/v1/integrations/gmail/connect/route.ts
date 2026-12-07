import { NextRequest, NextResponse } from "next/server";
import { errJson } from "@/lib/contracts/api-responses";
import { requireOrgMembership } from "@/lib/dal/auth";
import { getGmailConfig, signGmailState } from "@/lib/integrations/gmail";

export async function GET(req: NextRequest) {
  const orgId = req.nextUrl.searchParams.get("orgId")?.trim();
  if (!orgId) {
    return errJson("VALIDATION_ERROR", "orgId query param is required.", 400);
  }

  const access = await requireOrgMembership(orgId, [
    "owner",
    "admin",
    "finance_manager",
  ]);
  if (!access.ok) {
    return errJson(access.code, "Admin or Finance Manager role required.", access.status);
  }

  const cfg = getGmailConfig(req.nextUrl.origin);
  if (!cfg.clientId || !cfg.clientSecret) {
    return errJson(
      "GMAIL_NOT_CONFIGURED",
      "Google OAuth credentials (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET) are missing.",
      503
    );
  }

  const state = signGmailState(orgId, cfg.clientSecret);
  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", cfg.clientId);
  authUrl.searchParams.set("redirect_uri", cfg.redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set(
    "scope",
    "https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send"
  );
  authUrl.searchParams.set("access_type", "offline");
  authUrl.searchParams.set("prompt", "consent");
  authUrl.searchParams.set("state", state);

  return NextResponse.redirect(authUrl.toString());
}
