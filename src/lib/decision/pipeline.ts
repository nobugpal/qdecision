import { classifyDecision } from "@/lib/decision/classify";
import { assertDecisionInput } from "@/lib/decision/intake";
import { generateClarifyingQuestions } from "@/lib/decision/questions";
import { generateQuickInsight } from "@/lib/decision/quick";
import {
  checkDatabaseHealth,
  createDecisionSession,
  createFeedback,
  getDecisionSession,
  listDecisionSessions,
  updateDecisionSession
} from "@/lib/decision/repository";
import { generateFullReport } from "@/lib/decision/report";
import { personalizeDecisionReport } from "@/lib/decision/personalize";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { logServerEvent } from "@/lib/logger";
import type {
  ClarifyingAnswer,
  DecisionInput,
  DecisionLlmConfig,
  DecisionSession,
  FullDecisionReport,
  PreferredTone,
  QuickInsightCard
} from "@/types/decision";
import type { FeedbackInput } from "@/types/feedback";

type OwnedDecisionInput = DecisionInput & {
  ownerId: string;
  llmConfig: DecisionLlmConfig;
};

function mergeTelemetry(session: DecisionSession, entries: DecisionSession["telemetry"] = []) {
  return [...(session.telemetry ?? []), ...entries];
}

function ensureSession(session: DecisionSession | null, sessionId: string) {
  if (!session) {
    throw new NotFoundError(`Session ${sessionId} not found`);
  }

  return session;
}

function isAnswerFilled(answer: ClarifyingAnswer["answer"]) {
  return Array.isArray(answer) ? answer.length > 0 : answer.trim().length > 0;
}

function normalizeAnswers(session: DecisionSession, answers: ClarifyingAnswer[]) {
  const questions = session.questions;
  if (!questions || questions.length === 0) {
    throw new ValidationError("This session does not have active questions");
  }

  if (answers.length === 0) {
    throw new ValidationError("Please answer all required questions before continuing");
  }

  const questionMap = new Map(questions.map((question) => [question.id, question]));

  const sanitized = answers.map((answer) => {
    const question = questionMap.get(answer.questionId);
    if (!question) {
      throw new ValidationError(`Unknown question id: ${answer.questionId}`);
    }

    if (!isAnswerFilled(answer.answer)) {
      throw new ValidationError(`Answer for ${answer.questionId} is empty`);
    }

    if (question.type === "single") {
      if (Array.isArray(answer.answer)) {
        throw new ValidationError(`Question ${answer.questionId} expects a single answer`);
      }

      if (question.options && !question.options.includes(answer.answer)) {
        throw new ValidationError(`Question ${answer.questionId} received an invalid option`);
      }
    }

    if (question.type === "multi") {
      if (!Array.isArray(answer.answer)) {
        throw new ValidationError(`Question ${answer.questionId} expects multiple answers`);
      }

      if (question.options && answer.answer.some((value) => !question.options?.includes(value))) {
        throw new ValidationError(`Question ${answer.questionId} received an invalid option`);
      }
    }

    if (question.type === "text" && Array.isArray(answer.answer)) {
      throw new ValidationError(`Question ${answer.questionId} expects free text`);
    }

    return answer;
  });

  const answerMap = new Map(sanitized.map((answer) => [answer.questionId, answer]));
  const missingRequired = questions.filter((question) => question.required && !answerMap.has(question.id));

  if (missingRequired.length > 0) {
    throw new ValidationError(`Missing required answers: ${missingRequired.map((item) => item.id).join(", ")}`);
  }

  return questions
    .filter((question) => answerMap.has(question.id))
    .map((question) => answerMap.get(question.id) as ClarifyingAnswer);
}

export async function startDecisionSession(input: OwnedDecisionInput) {
  logServerEvent("info", "pipeline.start.begin", {
    data: {
      preferredTone: input.preferredTone,
      rawTextChars: input.rawText.length
    }
  });

  try {
    assertDecisionInput(input.rawText);
  } catch (error) {
    logServerEvent("warn", "pipeline.start.rejected", {
      data: {
        rawTextChars: input.rawText.length,
        reason: error instanceof Error ? error.message : "invalid input"
      }
    });
    throw error;
  }

  const created = await createDecisionSession(input);
  const classificationResult = await classifyDecision(input.rawText, input.llmConfig);
  const questionsResult = await generateClarifyingQuestions({
    rawText: input.rawText,
    classification: classificationResult.data,
    llmConfig: input.llmConfig
  });

  const updated = await updateDecisionSession(created.id, {
    classification: classificationResult.data,
    questions: questionsResult.data,
    telemetry: mergeTelemetry(created, [...classificationResult.telemetry, ...questionsResult.telemetry]),
    status: "questioned"
  });

  logServerEvent("info", "pipeline.start.complete", {
    sessionId: updated.id,
    data: {
      status: updated.status,
      questionCount: updated.questions?.length ?? 0,
      telemetryCount: updated.telemetry?.length ?? 0
    }
  });

  return updated;
}

export async function answerDecisionSession(sessionId: string, answers: ClarifyingAnswer[], ownerId?: string) {
  logServerEvent("info", "pipeline.answer.begin", {
    sessionId,
    data: {
      answerCount: answers.length
    }
  });

  const session = ensureSession(await getDecisionSession(sessionId, ownerId), sessionId);
  const normalizedAnswers = normalizeAnswers(session, answers);

  const updated = await updateDecisionSession(sessionId, {
    answers: normalizedAnswers,
    quickCard: null,
    fullReport: null,
    telemetry: session.telemetry ?? [],
    status: "answered"
  });

  logServerEvent("info", "pipeline.answer.complete", {
    sessionId,
    data: {
      status: updated.status,
      answerCount: updated.answers?.length ?? 0
    }
  });

  return updated;
}

