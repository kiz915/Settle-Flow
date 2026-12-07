import crypto from "node:crypto";

export function getZohoConfig(reqOrigin?: string) {
  const clientId = process.env.ZOHO_CLIENT_ID?.trim();
  const clientSecret = process.env.ZOHO_CLIENT_SECRET?.trim();
  const accountsUrl = (
    process.env.ZOHO_ACCOUNTS_URL?.trim() || "https://accounts.zoho.in"
  ).replace(/\/+$/, "");
  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    reqOrigin ||
    "https://settleflow-two.vercel.app"
  ).replace(/\/+$/, "");

  return {
    clientId,
    clientSecret,
    accountsUrl,
    redirectUri: `${appUrl}/api/v1/integrations/zoho/callback`,
    appUrl,
  };
}

export function signZohoState(orgId: string, secret: string): string {
  const payload = `${orgId}.${Date.now()}`;
  const sig = crypto
    .createHmac("sha256", secret)
    .update(payload, "utf8")
    .digest("hex");
  return Buffer.from(`${payload}.${sig}`, "utf8").toString("base64url");
}

export function verifyZohoState(
  state: string,
  secret: string
): { valid: boolean; orgId?: string } {
  try {
    const decoded = Buffer.from(state, "base64url").toString("utf8");
    const [orgId, tsStr, sig] = decoded.split(".");
    if (!orgId || !tsStr || !sig) return { valid: false };
    const ts = Number(tsStr);
    if (!Number.isFinite(ts) || Date.now() - ts > 15 * 60 * 1000) {
      return { valid: false };
    }
    const expected = crypto
      .createHmac("sha256", secret)
      .update(`${orgId}.${tsStr}`, "utf8")
      .digest("hex");
    const a = Buffer.from(expected, "hex");
    const b = Buffer.from(sig, "hex");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return { valid: false };
    }
    return { valid: true, orgId };
  } catch {
    return { valid: false };
  }
}

export async function refreshZohoAccessToken(params: {
  refreshToken: string;
  accountsServer: string;
  clientId: string;
  clientSecret: string;
}): Promise<{ accessToken: string; apiDomain: string } | null> {
  const body = new URLSearchParams({
    refresh_token: params.refreshToken,
    client_id: params.clientId,
    client_secret: params.clientSecret,
    grant_type: "refresh_token",
  });

  const res = await fetch(`${params.accountsServer}/oauth/v2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  const json = (await res.json().catch(() => null)) as {
    access_token?: string;
    api_domain?: string;
  } | null;

  if (!res.ok || !json?.access_token) return null;
  return {
    accessToken: json.access_token,
    apiDomain: (json.api_domain || "https://www.zohoapis.in").replace(/\/+$/, ""),
  };
}
