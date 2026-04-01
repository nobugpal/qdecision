import { z } from "zod";

import {
  clarifyingQuestionTypes,
  decisionDomains,
  llmProviders,
  decisionPathLanes,
  decisionTypes,
  preferredTones,
  sessionStatuses,
  telemetryStages,
  urgencyLevels
} from "@/types/decision";
import { feedbackRatings } from "@/types/feedback";

export const PreferredToneSchema = z.enum(preferredTones);
export const LlmProviderSchema = z.enum(llmProviders);
export const DecisionTypeSchema = z.enum(decisionTypes);
export const DecisionDomainSchema = z.enum(decisionDomains);
export const UrgencyLevelSchema = z.enum(urgencyLevels);
export const ClarifyingQuestionTypeSchema = z.enum(clarifyingQuestionTypes);
export const DecisionPathLaneSchema = z.enum(decisionPathLanes);
export const DecisionSessionStatusSchema = z.enum(sessionStatuses);
export const DecisionTelemetryStageSchema = z.enum(telemetryStages);
export const FeedbackRatingSchema = z.enum(feedbackRatings);
export const FeedbackRecordSchema = z.object({
  id: z.string().min(1),
  sessionId: z.string().min(1),
  rating: FeedbackRatingSchema,
  comment: z.string().trim().max(500).optional(),
  createdAt: z.string().datetime()
});

export const DecisionLlmConfigSchema = z.object({
  provider: LlmProviderSchema,
  fastModel: z.string().trim().min(1).max(120),
  deepModel: z.string().trim().min(1).max(120)
});

export const DecisionInputSchema = z.object({
  rawText: z.string().trim().min(6).max(500),
  preferredTone: PreferredToneSchema.optional(),
  llmConfig: DecisionLlmConfigSchema.optional()
});

export const DecisionClassificationSchema = z.object({
  decisionType: DecisionTypeSchema,
  domain: DecisionDomainSchema,
  urgency: UrgencyLevelSchema,
  emotions: z.array(z.string().trim().min(1)).min(1).max(5),
  goals: z.array(z.string().trim().min(1)).min(1).max(5),
  constraints: z.array(z.string().trim().min(1)).max(5),
  hiddenTensions: z.array(z.string().trim().min(1)).max(4),
  missingInfo: z.array(z.string().trim().min(1)).max(6),
  summary: z.string().trim().min(1).max(280)
});

export const ClarifyingQuestionSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9_]+$/),
    question: z.string().trim().min(1).max(120),
    type: ClarifyingQuestionTypeSchema,
    options: z.array(z.string().trim().min(1)).min(2).max(6).optional(),
    required: z.boolean().default(true),
    purpose: z.string().trim().min(1).max(160),
    helperText: z.string().trim().min(1).max(160),
    placeholder: z.string().trim().min(1).max(120).optional(),
    suggestedAnswer: z.union([z.string(), z.array(z.string().min(1)).max(6)]).optional(),
    allowUnknown: z.boolean().optional()
  })
  .superRefine((value, ctx) => {
    if ((value.type === "single" || value.type === "multi") && (!value.options || value.options.length < 2)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "single and multi questions require options"
      });
    }
  });

export const ClarifyingAnswerSchema = z.object({
  questionId: z.string().regex(/^[a-z0-9_]+$/),
  answer: z.union([z.string().trim().min(1), z.array(z.string().trim().min(1)).min(1).max(6)])
});

export const QuickInsightCardSchema = z.object({
  quickTilt: z.string().trim().min(1).max(160),
  coreConflict: z.string().trim().min(1).max(220),
  immediateAction: z.string().trim().min(1).max(220)
});

export const DecisionPathSchema = z.object({
  lane: DecisionPathLaneSchema,
  title: z.string().trim().min(1).max(80),
  outlook: z.string().trim().min(1).max(220),
  shortTerm: z.string().trim().min(1).max(220),
  longTermCost: z.string().trim().min(1).max(220),
  risk: z.string().trim().min(1).max(180),
  bestFor: z.string().trim().min(1).max(140),
  firstStep: z.string().trim().min(1).max(180)
});

export const FullDecisionReportSchema = z.object({
  headlineInsight: z.string().trim().min(1).max(220),
  decisionTilt: z.object({
    label: z.string().trim().min(1).max(80),
    confidence: z.number().min(0).max(1),
    reason: z.string().trim().min(1).max(260)
  }),
  coreBlockers: z.array(z.string().trim().min(1)).min(2).max(5),
  futurePaths: z.array(DecisionPathSchema).min(3).max(3),
  nextAction: z.object({
    within24h: z.string().trim().min(1).max(200),
    within7d: z.string().trim().min(1).max(220)
  }),
  closingLine: z.string().trim().min(1).max(180)
});

export const DecisionTelemetrySchema = z.object({
  stage: DecisionTelemetryStageSchema,
  model: z.string().trim().min(1),
  durationMs: z.number().nonnegative(),
  success: z.boolean(),
  fixAttempts: z.number().int().nonnegative(),
  failureReason: z.string().trim().min(1).optional(),
  createdAt: z.string().datetime()
});

export const DecisionSessionSchema = z.object({
  id: z.string().min(1),
  rawText: z.string().trim().min(6).max(500),
  preferredTone: PreferredToneSchema.optional(),
  llmConfig: DecisionLlmConfigSchema.optional(),
  classification: DecisionClassificationSchema.optional(),
  questions: z.array(ClarifyingQuestionSchema).max(4).optional(),
  answers: z.array(ClarifyingAnswerSchema).max(8).optional(),
  quickCard: QuickInsightCardSchema.optional(),
  fullReport: FullDecisionReportSchema.optional(),
  status: DecisionSessionStatusSchema,
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  telemetry: z.array(DecisionTelemetrySchema).optional(),
  feedbacks: z.array(FeedbackRecordSchema).optional()
});

export const StartDecisionRequestSchema = DecisionInputSchema;
export const AnswerDecisionRequestSchema = z.object({
  sessionId: z.string().min(1),
  answers: z.array(ClarifyingAnswerSchema).min(1).max(4)
});
export const QuickDecisionRequestSchema = z.object({
  sessionId: z.string().min(1)
});
export const FullDecisionRequestSchema = z.object({
  sessionId: z.string().min(1)
});
export const RetryDecisionRequestSchema = z.object({
  sessionId: z.string().min(1),
  answers: z.array(ClarifyingAnswerSchema).min(1).max(4)
});
export const RetoneDecisionRequestSchema = z.object({
  sessionId: z.string().min(1),
  preferredTone: PreferredToneSchema
});
export const FeedbackRequestSchema = z.object({
  sessionId: z.string().min(1),
  rating: FeedbackRatingSchema,
  comment: z.string().trim().max(500).optional()
});
