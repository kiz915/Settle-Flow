import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { errJson, okJson } from "@/lib/contracts/api-responses";

function verifyStripeSignature(
  payload: string,
  sigHeader: string,
  secret: string
): boolean {
  const parts = Object.fromEntries(
    sigHeader.split(",").map((kv) => {
      const [k, v] = kv.split("=");
      return [k, v];
    })
  );
  if (!parts.t || !parts.v1) return false;
  const timestamp = Number(parts.t);
  if (!Number.isFinite(timestamp) || Math.abs(Date.now() / 1000 - timestamp) > 300) {
    return false;
  }
  const signedPayload = `${parts.t}.${payload}`;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(signedPayload, "utf8")
    .digest("hex");
  const expectedBuf = Buffer.from(expected, "hex");
  const sigBuf = Buffer.from(parts.v1, "hex");
  if (expectedBuf.length !== sigBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, sigBuf);
}

type StripeEventObject = {
  id?: string;
  customer?: string;
  subscription?: string;
  status?: string;
  metadata?: {
    organization_id?: string;
    plan?: string;
    billing_cycle?: string;
  };
};

function mapSubscriptionStatus(status?: string): string {
  switch (status) {
    case "active":
    case "trialing":
      return "active";
    case "past_due":
    case "unpaid":
      return "past_due";
    case "canceled":
    case "incomplete_expired":
      return "canceled";
    default:
      return "active";
  }
}

export async function POST(req: NextRequest) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();

  if (!webhookSecret || !serviceKey || !supabaseUrl) {
    return errJson("WEBHOOK_NOT_CONFIGURED", "Billing webhook not configured.", 503);
  }

  const sig = req.headers.get("stripe-signature");
  if (!sig) {
    return errJson("MISSING_SIGNATURE", "Missing stripe-signature header.", 400);
  }

  const rawBody = await req.text();
  if (!verifyStripeSignature(rawBody, sig, webhookSecret)) {
    return errJson("INVALID_SIGNATURE", "Invalid webhook signature.", 400);
  }

  const event = JSON.parse(rawBody) as {
    type: string;
    data: {
      object: StripeEventObject;
    };
  };

  const adminDb = createClient(supabaseUrl, serviceKey);
  const obj = event.data.object;

  if (event.type === "checkout.session.completed") {
    const meta = obj.metadata;
    if (meta?.organization_id && (meta.plan === "pro" || meta.plan === "team")) {
      await adminDb
        .from("organizations")
        .update({
          plan: meta.plan,
          billing_status: "active",
          billing_cycle: meta.billing_cycle === "annual" ? "annual" : "monthly",
          stripe_customer_id: obj.customer ?? null,
          stripe_subscription_id: obj.subscription ?? null,
        })
        .eq("id", meta.organization_id);
    }
  } else if (event.type === "customer.subscription.updated") {
    const meta = obj.metadata;
    const updatePayload: Record<string, string | null> = {
      billing_status: mapSubscriptionStatus(obj.status),
    };
    if (meta?.plan === "pro" || meta?.plan === "team") {
      updatePayload.plan = meta.plan;
    }
    if (meta?.billing_cycle === "annual" || meta?.billing_cycle === "monthly") {
      updatePayload.billing_cycle = meta.billing_cycle;
    }
    if (meta?.organization_id) {
      await adminDb
        .from("organizations")
        .update(updatePayload)
        .eq("id", meta.organization_id);
    } else if (obj.id) {
      await adminDb
        .from("organizations")
        .update(updatePayload)
        .eq("stripe_subscription_id", obj.id);
    }
  } else if (event.type === "customer.subscription.deleted") {
    const downgradePayload = {
      plan: "trial",
      billing_status: "canceled",
      stripe_subscription_id: null,
    };
    if (obj.metadata?.organization_id) {
      await adminDb
        .from("organizations")
        .update(downgradePayload)
        .eq("id", obj.metadata.organization_id);
    } else if (obj.id) {
      await adminDb
        .from("organizations")
        .update(downgradePayload)
        .eq("stripe_subscription_id", obj.id);
    }
  } else if (event.type === "invoice.payment_failed") {
    if (obj.subscription) {
      await adminDb
        .from("organizations")
        .update({ billing_status: "past_due" })
        .eq("stripe_subscription_id", obj.subscription);
    } else if (obj.customer) {
      await adminDb
        .from("organizations")
        .update({ billing_status: "past_due" })
        .eq("stripe_customer_id", obj.customer);
    }
  } else if (event.type === "invoice.paid" && obj.subscription) {
    await adminDb
      .from("organizations")
      .update({ billing_status: "active" })
      .eq("stripe_subscription_id", obj.subscription);
  }

  return okJson({ received: true });
}
