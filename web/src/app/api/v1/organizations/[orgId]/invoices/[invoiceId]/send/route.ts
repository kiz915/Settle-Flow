import { NextRequest } from "next/server";
import { errJson, okJson } from "@/lib/contracts/api-responses";
import { requireOrgMembership } from "@/lib/dal/auth";
import { sendOrgEmail } from "@/lib/integrations/email-sender";
import { dispatchOrgWebhook } from "@/lib/integrations/webhook-dispatch";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ orgId: string; invoiceId: string }> }
) {
  const { orgId, invoiceId } = await context.params;
  const access = await requireOrgMembership(orgId, [
    "owner",
    "admin",
    "finance_manager",
    "ar_specialist",
  ]);
  if (!access.ok) {
    return errJson(
      access.code,
      "You do not have permission to send invoices.",
      access.status
    );
  }

  const db = access.auth.supabase;
  const { data: inv, error: invErr } = await db
    .from("invoices")
    .select("id, client_id, invoice_number, currency, total, due_date, po_number")
    .eq("id", invoiceId)
    .eq("organization_id", orgId)
    .maybeSingle();

  if (invErr || !inv) {
    return errJson("INVOICE_NOT_FOUND", "Invoice not found in organization.", 404);
  }

  const { data: client } = await db
    .from("clients")
    .select("name, contact_email")
    .eq("id", inv.client_id)
    .eq("organization_id", orgId)
    .maybeSingle();

  const toEmail = client?.contact_email?.trim();
  if (!toEmail) {
    return errJson(
      "MISSING_CLIENT_EMAIL",
      "This client has no AP contact email yet. Add an email when creating the client or send from Blockers.",
      400
    );
  }

  const subject = `Invoice ${inv.invoice_number} (${inv.currency} ${inv.total}) — Due ${inv.due_date}`;
  const text = [
    `Hello ${client?.name ?? "Accounts Payable"} Team,`,
    "",
    `Please find invoice ${inv.invoice_number} for ${inv.currency} ${inv.total}, due on ${inv.due_date}.`,
    inv.po_number ? `PO Number: ${inv.po_number}` : null,
    "",
    "Please let us know if you need W-9/GST/COI compliance documents or portal updates.",
    "",
    "Thank you,",
    "Accounts Receivable",
  ]
    .filter((line): line is string => line !== null)
    .join("\n");

  const emailResult = await sendOrgEmail({
    supabase: db,
    orgId,
    reqOrigin: req.nextUrl.origin,
    to: toEmail,
    subject,
    text,
  });

  if (!emailResult.sent) {
    return errJson(
      "EMAIL_DELIVERY_FAILED",
      emailResult.error ?? "Failed to send invoice email.",
      502
    );
  }

  await db
    .from("invoices")
    .update({ workflow_status: "sent" })
    .eq("id", invoiceId)
    .eq("organization_id", orgId);

  const webhookRes = await dispatchOrgWebhook(db, orgId, "invoice.sent", {
    invoice_id: invoiceId,
    invoice_number: inv.invoice_number,
    to: toEmail,
    provider: emailResult.provider,
  });

  return okJson({
    invoice_id: invoiceId,
    email_delivery: emailResult,
    webhook_delivered: webhookRes.delivered,
  });
}
