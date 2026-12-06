import { NextResponse } from "next/server";

export function makeRequestId(): string {
  return `req_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
}

export function okJson<T>(data: T, status = 200, requestId = makeRequestId()) {
  return NextResponse.json(
    {
      data,
      meta: { request_id: requestId },
    },
    { status }
  );
}

export function errJson(
  code: string,
  message: string,
  status = 400,
  requestId = makeRequestId()
) {
  return NextResponse.json(
    {
      error: {
        code,
        message,
        request_id: requestId,
      },
    },
    { status }
  );
}
