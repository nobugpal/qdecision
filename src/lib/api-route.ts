import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { statusFromError } from "@/lib/errors";
import { createRequestId, logServerEvent } from "@/lib/logger";

type ApiRouteContext = {
  route: string;
  requestId: string;
  startedAt: number;
};

export function startApiRoute(route: string, summary?: Record<string, unknown>) {
  const context: ApiRouteContext = {
    route,
    requestId: createRequestId(),
    startedAt: Date.now()
  };

  logServerEvent("info", "api.request", {
    route,
    requestId: context.requestId,
    data: summary
  });

  return context;
}

export function jsonWithRequestId(body: unknown, context: ApiRouteContext, init?: Parameters<typeof NextResponse.json>[1]) {
  const response = NextResponse.json(body, init);
  response.headers.set("x-request-id", context.requestId);
  return response;
}

export function finishApiRoute(context: ApiRouteContext, body: unknown, summary?: Record<string, unknown>) {
  logServerEvent("info", "api.response", {
    route: context.route,
    requestId: context.requestId,
    data: {
      durationMs: Date.now() - context.startedAt,
      status: 200,
      ...summary
    }
  });

  return jsonWithRequestId(body, context);
}

export function failApiRoute(context: ApiRouteContext, error: unknown, fallbackMessage: string) {
  const message = error instanceof Error ? error.message : fallbackMessage;
  const status = error instanceof ZodError ? 400 : statusFromError(error);

  logServerEvent(status >= 500 ? "error" : "warn", "api.error", {
    route: context.route,
    requestId: context.requestId,
    data: {
      durationMs: Date.now() - context.startedAt,
      status,
      error:
        error instanceof Error
          ? {
              name: error.name,
              message: error.message,
              stack: error.stack
            }
          : fallbackMessage
    }
  });

  return jsonWithRequestId(
    {
      error: message,
      requestId: context.requestId
    },
    context,
    { status }
  );
}
