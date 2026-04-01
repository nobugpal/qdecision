import { afterEach, describe, expect, it, vi } from "vitest";

import { POST as answerRoute } from "@/app/api/decision/answer/route";
import { POST as fullRoute } from "@/app/api/decision/full/route";
import { GET as historyRoute } from "@/app/api/decision/history/route";
import { GET as llmOptionsRoute } from "@/app/api/llm/options/route";
import { POST as retoneRoute } from "@/app/api/decision/retone/route";
import { POST as retryRoute } from "@/app/api/decision/retry/route";
import { GET as sessionRoute } from "@/app/api/decision/session/[sessionId]/route";
import { POST as startRoute } from "@/app/api/decision/start/route";
import { POST as feedbackRoute } from "@/app/api/feedback/route";
import { GET as healthRoute } from "@/app/api/health/route";
import { NotFoundError, ValidationError } from "@/lib/errors";
import * as pipeline from "@/lib/decision/pipeline";
import * as llmClient from "@/lib/llm/client";
import type { DecisionSession } from "@/types/decision";

const viewerCookie = "qdecision_viewer_id=test-viewer";

const session = {
  id: "session-1",
  rawText: "我要不要离职去做副业",
  preferredTone: "rational" as const,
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
      helperText: "选最接近的"
    }
  ],
  answers: [
    {
      questionId: "timeline",
      answer: "1 个月"
    }
  ],
  quickCard: {
    quickTilt: "先别直接离职，先做试运行。",
    coreConflict: "你更怕承担离职后收入波动。",
    immediateAction: "先做 7 天试运行。"
  },
  fullReport: {
    headlineInsight: "你现在更需要一个可逆试验，不是一次性辞职。",
    decisionTilt: {
      label: "先试运行，再决定是否离职",
      confidence: 0.78,
      reason: "你的约束更偏收入稳定，但目标又偏长期收益。"
    },
    coreBlockers: ["收入波动风险未量化", "缺少明确止损线"],
    futurePaths: [
      {
        lane: "high_risk",
        title: "立即离职版",
        outlook: "反馈最快",
        shortTerm: "压力也最大",
        longTermCost: "如果判断错了，回撤成本更高。",
        risk: "现金流波动大",
        bestFor: "储备充足的人",
        firstStep: "先量化你能承受的最大损失。"
      },
      {
        lane: "recommended",
        title: "试运行版",
        outlook: "最稳",
        shortTerm: "边上班边验证",
        longTermCost: "会慢一点，但能显著降低误判概率。",
        risk: "节奏更慢",
        bestFor: "怕后悔的人",
        firstStep: "先把试运行周期和退出条件写下来。"
      },
      {
        lane: "conservative",
        title: "暂缓版",
        outlook: "更安全",
        shortTerm: "先补信息",
        longTermCost: "如果没有时间边界，很容易继续拖。",
        risk: "容易继续拖",
        bestFor: "当前资源紧的人",
        firstStep: "先补一条最缺的关键信息。"
      }
    ],
    nextAction: {
      within24h: "列出最低生活成本和可承受试错期。",
      within7d: "执行一轮 7 天试运行。"
    },
    closingLine: "先做可逆决定，再做永久决定。"
  },
  status: "full_ready" as const,
  createdAt: "2026-03-12T00:00:00.000Z",
  updatedAt: "2026-03-12T00:10:00.000Z",
  telemetry: []
} satisfies DecisionSession;

