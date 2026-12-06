import { NextRequest } from "next/server";
import { errJson, okJson } from "@/lib/contracts/api-responses";
import { requireOrgMembership } from "@/lib/dal/auth";

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
]);

export async function POST(req: NextRequest) {
  const formData = await req.formData().catch(() => null);
  if (!formData) {
    return errJson("INVALID_FORM", "Expected multipart/form-data.", 400);
  }

  const orgId = String(formData.get("org_id") ?? "").trim();
  const invoiceId = String(formData.get("invoice_id") ?? "").trim();
  const docType = String(formData.get("doc_type") ?? "invoice_pdf").trim();
  const file = formData.get("file");

  if (!orgId) {
    return errJson("MISSING_ORG", "org_id is required.", 400);
  }

  const access = await requireOrgMembership(orgId, [
    "owner",
    "admin",
    "finance_manager",
    "ar_specialist",
  ]);
  if (!access.ok) {
    return errJson(access.code, "Insufficient permissions to upload.", access.status);
  }

  if (!(file instanceof File)) {
    return errJson("MISSING_FILE", "File is required.", 400);
  }
  if (!ALLOWED_TYPES.has(file.type)) {
    return errJson(
      "INVALID_FILE_TYPE",
      "Only PDF, PNG, and JPEG files are supported.",
      400
    );
  }
  if (file.size > MAX_BYTES) {
    return errJson("FILE_TOO_LARGE", "Maximum file size is 10 MB.", 400);
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, "_");
  const folder = invoiceId ? `invoices/${invoiceId}` : `vendor-docs/${docType}`;
  const storagePath = `${orgId}/${folder}/${Date.now()}_${safeName}`;
  const bytes = new Uint8Array(await file.arrayBuffer());

  const db = access.auth.supabase;
  const { error: uploadErr } = await db.storage
    .from("settleflow-private")
    .upload(storagePath, bytes, { contentType: file.type, upsert: false });

  if (uploadErr) {
    return errJson("UPLOAD_FAILED", uploadErr.message, 400);
  }

  if (invoiceId) {
    await db
      .from("invoices")
      .update({
        storage_path: storagePath,
        file_type: file.type,
        extraction_status: "queued",
      })
      .eq("id", invoiceId)
      .eq("organization_id", orgId);
  } else {
    await db.from("vendor_documents").insert({
      organization_id: orgId,
      doc_type: docType,
      storage_path: storagePath,
      status: "verified",
      uploaded_by: access.auth.userId,
    });
  }

  const { data: signed } = await db.storage
    .from("settleflow-private")
    .createSignedUrl(storagePath, 3600);

  return okJson(
    {
      storage_path: storagePath,
      signed_url: signed?.signedUrl ?? null,
      extraction_status: invoiceId ? "queued" : "none",
    },
    201
  );
}
