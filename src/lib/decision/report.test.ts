import { beforeEach, describe, expect, it, vi } from "vitest";

import { generateFullReport } from "@/lib/decision/report";
import { generateQuickInsight } from "@/lib/decision/quick";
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

const baseArgs = {
  rawText: "我要不要离职去做副业",
  classification: {
    decisionType: "quit_or_continue" as const,
    domain: "career" as const,
    urgency: "medium" as const,
    emotions: ["焦虑"],
    goals: ["提升长期收益"],
    constraints: ["收入不能一下掉太多"],
    hiddenTensions: ["怕继续投入后还是没结果"],
    missingInfo: ["还能承受多久试错"],
    summary: "用户在继续打工和投入副业之间摇摆。"
  },
  questions: [
    {
      id: "timeline",
      question: "你最多还愿意试多久？",
      type: "single" as const,
      options: ["2 周", "1 个月"],
      required: true,
      purpose: "确认止损线",
      helperText: "选最接近的",
      suggestedAnswer: "1 个月"
    }
  ],
  answers: [
    {
      questionId: "timeline",
      answer: "1 个月"
    }
  ]
};

describe("decision quick and report fallbacks", () => {
  beforeEach(() => {
    runStructuredTaskMock.mockReset();
  });

  it("returns a fallback quick card when the fast model fails", async () => {
    runStructuredTaskMock.mockRejectedValueOnce(
      new StructuredOutputError("quick failed", [buildTelemetry("quick")])
    );

    const result = await generateQuickInsight(baseArgs);

    expect(result.data.quickTilt).toContain("先按");
    expect(result.data.immediateAction).toContain("低风险试运行");
    expect(result.telemetry.at(-1)?.stage).toBe("fallback");
  });

  it("returns a baseline full report when the deep model fails", async () => {
    runStructuredTaskMock.mockRejectedValueOnce(
      new StructuredOutputError("report failed", [buildTelemetry("full")])
    );

    const result = await generateFullReport({
      ...baseArgs,
      preferredTone: "direct",
      quickCard: {
        quickTilt: "先别直接离职，先做试运行。",
        coreConflict: "你更怕承担离职后收入波动。",
        immediateAction: "先做 7 天试运行。"
      }
    });

    expect(result.data.futurePaths).toHaveLength(3);
    expect(result.data.nextAction.within24h).toContain("可逆");
    expect(result.telemetry.at(-1)?.stage).toBe("fallback");
  });
});
