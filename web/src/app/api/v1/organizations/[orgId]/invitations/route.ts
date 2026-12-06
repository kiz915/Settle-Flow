import { NextRequest } from "next/server";
import { z } from "zod";
import { errJson, okJson } from "@/lib/contracts/api-responses";
import { requireOrgMembership } from "@/lib/dal/auth";
import { getOrgEntitlements } from "@/lib/billing/plan-limits";

const InviteSchema = z.object({
  email: z.string().email(),
  role: z.enum([
    "admin",
    "finance_manager",
    "ar_specialist",
    "account_manager",
    "viewer",
  ]),
});

const PatchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("revoke_invite"),
    invitation_id: z.string().uuid(),
  }),
  z.object({
    action: z.literal("update_role"),
    user_id: z.string().uuid(),
    role: z.enum([
      "owner",
      "admin",
      "finance_manager",
      "ar_specialist",
      "account_manager",
      "viewer",
    ]),
  }),
  z.object({
    action: z.literal("deactivate_member"),
    user_id: z.string().uuid(),
  }),
]);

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
  const entitlements = await getOrgEntitlements(db, orgId);
  if (entitlements.maxSeats !== null) {
    const [{ count: memberCount }, { count: inviteCount }] = await Promise.all([
      db
        .from("organization_members")
        .select("user_id", { count: "exact", head: true })
        .eq("organization_id", orgId)
        .eq("is_active", true),
      db
        .from("organization_invitations")
        .select("id", { count: "exact", head: true })
        .eq("organization_id", orgId)
        .eq("status", "pending"),
    ]);
    const usedSeats = (memberCount ?? 0) + (inviteCount ?? 0);
    if (usedSeats >= entitlements.maxSeats) {
      return errJson(
        "SEAT_LIMIT_REACHED",
        `Your ${entitlements.plan} plan includes ${entitlements.maxSeats} seat(s). Upgrade to Team (5 seats) or Enterprise to invite teammates.`,
        402
      );
    }
  }
  const [membersRes, invitesRes] = await Promise.all([
    db
      .from("organization_members")
      .select("user_id, role, is_active, created_at")
      .eq("organization_id", orgId)
      .order("created_at", { ascending: true }),
    db
      .from("organization_invitations")
      .select("id, email, role, status, created_at")
      .eq("organization_id", orgId)
      .order("created_at", { ascending: false }),
  ]);

  if (membersRes.error || invitesRes.error) {
    return errJson(
      "QUERY_FAILED",
      membersRes.error?.message ?? invitesRes.error?.message ?? "Failed to load team.",
      500
    );
  }

  return okJson({
    members: membersRes.data ?? [],
    invitations: invitesRes.data ?? [],
  });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ orgId: string }> }
) {
  const { orgId } = await context.params;
  const access = await requireOrgMembership(orgId, ["owner", "admin"]);
  if (!access.ok) {
    return errJson(access.code, "Owner or Admin role required.", access.status);
  }

  const body = await req.json().catch(() => null);
  const parsed = InviteSchema.safeParse(body);
  if (!parsed.success) {
    return errJson(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid invitation payload",
      400
    );
  }

  const db = access.auth.supabase;
  const entitlements = await getOrgEntitlements(db, orgId);
  if (entitlements.maxSeats !== null) {
    const [{ count: memberCount }, { count: inviteCount }] = await Promise.all([
      db
        .from("organization_members")
        .select("user_id", { count: "exact", head: true })
        .eq("organization_id", orgId)
        .eq("is_active", true),
      db
        .from("organization_invitations")
        .select("id", { count: "exact", head: true })
        .eq("organization_id", orgId)
        .eq("status", "pending"),
    ]);
    const usedSeats = (memberCount ?? 0) + (inviteCount ?? 0);
    if (usedSeats >= entitlements.maxSeats) {
      return errJson(
        "SEAT_LIMIT_REACHED",
        `Your ${entitlements.plan} plan includes ${entitlements.maxSeats} seat(s). Upgrade to Team (5 seats) or Enterprise to invite teammates.`,
        402
      );
    }
  }
  const { data: invite, error } = await db
    .from("organization_invitations")
    .insert({
      organization_id: orgId,
      email: parsed.data.email.toLowerCase(),
      role: parsed.data.role,
      invited_by: access.auth.userId,
    })
    .select("id, email, role, status, created_at")
    .single();

  if (error || !invite) {
    return errJson("INSERT_FAILED", error?.message ?? "Failed to create invite", 400);
  }

  await db.from("audit_logs").insert({
    organization_id: orgId,
    actor_user_id: access.auth.userId,
    action: "team.invitation_created",
    target_type: "organization_invitation",
    target_id: invite.id,
    metadata: { email: invite.email, role: invite.role },
  });

  return okJson({ invitation: invite, email_dispatched: false }, 201);
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ orgId: string }> }
) {
  const { orgId } = await context.params;
  const access = await requireOrgMembership(orgId, ["owner", "admin"]);
  if (!access.ok) {
    return errJson(access.code, "Owner or Admin role required.", access.status);
  }

  const body = await req.json().catch(() => null);
  const parsed = PatchSchema.safeParse(body);
  if (!parsed.success) {
    return errJson(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid request",
      400
    );
  }

  const db = access.auth.supabase;
  const entitlements = await getOrgEntitlements(db, orgId);
  if (entitlements.maxSeats !== null) {
    const [{ count: memberCount }, { count: inviteCount }] = await Promise.all([
      db
        .from("organization_members")
        .select("user_id", { count: "exact", head: true })
        .eq("organization_id", orgId)
        .eq("is_active", true),
      db
        .from("organization_invitations")
        .select("id", { count: "exact", head: true })
        .eq("organization_id", orgId)
        .eq("status", "pending"),
    ]);
    const usedSeats = (memberCount ?? 0) + (inviteCount ?? 0);
    if (usedSeats >= entitlements.maxSeats) {
      return errJson(
        "SEAT_LIMIT_REACHED",
        `Your ${entitlements.plan} plan includes ${entitlements.maxSeats} seat(s). Upgrade to Team (5 seats) or Enterprise to invite teammates.`,
        402
      );
    }
  }
  if (parsed.data.action === "revoke_invite") {
    const { error } = await db
      .from("organization_invitations")
      .update({ status: "revoked" })
      .eq("id", parsed.data.invitation_id)
      .eq("organization_id", orgId);

    if (error) return errJson("UPDATE_FAILED", error.message, 400);
    return okJson({ updated: true });
  }

  if (parsed.data.action === "update_role") {
    const { error } = await db
      .from("organization_members")
      .update({ role: parsed.data.role })
      .eq("organization_id", orgId)
      .eq("user_id", parsed.data.user_id);

    if (error) return errJson("UPDATE_FAILED", error.message, 400);
    return okJson({ updated: true });
  }

  if (parsed.data.user_id === access.auth.userId) {
    return errJson("INVALID_ACTION", "You cannot deactivate your own membership.", 400);
  }

  const { error } = await db
    .from("organization_members")
    .update({ is_active: false })
    .eq("organization_id", orgId)
    .eq("user_id", parsed.data.user_id);

  if (error) return errJson("UPDATE_FAILED", error.message, 400);
  return okJson({ updated: true });
}
