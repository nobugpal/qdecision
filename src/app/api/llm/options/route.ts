import { failApiRoute, finishApiRoute, startApiRoute } from "@/lib/api-route";
import { getLlmOptions } from "@/lib/llm/options";

export async function GET() {
  const route = startApiRoute("/api/llm/options");

  try {
    const options = await getLlmOptions();
    return finishApiRoute(route, options, {
      providerCount: options.providers.length
    });
  } catch (error) {
    return failApiRoute(route, error, "Failed to load model options");
  }
}
