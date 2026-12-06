"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { captureException, trackEvent } from "@/lib/observability";

export function AnalyticsAndErrors() {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname) {
      trackEvent("$pageview", { pathname });
    }
  }, [pathname]);

  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      captureException(event.error ?? event.message, {
        filename: event.filename,
        lineno: event.lineno,
      });
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      captureException(event.reason, { type: "unhandledrejection" });
    };

    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  return null;
}
