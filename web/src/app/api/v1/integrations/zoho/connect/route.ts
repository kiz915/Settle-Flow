import { NextRequest, NextResponse } from "next/server";
import { errJson } from "@/lib/contracts/api-responses";
import { requireOrgMembership } from "@/lib/dal/auth";
import { getZohoConfig, signZohoState } from "@/lib/integrations/zoho";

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

  const cfg = getZohoConfig(req.nextUrl.origin);
  if (!cfg.clientId || !cfg.clientSecret) {
    return errJson(
      "ZOHO_NOT_CONFIGURED",
      "Zoho OAuth credentials (ZOHO_CLIENT_ID / ZOHO_CLIENT_SECRET) are missing.",
      503
    );
  }

  const state = signZohoState(orgId, cfg.clientSecret);
  const authUrl = new URL(`${cfg.accountsUrl}/oauth/v2/auth`);
  authUrl.searchParams.set(
    "scope",
    "ZohoBooks.invoices.READ,ZohoBooks.contacts.READ,ZohoBooks.settings.READ"
  );
  authUrl.searchParams.set("client_id", cfg.clientId);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("access_type", "offline");
  authUrl.searchParams.set("prompt", "consent");
  authUrl.searchParams.set("redirect_uri", cfg.redirectUri);
  authUrl.searchParams.set("state", state);

  return NextResponse.redirect(authUrl.toString());
}
