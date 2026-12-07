import { NextRequest } from "next/server";
import { z } from "zod";
import { errJson, okJson } from "@/lib/contracts/api-responses";
import { requireOrgMembership } from "@/lib/dal/auth";
import { sendOrgEmail } from "@/lib/integrations/email-sender";
import { dispatchOrgWebhook } from "@/lib/integrations/webhook-dispatch";

const BlockerActionSchema = z.object({
  action: z.enum(["send", "resolve"]).default("send"),
  subject: z.string().min(1).max(300).optional(),
  body: z.string().min(1).max(8000).optional(),
  to_email: z.string().email().optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ orgId: string; blockerId: string }> }
) {
  const { orgId, blockerId } = await context.params;
  const access = await requireOrgMembership(orgId, [
    "owner",
    "admin",
    "finance_manager",
    "ar_specialist",
  ]);
  if (!access.ok) {
    return errJson(access.code, "You do not have permission to send blocker replies.", access.status);
  }

  const rawBody = await req.json().catch(() => ({}));
  const parsed = BlockerActionSchema.safeParse(rawBody);
  if (!parsed.success) {
    return errJson(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid blocker action payload.",
      400
    );
  }

  const db = access.auth.supabase;
  const { data: blocker, error: bErr } = await db
    .from("blockers")
    .select("id, invoice_id, category, status, draft_subject, draft_body")
    .eq("id", blockerId)
    .eq("organization_id", orgId)
    .maybeSingle();

  if (bErr || !blocker) {
    return errJson("BLOCKER_NOT_FOUND", "Blocker not found in organization.", 404);
  }

  const finalSubject = parsed.data.subject?.trim() || blocker.draft_subject || "Invoice Follow-up";
  const finalBody = parsed.data.body?.trim() || blocker.draft_body || "";

  let emailResult: { sent: boolean; provider?: string; id?: string; error?: string } | null = null;
  if (parsed.data.action === "send") {
    let recipientEmail = parsed.data.to_email?.trim() || "";
    if (!recipientEmail && blocker.invoice_id) {
      const { data: inv } = await db
        .from("invoices")
        .select("client_id")
        .eq("id", blocker.invoice_id)
        .eq("organization_id", orgId)
        .maybeSingle();

      if (inv?.client_id) {
        const { data: client } = await db
          .from("clients")
          .select("contact_email")
          .eq("id", inv.client_id)
          .eq("organization_id", orgId)
          .maybeSingle();
        recipientEmail = client?.contact_email?.trim() || "";
      }
    }

    if (!recipientEmail) {
      return errJson(
        "MISSING_RECIPIENT_EMAIL",
        "No client contact email found for this invoice. Enter a recipient email or add one to the client.",
        400
      );
    }

    emailResult = await sendOrgEmail({
      supabase: db,
      orgId,
      reqOrigin: req.nextUrl.origin,
      to: recipientEmail,
      subject: finalSubject,
      text: finalBody,
    });

    if (!emailResult.sent) {
      return errJson(
        "EMAIL_DELIVERY_FAILED",
        emailResult.error ?? "Failed to deliver email via Gmail or Resend.",
        502
      );
    }
  }

  await db
    .from("blockers")
    .update({
      status: "resolved",
      draft_subject: finalSubject,
      draft_body: finalBody,
    })
    .eq("id", blockerId)
    .eq("organization_id", orgId);

  await db
    .from("tasks")
    .update({ status: "done" })
    .eq("blocker_id", blockerId)
    .eq("organization_id", orgId);

  const webhookRes = await dispatchOrgWebhook(db, orgId, "blocker.resolved", {
    blocker_id: blockerId,
    action: parsed.data.action,
    email_sent: emailResult?.sent ?? false,
    email_provider: emailResult?.provider ?? null,
  });

  return okJson({
    blocker_id: blockerId,
    status: "resolved",
    email_delivery: emailResult,
    webhook_delivered: webhookRes.delivered,
  });
}