describe("api routes", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("starts a decision session", async () => {
    const startSpy = vi.spyOn(pipeline, "startDecisionSession").mockResolvedValueOnce(session);

    const response = await startRoute(
      new Request("http://localhost/api/decision/start", {
        method: "POST",
        body: JSON.stringify({
          rawText: session.rawText,
          preferredTone: "rational"
        })
      })
    );
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.sessionId).toBe("session-1");
    expect(payload.questions).toHaveLength(1);
    expect(response.headers.get("x-request-id")).toBeTruthy();
    expect(response.headers.get("set-cookie")).toContain("qdecision_viewer_id=");
    expect(startSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        rawText: session.rawText,
        preferredTone: "rational",
        ownerId: expect.any(String)
      })
    );
  });

  it("maps invalid intake on start to 400", async () => {
    vi.spyOn(pipeline, "startDecisionSession").mockRejectedValueOnce(
      new ValidationError("我读到的更像是一段聊天记录、命令回显或调试片段，不像一个待决策的问题。")
    );

    const response = await startRoute(
      new Request("http://localhost/api/decision/start", {
        method: "POST",
        body: JSON.stringify({
          rawText: "echo test\\n{\"action\":\"exec\",\"command\":\"ls -al1\"}"
        })
      })
    );

    expect(response.status).toBe(400);
    expect((await response.json()).error).toContain("聊天记录");
  });

  it("rejects invalid answer payloads", async () => {
    const response = await answerRoute(
      new Request("http://localhost/api/decision/answer", {
        method: "POST",
        body: JSON.stringify({
          sessionId: "session-1",
          answers: []
        })
      })
    );

    expect(response.status).toBe(400);
    expect((await response.json()).requestId).toBeTruthy();
  });

  it("maps retry validation errors to 400", async () => {
    vi.spyOn(pipeline, "retryDecisionSession").mockRejectedValueOnce(new ValidationError("bad answers"));

    const response = await retryRoute(
      new Request("http://localhost/api/decision/retry", {
        method: "POST",
        headers: {
          cookie: viewerCookie
        },
        body: JSON.stringify({
          sessionId: "session-1",
          answers: [{ questionId: "timeline", answer: "错误选项" }]
        })
      })
    );

    expect(response.status).toBe(400);
    expect(response.headers.get("x-request-id")).toBeTruthy();
  });

  it("returns a full report payload", async () => {
    const fullSpy = vi.spyOn(pipeline, "generateSessionFullReport").mockResolvedValueOnce(session);

    const response = await fullRoute(
      new Request("http://localhost/api/decision/full", {
        method: "POST",
        headers: {
          cookie: viewerCookie
        },
        body: JSON.stringify({
          sessionId: "session-1"
        })
      })
    );
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.fullReport.headlineInsight).toContain("可逆试验");
    expect(fullSpy).toHaveBeenCalledWith("session-1", "test-viewer");
  });

  it("retone rewrites a finished report", async () => {
    const retoneSpy = vi.spyOn(pipeline, "retoneDecisionSession").mockResolvedValueOnce({
      ...session,
      preferredTone: "direct",
      fullReport: {
        ...session.fullReport,
        closingLine: "别继续空转，先做验证。"
      }
    });

    const response = await retoneRoute(
      new Request("http://localhost/api/decision/retone", {
        method: "POST",
        headers: {
          cookie: viewerCookie
        },
        body: JSON.stringify({
          sessionId: "session-1",
          preferredTone: "direct"
        })
      })
    );
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.fullReport.closingLine).toContain("先做验证");
    expect(retoneSpy).toHaveBeenCalledWith("session-1", "direct", "test-viewer");
  });

  it("returns session detail and history", async () => {
    const sessionSpy = vi.spyOn(pipeline, "getSession").mockResolvedValueOnce(session);
    const historySpy = vi.spyOn(pipeline, "getHistory").mockResolvedValueOnce([session]);

    const detailResponse = await sessionRoute(
      new Request("http://localhost/api/decision/session/session-1", {
        headers: {
          cookie: viewerCookie
        }
      }),
      {
        params: Promise.resolve({ sessionId: "session-1" })
      }
    );
    const historyResponse = await historyRoute(new Request("http://localhost/api/decision/history"));

    expect((await detailResponse.json()).session.id).toBe("session-1");
    expect((await historyResponse.json()).sessions).toHaveLength(1);
    expect(sessionSpy).toHaveBeenCalledWith("session-1", "test-viewer");
    expect(historySpy).toHaveBeenCalledWith(24, expect.any(String));
    expect(historyResponse.headers.get("set-cookie")).toContain("qdecision_viewer_id=");
  });

  it("returns 404 when the session does not exist", async () => {
    const sessionSpy = vi.spyOn(pipeline, "getSession").mockResolvedValueOnce(null);

    const response = await sessionRoute(
      new Request("http://localhost/api/decision/session/missing", {
        headers: {
          cookie: viewerCookie
        }
      }),
      {
        params: Promise.resolve({ sessionId: "missing" })
      }
    );

    expect(response.status).toBe(404);
    expect((await response.json()).requestId).toBeTruthy();
    expect(sessionSpy).toHaveBeenCalledWith("missing", "test-viewer");
  });

  it("stores feedback and returns health data", async () => {
    const feedbackSpy = vi.spyOn(pipeline, "saveFeedback").mockResolvedValueOnce({
      id: "feedback-1",
      sessionId: "session-1",
      rating: "very_understood",
      createdAt: "2026-03-12T00:11:00.000Z"
    });
    vi.spyOn(pipeline, "getSystemHealth").mockResolvedValueOnce({
      databaseConnected: true
    });
    vi.spyOn(llmClient, "getOllamaTags").mockResolvedValueOnce([
      "glm-4.7-flash:latest",
      "qwen3.5:35b"
    ]);

    const feedbackResponse = await feedbackRoute(
      new Request("http://localhost/api/feedback", {
        method: "POST",
        headers: {
          cookie: viewerCookie
        },
        body: JSON.stringify({
          sessionId: "session-1",
          rating: "very_understood"
        })
      })
    );
    const healthResponse = await healthRoute();

    expect((await feedbackResponse.json()).success).toBe(true);
    expect((await healthResponse.json()).selectedModelsAvailable).toBe(true);
    expect(feedbackSpy).toHaveBeenCalledWith(
      {
        sessionId: "session-1",
        rating: "very_understood"
      },
      "test-viewer"
    );
  });

  it("returns model options for ollama and openai", async () => {
    vi.stubEnv("OPENAI_API_KEY", "test-openai-key");
    vi.spyOn(llmClient, "getOllamaTags").mockResolvedValueOnce(["glm-4.7-flash:latest", "qwen3.5:35b"]);

    const response = await llmOptionsRoute();
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.providers).toHaveLength(2);
    expect(payload.providers.find((item: { provider: string }) => item.provider === "openai")?.configured).toBe(true);
  });

  it("maps missing feedback sessions to 404", async () => {
    vi.spyOn(pipeline, "saveFeedback").mockRejectedValueOnce(new NotFoundError("missing"));

    const response = await feedbackRoute(
      new Request("http://localhost/api/feedback", {
        method: "POST",
        headers: {
          cookie: viewerCookie
        },
        body: JSON.stringify({
          sessionId: "missing",
          rating: "very_understood"
        })
      })
    );

    expect(response.status).toBe(404);
    expect((await response.json()).requestId).toBeTruthy();
  });
});
