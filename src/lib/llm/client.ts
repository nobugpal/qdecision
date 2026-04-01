import { ZodError, type ZodType } from "zod";

import { getAppConfig } from "@/lib/env";
import { logServerEvent, previewText, summarizeMessages } from "@/lib/logger";
import type { DecisionTelemetry, DecisionTelemetryStage, LlmProvider } from "@/types/decision";

export type LlmMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type ChatCompletion = {
  content: string;
  durationMs: number;
  model: string;
  contentSource: "message.content" | "response" | "message.thinking" | "thinking";
  doneReason?: string;
};

type StructuredTaskOptions<T> = {
  stage: DecisionTelemetryStage;
  provider: LlmProvider;
  model: string;
  schema: ZodType<T>;
  messages: LlmMessage[];
  repairHint: string;
  preprocess?: (value: unknown) => unknown;
  temperature?: number;
  numPredict?: number;
  repairModel?: string;
};

export class StructuredOutputError extends Error {
  telemetry: DecisionTelemetry[];

  constructor(message: string, telemetry: DecisionTelemetry[]) {
    super(message);
    this.name = "StructuredOutputError";
    this.telemetry = telemetry;
  }
}

function nowIso() {
  return new Date().toISOString();
}

function createTelemetry(
  stage: DecisionTelemetryStage,
  model: string,
  durationMs: number,
  success: boolean,
  fixAttempts: number,
  failureReason?: string
): DecisionTelemetry {
  return {
    stage,
    model,
    durationMs,
    success,
    fixAttempts,
    failureReason,
    createdAt: nowIso()
  };
}

function formatZodError(error: ZodError) {
  return error.issues
    .map((issue) => `${issue.path.join(".") || "root"}: ${issue.message}`)
    .join("; ");
}

