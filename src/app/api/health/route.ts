import { failApiRoute, finishApiRoute, startApiRoute } from "@/lib/api-route";
import { getSystemHealth } from "@/lib/decision/pipeline";
import { getAppConfig } from "@/lib/env";
import { getLlmOptions } from "@/lib/llm/options";

export async function GET() {
  const config = getAppConfig();
  const route = startApiRoute("/api/health");

  try {
    const [llmOptions, systemHealth] = await Promise.all([getLlmOptions(), getSystemHealth()]);
    const activeProvider = llmOptions.providers.find((item) => item.provider === config.defaultLlmConfig.provider) ?? llmOptions.providers[0];
    const selectedModelsAvailable =
      activeProvider?.models.includes(config.defaultLlmConfig.fastModel) &&
      activeProvider?.models.includes(config.defaultLlmConfig.deepModel);
    const ollamaOption = llmOptions.providers.find((item) => item.provider === "ollama");
    const openaiOption = llmOptions.providers.find((item) => item.provider === "openai");

    return finishApiRoute(
      route,
      {
        ok: Boolean(activeProvider?.available) && systemHealth.databaseConnected,
        activeProvider: config.defaultLlmConfig.provider,
        providerOnline: Boolean(activeProvider?.available),
        ollamaOnline: Boolean(ollamaOption?.available),
        openaiConfigured: Boolean(openaiOption?.configured),
        selectedModelsAvailable: Boolean(selectedModelsAvailable),
        fastModel: config.defaultLlmConfig.fastModel,
        deepModel: config.defaultLlmConfig.deepModel,
        availableModels: activeProvider?.models ?? [],
        databaseConnected: systemHealth.databaseConnected
      },
      {
        providerOnline: Boolean(activeProvider?.available),
        databaseConnected: systemHealth.databaseConnected,
        availableModelCount: activeProvider?.models.length ?? 0
      }
    );
  } catch (error) {
    const systemHealth = await getSystemHealth();

    if (!systemHealth.databaseConnected) {
      return failApiRoute(route, error, "Health check failed");
    }

    return finishApiRoute(
      route,
      {
        ok: false,
        activeProvider: config.defaultLlmConfig.provider,
        providerOnline: false,
        ollamaOnline: false,
        openaiConfigured: Boolean(config.openai.apiKey),
        selectedModelsAvailable: false,
        fastModel: config.defaultLlmConfig.fastModel,
        deepModel: config.defaultLlmConfig.deepModel,
        availableModels: [],
        databaseConnected: systemHealth.databaseConnected
      },
      {
        providerOnline: false,
        databaseConnected: systemHealth.databaseConnected,
        degraded: true
      }
    );
  }
}
