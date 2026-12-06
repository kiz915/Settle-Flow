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
  const signedPayload = `${parts.t}.${payload}`;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(signedPayload, "utf8")
    .digest("hex");
  return crypto.timingSafeEqual(
    Buffer.from(expected, "hex"),
    Buffer.from(parts.v1, "hex")
  );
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
      object: {
        customer?: string;
        subscription?: string;
        metadata?: {
          organization_id?: string;
          plan?: string;
          billing_cycle?: string;
        };
      };
    };
  };

  if (event.type === "checkout.session.completed") {
    const meta = event.data.object.metadata;
    if (meta?.organization_id && (meta.plan === "pro" || meta.plan === "team")) {
      const adminDb = createClient(supabaseUrl, serviceKey);
      await adminDb
        .from("organizations")
        .update({
          plan: meta.plan,
          billing_status: "active",
          billing_cycle: meta.billing_cycle === "annual" ? "annual" : "monthly",
          stripe_customer_id: event.data.object.customer ?? null,
          stripe_subscription_id: event.data.object.subscription ?? null,
        })
        .eq("id", meta.organization_id);
    }
  }

  return okJson({ received: true });
}
