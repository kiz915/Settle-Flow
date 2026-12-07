import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getGmailConfig,
  refreshGmailAccessToken,
  sendGmailMessage,
} from "@/lib/integrations/gmail";

export interface SendEmailInput {
  to: string;
  subject: string;
  text: string;
  from?: string;
}

export interface SendEmailResult {
  sent: boolean;
  provider: "gmail" | "resend";
  id?: string;
  error?: string;
}

export async function sendEmailViaResend(
  input: SendEmailInput
): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return {
      sent: false,
      provider: "resend",
      error: "RESEND_API_KEY not configured",
    };
  }

  const from =
    input.from?.trim() ||
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "SettleFlow AR <onboarding@resend.dev>";

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        text: input.text,
      }),
    });

    const json = (await res.json().catch(() => null)) as {
      id?: string;
      message?: string;
    } | null;

    if (!res.ok || !json?.id) {
      return {
        sent: false,
        provider: "resend",
        error: json?.message ?? `Resend error (${res.status})`,
      };
    }

    return { sent: true, provider: "resend", id: json.id };
  } catch (err) {
    return {
      sent: false,
      provider: "resend",
      error: err instanceof Error ? err.message : "Failed to send email",
    };
  }
}

export async function sendOrgEmail(params: {
  supabase: SupabaseClient;
  orgId: string;
  reqOrigin?: string;
  to: string;
  subject: string;
  text: string;
}): Promise<SendEmailResult> {
  const { data: gmailInt } = await params.supabase
    .from("organization_integrations")
    .select("status, config")
    .eq("organization_id", params.orgId)
    .eq("provider", "gmail")
    .maybeSingle();

  const gmailCfg = (gmailInt?.config ?? {}) as {
    refresh_token?: string;
    email?: string;
  };
  const gOAuth = getGmailConfig(params.reqOrigin);

  if (
    gmailInt?.status === "connected" &&
    gmailCfg.refresh_token &&
    gOAuth.clientId &&
    gOAuth.clientSecret
  ) {
    const token = await refreshGmailAccessToken({
      refreshToken: gmailCfg.refresh_token,
      clientId: gOAuth.clientId,
      clientSecret: gOAuth.clientSecret,
    });
    if (token) {
      const gmailRes = await sendGmailMessage({
        accessToken: token,
        to: params.to,
        subject: params.subject,
        text: params.text,
        fromEmail: gmailCfg.email,
      });
      if (gmailRes.sent) {
        return { sent: true, provider: "gmail", id: gmailRes.id };
      }
    }
  }

  return sendEmailViaResend({
    to: params.to,
    subject: params.subject,
    text: params.text,
  });
}