function extractJsonCandidate(raw: string) {
  const trimmed = raw.trim();
  const codeFenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]+?)```/i);
  const candidate = codeFenceMatch?.[1]?.trim() || trimmed;

  const firstBrace = candidate.indexOf("{");
  const firstBracket = candidate.indexOf("[");
  const startCandidates = [firstBrace, firstBracket].filter((value) => value >= 0);

  if (startCandidates.length === 0) {
    return candidate;
  }

  const start = Math.min(...startCandidates);
  const lastBrace = candidate.lastIndexOf("}");
  const lastBracket = candidate.lastIndexOf("]");
  const end = Math.max(lastBrace, lastBracket);

  if (end < start) {
    return candidate.slice(start);
  }

  return candidate.slice(start, end + 1);
}

function parseStructuredOutput<T>(raw: string, schema: ZodType<T>, preprocess?: (value: unknown) => unknown) {
  const parsed = JSON.parse(extractJsonCandidate(raw)) as unknown;
  return schema.parse(preprocess ? preprocess(parsed) : parsed);
}

function parseJsonLike(raw: string | undefined) {
  if (!raw?.trim()) {
    return null;
  }

  try {
    const candidate = extractJsonCandidate(raw);
    JSON.parse(candidate);
    return candidate;
  } catch {
    return null;
  }
}

type OllamaChatPayload = {
  model?: string;
  response?: string;
  thinking?: string;
  done_reason?: string;
  total_duration?: number;
  load_duration?: number;
  prompt_eval_count?: number;
  prompt_eval_duration?: number;
  eval_count?: number;
  eval_duration?: number;
  message?: {
    content?: string;
    thinking?: string;
  };
};

type OpenAIChatPayload = {
  model?: string;
  choices?: Array<{
    finish_reason?: string | null;
    message?: {
      content?:
        | string
        | Array<{
            type?: string;
            text?: string;
          }>
        | null;
    };
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
};

function extractAssistantContent(payload: OllamaChatPayload) {
  const messageContent = payload.message?.content?.trim();
  if (messageContent) {
    return {
      content: messageContent,
      source: "message.content" as const
    };
  }

  const responseContent = payload.response?.trim();
  if (responseContent) {
    return {
      content: responseContent,
      source: "response" as const
    };
  }

  const messageThinking = parseJsonLike(payload.message?.thinking);
  if (messageThinking) {
    return {
      content: messageThinking,
      source: "message.thinking" as const
    };
  }

  const topLevelThinking = parseJsonLike(payload.thinking);
  if (topLevelThinking) {
    return {
      content: topLevelThinking,
      source: "thinking" as const
    };
  }

  return null;
}

function withTimeout(timeoutMs: number) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  return {
    controller,
    clear() {
      clearTimeout(timer);
    }
  };
}

function extractOpenAIContent(payload: OpenAIChatPayload) {
  const message = payload.choices?.[0]?.message?.content;
  if (typeof message === "string" && message.trim()) {
    return message.trim();
  }

  if (Array.isArray(message)) {
    const joined = message
      .map((item) => item.text?.trim())
      .filter(Boolean)
      .join("\n")
      .trim();

    return joined || null;
  }

  return null;
}

export async function chatWithOllama(
  messages: LlmMessage[],
  model: string,
  options?: {
    stage?: DecisionTelemetryStage;
    temperature?: number;
    numPredict?: number;
  }
): Promise<ChatCompletion> {
  const config = getAppConfig();
  const timeout = withTimeout(config.timeoutMs);
  const startedAt = Date.now();
  const requestSummary = {
    stage: options?.stage,
    model,
    timeoutMs: config.timeoutMs,
    messageCount: messages.length,
    messages: config.logPrompts ? summarizeMessages(messages) : undefined,
    temperature: options?.temperature ?? 0.18,
    numPredict: options?.numPredict ?? 1400
  };

  logServerEvent("info", "ollama.request", {
    stage: options?.stage,
    data: requestSummary
  });

  try {
    const response = await fetch(`${config.ollama.baseUrl}/api/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      signal: timeout.controller.signal,
      body: JSON.stringify({
        model,
        stream: false,
        format: "json",
        think: false,
        messages,
        options: {
          temperature: options?.temperature ?? 0.18,
          seed: 7,
          top_p: 0.9,
          num_predict: options?.numPredict ?? 1400
        }
      })
    });

    if (!response.ok) {
      const errorBody = await response.text();
      logServerEvent("error", "ollama.http_error", {
        stage: options?.stage,
        data: {
          ...requestSummary,
          status: response.status,
          responseBody: previewText(errorBody)
        }
      });
      throw new Error(`Ollama request failed with ${response.status}`);
    }

    const payload = (await response.json()) as OllamaChatPayload;
    const durationMs = Date.now() - startedAt;
    const extracted = extractAssistantContent(payload);

    logServerEvent(extracted ? "info" : "warn", "ollama.response", {
      stage: options?.stage,
      data: {
        model: payload.model ?? model,
        durationMs,
        doneReason: payload.done_reason,
        contentSource: extracted?.source,
        contentLength: extracted?.content.length ?? 0,
        hasThinking: Boolean(payload.message?.thinking || payload.thinking),
        thinkingLength: payload.message?.thinking?.length ?? payload.thinking?.length ?? 0,
        totalDurationNs: payload.total_duration,
        loadDurationNs: payload.load_duration,
        promptEvalCount: payload.prompt_eval_count,
        evalCount: payload.eval_count,
        responsePreview: config.logPrompts ? previewText(extracted?.content) : undefined
      }
    });

    if (!extracted?.content) {
      throw new Error(
        `Ollama returned an empty response (doneReason=${payload.done_reason ?? "unknown"}, hasThinking=${Boolean(
          payload.message?.thinking || payload.thinking
        )})`
      );
    }

    return {
      content: extracted.content,
      durationMs,
      model: payload.model ?? model,
      contentSource: extracted.source,
      doneReason: payload.done_reason
    };
  } catch (error) {
    logServerEvent("error", "ollama.request_failed", {
      stage: options?.stage,
      data: {
        ...requestSummary,
        error: error instanceof Error ? { name: error.name, message: error.message, stack: error.stack } : error
      }
    });
    throw error;
  } finally {
    timeout.clear();
  }
}

