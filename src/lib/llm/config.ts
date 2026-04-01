import { getAppConfig } from "@/lib/env";
import { ValidationError } from "@/lib/errors";
import type { DecisionLlmConfig, LlmProvider } from "@/types/decision";

function normalizeModelName(value: string | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export function getDefaultDecisionLlmConfig(): DecisionLlmConfig {
  return getAppConfig().defaultLlmConfig;
}

export function resolveDecisionLlmConfig(selection?: Partial<DecisionLlmConfig>): DecisionLlmConfig {
  const config = getAppConfig();
  const provider = (selection?.provider ?? config.defaultLlmConfig.provider) as LlmProvider;

  if (provider === "openai") {
    if (!config.openai.apiKey) {
      throw new ValidationError("OpenAI GPT 未配置。请先设置 OPENAI_API_KEY。");
    }

    return {
      provider: "openai",
      fastModel: normalizeModelName(selection?.fastModel) ?? config.openai.fastModel,
      deepModel: normalizeModelName(selection?.deepModel) ?? config.openai.deepModel
    };
  }

  return {
    provider: "ollama",
    fastModel: normalizeModelName(selection?.fastModel) ?? config.ollama.fastModel,
    deepModel: normalizeModelName(selection?.deepModel) ?? config.ollama.deepModel
  };
}
