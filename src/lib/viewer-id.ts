import type { NextResponse } from "next/server";

const VIEWER_COOKIE = "qdecision_viewer_id";

function parseCookieHeader(header: string | null) {
  if (!header) {
    return new Map<string, string>();
  }

  return new Map(
    header
      .split(";")
      .map((item) => item.trim())
      .filter(Boolean)
      .map((item) => {
        const [key, ...rest] = item.split("=");
        return [key, decodeURIComponent(rest.join("="))];
      })
  );
}

export function getViewerId(request: Request) {
  return parseCookieHeader(request.headers.get("cookie")).get(VIEWER_COOKIE) ?? null;
}

export function ensureViewerId(request: Request) {
  const existing = getViewerId(request);
  if (existing) {
    return {
      viewerId: existing,
      shouldSetCookie: false
    };
  }

  return {
    viewerId: crypto.randomUUID(),
    shouldSetCookie: true
  };
}

export function attachViewerCookie(response: NextResponse, viewerId: string, shouldSetCookie: boolean) {
  if (!shouldSetCookie) {
    return response;
  }

  response.cookies.set(VIEWER_COOKIE, viewerId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365
  });

  return response;
}
