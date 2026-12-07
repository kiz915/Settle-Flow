export interface SendEmailInput {
  to: string;
  subject: string;
  text: string;
  from?: string;
}

export interface SendEmailResult {
  sent: boolean;
  provider: "resend";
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
