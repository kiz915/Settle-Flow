import { NextRequest } from "next/server";
import { z } from "zod";
import { errJson, okJson } from "@/lib/contracts/api-responses";
import { requireOrgMembership } from "@/lib/dal/auth";
import { NVIDIA_MODELS, runNvidiaCompletion } from "@/lib/ai/nvidia-nim";

const CreateRuleSchema = z.object({
  name: z.string().min(2).max(120),
  trigger_provider: z.enum([
    "quickbooks",
    "xero",
    "zoho_books",
    "gmail",
    "outlook",
    "stripe",
    "manual",
  ]),
  trigger_event: z.string().min(2).max(120),
  action_type: z.enum([
    "pre_send_check",
    "classify_and_draft",
    "attach_payment_link",
    "reconcile_payment",
    "ai_brainstorm_rule",
  ]),
  model_id: z.string().default(NVIDIA_MODELS[0].id),
  require_human_approval: z.boolean().default(true),
});

const ToggleRuleSchema = z.object({
  rule_id: z.string().uuid(),
  is_enabled: z.boolean(),
});

const TestRunSchema = z.object({
  rule_id: z.string().uuid(),
  sample_input: z.string().max(2000).optional(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ orgId: string }> }
) {
  const { orgId } = await context.params;
  const access = await requireOrgMembership(orgId);
  if (!access.ok) {
    return errJson(access.code, "Access denied.", access.status);
  }

  const db = access.auth.supabase;
  const [rulesRes, runsRes] = await Promise.all([
    db
      .from("automation_rules")
      .select(
        "id, name, trigger_provider, trigger_event, action_type, model_id, is_enabled, require_human_approval, created_at"
      )
      .eq("organization_id", orgId)
      .order("created_at", { ascending: false }),
    db
      .from("automation_runs")
      .select("id, rule_id, status, output_summary, ai_model, created_at")
      .eq("organization_id", orgId)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  if (rulesRes.error || runsRes.error) {
    return errJson(
      "QUERY_FAILED",
      rulesRes.error?.message ?? runsRes.error?.message ?? "Failed to load automations.",
      500
    );
  }

  return okJson({
    rules: rulesRes.data ?? [],
    runs: runsRes.data ?? [],
  });
}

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
    return errJson(access.code, "Admin or Finance Manager role required.", access.status);
  }

  const body = await req.json().catch(() => null);
  const db = access.auth.supabase;

  if (body && typeof body === "object" && "rule_id" in body) {
    const toggle = ToggleRuleSchema.safeParse(body);
    if (!toggle.success) {
      return errJson("VALIDATION_ERROR", "Invalid toggle payload.", 400);
    }
    const { error } = await db
      .from("automation_rules")
      .update({ is_enabled: toggle.data.is_enabled })
      .eq("id", toggle.data.rule_id)
      .eq("organization_id", orgId);
    if (error) return errJson("UPDATE_FAILED", error.message, 400);
    return okJson({ updated: true });
  }

  const parsed = CreateRuleSchema.safeParse(body);
  if (!parsed.success) {
    return errJson(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid automation rule",
      400
    );
  }

  const { data: rule, error } = await db
    .from("automation_rules")
    .insert({
      organization_id: orgId,
      ...parsed.data,
      created_by: access.auth.userId,
    })
    .select(
      "id, name, trigger_provider, trigger_event, action_type, model_id, is_enabled, require_human_approval, created_at"
    )
    .single();

  if (error || !rule) {
    return errJson("INSERT_FAILED", error?.message ?? "Failed to create rule", 400);
  }

  await db.from("audit_logs").insert({
    organization_id: orgId,
    actor_user_id: access.auth.userId,
    action: "automation.rule_created",
    target_type: "automation_rule",
    target_id: rule.id,
    metadata: {
      provider: rule.trigger_provider,
      action_type: rule.action_type,
      model_id: rule.model_id,
    },
  });

  return okJson({ rule }, 201);
}

export async function PUT(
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
    return errJson(access.code, "Admin or Finance Manager role required.", access.status);
  }

  const body = await req.json().catch(() => null);
  const parsed = TestRunSchema.safeParse(body);
  if (!parsed.success) {
    return errJson("VALIDATION_ERROR", "Invalid test run payload.", 400);
  }

  const db = access.auth.supabase;
  const { data: rule, error: ruleErr } = await db
    .from("automation_rules")
    .select("*")
    .eq("id", parsed.data.rule_id)
    .eq("organization_id", orgId)
    .single();

  if (ruleErr || !rule) {
    return errJson("NOT_FOUND", "Automation rule not found.", 404);
  }

  const sampleText =
    parsed.data.sample_input?.trim() ||
    `Test event '${rule.trigger_event}' from ${rule.trigger_provider} for an open B2B invoice.`;

  let outputSummary = "";
  let status: "completed" | "paused_for_human" | "failed" = rule.require_human_approval
    ? "paused_for_human"
    : "completed";

  try {
    const aiRes = await runNvidiaCompletion({
      model: rule.model_id,
      systemPrompt:
        "You are SettleFlow's AR Automation Copilot. Summarize the exact pre-send check, blocker classification, or Stripe payment-link action in 3 concise bullet points. Respect ledger-locked amounts and human-approval gates.",
      userPrompt: `Rule: ${rule.name}\nTrigger: ${rule.trigger_provider} -> ${rule.trigger_event}\nAction: ${rule.action_type}\nPayload: ${sampleText}`,
      maxTokens: 900,
    });
    outputSummary = aiRes.text;
  } catch (err) {
    status = "failed";
    outputSummary = err instanceof Error ? err.message : "Automation execution failed.";
  }

  const { data: run, error: runErr } = await db
    .from("automation_runs")
    .insert({
      organization_id: orgId,
      rule_id: rule.id,
      status,
      input_payload: { sample_input: sampleText },
      output_summary: outputSummary,
      ai_model: rule.model_id,
    })
    .select("id, rule_id, status, output_summary, ai_model, created_at")
    .single();

  if (runErr) {
    return errJson("RUN_LOG_FAILED", runErr.message, 400);
  }

  return okJson({ run });
}
