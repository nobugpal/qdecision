import { failApiRoute, finishApiRoute, startApiRoute } from "@/lib/api-route";
import { getHistory } from "@/lib/decision/pipeline";
import { attachViewerCookie, ensureViewerId } from "@/lib/viewer-id";

export async function GET(request: Request) {
  const route = startApiRoute("/api/decision/history");

  try {
    const viewer = ensureViewerId(request);
    const sessions = await getHistory(24, viewer.viewerId);
    const response = finishApiRoute(route, { sessions }, { count: sessions.length });
    return attachViewerCookie(response, viewer.viewerId, viewer.shouldSetCookie);
  } catch (error) {
    return failApiRoute(route, error, "Failed to load history");
  }
}
