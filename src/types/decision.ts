import type { FeedbackRecord } from "@/types/feedback";

export const preferredTones = ["direct", "gentle", "rational", "friend"] as const;
export const llmProviders = ["ollama", "openai"] as const;
export const decisionTypes = [
  "start_or_not",
  "quit_or_continue",
  "choose_between_options",
  "act_now_or_wait",
  "priority_order"
] as const;
export const decisionDomains = [
  "career",
  "relationship",
  "learning",
  "purchase",
  "life_choice",
  "project",
  "other"
] as const;
export const urgencyLevels = ["low", "medium", "high"] as const;
export const clarifyingQuestionTypes = ["single", "multi", "text"] as const;
export const decisionPathLanes = ["recommended", "conservative", "high_risk"] as const;
export const sessionStatuses = [
  "created",
  "classified",
  "questioned",
  "answered",
  "quick_ready",
  "full_ready",
  "failed"
] as const;
export const telemetryStages = [
  "classify",
  "questions",
  "quick",
  "full",
  "personalize",
  "fallback",
  "health"
] as const;

export type PreferredTone = (typeof preferredTones)[number];
export type LlmProvider = (typeof llmProviders)[number];
export type DecisionType = (typeof decisionTypes)[number];
export type DecisionDomain = (typeof decisionDomains)[number];
export type UrgencyLevel = (typeof urgencyLevels)[number];
export type ClarifyingQuestionType = (typeof clarifyingQuestionTypes)[number];
export type DecisionPathLane = (typeof decisionPathLanes)[number];
export type DecisionSessionStatus = (typeof sessionStatuses)[number];
export type DecisionTelemetryStage = (typeof telemetryStages)[number];

export type DecisionLlmConfig = {
  provider: LlmProvider;
  fastModel: string;
  deepModel: string;
};

export type DecisionInput = {
  rawText: string;
  preferredTone?: PreferredTone;
  llmConfig?: DecisionLlmConfig;
};

export type DecisionClassification = {
  decisionType: DecisionType;
  domain: DecisionDomain;
  urgency: UrgencyLevel;
  emotions: string[];
  goals: string[];
  constraints: string[];
  hiddenTensions: string[];
  missingInfo: string[];
  summary: string;
};

export type LiveDecisionPreview = {
  title: string;
  subtitle: string;
  tension: string;
  tags: string[];
  promiseBullets: string[];
  nextStep: string;
  biasAlert?: {
    id: string;
    label: string;
    severity: "low" | "medium" | "high";
    description: string;
  };
};

export type ClarifyingQuestion = {
  id: string;
  question: string;
  type: ClarifyingQuestionType;
  options?: string[];
  required: boolean;
  purpose: string;
  helperText: string;
  placeholder?: string;
  suggestedAnswer?: string | string[];
  allowUnknown?: boolean;
};

export type ClarifyingAnswer = {
  questionId: string;
  answer: string | string[];
};

export type QuickInsightCard = {
  quickTilt: string;
  coreConflict: string;
  immediateAction: string;
};

export type DecisionPath = {
  lane: DecisionPathLane;
  title: string;
  outlook: string;
  shortTerm: string;
  longTermCost: string;
  risk: string;
  bestFor: string;
  firstStep: string;
};

export type FullDecisionReport = {
  headlineInsight: string;
  decisionTilt: {
    label: string;
    confidence: number;
    reason: string;
  };
  coreBlockers: string[];
  futurePaths: DecisionPath[];
  nextAction: {
    within24h: string;
    within7d: string;
  };
  closingLine: string;
};

export type DecisionSignalMeter = {
  id: string;
  label: string;
  value: number;
  description: string;
  tone: "warm" | "amber" | "sage";
};

export type DecisionBiasInsight = {
  id: string;
  label: string;
  severity: "low" | "medium" | "high";
  description: string;
};

export type DecisionFollowUpPlan = {
  reviewAt: string;
  headline: string;
  actions: string[];
};

export type DecisionTelemetry = {
  stage: DecisionTelemetryStage;
  model: string;
  durationMs: number;
  success: boolean;
  fixAttempts: number;
  failureReason?: string;
  createdAt: string;
};

export type DecisionSession = {
  id: string;
  rawText: string;
  preferredTone?: PreferredTone;
  llmConfig?: DecisionLlmConfig;
  classification?: DecisionClassification;
  questions?: ClarifyingQuestion[];
  answers?: ClarifyingAnswer[];
  quickCard?: QuickInsightCard;
  fullReport?: FullDecisionReport;
  status: DecisionSessionStatus;
  createdAt: string;
  updatedAt: string;
  telemetry?: DecisionTelemetry[];
  feedbacks?: FeedbackRecord[];
};
