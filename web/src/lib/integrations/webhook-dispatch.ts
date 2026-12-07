import crypto from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function dispatchOrgWebhook(
  supabase: SupabaseClient,
  orgId: string,
  event: string,
  payload: Record<string, unknown>
): Promise<{ delivered: boolean; status?: number }> {
  const { data: integration } = await supabase
    .from("organization_integrations")
    .select("status, config")
    .eq("organization_id", orgId)
    .eq("provider", "webhook")
    .maybeSingle();

  if (!integration || integration.status !== "connected") {
    return { delivered: false };
  }

  const config = (integration.config ?? {}) as {
    url?: string;
    secret?: string;
  };
  const targetUrl = config.url?.trim();
  if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
    return { delivered: false };
  }

  const body = JSON.stringify({
    event,
    organization_id: orgId,
    timestamp: new Date().toISOString(),
    data: payload,
  });

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "X-SettleFlow-Event": event,
  };

  if (config.secret?.trim()) {
    const sig = crypto
      .createHmac("sha256", config.secret.trim())
      .update(body, "utf8")
      .digest("hex");
    headers["X-SettleFlow-Signature"] = `sha256=${sig}`;
  }

  try {
    const res = await fetch(targetUrl, {
      method: "POST",
      headers,
      body,
      signal: AbortSignal.timeout(5000),
    });
    return { delivered: res.ok, status: res.status };
  } catch {
    return { delivered: false };
  }
}
