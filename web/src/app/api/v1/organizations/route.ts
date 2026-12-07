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
  let finalSlug = slug;
  let orgId: string | null = null;
  let lastError: { code?: string; message: string } | null = null;

  for (let attempt = 0; attempt < 3; attempt++) {
    const { data, error } = await auth.supabase.rpc("create_organization", {
      p_name: name,
      p_slug: finalSlug,
      p_country: country,
      p_currency: default_currency,
      p_business_type: business_type,
    });

    if (!error) {
      orgId = data as string;
      lastError = null;
      break;
    }

    lastError = error;
    const isSlugCollision =
      error.code === "23505" || error.message.includes("organizations_slug_key");
    if (!isSlugCollision) {
      break;
    }

    const suffix = Math.random().toString(36).slice(2, 6);
    finalSlug = `${slug}-${suffix}`;
  }

  if (lastError) {
    return errJson("CREATE_ORG_FAILED", lastError.message, 400);
  }

  return okJson({ id: orgId, name, slug: finalSlug, country, default_currency }, 201);
}

export async function PATCH(req: NextRequest) {
  const auth = await requireUser();
  if (!auth) {
    return errJson("UNAUTHENTICATED", "Please sign in to continue.", 401);
  }
  const body = (await req.json().catch(() => null)) as {
    organization_id?: string;
    onboarding_completed?: boolean;
  } | null;

  if (!body?.organization_id) {
    return errJson("VALIDATION_ERROR", "organization_id is required.", 400);
  }

  const { error } = await auth.supabase
    .from("organizations")
    .update({ onboarding_completed: Boolean(body.onboarding_completed ?? true) })
    .eq("id", body.organization_id);

  if (error) {
    return errJson("UPDATE_FAILED", error.message, 400);
  }
  return okJson({ updated: true });
}
