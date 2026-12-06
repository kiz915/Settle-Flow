import { NextRequest } from "next/server";
import { errJson, okJson } from "@/lib/contracts/api-responses";
import { CreateOrganizationSchema } from "@/lib/contracts/schemas";
import { requireUser } from "@/lib/dal/auth";

export async function GET() {
  const auth = await requireUser();
  if (!auth) {
    return errJson("UNAUTHENTICATED", "Please sign in to continue.", 401);
  }

  const { data, error } = await auth.supabase
    .from("organizations")
    .select("id, name, slug, country, default_currency, business_type, created_at");

  if (error) {
    return errJson("QUERY_FAILED", error.message, 500);
  }
  return okJson(data ?? []);
}

export async function POST(req: NextRequest) {
  const auth = await requireUser();
  if (!auth) {
    return errJson("UNAUTHENTICATED", "Please sign in to continue.", 401);
  }

  const body = await req.json().catch(() => null);
  const parsed = CreateOrganizationSchema.safeParse(body);
  if (!parsed.success) {
    return errJson("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid payload", 400);
  }

  const { name, slug, country, default_currency, business_type } = parsed.data;
  const { data: orgId, error } = await auth.supabase.rpc("create_organization", {
    p_name: name,
    p_slug: slug,
    p_country: country,
    p_currency: default_currency,
    p_business_type: business_type,
  });

  if (error) {
    return errJson("CREATE_ORG_FAILED", error.message, 400);
  }

  return okJson({ id: orgId, name, slug, country, default_currency }, 201);
}
