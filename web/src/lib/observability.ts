interface ParsedSentryDsn {
  endpoint: string;
  publicKey: string;
}

function parseSentryDsn(dsn: string): ParsedSentryDsn | null {
  try {
    const url = new URL(dsn);
    const projectId = url.pathname.replace(/^\/+/, "");
    const publicKey = url.username;
    if (!projectId || !publicKey) return null;
    return {
      endpoint: `${url.protocol}//${url.host}/api/${projectId}/store/?sentry_version=7&sentry_key=${publicKey}`,
      publicKey,
    };
  } catch {
    return null;
  }
}

export function captureException(
  error: unknown,
  context?: Record<string, unknown>
): void {
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN?.trim();
  if (!dsn) return;

  const parsed = parseSentryDsn(dsn);
  if (!parsed) return;

  const errObj =
    error instanceof Error
      ? { type: error.name, value: error.message }
      : { type: "Error", value: String(error) };

  const payload = {
    event_id: crypto.randomUUID().replace(/-/g, ""),
    timestamp: new Date().toISOString(),
    platform: "javascript",
    level: "error",
    exception: { values: [errObj] },
    extra: context ?? {},
  };

  void fetch(parsed.endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    keepalive: true,
  }).catch(() => {});
}

export function trackEvent(
  event: string,
  properties?: Record<string, unknown>
): void {
  const apiKey = process.env.NEXT_PUBLIC_POSTHOG_KEY?.trim();
  if (!apiKey) return;

  const host = (
    process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim() || "https://us.i.posthog.com"
  ).replace(/\/+$/, "");

  const distinctId =
    typeof window !== "undefined"
      ? window.localStorage.getItem("settleflow_distinct_id") ||
        (() => {
          const id = crypto.randomUUID();
          window.localStorage.setItem("settleflow_distinct_id", id);
          return id;
        })()
      : "server";

  void fetch(`${host}/capture/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: apiKey,
      event,
      distinct_id: distinctId,
      properties: {
        $current_url:
          typeof window !== "undefined" ? window.location.href : undefined,
        ...properties,
      },
      timestamp: new Date().toISOString(),
    }),
    keepalive: true,
  }).catch(() => {});
}
