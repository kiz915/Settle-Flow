import { NextRequest } from "next/server";
import { errJson, okJson } from "@/lib/contracts/api-responses";
import { ApprovalDecisionSchema } from "@/lib/contracts/schemas";
import { requireOrgMembership } from "@/lib/dal/auth";
import { sendEmailViaResend } from "@/lib/integrations/email-sender";
import {
  getGmailConfig,
  refreshGmailAccessToken,
  sendGmailMessage,
} from "@/lib/integrations/gmail";
import { dispatchOrgWebhook } from "@/lib/integrations/webhook-dispatch";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ orgId: string; approvalId: string }> }
) {
  const { orgId, approvalId } = await context.params;
  const access = await requireOrgMembership(orgId, [
    "owner",
    "admin",
    "finance_manager",
  ]);
  if (!access.ok) {
    return errJson(access.code, "You do not have permission to decide approvals.", access.status);
  }

  const body = await req.json().catch(() => null);
  const parsed = ApprovalDecisionSchema.safeParse(body);
  if (!parsed.success) {
    return errJson("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid decision", 400);
  }

  const db = access.auth.supabase;
  const { error } = await db.rpc("decide_approval", {
    p_org_id: orgId,
    p_approval_id: approvalId,
    p_decision: parsed.data.decision,
    p_note: parsed.data.note ?? null,
  });

  if (error) {
    const code = error.message.includes("CANNOT_SELF_APPROVE")
      ? "CANNOT_SELF_APPROVE"
      : "APPROVAL_FAILED";
    return errJson(code, error.message, 400);
  }

  let emailResult: { sent: boolean; id?: string; error?: string } | null = null;
  if (parsed.data.decision === "approved") {
    const { data: approval } = await db
      .from("approval_requests")
      .select("target_type, target_id")
      .eq("id", approvalId)
      .eq("organization_id", orgId)
      .maybeSingle();

    if (approval?.target_type === "draft" && approval.target_id) {
      const { data: draft } = await db
        .from("drafts")
        .select("subject, body, invoice_id")
        .eq("id", approval.target_id)
        .eq("organization_id", orgId)
        .maybeSingle();

      if (draft?.invoice_id) {
        const { data: inv } = await db
          .from("invoices")
          .select("client_id")
          .eq("id", draft.invoice_id)
          .eq("organization_id", orgId)
          .maybeSingle();

        if (inv?.client_id) {
          const { data: client } = await db
            .from("clients")
            .select("contact_email")
            .eq("id", inv.client_id)
            .eq("organization_id", orgId)
            .maybeSingle();

          if (client?.contact_email) {
            const { data: gmailInt } = await db
              .from("organization_integrations")
              .select("status, config")
              .eq("organization_id", orgId)
              .eq("provider", "gmail")
              .maybeSingle();

            const gmailCfg = (gmailInt?.config ?? {}) as {
              refresh_token?: string;
              email?: string;
            };
            const gOAuth = getGmailConfig(req.nextUrl.origin);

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
                emailResult = await sendGmailMessage({
                  accessToken: token,
                  to: client.contact_email,
                  subject: draft.subject,
                  text: draft.body,
                  fromEmail: gmailCfg.email,
                });
              }
            }

            if (!emailResult?.sent) {
              emailResult = await sendEmailViaResend({
                to: client.contact_email,
                subject: draft.subject,
                text: draft.body,
              });
            }

            if (emailResult.sent) {
              await db
                .from("drafts")
                .update({ status: "sent" })
                .eq("id", approval.target_id)
                .eq("organization_id", orgId);
            }
          }
        }
      }
    }
  }

  const webhookResult = await dispatchOrgWebhook(db, orgId, "approval.decided", {
    approval_id: approvalId,
    decision: parsed.data.decision,
    email_sent: emailResult?.sent ?? false,
  });

  return okJson({
    approval_id: approvalId,
    decision: parsed.data.decision,
    email_delivery: emailResult,
    webhook_delivered: webhookResult.delivered,
  });
}
