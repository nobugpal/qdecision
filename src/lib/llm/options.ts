import { getAppConfig } from "@/lib/env";
import { getDefaultDecisionLlmConfig } from "@/lib/llm/config";
import { getOllamaTags } from "@/lib/llm/client";
import type { LlmOptionsResponse } from "@/types/api";

function uniqueModels(models: string[]) {
  return Array.from(new Set(models.map((item) => item.trim()).filter(Boolean)));
}

export async function getLlmOptions(): Promise<LlmOptionsResponse> {
  const config = getAppConfig();

  let ollamaModels = uniqueModels([config.ollama.fastModel, config.ollama.deepModel]);
  let ollamaAvailable = false;
  let ollamaReason: string | undefined;

  try {
    const tags = await getOllamaTags();
    ollamaModels = uniqueModels([...ollamaModels, ...tags]);
    ollamaAvailable = true;
  } catch (error) {
    ollamaReason = error instanceof Error ? error.message : "无法连接到 Ollama";
  }

  const openaiConfigured = Boolean(config.openai.apiKey);
  const openaiModels = uniqueModels([
    config.openai.fastModel,
    config.openai.deepModel,
    ...config.openai.availableModels
  ]);

  return {
    defaultConfig: getDefaultDecisionLlmConfig(),
    providers: [
      {
        provider: "ollama",
        label: "Ollama",
        available: ollamaAvailable,
        configured: true,
        fastModel: config.ollama.fastModel,
        deepModel: config.ollama.deepModel,
        models: ollamaModels,
        reason: ollamaReason
      },
      {
        provider: "openai",
        label: "OpenAI GPT",
        available: openaiConfigured,
        configured: openaiConfigured,
        fastModel: config.openai.fastModel,
        deepModel: config.openai.deepModel,
        models: openaiModels,
        reason: openaiConfigured ? undefined : "未配置 OPENAI_API_KEY"
      }
    ]
  };
}
