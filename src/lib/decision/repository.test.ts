import { describe, expect, it } from "vitest";

import { serializeSession } from "@/lib/decision/repository";

describe("serializeSession", () => {
  it("normalizes legacy futurePaths from persisted fullReport data", () => {
    const session = serializeSession({
      id: "session-legacy",
      rawText: "我要不要继续这个项目",
      preferredTone: "rational",
      llmConfig: null,
      ownerId: null,
      status: "full_ready",
      classification: null,
      questions: null,
      answers: null,
      quickCard: {
        quickTilt: "先别继续加码。",
        coreConflict: "你真正卡住的是舍不得停。",
        immediateAction: "先把这件事缩成一个可逆动作。"
      },
      fullReport: {
        headlineInsight: "你更需要先止住继续投入的冲动。",
        decisionTilt: {
          label: "先验证，再决定是否继续",
          confidence: 0.72,
          reason: "当前信息更支持先缩小投入。"
        },
        coreBlockers: ["沉没成本很高", "缺少明确止损线"],
        futurePaths: [
          {
            title: "继续投入版",
            outlook: "可能换来更快反馈",
            shortTerm: "短期会更忙",
            risk: "继续消耗资源",
            bestFor: "承受力强的人"
          },
          {
            title: "低风险试运行版",
            outlook: "更稳",
            shortTerm: "先小步验证",
            risk: "进度更慢",
            bestFor: "想降低误判的人"
          },
          {
            title: "暂缓版",
            outlook: "先停下来",
            shortTerm: "补信息",
            risk: "容易继续拖",
            bestFor: "当前资源紧的人"
          }
        ],
        nextAction: {
          within24h: "先把止损线写出来。",
          within7d: "执行一轮小验证。"
        },
        closingLine: "先止住继续投入的惯性。"
      },
      telemetry: null,
      feedbacks: [],
      createdAt: new Date("2026-03-12T00:00:00.000Z"),
      updatedAt: new Date("2026-03-12T00:10:00.000Z")
    });

    expect(session.fullReport?.futurePaths).toHaveLength(3);
    expect(session.fullReport?.futurePaths[0]?.lane).toBe("recommended");
    expect(session.fullReport?.futurePaths[0]?.longTermCost).toBeTruthy();
    expect(session.fullReport?.futurePaths[0]?.firstStep).toBeTruthy();
  });
});