export async function chatWithOpenAI(
  messages: LlmMessage[],
  model: string,
  options?: {
    stage?: DecisionTelemetryStage;
    temperature?: number;
    numPredict?: number;
  }
): Promise<ChatCompletion> {
  const config = getAppConfig();
  if (!config.openai.apiKey) {
    throw new Error("OpenAI API key is not configured");
  }

  const timeout = withTimeout(config.timeoutMs);
  const startedAt = Date.now();
  const requestSummary = {
    stage: options?.stage,
    model,
    timeoutMs: config.timeoutMs,
    messageCount: messages.length,
    messages: config.logPrompts ? summarizeMessages(messages) : undefined,
    temperature: options?.temperature ?? 0.18,
    maxCompletionTokens: options?.numPredict ?? 1400
  };

  logServerEvent("info", "openai.request", {
    stage: options?.stage,
    data: requestSummary
  });

  try {
    const response = await fetch(`${config.openai.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.openai.apiKey}`
      },
      signal: timeout.controller.signal,
      body: JSON.stringify({
        model,
        messages,
        temperature: options?.temperature ?? 0.18,
        max_completion_tokens: options?.numPredict ?? 1400,
        response_format: {
          type: "json_object"
        }
      })
    });

    if (!response.ok) {
      const errorBody = await response.text();
      logServerEvent("error", "openai.http_error", {
        stage: options?.stage,
        data: {
          ...requestSummary,
          status: response.status,
          responseBody: previewText(errorBody)
        }
      });
      throw new Error(`OpenAI request failed with ${response.status}`);
    }

    const payload = (await response.json()) as OpenAIChatPayload;
    const durationMs = Date.now() - startedAt;
    const content = extractOpenAIContent(payload);

    logServerEvent(content ? "info" : "warn", "openai.response", {
      stage: options?.stage,
      data: {
        model: payload.model ?? model,
        durationMs,
        doneReason: payload.choices?.[0]?.finish_reason ?? undefined,
        contentLength: content?.length ?? 0,
        promptTokens: payload.usage?.prompt_tokens,
        completionTokens: payload.usage?.completion_tokens,
        totalTokens: payload.usage?.total_tokens,
        responsePreview: config.logPrompts ? previewText(content) : undefined
      }
    });

    if (!content) {
      throw new Error(`OpenAI returned an empty response (finishReason=${payload.choices?.[0]?.finish_reason ?? "unknown"})`);
    }

    return {
      content,
      durationMs,
      model: payload.model ?? model,
      contentSource: "message.content",
      doneReason: payload.choices?.[0]?.finish_reason ?? undefined
    };
  } catch (error) {
    logServerEvent("error", "openai.request_failed", {
      stage: options?.stage,
      data: {
        ...requestSummary,
        error: error instanceof Error ? { name: error.name, message: error.message, stack: error.stack } : error
      }
    });
    throw error;
  } finally {
    timeout.clear();
  }
}

async function chatWithProvider(
  provider: LlmProvider,
  messages: LlmMessage[],
  model: string,
  options?: {
    stage?: DecisionTelemetryStage;
    temperature?: number;
    numPredict?: number;
  }
) {
  if (provider === "openai") {
    return chatWithOpenAI(messages, model, options);
  }

  return chatWithOllama(messages, model, options);
}

async function repairStructuredOutput<T>(
  raw: string,
  error: Error,
  options: StructuredTaskOptions<T>
) {
  const repaired = await chatWithProvider(
    options.provider,
    [
      {
        role: "system",
        content:
          "你是 JSON 修复器。你只能输出一个合法 JSON，不能输出解释、Markdown、代码块、前后缀。"
      },
      {
        role: "user",
        content: [
          "请修复下面的模型输出，使其符合目标结构并尽量保持原意。",
          `目标结构: ${options.repairHint}`,
          `错误: ${error.message}`,
          "原始输出:",
          raw
        ].join("\n")
      }
    ],
    options.repairModel ?? options.model,
    {
      stage: "fallback",
      temperature: 0,
      numPredict: 1200
    }
  );

  const data = parseStructuredOutput(repaired.content, options.schema, options.preprocess);

  return {
    data,
    telemetry: createTelemetry("fallback", repaired.model, repaired.durationMs, true, 1)
  };
}

