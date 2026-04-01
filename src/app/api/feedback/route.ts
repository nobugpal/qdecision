import { failApiRoute, finishApiRoute, startApiRoute } from "@/lib/api-route";
import { saveFeedback } from "@/lib/decision/pipeline";
import { FeedbackRequestSchema } from "@/lib/llm/schemas";
import { getViewerId } from "@/lib/viewer-id";

export async function POST(request: Request) {
  const route = startApiRoute("/api/feedback");

  try {
    const body = FeedbackRequestSchema.parse(await request.json());
    const feedback = await saveFeedback(body, getViewerId(request) ?? undefined);

    return finishApiRoute(
      route,
      {
        success: true,
        feedback
      },
      {
        sessionId: feedback.sessionId,
        rating: feedback.rating
      }
    );
  } catch (error) {
    return failApiRoute(route, error, "Invalid request");
  }
}
