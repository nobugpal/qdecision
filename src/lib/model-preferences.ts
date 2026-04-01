import type { DecisionLlmConfig } from "@/types/decision";

const STORAGE_KEY = "qdecision.model_preferences";

function getStorage() {
  if (typeof window === "undefined") {
    return null;
  }

  return window.localStorage;
}

function isDecisionLlmConfig(value: unknown): value is DecisionLlmConfig {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    (candidate.provider === "ollama" || candidate.provider === "openai") &&
    typeof candidate.fastModel === "string" &&
    candidate.fastModel.trim().length > 0 &&
    typeof candidate.deepModel === "string" &&
    candidate.deepModel.trim().length > 0
  );
}

export function readModelPreferences() {
  const storage = getStorage();
  if (!storage) {
    return null;
  }

  const raw = storage.getItem(STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!isDecisionLlmConfig(parsed)) {
      storage.removeItem(STORAGE_KEY);
      return null;
    }

    return parsed;
  } catch {
    storage.removeItem(STORAGE_KEY);
    return null;
  }
}

export function writeModelPreferences(config: DecisionLlmConfig) {
  const storage = getStorage();
  if (!storage) {
    return;
  }

  storage.setItem(STORAGE_KEY, JSON.stringify(config));
}
