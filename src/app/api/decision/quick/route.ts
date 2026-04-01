import { failApiRoute, finishApiRoute, startApiRoute } from "@/lib/api-route";
import { generateSessionQuickCard } from "@/lib/decision/pipeline";
import { QuickDecisionRequestSchema } from "@/lib/llm/schemas";
import { getViewerId } from "@/lib/viewer-id";

export async function POST(request: Request) {
  const route = startApiRoute("/api/decision/quick");

  try {
    const body = QuickDecisionRequestSchema.parse(await request.json());
    const session = await generateSessionQuickCard(body.sessionId, getViewerId(request) ?? undefined);

    return finishApiRoute(
      route,
      {
        session,
        quickCard: session.quickCard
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
