import { failApiRoute, finishApiRoute, startApiRoute } from "@/lib/api-route";
import { generateSessionFullReport } from "@/lib/decision/pipeline";
import { FullDecisionRequestSchema } from "@/lib/llm/schemas";
import { getViewerId } from "@/lib/viewer-id";

export async function POST(request: Request) {
  const route = startApiRoute("/api/decision/full");

  try {
    const body = FullDecisionRequestSchema.parse(await request.json());
    const session = await generateSessionFullReport(body.sessionId, getViewerId(request) ?? undefined);

    return finishApiRoute(
      route,
      {
        session,
        fullReport: session.fullReport
      },
      {
        sessionId: session.id,
        status: session.status
      }
    );
  } catch (error) {
    return failApiRoute(route, error, "Invalid request");
  }
}
