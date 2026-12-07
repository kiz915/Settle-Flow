import { NextRequest } from "next/server";
import { z } from "zod";
import { errJson, okJson } from "@/lib/contracts/api-responses";
import { requireOrgMembership } from "@/lib/dal/auth";

const CheckoutSchema = z.object({
  org_id: z.string().uuid(),
  plan: z.enum(["pro", "team"]),
  billing: z.enum(["monthly", "annual"]),
  currency: z.enum(["USD", "INR"]),
});

const UNIT_AMOUNTS = {
  pro: {
    USD: { monthly: 9900, annual: 7900 * 12 },
    INR: { monthly: 825000, annual: 660000 * 12 },
  },
  team: {
    USD: { monthly: 24900, annual: 19900 * 12 },
    INR: { monthly: 2062500, annual: 1650000 * 12 },
  },
} as const;

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = CheckoutSchema.safeParse(body);
  if (!parsed.success) {
    return errJson(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid checkout payload.",
      400
    );
  }

  const { org_id, plan, billing, currency } = parsed.data;
  const access = await requireOrgMembership(org_id, ["owner", "admin"]);
  if (!access.ok) {
    return errJson(
      access.code,
      access.status === 401
        ? "Please sign in before starting checkout."
        : "Only organization Owners or Admins can manage billing.",
      access.status
    );
  }

  const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!stripeKey) {
    return errJson(
      "PAYMENT_GATEWAY_NOT_CONFIGURED",
      "Payment gateway is not connected yet (STRIPE_SECRET_KEY missing). Paid plans cannot be activated without a verified payment.",
      503
    );
  }

  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL?.trim() || req.nextUrl.origin
  ).replace(/\/+$/, "");

  const unitAmount = UNIT_AMOUNTS[plan][currency][billing];
  const form = new URLSearchParams({
    mode: "subscription",
    ui_mode: "hosted_page",
    "success_url": `${appUrl}/app?billing=success`,
    "cancel_url": `${appUrl}/checkout?plan=${plan}&billing=${billing}&currency=${currency}&canceled=1`,
    "line_items[0][price_data][currency]": currency.toLowerCase(),
    "line_items[0][price_data][product_data][name]": `SettleFlow ${plan.toUpperCase()} (${billing})`,
    "line_items[0][price_data][unit_amount]": String(unitAmount),
    "line_items[0][price_data][recurring][interval]":
      billing === "annual" ? "year" : "month",
    "line_items[0][quantity]": "1",
    "metadata[organization_id]": org_id,
    "metadata[plan]": plan,
    "metadata[billing_cycle]": billing,
    "subscription_data[metadata][organization_id]": org_id,
    "subscription_data[metadata][plan]": plan,
    "subscription_data[metadata][billing_cycle]": billing,
  });

  if (access.auth.email) {
    form.set("customer_email", access.auth.email);
  }

  const stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${stripeKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: form.toString(),
  });

  const stripeJson = (await stripeRes.json()) as {
    url?: string;
    error?: { message?: string };
  };

  if (!stripeRes.ok || !stripeJson.url) {
    return errJson(
      "STRIPE_SESSION_FAILED",
      stripeJson.error?.message ?? "Failed to create Stripe checkout session.",
      502
    );
  }

  return okJson({ checkout_url: stripeJson.url });
}