export async function runStructuredTask<T>(
  options: StructuredTaskOptions<T>
): Promise<{ data: T; telemetry: DecisionTelemetry[] }> {
  try {
    const response = await chatWithProvider(options.provider, options.messages, options.model, {
      stage: options.stage,
      temperature: options.temperature,
      numPredict: options.numPredict
    });

    try {
      const data = parseStructuredOutput(response.content, options.schema, options.preprocess);
      logServerEvent("info", "llm.structured_success", {
        stage: options.stage,
        data: {
          model: response.model,
          durationMs: response.durationMs,
          contentSource: response.contentSource,
          doneReason: response.doneReason
        }
      });
      return {
        data,
        telemetry: [createTelemetry(options.stage, response.model, response.durationMs, true, 0)]
      };
    } catch (error) {
      const failureReason =
        error instanceof ZodError ? formatZodError(error) : error instanceof Error ? error.message : "Invalid JSON";

      const telemetry = [createTelemetry(options.stage, response.model, response.durationMs, false, 0, failureReason)];
      logServerEvent("warn", "llm.structured_parse_failed", {
        stage: options.stage,
        data: {
          model: response.model,
          durationMs: response.durationMs,
          failureReason,
          rawPreview: previewText(response.content)
        }
      });

      try {
        const repaired = await repairStructuredOutput(response.content, new Error(failureReason), options);
        logServerEvent("info", "llm.structured_repair_success", {
          stage: options.stage,
          data: {
            model: options.repairModel ?? options.model,
            fixAttempts: 1
          }
        });
        return {
          data: repaired.data,
          telemetry: [...telemetry, repaired.telemetry]
        };
      } catch (repairError) {
        const repairReason =
          repairError instanceof ZodError
            ? formatZodError(repairError)
            : repairError instanceof Error
              ? repairError.message
              : "Repair failed";

        logServerEvent("error", "llm.structured_repair_failed", {
          stage: options.stage,
          data: {
            model: options.repairModel ?? options.model,
            repairReason,
            rawPreview: previewText(response.content)
          }
        });

        throw new StructuredOutputError(
          `Structured output failed: ${repairReason}`,
          [...telemetry, createTelemetry("fallback", options.repairModel ?? options.model, 0, false, 1, repairReason)]
        );
      }
    }
  } catch (error) {
    if (error instanceof StructuredOutputError) {
      throw error;
    }

    throw new StructuredOutputError(
      error instanceof Error ? error.message : "LLM request failed",
      [createTelemetry(options.stage, options.model, 0, false, 0, error instanceof Error ? error.message : "Unknown error")]
    );
  }
}

export async function getOllamaTags() {
  const config = getAppConfig();
  const timeout = withTimeout(4_000);

  try {
    const response = await fetch(`${config.ollama.baseUrl}/api/tags`, {
      method: "GET",
      cache: "no-store",
      signal: timeout.controller.signal
    });

    if (!response.ok) {
      throw new Error(`Ollama tags failed with ${response.status}`);
    }

    const payload = (await response.json()) as {
      models?: Array<{ name?: string }>;
    };

    logServerEvent("info", "ollama.tags", {
      stage: "health",
      data: {
        modelCount: payload.models?.length ?? 0
      }
    });

    return (
      payload.models
        ?.map((item) => item.name?.trim())
        .filter((item): item is string => Boolean(item)) ?? []
    );
  } catch (error) {
    logServerEvent("warn", "ollama.tags_failed", {
      stage: "health",
      data: {
        error: error instanceof Error ? { name: error.name, message: error.message } : error
      }
    });
    throw error;
  } finally {
    timeout.clear();
  }
}
