import { NextRequest } from "next/server";
import { z } from "zod";
import { classifyBlocker, generateReplyDraft } from "@/lib/ai-engine";
import { isNvidiaConfigured, runNvidiaCompletion } from "@/lib/ai/nvidia-nim";
import { errJson, okJson } from "@/lib/contracts/api-responses";
import { requireOrgMembership } from "@/lib/dal/auth";
import { DEFAULT_SETTINGS } from "@/lib/seed-data";

const IngestReplySchema = z.object({
  invoice_id: z.string().uuid(),
  reply_text: z.string().min(2).max(4000),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ orgId: string }> }
) {
  const { orgId } = await context.params;
  const access = await requireOrgMembership(orgId, [
    "owner",
    "admin",
    "finance_manager",
    "ar_specialist",
  ]);
  if (!access.ok) {
    return errJson(access.code, "Access denied.", access.status);
  }

  const body = await req.json().catch(() => null);
  const parsed = IngestReplySchema.safeParse(body);
  if (!parsed.success) {
    return errJson("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid payload", 400);
  }

  const db = access.auth.supabase;
  const { invoice_id, reply_text } = parsed.data;

  const { data: invoice, error: invErr } = await db
    .from("invoices")
    .select("id, invoice_number, total, due_date, po_number, client_id")
    .eq("id", invoice_id)
    .eq("organization_id", orgId)
    .single();

  if (invErr || !invoice) {
    return errJson("INVOICE_NOT_FOUND", "Invoice not found in organization.", 404);
  }

  const { data: client } = await db
    .from("clients")
    .select("name")
    .eq("id", invoice.client_id)
    .eq("organization_id", orgId)
    .maybeSingle();

  const category = classifyBlocker(reply_text);
  const amountNum = Number(invoice.total);
  const fallbackDraft = generateReplyDraft(
    {
      invoiceNumber: invoice.invoice_number,
      clientName: client?.name ?? "Client",
      contactName: "AP Team",
      amount: amountNum,
      dueDate: invoice.due_date,
      daysOverdue: Math.max(
        1,
        Math.round((Date.now() - new Date(invoice.due_date).getTime()) / 86400000)
      ),
      blocker: category,
      poNumber: invoice.po_number ?? undefined,
    },
    "polite",
    DEFAULT_SETTINGS
  );

  let draftSubject = fallbackDraft.subject;
  let draftBody = fallbackDraft.body;

  if (isNvidiaConfigured() && category !== "dispute_flagged") {
    try {
      const aiRes = await runNvidiaCompletion({
        model: "nvidia/nemotron-3.5-lightning-30b-a3b",
        systemPrompt:
          "You are SettleFlow AR Copilot. Draft a polite, concise B2B reply to resolve the AP blocker. Keep the exact invoice number and exact invoice amount unchanged. Output JSON with keys 'subject' and 'body' only.",
        userPrompt: `Invoice: ${invoice.invoice_number}\nClient: ${client?.name ?? "Client"}\nAmount: ${amountNum}\nBlocker: ${category}\nAP Reply: ${reply_text}`,
        maxTokens: 500,
      });
      const jsonMatch = aiRes.text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsedAi = JSON.parse(jsonMatch[0]) as {
          subject?: string;
          body?: string;
        };
        if (parsedAi.subject && parsedAi.body) {
          draftSubject = parsedAi.subject;
          draftBody = parsedAi.body;
        }
      }
    } catch {
      // Fall back to deterministic ledger-safe draft
    }
  }

  const { data: blocker, error: bErr } = await db
    .from("blockers")
    .insert({
      organization_id: orgId,
      invoice_id,
      category,
      status: "open",
      summary: reply_text.slice(0, 280),
      draft_subject: draftSubject,
      draft_body: draftBody,
    })
    .select("id, invoice_id, category, status, summary, draft_subject, draft_body, created_at")
    .single();

  if (bErr || !blocker) {
    return errJson("BLOCKER_CREATE_FAILED", bErr?.message ?? "Failed to record blocker", 400);
  }

  const taskTitle =
    category === "dispute_flagged"
      ? "Review deliverable dispute with delivery lead (automation paused)"
      : category === "missing_po"
        ? "Ask account manager to confirm PO# with client sponsor"
        : category === "resend_w9"
          ? "Verify & attach W-9/GST/COI docs manually before sending"
          : "Review & approve drafted AP response";

  await db.from("tasks").insert({
    organization_id: orgId,
    invoice_id,
    blocker_id: blocker.id,
    title: taskTitle,
    status: "open",
  });

  return okJson(blocker, 201);
}
