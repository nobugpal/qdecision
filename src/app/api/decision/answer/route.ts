import { failApiRoute, finishApiRoute, startApiRoute } from "@/lib/api-route";
import { answerDecisionSession } from "@/lib/decision/pipeline";
import { AnswerDecisionRequestSchema } from "@/lib/llm/schemas";
import { getViewerId } from "@/lib/viewer-id";

export async function POST(request: Request) {
  const route = startApiRoute("/api/decision/answer");

  try {
    const body = AnswerDecisionRequestSchema.parse(await request.json());
    const session = await answerDecisionSession(body.sessionId, body.answers, getViewerId(request) ?? undefined);

    return finishApiRoute(
      route,
      {
        success: true,
        session
      },
      {
        sessionId: session.id,
        answerCount: session.answers?.length ?? 0
      }
    );
  } catch (error) {
    return failApiRoute(route, error, "Invalid request");
  }
}
