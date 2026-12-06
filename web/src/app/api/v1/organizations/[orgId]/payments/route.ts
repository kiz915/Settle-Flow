import { NextRequest } from "next/server";
import { z } from "zod";
import { errJson, okJson } from "@/lib/contracts/api-responses";
import { requireOrgMembership } from "@/lib/dal/auth";

const CreatePaymentSchema = z.object({
  client_id: z.string().uuid().nullable().optional(),
  currency: z.string().length(3).default("INR"),
  amount: z.string().regex(/^\d+(\.\d{1,2})?$/),
  reference: z.string().max(120).optional(),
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
    return errJson(access.code, "Access denied.", access.status);
  }

  const body = await req.json().catch(() => null);
  const parsed = CreatePaymentSchema.safeParse(body);
  if (!parsed.success) {
    return errJson("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid payment", 400);
  }

  const { data, error } = await access.auth.supabase
    .from("payments")
    .insert({
      organization_id: orgId,
      client_id: parsed.data.client_id ?? null,
      currency: parsed.data.currency,
      amount: parsed.data.amount,
      reference: parsed.data.reference ?? "Manual settlement",
      created_by: access.auth.userId,
    })
    .select("id, currency, amount, reference, received_at")
    .single();

  if (error) {
    return errJson("PAYMENT_CREATE_FAILED", error.message, 400);
  }

  return okJson(data, 201);
}
