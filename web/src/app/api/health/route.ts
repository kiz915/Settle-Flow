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
      nvidia_configured: Boolean(process.env.NVIDIA_API_KEY?.trim()),
      sentry_configured: Boolean(process.env.NEXT_PUBLIC_SENTRY_DSN?.trim()),
      posthog_configured: Boolean(process.env.NEXT_PUBLIC_POSTHOG_KEY?.trim()),
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}
