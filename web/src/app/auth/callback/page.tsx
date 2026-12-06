"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase";
import { Loader2 } from "lucide-react";

function AuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const code = searchParams.get("code");
  const next = searchParams.get("next") || "/app";
  const error = searchParams.get("error");
  const errorDescription = searchParams.get("error_description");

  useEffect(() => {
    const handleAuth = async () => {
      if (error) {
        console.error("Auth error:", error, errorDescription);
        router.push(`/login?error=${encodeURIComponent(errorDescription || error)}`);
        return;
      }

      if (code) {
        const supabase = createClient();
        const { error: sessionError } = await supabase.auth.exchangeCodeForSession(code);
        if (sessionError) {
          console.error("Session error:", sessionError);
          router.push(`/login?error=${encodeURIComponent(sessionError.message)}`);
          return;
        }
      }

      router.push(next);
      router.refresh();
    };

    handleAuth();
  }, [code, error, errorDescription, next, router]);

  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-4">
      <div className="text-center space-y-4">
        <Loader2 className="w-10 h-10 text-zinc-950 animate-spin mx-auto" />
        <h2 className="text-lg font-semibold text-zinc-950">Completing sign in...</h2>
        <p className="text-sm text-zinc-500">Please wait while we verify your account</p>
      </div>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white flex items-center justify-center p-4">
          <Loader2 className="w-10 h-10 text-zinc-950 animate-spin" />
        </div>
      }
    >
      <AuthCallbackContent />
    </Suspense>
  );
}