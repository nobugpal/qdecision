import { describe, expect, it } from "vitest";

import {
  normalizeClassificationOutput,
  normalizeFullReportOutput,
  normalizeQuestionsOutput
} from "@/lib/decision/normalize";

describe("decision output normalization", () => {
  it("normalizes localized classification enums", () => {
    const result = normalizeClassificationOutput(
      {
        decisionType: "职业路径选择",
        domain: "职业发展",
        urgency: ["经济压力", "职业倦怠"],
        emotions: "焦虑，犹豫",
        goals: ["增加收入"],
        constraints: "家庭责任；现金流",
        hiddenTensions: "怕失败",
        missingInfo: "副业收入",
        summary: "需要先确认是否适合离职做副业。"
      },
      "我要不要离职去做副业"
    );

    expect(result.decisionType).toBe("quit_or_continue");
    expect(result.domain).toBe("career");
    expect(result.urgency).toBe("low");
    expect(result.emotions).toEqual(["焦虑", "犹豫"]);
  });

  it("normalizes questions with object options and unsafe ids", () => {
    const result = normalizeQuestionsOutput([
      {
        id: "1",
        question: "副业目前能带来多少收入？",
        type: "单选",
        options: [
          { label: "目前已有收入", value: "existing_income" },
          { label: "目前无收入", value: "no_income" }
        ],
        required: true,
        purpose: "量化收益",
        helperText: "选最接近的"
      }
    ]);

    expect(result[0]?.id).toMatch(/^question_/);
    expect(result[0]?.type).toBe("single");
    expect(result[0]?.options).toEqual(["目前已有收入", "目前无收入"]);
  });

  it("normalizes report fields from semi-structured strings", () => {
    const result = normalizeFullReportOutput(
      {
        headlineInsight: "现在更适合先稳住主业，再验证副业。",
        decisionTilt: "先别离职，继续验证副业现金流。",
        coreBlockers: "收入稳定性不足；对最坏结果没有边界",
        futurePaths: [
          "路径一：立刻离职，全力投入副业。",
          "路径二：边上班边验证副业。",
          "路径三：暂缓决定，先补足信息。"
        ],
        nextAction: "24小时内：整理过去 3 个月副业收支。7天内：执行一轮低风险试运行。",
        closingLine: "别急着裸辞。"
      },
      "先做低风险验证。"
    );

    expect(result.decisionTilt.label).toContain("先别离职");
    expect(result.coreBlockers).toHaveLength(2);
    expect(result.futurePaths).toHaveLength(3);
    expect(result.futurePaths[0]?.lane).toBe("recommended");
    expect(result.futurePaths[1]?.firstStep).toContain("先做一个最小动作");
    expect(result.nextAction.within24h).toContain("整理过去 3 个月副业收支");
  });
});
