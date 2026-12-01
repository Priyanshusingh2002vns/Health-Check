import { NextResponse } from "next/server";

interface HealthCheckRequestBody {
  url?: string;
  timeoutMs?: number;
  headers?: Record<string, string>;
}

export async function POST(request: Request) {
  let body: HealthCheckRequestBody = {};
  try {
    body = (await request.json()) as HealthCheckRequestBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON request body" },
      { status: 400 }
    );
  }

  const targetUrl = body.url?.trim();
  if (!targetUrl) {
    return NextResponse.json(
      { ok: false, error: "Target endpoint URL is required" },
      { status: 400 }
    );
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(targetUrl);
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid target URL" },
      { status: 400 }
    );
  }

  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    return NextResponse.json(
      { ok: false, error: "Only HTTP and HTTPS protocols are supported" },
      { status: 400 }
    );
  }

  const timeoutMs =
    typeof body.timeoutMs === "number" && body.timeoutMs >= 500
      ? Math.min(body.timeoutMs, 60000)
      : 10000;

  const forwardHeaders: Record<string, string> = {
    Accept: "application/json",
  };
  if (body.headers && typeof body.headers === "object") {
    for (const [k, v] of Object.entries(body.headers)) {
      if (k.trim() && typeof v === "string" && v.trim()) {
        forwardHeaders[k.trim()] = v.trim();
      }
    }
  }

  const startedAt = Date.now();

  try {
    const upstreamResponse = await fetch(parsedUrl.toString(), {
      method: "GET",
      headers: forwardHeaders,
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });

    const elapsedMs = Math.max(1, Date.now() - startedAt);
    const contentType = upstreamResponse.headers.get("content-type") ?? "";
    let data: unknown = null;

    if (contentType.includes("application/json")) {
      try {
        data = await upstreamResponse.json();
      } catch {
        data = null;
      }
    } else {
      const text = await upstreamResponse.text();
      try {
        data = JSON.parse(text);
      } catch {
        data = { raw_body: text.slice(0, 500) };
      }
    }

    return NextResponse.json({
      ok: upstreamResponse.ok,
      httpStatus: upstreamResponse.status,
      latencyMs: elapsedMs,
      timestamp: new Date().toISOString(),
      targetUrl: parsedUrl.toString(),
      data,
    });
  } catch (err) {
    const elapsedMs = Math.max(1, Date.now() - startedAt);
    const message =
      err instanceof Error ? err.message : "Failed to reach target endpoint";

    return NextResponse.json({
      ok: false,
      httpStatus: 0,
      latencyMs: elapsedMs,
      timestamp: new Date().toISOString(),
      targetUrl: parsedUrl.toString(),
      error: message,
      data: null,
    });
  }
}
