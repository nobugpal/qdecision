import { describe, expect, it } from "vitest";

import {
  deriveDecisionBiases,
  deriveDecisionSignalMeters,
  deriveFollowUpPlan,
  deriveLiveDecisionPreview
} from "@/lib/decision/live-preview";

const session = {
  id: "session-1",
  rawText: "我要不要离职去做副业，家里也反对，我很怕现金流断掉",
  classification: {
    decisionType: "quit_or_continue" as const,
    domain: "career" as const,
    urgency: "medium" as const,
    emotions: ["焦虑"],
    goals: ["提升收入"],
    constraints: ["家人态度会影响决定", "在稳定和风险之间拉扯"],
    hiddenTensions: ["继续投入的沉没成本在影响判断"],
    missingInfo: ["还能承受多久试错"],
    summary: "用户在离职做副业这件事上摇摆。"
  },
  answers: [
    { questionId: "q1", answer: "现金流稳定" },
    { questionId: "q2", answer: "1 个月" }
  ],
  questions: [
    { id: "q1", question: "你最想守住什么？", type: "single" as const, options: ["现金流稳定", "更多自由"], required: true, purpose: "", helperText: "" },
    { id: "q2", question: "你最多愿意试多久？", type: "single" as const, options: ["2 周", "1 个月"], required: true, purpose: "", helperText: "" }
  ],
  quickCard: {
    quickTilt: "先别离职",
    coreConflict: "你更怕承担收入波动。",
    immediateAction: "先做 7 天试运行。"
  },
  status: "quick_ready" as const,
  createdAt: "2026-03-12T00:00:00.000Z",
  updatedAt: "2026-03-12T00:00:00.000Z"
};

describe("live preview and result heuristics", () => {
  it("builds an instant preview from raw text", () => {
    const preview = deriveLiveDecisionPreview("我要不要离职去做副业，我真的很焦虑");

    expect(preview?.title).toContain("焦虑");
    expect(preview?.tags).toContain("职业决策");
    expect(preview?.biasAlert?.label).toBe("损失厌恶");
    expect(preview?.nextStep).toContain("现金流");
  });

  it("derives signal meters and bias hints", () => {
    const meters = deriveDecisionSignalMeters(session);
    const biases = deriveDecisionBiases(session);

    expect(meters).toHaveLength(4);
    expect(biases.some((item) => item.id === "sunk_cost")).toBe(true);
  });

  it("creates a seven-day follow-up plan", () => {
    const plan = deriveFollowUpPlan(session);

    expect(plan.headline).toContain("7 天复盘");
    expect(plan.actions).toHaveLength(2);
  });
});
