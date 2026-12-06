import { NextRequest } from "next/server";
import { errJson, okJson } from "@/lib/contracts/api-responses";
import { requireOrgMembership } from "@/lib/dal/auth";

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ orgId: string; docId: string }> }
) {
  const { orgId, docId } = await context.params;
  const access = await requireOrgMembership(orgId, [
    "owner",
    "admin",
    "finance_manager",
  ]);
  if (!access.ok) {
    return errJson(access.code, "Admin or Finance Manager role required.", access.status);
  }

  const db = access.auth.supabase;
  const { data: doc, error: fetchError } = await db
    .from("vendor_documents")
    .select("id, storage_path")
    .eq("id", docId)
    .eq("organization_id", orgId)
    .single();

  if (fetchError || !doc) {
    return errJson("NOT_FOUND", "Document not found.", 404);
  }

  await db.storage.from("settleflow-private").remove([doc.storage_path]);

  const { error: deleteError } = await db
    .from("vendor_documents")
    .delete()
    .eq("id", docId)
    .eq("organization_id", orgId);

  if (deleteError) {
    return errJson("DELETE_FAILED", deleteError.message, 400);
  }

  await db.from("audit_logs").insert({
    organization_id: orgId,
    actor_user_id: access.auth.userId,
    action: "document.deleted",
    target_type: "vendor_document",
    target_id: docId,
    metadata: { storage_path: doc.storage_path },
  });

  return okJson({ deleted: true });
}
