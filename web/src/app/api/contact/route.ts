import { NextRequest } from "next/server";
import { z } from "zod";
import { errJson, okJson } from "@/lib/contracts/api-responses";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const ContactSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  company: z.string().min(2).max(160),
  entities: z.string().min(1).max(60),
  notes: z.string().max(2000).optional(),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = ContactSchema.safeParse(body);
  if (!parsed.success) {
    return errJson(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Please fill all required fields.",
      400
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return errJson("SERVER_NOT_CONFIGURED", "Database client unavailable.", 503);
  }

  const { error } = await supabase.from("enterprise_leads").insert({
    name: parsed.data.name.trim(),
    email: parsed.data.email.trim().toLowerCase(),
    company: parsed.data.company.trim(),
    entities: parsed.data.entities,
    notes: parsed.data.notes?.trim() || null,
  });

  if (error) {
    return errJson("SAVE_FAILED", error.message, 400);
  }

  return okJson({ saved: true }, 201);
}
