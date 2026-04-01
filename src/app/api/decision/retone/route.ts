import { failApiRoute, finishApiRoute, startApiRoute } from "@/lib/api-route";
import { retoneDecisionSession } from "@/lib/decision/pipeline";
import { RetoneDecisionRequestSchema } from "@/lib/llm/schemas";
import { getViewerId } from "@/lib/viewer-id";

export async function POST(request: Request) {
  const route = startApiRoute("/api/decision/retone");

  try {
    const body = RetoneDecisionRequestSchema.parse(await request.json());
    const session = await retoneDecisionSession(body.sessionId, body.preferredTone, getViewerId(request) ?? undefined);

    return finishApiRoute(
      route,
      {
        success: true,
        session,
        fullReport: session.fullReport
      },
      {
        sessionId: session.id,
        preferredTone: session.preferredTone
      }
    );
  } catch (error) {
    return failApiRoute(route, error, "Retone request failed");
  }
}
