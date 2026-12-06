import { NextRequest } from "next/server";
import { errJson, okJson } from "@/lib/contracts/api-responses";
import { requireOrgMembership } from "@/lib/dal/auth";

const ALLOWED_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
]);
const MAX_BYTES = 26214400; // 25 MB (matches 0004_storage_policies.sql)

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
  const { data: docs, error } = await db
    .from("vendor_documents")
    .select("id, doc_type, storage_path, status, expires_at, created_at")
    .eq("organization_id", orgId)
    .order("created_at", { ascending: false });

  if (error) {
    return errJson("QUERY_FAILED", error.message, 500);
  }

  const withUrls = await Promise.all(
    (docs ?? []).map(async (doc) => {
      const { data: signed } = await db.storage
        .from("settleflow-private")
        .createSignedUrl(doc.storage_path, 300);
      return {
        ...doc,
        signed_url: signed?.signedUrl ?? null,
      };
    })
  );

  return okJson({ documents: withUrls });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ orgId: string }> }
) {
  const { orgId } = await context.params;
  const access = await requireOrgMembership(orgId, [
    "owner",
    "admin",
    "finance_manager",
    "ar_specialist",
  ]);
  if (!access.ok) {
    return errJson(access.code, "Insufficient role to upload documents.", access.status);
  }

  const formData = await req.formData().catch(() => null);
  if (!formData) {
    return errJson("INVALID_FORM", "Expected multipart/form-data.", 400);
  }

  const file = formData.get("file");
  const docType = String(formData.get("doc_type") ?? "invoice_pdf").trim();
  const expiresAtRaw = formData.get("expires_at");
  const expiresAt =
    typeof expiresAtRaw === "string" && expiresAtRaw.trim()
      ? expiresAtRaw.trim()
      : null;

  if (!(file instanceof File)) {
    return errJson("MISSING_FILE", "Please attach a PDF, PNG, or JPEG file.", 400);
  }
  if (!ALLOWED_TYPES.has(file.type)) {
    return errJson("INVALID_FILE_TYPE", "Only PDF, PNG, and JPEG files are allowed.", 400);
  }
  if (file.size > MAX_BYTES) {
    return errJson("FILE_TOO_LARGE", "Maximum file size is 25 MB.", 400);
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, "_");
  const storagePath = `${orgId}/${docType}/${crypto.randomUUID()}-${safeName}`;
  const buffer = new Uint8Array(await file.arrayBuffer());

  const db = access.auth.supabase;
  const { error: uploadError } = await db.storage
    .from("settleflow-private")
    .upload(storagePath, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return errJson("UPLOAD_FAILED", uploadError.message, 400);
  }

  const { data: doc, error: insertError } = await db
    .from("vendor_documents")
    .insert({
      organization_id: orgId,
      doc_type: docType,
      storage_path: storagePath,
      status: "verified",
      expires_at: expiresAt,
      uploaded_by: access.auth.userId,
    })
    .select("id, doc_type, storage_path, status, expires_at, created_at")
    .single();

  if (insertError || !doc) {
    return errJson(
      "RECORD_FAILED",
      insertError?.message ?? "Failed to record document metadata",
      400
    );
  }

  const { data: signed } = await db.storage
    .from("settleflow-private")
    .createSignedUrl(storagePath, 300);

  await db.from("audit_logs").insert({
    organization_id: orgId,
    actor_user_id: access.auth.userId,
    action: "document.uploaded",
    target_type: "vendor_document",
    target_id: doc.id,
    metadata: { doc_type: docType, storage_path: storagePath },
  });

  return okJson(
    {
      document: {
        ...doc,
        signed_url: signed?.signedUrl ?? null,
      },
    },
    201
  );
}
