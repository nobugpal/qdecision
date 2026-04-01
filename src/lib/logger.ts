import { randomUUID } from "node:crypto";
import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";

import type { LlmMessage } from "@/lib/llm/client";
import { getAppConfig } from "@/lib/env";

type LogLevel = "debug" | "info" | "warn" | "error";

type LogEntry = {
  timestamp: string;
  level: LogLevel;
  event: string;
  pid: number;
  requestId?: string;
  sessionId?: string;
  route?: string;
  stage?: string;
  data?: Record<string, unknown>;
};

const MAX_PREVIEW_LENGTH = 800;

let writeQueue = Promise.resolve();

function getDefaultLogDir() {
  return process.env.NODE_ENV === "test" ? "/tmp/qdecision-logs" : path.join(process.cwd(), getAppConfig().logDir);
}

function serializeError(error: unknown) {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack
    };
  }

  return error;
}

function normalizeValue(value: unknown): unknown {
  if (value === undefined) {
    return undefined;
  }

  if (typeof value === "string") {
    return previewText(value);
  }

  if (value instanceof Error) {
    return serializeError(value);
  }

  if (Array.isArray(value)) {
    return value.map((item) => normalizeValue(item));
  }

  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .map(([key, nestedValue]) => [key, normalizeValue(nestedValue)])
        .filter(([, nestedValue]) => nestedValue !== undefined)
    );
  }

  return value;
}

async function appendLogLine(entry: LogEntry) {
  const configuredLogDir = getDefaultLogDir();
  const logDir = path.isAbsolute(configuredLogDir) ? configuredLogDir : path.join(process.cwd(), configuredLogDir);
  const logFile = path.join(logDir, "server.jsonl");

  await mkdir(logDir, { recursive: true });
  await appendFile(logFile, `${JSON.stringify(entry)}\n`, "utf8");
}

function enqueueLog(entry: LogEntry) {
  writeQueue = writeQueue
    .catch(() => undefined)
    .then(() => appendLogLine(entry))
    .catch((error) => {
      console.error("[Qdecision] failed to write log entry", serializeError(error));
    });
}

export function previewText(input: string | undefined | null, maxLength = MAX_PREVIEW_LENGTH) {
  if (!input) {
    return input ?? undefined;
  }

  const compact = input.replace(/\s+/g, " ").trim();
  if (compact.length <= maxLength) {
    return compact;
  }

  return `${compact.slice(0, maxLength)}...<trimmed>`;
}

export function summarizeMessages(messages: LlmMessage[]) {
  return messages.map((message, index) => ({
    index,
    role: message.role,
    chars: message.content.length,
    preview: previewText(message.content, 280)
  }));
}

export function createRequestId() {
  return randomUUID();
}

export function logServerEvent(
  level: LogLevel,
  event: string,
  options?: Omit<LogEntry, "timestamp" | "level" | "event" | "pid"> & { data?: Record<string, unknown> }
) {
  const entry: LogEntry = {
    timestamp: new Date().toISOString(),
    level,
    event,
    pid: process.pid,
    requestId: options?.requestId,
    sessionId: options?.sessionId,
    route: options?.route,
    stage: options?.stage,
    data: options?.data ? (normalizeValue(options.data) as Record<string, unknown>) : undefined
  };

  enqueueLog(entry);

  if (process.env.NODE_ENV === "test") {
    return entry;
  }

  if (level === "error") {
    console.error(`[Qdecision] ${event}`, entry.data ?? {});
  } else if (level === "warn") {
    console.warn(`[Qdecision] ${event}`, entry.data ?? {});
  }

  return entry;
}

export function logError(event: string, error: unknown, options?: Omit<LogEntry, "timestamp" | "level" | "event" | "pid">) {
  return logServerEvent("error", event, {
    ...options,
    data: {
      error: serializeError(error)
    }
  });
}
