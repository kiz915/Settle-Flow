import { NextRequest } from "next/server";
import { z } from "zod";
import { errJson } from "@/lib/contracts/api-responses";
import { requireOrgMembership } from "@/lib/dal/auth";
import { NVIDIA_MODELS, streamNvidiaBrainstorm } from "@/lib/ai/nvidia-nim";

const BrainstormSchema = z.object({
  model: z.enum([
    NVIDIA_MODELS[0].id,
    NVIDIA_MODELS[1].id,
    NVIDIA_MODELS[2].id,
    NVIDIA_MODELS[3].id,
  ]),
  mode: z.enum(["brainstorm", "simulate_reply", "automation_design"]),
  prompt: z.string().min(3).max(4000),
  include_org_context: z.boolean().default(true),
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
  ]);
  if (!access.ok) {
    return errJson(
      access.code,
      "Owner, Admin, or Finance Manager role required for AI Admin Lab.",
      access.status
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = BrainstormSchema.safeParse(body);
  if (!parsed.success) {
    return errJson(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid brainstorm payload",
      400
    );
  }

  const db = access.auth.supabase;
  let contextSummary = "No live org metrics attached.";

  if (parsed.data.include_org_context) {
    const [orgRes, invRes, blkRes, intRes] = await Promise.all([
      db
        .from("organizations")
        .select("name, country, default_currency, business_type")
        .eq("id", orgId)
        .single(),
      db
        .from("invoices")
        .select("payment_status, po_number, total")
        .eq("organization_id", orgId),
      db
        .from("blockers")
        .select("category, status")
        .eq("organization_id", orgId),
      db
        .from("organization_integrations")
        .select("provider, status")
        .eq("organization_id", orgId),
    ]);

    const invoices = invRes.data ?? [];
    const blockers = blkRes.data ?? [];
    const integrations = intRes.data ?? [];
    const openInvoices = invoices.filter((i) => i.payment_status !== "paid");
    const missingPoCount = openInvoices.filter((i) => !i.po_number).length;
    const connected = integrations
      .filter((i) => i.status === "connected")
      .map((i) => i.provider);

    contextSummary = [
      `Org: ${orgRes.data?.name ?? "Workspace"} (${orgRes.data?.country ?? "IN"} / ${orgRes.data?.default_currency ?? "INR"}, ${orgRes.data?.business_type ?? "b2b_agency"})`,
      `Open Invoices: ${openInvoices.length} (${missingPoCount} missing PO#)`,
      `Open Blockers: ${blockers.filter((b) => b.status === "open").length}`,
      `Connected Partners: ${connected.length > 0 ? connected.join(", ") : "none configured yet"}`,
    ].join("\n");
  }

  const modeInstruction =
    parsed.data.mode === "simulate_reply"
      ? "Simulate how SettleFlow classifies this AP reply, drafts a ledger-locked fix, and creates a human task. Never alter invoice amounts or auto-send."
      : parsed.data.mode === "automation_design"
        ? "Design a concrete partner automation rule (Trigger Provider -> Event -> Guardrail -> Action -> Human Approval) using QuickBooks, Zoho Books, Gmail, Outlook, or Stripe."
        : "Brainstorm actionable AR unblocking experiments, pre-send compliance checks, and partner workflows tailored to this organization.";

  const systemPrompt = [
    "You are SettleFlow AI Admin Copilot powered by NVIDIA NIM.",
    "Core safety rules: Ledger amounts are locked and immutable. A human must approve every outbound send. SettleFlow never holds funds and auto-pauses on disputes.",
    modeInstruction,
    `Organization Context:\n${contextSummary}`,
  ].join("\n\n");

  await db.from("audit_logs").insert({
    organization_id: orgId,
    actor_user_id: access.auth.userId,
    action: "ai.brainstorm_executed",
    target_type: "nvidia_nim",
    target_id: parsed.data.model,
    metadata: { mode: parsed.data.mode },
  });

  const stream = streamNvidiaBrainstorm({
    model: parsed.data.model,
    systemPrompt,
    userPrompt: parsed.data.prompt,
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
