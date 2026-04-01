import { beforeEach, describe, expect, it, vi } from "vitest";

import { answerDecisionSession, saveFeedback, startDecisionSession } from "@/lib/decision/pipeline";
import { NotFoundError, ValidationError } from "@/lib/errors";
import * as classify from "@/lib/decision/classify";
import * as questions from "@/lib/decision/questions";
import * as logger from "@/lib/logger";
import * as repository from "@/lib/decision/repository";

vi.mock("@/lib/decision/repository", async () => {
  const actual = await vi.importActual<typeof import("@/lib/decision/repository")>("@/lib/decision/repository");

  return {
    ...actual,
    createDecisionSession: vi.fn(),
    getDecisionSession: vi.fn(),
    updateDecisionSession: vi.fn(),
    createFeedback: vi.fn()
  };
});

vi.mock("@/lib/decision/classify", () => ({
  classifyDecision: vi.fn()
}));

vi.mock("@/lib/decision/questions", () => ({
  generateClarifyingQuestions: vi.fn()
}));

vi.mock("@/lib/logger", async () => {
  const actual = await vi.importActual<typeof import("@/lib/logger")>("@/lib/logger");

  return {
    ...actual,
    logServerEvent: vi.fn()
  };
});

const createDecisionSessionMock = vi.mocked(repository.createDecisionSession);
const getDecisionSessionMock = vi.mocked(repository.getDecisionSession);
const updateDecisionSessionMock = vi.mocked(repository.updateDecisionSession);
const createFeedbackMock = vi.mocked(repository.createFeedback);
const classifyDecisionMock = vi.mocked(classify.classifyDecision);
const generateClarifyingQuestionsMock = vi.mocked(questions.generateClarifyingQuestions);
const logServerEventMock = vi.mocked(logger.logServerEvent);
const ownerId = "viewer-1";

const baseSession = {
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
      id: "goal",
      question: "你现在最想守住什么？",
      type: "single" as const,
      options: ["现金流稳定", "更快成长"],
      required: true,
      purpose: "确认主要目标",
      helperText: "只选一个"
    },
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
  answers: undefined,
  status: "questioned" as const,
  createdAt: "2026-03-12T00:00:00.000Z",
  updatedAt: "2026-03-12T00:00:00.000Z",
  telemetry: []
};

describe("decision pipeline validation", () => {
  beforeEach(() => {
    createDecisionSessionMock.mockReset();
    getDecisionSessionMock.mockReset();
    updateDecisionSessionMock.mockReset();
    createFeedbackMock.mockReset();
    classifyDecisionMock.mockReset();
    generateClarifyingQuestionsMock.mockReset();
    logServerEventMock.mockReset();
  });

  it("logs only raw text length when starting a session", async () => {
    createDecisionSessionMock.mockResolvedValue({
      ...baseSession,
      id: "session-created",
      llmConfig: {
        provider: "ollama",
        fastModel: "glm-4.7-flash:latest",
        deepModel: "qwen3.5:35b"
      },
      status: "created"
    });
    classifyDecisionMock.mockResolvedValue({
      data: baseSession.classification,
      telemetry: []
    });
    generateClarifyingQuestionsMock.mockResolvedValue({
      data: baseSession.questions,
      telemetry: []
    });
    updateDecisionSessionMock.mockResolvedValue({
      ...baseSession,
      id: "session-created",
      llmConfig: {
        provider: "ollama",
        fastModel: "glm-4.7-flash:latest",
        deepModel: "qwen3.5:35b"
      },
      status: "questioned"
    });

    await startDecisionSession({
      rawText: baseSession.rawText,
      preferredTone: "rational",
      ownerId,
      llmConfig: {
        provider: "ollama",
        fastModel: "glm-4.7-flash:latest",
        deepModel: "qwen3.5:35b"
      }
    });

    expect(logServerEventMock).toHaveBeenCalledWith(
      "info",
      "pipeline.start.begin",
      expect.objectContaining({
        data: expect.objectContaining({
          preferredTone: "rational",
          rawTextChars: baseSession.rawText.length
        })
      })
    );

    const startBeginData = logServerEventMock.mock.calls.find((call) => call[1] === "pipeline.start.begin")?.[2]?.data;
    expect(startBeginData).not.toHaveProperty("rawText");
  });

  it("does not log rejected raw input content", async () => {
    await expect(
      startDecisionSession({
        rawText: "echo test\n{\"action\":\"exec\",\"command\":\"ls -al1\"}",
        preferredTone: "rational",
        ownerId,
        llmConfig: {
          provider: "ollama",
          fastModel: "glm-4.7-flash:latest",
          deepModel: "qwen3.5:35b"
        }
      })
    ).rejects.toBeInstanceOf(ValidationError);

    const rejectedData = logServerEventMock.mock.calls.find((call) => call[1] === "pipeline.start.rejected")?.[2]?.data;

    expect(rejectedData).toHaveProperty("rawTextChars");
    expect(rejectedData).not.toHaveProperty("rawText");
  });

  it("rejects answers with unknown question ids", async () => {
    getDecisionSessionMock.mockResolvedValue(baseSession);

    await expect(
      answerDecisionSession("session-1", [
        {
          questionId: "unknown",
          answer: "test"
        }
      ], ownerId)
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("rejects incomplete required answers", async () => {
    getDecisionSessionMock.mockResolvedValue(baseSession);

    await expect(
      answerDecisionSession("session-1", [
        {
          questionId: "goal",
          answer: "现金流稳定"
        }
      ], ownerId)
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("stores normalized answers in question order", async () => {
    getDecisionSessionMock.mockResolvedValue(baseSession);
    updateDecisionSessionMock.mockResolvedValue({
      ...baseSession,
      answers: [
        { questionId: "goal", answer: "现金流稳定" },
        { questionId: "timeline", answer: "1 个月" }
      ],
      status: "answered"
    });

    await answerDecisionSession("session-1", [
      { questionId: "timeline", answer: "1 个月" },
      { questionId: "goal", answer: "现金流稳定" }
    ], ownerId);

    expect(getDecisionSessionMock).toHaveBeenCalledWith("session-1", ownerId);
    expect(updateDecisionSessionMock).toHaveBeenCalledWith(
      "session-1",
      expect.objectContaining({
        answers: [
          { questionId: "goal", answer: "现金流稳定" },
          { questionId: "timeline", answer: "1 个月" }
        ]
      })
    );
  });

  it("rejects feedback for a missing session", async () => {
    getDecisionSessionMock.mockResolvedValue(null);

    await expect(
      saveFeedback({
        sessionId: "missing",
        rating: "very_understood"
      }, ownerId)
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});