export async function generateSessionQuickCard(sessionId: string, ownerId?: string) {
  logServerEvent("info", "pipeline.quick.begin", {
    sessionId
  });

  const session = ensureSession(await getDecisionSession(sessionId, ownerId), sessionId);

  if (session.quickCard) {
    logServerEvent("info", "pipeline.quick.cached", {
      sessionId,
      data: {
        status: session.status
      }
    });
    return session;
  }

  if (!session.classification || !session.questions || !session.answers || session.answers.length === 0) {
    throw new Error("Quick card requires classification, questions, and answers");
  }

  const quickResult = await generateQuickInsight({
    rawText: session.rawText,
    llmConfig: session.llmConfig,
    classification: session.classification,
    questions: session.questions,
    answers: session.answers
  });

  const updated = await updateDecisionSession(sessionId, {
    quickCard: quickResult.data,
    telemetry: mergeTelemetry(session, quickResult.telemetry),
    status: "quick_ready"
  });

  logServerEvent("info", "pipeline.quick.complete", {
    sessionId,
    data: {
      status: updated.status,
      telemetryTail: updated.telemetry?.slice(-2)
    }
  });

  return updated;
}

export async function generateSessionFullReport(sessionId: string, ownerId?: string) {
  logServerEvent("info", "pipeline.full.begin", {
    sessionId
  });

  const quickReady = await generateSessionQuickCard(sessionId, ownerId);
  const session = ensureSession(quickReady, sessionId);

  if (session.fullReport) {
    logServerEvent("info", "pipeline.full.cached", {
      sessionId,
      data: {
        status: session.status
      }
    });
    return session;
  }

  if (!session.classification || !session.questions || !session.answers || !session.quickCard) {
    throw new Error("Full report requires classification, questions, answers, and quick card");
  }

  const reportResult = await generateFullReport({
    rawText: session.rawText,
    preferredTone: session.preferredTone,
    llmConfig: session.llmConfig,
    classification: session.classification,
    questions: session.questions,
    answers: session.answers,
    quickCard: session.quickCard
  });

  const personalizedResult = await personalizeDecisionReport({
    rawText: session.rawText,
    preferredTone: session.preferredTone,
    llmConfig: session.llmConfig,
    report: reportResult.data
  });

  const fullReport = personalizedResult.data as FullDecisionReport;

  const updated = await updateDecisionSession(sessionId, {
    fullReport,
    telemetry: mergeTelemetry(session, [...reportResult.telemetry, ...personalizedResult.telemetry]),
    status: "full_ready"
  });

  logServerEvent("info", "pipeline.full.complete", {
    sessionId,
    data: {
      status: updated.status,
      telemetryTail: updated.telemetry?.slice(-4)
    }
  });

  return updated;
}

export async function retryDecisionSession(sessionId: string, answers: ClarifyingAnswer[], ownerId?: string) {
  logServerEvent("info", "pipeline.retry.begin", {
    sessionId,
    data: {
      answerCount: answers.length
    }
  });

  const session = ensureSession(await getDecisionSession(sessionId, ownerId), sessionId);
  const normalizedAnswers = normalizeAnswers(session, answers);

  const updated = await updateDecisionSession(sessionId, {
    answers: normalizedAnswers,
    quickCard: null as QuickInsightCard | null,
    fullReport: null,
    telemetry: session.telemetry ?? [],
    status: "answered"
  });

  logServerEvent("info", "pipeline.retry.complete", {
    sessionId,
    data: {
      status: updated.status,
      answerCount: updated.answers?.length ?? 0
    }
  });

  return updated;
}

export async function retoneDecisionSession(sessionId: string, preferredTone: PreferredTone, ownerId?: string) {
  logServerEvent("info", "pipeline.retone.begin", {
    sessionId,
    data: {
      preferredTone
    }
  });

  const readySession = ensureSession(await generateSessionFullReport(sessionId, ownerId), sessionId);
  if (!readySession.fullReport) {
    throw new ValidationError("This session does not have a full report to rewrite");
  }

  const personalizedResult = await personalizeDecisionReport({
    rawText: readySession.rawText,
    preferredTone,
    llmConfig: readySession.llmConfig,
    report: readySession.fullReport
  });

  const updated = await updateDecisionSession(sessionId, {
    preferredTone,
    llmConfig: readySession.llmConfig,
    fullReport: personalizedResult.data,
    telemetry: mergeTelemetry(readySession, personalizedResult.telemetry),
    status: readySession.status
  });

  logServerEvent("info", "pipeline.retone.complete", {
    sessionId,
    data: {
      preferredTone,
      status: updated.status
    }
  });

  return updated;
}

export async function getSession(sessionId: string, ownerId?: string) {
  return getDecisionSession(sessionId, ownerId);
}

export async function getHistory(limit = 20, ownerId?: string) {
  return listDecisionSessions(limit, ownerId);
}

export async function saveFeedback(input: FeedbackInput, ownerId?: string) {
  ensureSession(await getDecisionSession(input.sessionId, ownerId), input.sessionId);
  const feedback = await createFeedback(input);
  logServerEvent("info", "pipeline.feedback.saved", {
    sessionId: input.sessionId,
    data: {
      rating: input.rating,
      hasComment: Boolean(input.comment?.trim())
    }
  });
  return feedback;
}

export async function getSystemHealth() {
  const databaseConnected = await checkDatabaseHealth();
  return {
    databaseConnected
  };
}
