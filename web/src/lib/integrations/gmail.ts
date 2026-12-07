import crypto from "node:crypto";

export function getGmailConfig(reqOrigin?: string) {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    reqOrigin ||
    "https://settleflow-two.vercel.app"
  ).replace(/\/+$/, "");

  return {
    clientId,
    clientSecret,
    redirectUri: `${appUrl}/api/v1/integrations/gmail/callback`,
    appUrl,
  };
}

export function signGmailState(orgId: string, secret: string): string {
  const payload = `${orgId}.${Date.now()}`;
  const sig = crypto
    .createHmac("sha256", secret)
    .update(payload, "utf8")
    .digest("hex");
  return Buffer.from(`${payload}.${sig}`, "utf8").toString("base64url");
}

export function verifyGmailState(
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

export async function refreshGmailAccessToken(params: {
  refreshToken: string;
  clientId: string;
  clientSecret: string;
}): Promise<string | null> {
  const body = new URLSearchParams({
    refresh_token: params.refreshToken,
    client_id: params.clientId,
    client_secret: params.clientSecret,
    grant_type: "refresh_token",
  });

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  const json = (await res.json().catch(() => null)) as {
    access_token?: string;
  } | null;

  return res.ok && json?.access_token ? json.access_token : null;
}

export async function sendGmailMessage(params: {
  accessToken: string;
  to: string;
  subject: string;
  text: string;
  fromEmail?: string;
}): Promise<{ sent: boolean; id?: string; error?: string }> {
  const lines = [
    params.fromEmail ? `From: ${params.fromEmail}` : null,
    `To: ${params.to}`,
    `Subject: ${params.subject}`,
    "Content-Type: text/plain; charset=utf-8",
    "",
    params.text,
  ].filter((l): l is string => l !== null);

  const raw = Buffer.from(lines.join("\r\n"), "utf8").toString("base64url");
  try {
    const res = await fetch(
      "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${params.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ raw }),
      }
    );
    const json = (await res.json().catch(() => null)) as {
      id?: string;
      error?: { message?: string };
    } | null;
    if (!res.ok || !json?.id) {
      return {
        sent: false,
        error: json?.error?.message ?? `Gmail send failed (${res.status})`,
      };
    }
    return { sent: true, id: json.id };
  } catch (err) {
    return {
      sent: false,
      error: err instanceof Error ? err.message : "Gmail send failed",
    };
  }
}
