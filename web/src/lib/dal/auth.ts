import { createSupabaseServerClient } from "@/lib/supabase/server";

export type OrgRole =
  | "owner"
  | "admin"
  | "finance_manager"
  | "ar_specialist"
  | "account_manager"
  | "viewer";

export interface AuthContext {
  userId: string;
  email: string | undefined;
  name: string | null;
  supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>;
}

export async function requireUser(): Promise<AuthContext | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  const fullName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : null;

  return {
    userId: user.id,
    email: user.email,
    name: fullName,
    supabase,
  };
}

export async function requireOrgMembership(
  orgId: string,
  allowedRoles?: OrgRole[]
) {
  const auth = await requireUser();
  if (!auth) {
    return { ok: false as const, code: "UNAUTHENTICATED", status: 401 };
  }

  const { data: member, error } = await auth.supabase
    .from("organization_members")
    .select("role, is_active")
    .eq("organization_id", orgId)
    .eq("user_id", auth.userId)
    .maybeSingle();

  if (error || !member || !member.is_active) {
    return { ok: false as const, code: "ORG_FORBIDDEN", status: 403 };
  }

  const role = member.role as OrgRole;
  if (allowedRoles && !allowedRoles.includes(role)) {
    return { ok: false as const, code: "ROLE_INSUFFICIENT", status: 403 };
  }

  return {
    ok: true as const,
    auth,
    role,
  };
}
