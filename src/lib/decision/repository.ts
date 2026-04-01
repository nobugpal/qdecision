import { Prisma, type Feedback as FeedbackRecordModel, type DecisionSession as DecisionSessionRecord } from "@/generated/prisma/client";
import { normalizeFullReportOutput } from "@/lib/decision/normalize";
import { prisma } from "@/lib/prisma";
import { DecisionSessionSchema, FeedbackRecordSchema } from "@/lib/llm/schemas";
import type {
  ClarifyingAnswer,
  ClarifyingQuestion,
  DecisionClassification,
  DecisionLlmConfig,
  DecisionSession,
  DecisionSessionStatus,
  DecisionTelemetry,
  FullDecisionReport,
  PreferredTone,
  QuickInsightCard
} from "@/types/decision";
import type { FeedbackInput, FeedbackRecord } from "@/types/feedback";

type DecisionSessionPatch = {
  preferredTone?: PreferredTone | null;
  llmConfig?: DecisionLlmConfig | null;
  classification?: DecisionClassification | null;
  questions?: ClarifyingQuestion[] | null;
  answers?: ClarifyingAnswer[] | null;
  quickCard?: QuickInsightCard | null;
  fullReport?: FullDecisionReport | null;
  telemetry?: DecisionTelemetry[] | null;
  status?: DecisionSessionStatus;
};

type DecisionSessionWithFeedbacks = DecisionSessionRecord & {
  feedbacks?: FeedbackRecordModel[];
};

function toJsonValue(value: unknown) {
  return value as Prisma.InputJsonValue;
}

function toOptionalJson(value: unknown | null | undefined) {
  if (value === undefined) {
    return undefined;
  }

  if (value === null) {
    return Prisma.DbNull;
  }

  return toJsonValue(value);
}

function mapFeedback(record: FeedbackRecordModel): FeedbackRecord {
  return FeedbackRecordSchema.parse({
    id: record.id,
    sessionId: record.sessionId,
    rating: record.rating,
    comment: record.comment ?? undefined,
    createdAt: record.createdAt.toISOString()
  });
}

export function serializeSession(record: DecisionSessionWithFeedbacks): DecisionSession {
  const quickCard = (record.quickCard as QuickInsightCard | null) ?? undefined;
  const fullReportRaw = (record.fullReport as FullDecisionReport | null) ?? undefined;
  const fullReport = fullReportRaw ? normalizeFullReportOutput(fullReportRaw, quickCard?.quickTilt ?? "先做一次低风险验证。") : undefined;

  return DecisionSessionSchema.parse({
    id: record.id,
    rawText: record.rawText,
    preferredTone: record.preferredTone ?? undefined,
    llmConfig: (record.llmConfig as DecisionLlmConfig | null) ?? undefined,
    classification: (record.classification as DecisionClassification | null) ?? undefined,
    questions: (record.questions as ClarifyingQuestion[] | null) ?? undefined,
    answers: (record.answers as ClarifyingAnswer[] | null) ?? undefined,
    quickCard,
    fullReport,
    status: record.status,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    telemetry: (record.telemetry as DecisionTelemetry[] | null) ?? undefined,
    feedbacks: record.feedbacks?.map(mapFeedback)
  });
}

export async function createDecisionSession(input: {
  rawText: string;
  preferredTone?: PreferredTone;
  llmConfig?: DecisionLlmConfig;
  ownerId?: string;
}) {
  const record = await prisma.decisionSession.create({
    data: {
      ownerId: input.ownerId,
      rawText: input.rawText,
      preferredTone: input.preferredTone,
      llmConfig: input.llmConfig ? toJsonValue(input.llmConfig) : undefined,
      status: "created"
    },
    include: {
      feedbacks: {
        orderBy: {
          createdAt: "desc"
        }
      }
    }
  });

  return serializeSession(record);
}

export async function getDecisionSession(sessionId: string, ownerId?: string) {
  if (!ownerId) {
    return null;
  }

  const record = await prisma.decisionSession.findFirst({
    where: {
      id: sessionId,
      ownerId
    },
    include: {
      feedbacks: {
        orderBy: {
          createdAt: "desc"
        }
      }
    }
  });

  return record ? serializeSession(record) : null;
}

export async function listDecisionSessions(limit = 20, ownerId?: string) {
  if (!ownerId) {
    return [];
  }

  const records = await prisma.decisionSession.findMany({
    take: limit,
    where: {
      ownerId
    },
    orderBy: {
      updatedAt: "desc"
    },
    include: {
      feedbacks: {
        orderBy: {
          createdAt: "desc"
        }
      }
    }
  });

  return records.map(serializeSession);
}

export async function updateDecisionSession(sessionId: string, patch: DecisionSessionPatch) {
  const record = await prisma.decisionSession.update({
    where: {
      id: sessionId
    },
    data: {
      preferredTone: Object.prototype.hasOwnProperty.call(patch, "preferredTone")
        ? (patch.preferredTone ?? null)
        : undefined,
      llmConfig: Object.prototype.hasOwnProperty.call(patch, "llmConfig") ? toOptionalJson(patch.llmConfig) : undefined,
      classification: Object.prototype.hasOwnProperty.call(patch, "classification")
        ? toOptionalJson(patch.classification)
        : undefined,
      questions: Object.prototype.hasOwnProperty.call(patch, "questions") ? toOptionalJson(patch.questions) : undefined,
      answers: Object.prototype.hasOwnProperty.call(patch, "answers") ? toOptionalJson(patch.answers) : undefined,
      quickCard: Object.prototype.hasOwnProperty.call(patch, "quickCard") ? toOptionalJson(patch.quickCard) : undefined,
      fullReport: Object.prototype.hasOwnProperty.call(patch, "fullReport")
        ? toOptionalJson(patch.fullReport)
        : undefined,
      telemetry: Object.prototype.hasOwnProperty.call(patch, "telemetry") ? toOptionalJson(patch.telemetry) : undefined,
      status: patch.status
    },
    include: {
      feedbacks: {
        orderBy: {
          createdAt: "desc"
        }
      }
    }
  });

  return serializeSession(record);
}

export async function createFeedback(input: FeedbackInput) {
  const record = await prisma.feedback.create({
    data: {
      sessionId: input.sessionId,
      rating: input.rating,
      comment: input.comment
    }
  });

  return mapFeedback(record);
}

export async function checkDatabaseHealth() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}
