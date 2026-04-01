import type { DecisionLlmConfig, LlmProvider } from "@/types/decision";
const DEFAULT_OLLAMA_BASE_URL = "http://127.0.0.1:11434";
const DEFAULT_OLLAMA_FAST_MODEL = "glm-4.7-flash:latest";
const DEFAULT_OLLAMA_DEEP_MODEL = "qwen3.5:35b";
const DEFAULT_OPENAI_BASE_URL = "https://api.openai.com/v1";
const DEFAULT_OPENAI_FAST_MODEL = "gpt-5-mini";
const DEFAULT_OPENAI_DEEP_MODEL = "gpt-5.4";
const DEFAULT_OPENAI_AVAILABLE_MODELS = ["gpt-5-mini", "gpt-5.4", "gpt-5.1", "gpt-4.1", "gpt-4.1-mini"] as const;
const DEFAULT_TIMEOUT_MS = 90_000;
const DEFAULT_DATABASE_URL = "file:./prisma/dev.db";
const DEFAULT_LOG_DIR = "logs/qdecision";
const DEFAULT_LOG_PROMPTS = false;

function parseProvider(value: string | undefined): LlmProvider {
  return value?.trim().toLowerCase() === "openai" ? "openai" : "ollama";
}

function parseModelList(value: string | undefined, fallbacks: readonly string[]) {
  const parsed = value
    ?.split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  return parsed && parsed.length > 0 ? Array.from(new Set(parsed)) : [...fallbacks];
}

export function getAppConfig() {
  const ollamaBaseUrl = process.env.OLLAMA_BASE_URL?.trim() || DEFAULT_OLLAMA_BASE_URL;
  const ollamaFastModel = process.env.OLLAMA_FAST_MODEL?.trim() || DEFAULT_OLLAMA_FAST_MODEL;
  const ollamaDeepModel = process.env.OLLAMA_DEEP_MODEL?.trim() || DEFAULT_OLLAMA_DEEP_MODEL;
  const openaiBaseUrl = process.env.OPENAI_BASE_URL?.trim() || DEFAULT_OPENAI_BASE_URL;
  const openaiApiKey = process.env.OPENAI_API_KEY?.trim() || "";
  const openaiFastModel = process.env.OPENAI_FAST_MODEL?.trim() || DEFAULT_OPENAI_FAST_MODEL;
  const openaiDeepModel = process.env.OPENAI_DEEP_MODEL?.trim() || DEFAULT_OPENAI_DEEP_MODEL;
  const openaiAvailableModels = parseModelList(process.env.OPENAI_AVAILABLE_MODELS, DEFAULT_OPENAI_AVAILABLE_MODELS);
  const defaultProvider = parseProvider(process.env.DEFAULT_LLM_PROVIDER);
  const timeoutMs = Number(process.env.OLLAMA_TIMEOUT_MS || DEFAULT_TIMEOUT_MS);
  const databaseUrl = process.env.DATABASE_URL?.trim() || DEFAULT_DATABASE_URL;
  const appName = process.env.NEXT_PUBLIC_APP_NAME?.trim() || "Qdecision";
  const logDir = process.env.QDECISION_LOG_DIR?.trim() || DEFAULT_LOG_DIR;
  const logPrompts = (process.env.QDECISION_LOG_PROMPTS?.trim() || String(DEFAULT_LOG_PROMPTS)).toLowerCase() !== "false";
  const defaultLlmConfig: DecisionLlmConfig =
    defaultProvider === "openai"
      ? {
          provider: "openai",
          fastModel: openaiFastModel,
          deepModel: openaiDeepModel
        }
      : {
          provider: "ollama",
          fastModel: ollamaFastModel,
          deepModel: ollamaDeepModel
        };

  return {
    appName,
    model: defaultLlmConfig.deepModel,
    fastModel: defaultLlmConfig.fastModel,
    deepModel: defaultLlmConfig.deepModel,
    defaultLlmConfig,
    ollama: {
      baseUrl: ollamaBaseUrl,
      fastModel: ollamaFastModel,
      deepModel: ollamaDeepModel
    },
    openai: {
      baseUrl: openaiBaseUrl,
      apiKey: openaiApiKey,
      fastModel: openaiFastModel,
      deepModel: openaiDeepModel,
      availableModels: openaiAvailableModels
    },
    databaseUrl,
    timeoutMs: Number.isFinite(timeoutMs) ? timeoutMs : DEFAULT_TIMEOUT_MS,
    logDir,
    logPrompts
  };
}
