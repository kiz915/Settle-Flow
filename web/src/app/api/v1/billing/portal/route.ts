import { NextRequest } from "next/server";
import { z } from "zod";
import { errJson, okJson } from "@/lib/contracts/api-responses";
import { requireOrgMembership } from "@/lib/dal/auth";

const PortalSchema = z.object({
  org_id: z.string().uuid(),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = PortalSchema.safeParse(body);
  if (!parsed.success) {
    return errJson(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid portal request.",
      400
    );
  }

  const { org_id } = parsed.data;
  const access = await requireOrgMembership(org_id, ["owner", "admin"]);
  if (!access.ok) {
    return errJson(access.code, "Only Owners or Admins can manage billing.", access.status);
  }

  const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!stripeKey) {
    return errJson(
      "PAYMENT_GATEWAY_NOT_CONFIGURED",
      "Payment gateway is not configured.",
      503
    );
  }

  const { data: org, error } = await access.auth.supabase
    .from("organizations")
    .select("stripe_customer_id")
    .eq("id", org_id)
    .single();

  if (error || !org?.stripe_customer_id) {
    return errJson(
      "NO_BILLING_ACCOUNT",
      "No active Stripe customer found for this organization yet.",
      404
    );
  }

  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL?.trim() || req.nextUrl.origin
  ).replace(/\/+$/, "");

  const form = new URLSearchParams({
    customer: org.stripe_customer_id,
    return_url: `${appUrl}/app?tab=team`,
  });

  const res = await fetch("https://api.stripe.com/v1/billing_portal/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${stripeKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: form.toString(),
  });

  const json = (await res.json().catch(() => null)) as {
    url?: string;
    error?: { message?: string };
  } | null;

  if (!res.ok || !json?.url) {
    return errJson(
      "STRIPE_PORTAL_FAILED",
      json?.error?.message ?? "Failed to open Stripe billing portal.",
      502
    );
  }

  return okJson({ url: json.url });
}
