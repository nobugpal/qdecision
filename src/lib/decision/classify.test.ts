import { beforeEach, describe, expect, it, vi } from "vitest";

import { classifyDecision } from "@/lib/decision/classify";
import { generateClarifyingQuestions } from "@/lib/decision/questions";
import { StructuredOutputError, runStructuredTask } from "@/lib/llm/client";
import type { DecisionTelemetry } from "@/types/decision";

vi.mock("@/lib/llm/client", async () => {
  const actual = await vi.importActual<typeof import("@/lib/llm/client")>("@/lib/llm/client");

  return {
    ...actual,
    runStructuredTask: vi.fn()
  };
});

const runStructuredTaskMock = vi.mocked(runStructuredTask);

function buildTelemetry(stage: DecisionTelemetry["stage"]): DecisionTelemetry {
  return {
    stage,
    model: "mock-model",
    durationMs: 0,
    success: false,
    fixAttempts: 0,
    failureReason: "mock failure",
    createdAt: "2026-03-12T00:00:00.000Z"
  };
}

describe("decision classify and questions", () => {
  beforeEach(() => {
    runStructuredTaskMock.mockReset();
  });

  it("falls back to keyword classification when structured output fails", async () => {
    runStructuredTaskMock.mockRejectedValueOnce(
      new StructuredOutputError("bad output", [buildTelemetry("classify")])
    );

    const result = await classifyDecision("我要不要离职去做副业，家里人反对，我也怕收入不稳定");

    expect(result.data.domain).toBe("career");
    expect(result.data.decisionType).toBe("quit_or_continue");
    expect(result.data.constraints).toContain("家人态度会影响决定");
    expect(result.telemetry.at(-1)?.stage).toBe("fallback");
  });

  it("normalizes extra text questions into safer selectable questions", async () => {
    runStructuredTaskMock.mockResolvedValueOnce({
      data: [
        {
          id: "question_1",
          question: "你最在意什么？",
          type: "text",
          required: true,
          purpose: "确认标准",
          helperText: "写短一点",
          placeholder: "比如长期收益"
        },
        {
          id: "question_2",
          question: "你最怕失去什么？",
          type: "text",
          required: true,
          purpose: "确认风险偏好",
          helperText: "写短一点",
          placeholder: "比如稳定"
        }
      ],
      telemetry: []
    });

    const result = await generateClarifyingQuestions({
      rawText: "我应该选 A 还是 B",
      classification: {
        decisionType: "choose_between_options",
        domain: "career",
        urgency: "medium",
        emotions: ["纠结"],
        goals: ["选更适合长期发展的方案"],
        constraints: ["不想承担太大风险"],
        hiddenTensions: ["更怕选错后的后果"],
        missingInfo: ["最重要的标准"],
        summary: "用户在两个选择之间犹豫。"
      }
    });

    expect(result.data).toHaveLength(2);
    expect(result.data.filter((item) => item.type === "text")).toHaveLength(1);
    expect(result.data[1]?.type).toBe("single");
    expect(result.data[1]?.options?.length).toBeGreaterThan(0);
  });
});
