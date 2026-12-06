import { NextRequest, NextResponse } from "next/server";
import { errJson, okJson } from "@/lib/contracts/api-responses";
import { requireOrgMembership } from "@/lib/dal/auth";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ orgId: string }> }
) {
  const { orgId } = await context.params;
  const access = await requireOrgMembership(orgId);
  if (!access.ok) {
    return errJson(access.code, "Access denied.", access.status);
  }

  const { data, error } = await access.auth.supabase
    .from("audit_logs")
    .select("id, actor_user_id, action, target_type, target_id, metadata, created_at")
    .eq("organization_id", orgId)
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    return errJson("QUERY_FAILED", error.message, 500);
  }

  const format = req.nextUrl.searchParams.get("format");
  if (format === "csv") {
    const header = "id,created_at,actor_user_id,action,target_type,target_id,metadata\n";
    const rows = (data ?? [])
      .map((row) =>
        [
          row.id,
          row.created_at,
          row.actor_user_id ?? "",
          row.action,
          row.target_type,
          row.target_id ?? "",
          JSON.stringify(row.metadata ?? {}).replaceAll('"', '""'),
        ]
          .map((v) => `"${String(v)}"`)
          .join(",")
      )
      .join("\n");

    return new NextResponse(header + rows, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="settleflow-audit-${orgId.slice(0, 8)}.csv"`,
      },
    });
  }

  return okJson({ logs: data ?? [] });
}
