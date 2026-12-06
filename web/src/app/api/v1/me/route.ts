import { errJson, okJson } from "@/lib/contracts/api-responses";
import { requireUser } from "@/lib/dal/auth";

export async function GET() {
  const auth = await requireUser();
  if (!auth) {
    return errJson("UNAUTHENTICATED", "Please sign in to continue.", 401);
  }

  const { data: memberships, error } = await auth.supabase
    .from("organization_members")
    .select(
      "organization_id, role, is_active, organizations(id, name, slug, country, default_currency, business_type, plan, billing_status, billing_cycle, trial_ends_at)"
    )
    .eq("user_id", auth.userId)
    .eq("is_active", true);

  if (error) {
    return errJson("QUERY_FAILED", error.message, 500);
  }

  return okJson({
    user: { id: auth.userId, email: auth.email, name: auth.name },
    memberships: memberships ?? [],
  });
}
