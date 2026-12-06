import type { SupabaseClient } from "@supabase/supabase-js";

export type PlanTier = "trial" | "pro" | "team" | "enterprise";

export interface PlanEntitlements {
  plan: PlanTier;
  billingStatus: string;
  maxInvoices: number | null; // null = unlimited
  maxSeats: number | null; // null = unlimited
  partnerIntegrationsAllowed: boolean;
  trialExpired: boolean;
}

export async function getOrgEntitlements(
  supabase: SupabaseClient,
  orgId: string
): Promise<PlanEntitlements> {
  const { data } = await supabase
    .from("organizations")
    .select("plan, billing_status, trial_ends_at")
    .eq("id", orgId)
    .single();

  const plan = (data?.plan as PlanTier) || "trial";
  const billingStatus = data?.billing_status || "trialing";
  const trialExpired =
    plan === "trial" &&
    Boolean(data?.trial_ends_at) &&
    new Date(data!.trial_ends_at).getTime() < Date.now();

  if (plan === "enterprise") {
    return {
      plan,
      billingStatus,
      maxInvoices: null,
      maxSeats: null,
      partnerIntegrationsAllowed: true,
      trialExpired: false,
    };
  }

  if (plan === "team") {
    return {
      plan,
      billingStatus,
      maxInvoices: null,
      maxSeats: 5,
      partnerIntegrationsAllowed: true,
      trialExpired: false,
    };
  }

  if (plan === "pro") {
    return {
      plan,
      billingStatus,
      maxInvoices: null,
      maxSeats: 1,
      partnerIntegrationsAllowed: false,
      trialExpired: false,
    };
  }

  // trial
  return {
    plan: "trial",
    billingStatus,
    maxInvoices: 10,
    maxSeats: 1,
    partnerIntegrationsAllowed: !trialExpired,
    trialExpired,
  };
}
