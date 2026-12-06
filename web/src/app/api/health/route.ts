import { NextResponse } from "next/server";

export async function GET() {
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );

  return NextResponse.json(
    {
      status: "ok",
      service: "settleflow-web",
      supabase_configured: supabaseConfigured,
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}
