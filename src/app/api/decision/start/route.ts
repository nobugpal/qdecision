import { failApiRoute, finishApiRoute, startApiRoute } from "@/lib/api-route";
import { StartDecisionRequestSchema } from "@/lib/llm/schemas";
import { resolveDecisionLlmConfig } from "@/lib/llm/config";
import { startDecisionSession } from "@/lib/decision/pipeline";
import { attachViewerCookie, ensureViewerId } from "@/lib/viewer-id";

export async function POST(request: Request) {
  const route = startApiRoute("/api/decision/start");

  try {
    const body = StartDecisionRequestSchema.parse(await request.json());
    const viewer = ensureViewerId(request);
    const llmConfig = resolveDecisionLlmConfig(body.llmConfig);
    const session = await startDecisionSession({
      ...body,
      ownerId: viewer.viewerId,
      llmConfig
    });

    const response = finishApiRoute(
      route,
      {
        sessionId: session.id,
        classification: session.classification,
        questions: session.questions,
        session
      },
      {
        sessionId: session.id,
        questionCount: session.questions?.length ?? 0
      }
    );

    return attachViewerCookie(response, viewer.viewerId, viewer.shouldSetCookie);
  } catch (error) {
    return failApiRoute(route, error, "Invalid request");
  }
}
