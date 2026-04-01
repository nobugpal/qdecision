import type {
  ClarifyingAnswer,
  DecisionClassification,
  DecisionInput,
  DecisionLlmConfig,
  DecisionSession,
  FullDecisionReport,
  LlmProvider,
  QuickInsightCard
} from "@/types/decision";
import type { FeedbackInput, FeedbackRecord } from "@/types/feedback";

export type StartDecisionRequest = DecisionInput;

export type StartDecisionResponse = {
  sessionId: string;
  classification: DecisionClassification;
  questions: DecisionSession["questions"];
  session: DecisionSession;
};

export type AnswerDecisionRequest = {
  sessionId: string;
  answers: ClarifyingAnswer[];
};

export type AnswerDecisionResponse = {
  success: true;
  session: DecisionSession;
};

export type QuickDecisionRequest = {
  sessionId: string;
};

export type QuickDecisionResponse = {
  session: DecisionSession;
  quickCard: QuickInsightCard;
};

export type FullDecisionRequest = {
  sessionId: string;
};

export type FullDecisionResponse = {
  session: DecisionSession;
  fullReport: FullDecisionReport;
};

export type RetryDecisionRequest = {
  sessionId: string;
  answers: ClarifyingAnswer[];
};

export type FeedbackRequest = FeedbackInput;

export type FeedbackResponse = {
  success: true;
  feedback: FeedbackRecord;
};

export type RetoneDecisionRequest = {
  sessionId: string;
  preferredTone: Exclude<DecisionInput["preferredTone"], undefined>;
};

export type RetoneDecisionResponse = {
  success: true;
  session: DecisionSession;
  fullReport: FullDecisionReport;
};

export type SessionResponse = {
  session: DecisionSession | null;
};

export type HistoryResponse = {
  sessions: DecisionSession[];
};

export type LlmProviderOption = {
  provider: DecisionLlmConfig["provider"];
  label: string;
  available: boolean;
  configured: boolean;
  fastModel: string;
  deepModel: string;
  models: string[];
  reason?: string;
};

export type LlmOptionsResponse = {
  defaultConfig: DecisionLlmConfig;
  providers: LlmProviderOption[];
};

export type HealthResponse = {
  ok: boolean;
  activeProvider: LlmProvider;
  providerOnline: boolean;
  ollamaOnline: boolean;
  openaiConfigured: boolean;
  selectedModelsAvailable: boolean;
  fastModel: string;
  deepModel: string;
  availableModels: string[];
  databaseConnected: boolean;
};

export type ReviewReminderRecord = {
  sessionId: string;
  reviewAt: string;
  headline: string;
};
