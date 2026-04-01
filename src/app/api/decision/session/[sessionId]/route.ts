import { failApiRoute, finishApiRoute, startApiRoute } from "@/lib/api-route";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { getSession } from "@/lib/decision/pipeline";
import { getViewerId } from "@/lib/viewer-id";

type RouteContext = {
  params: Promise<{
    sessionId: string;
  }>;
};

export async function GET(request: Request, context: RouteContext) {
  const route = startApiRoute("/api/decision/session/[sessionId]");

  try {
    const { sessionId } = await context.params;
    if (!sessionId) {
      throw new ValidationError("sessionId is required");
    }

    const session = await getSession(sessionId, getViewerId(request) ?? undefined);
    if (!session) {
      throw new NotFoundError(`Session ${sessionId} not found`);
    }

    return finishApiRoute(route, { session }, { sessionId: session.id, status: session.status });
  } catch (error) {
    return failApiRoute(route, error, "Failed to load session");
  }
}
