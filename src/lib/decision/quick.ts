import { runStructuredTask, StructuredOutputError } from "@/lib/llm/client";
import { resolveDecisionLlmConfig } from "@/lib/llm/config";
import { buildQuickCardPrompt } from "@/lib/llm/prompts/quickCard";
import { QuickInsightCardSchema } from "@/lib/llm/schemas";
import { nowIso, pickPrimaryConstraint, pickPrimaryGoal } from "@/lib/decision/utils";
import type {
  ClarifyingAnswer,
  ClarifyingQuestion,
  DecisionClassification,
  DecisionLlmConfig,
  DecisionTelemetry,
  QuickInsightCard
} from "@/types/decision";

function fallbackQuickCard(args: {
  rawText: string;
  classification: DecisionClassification;
  answers: ClarifyingAnswer[];
}): QuickInsightCard {
  const firstAnswer = args.answers[0];
  const answerText = Array.isArray(firstAnswer?.answer) ? firstAnswer.answer.join(" / ") : firstAnswer?.answer;

  return {
    quickTilt: `当前更适合先按“${pickPrimaryGoal(args.classification)}”来收窄选择，而不是继续空转。`,
    coreConflict: `你真正卡住的点不是信息太少，而是${pickPrimaryConstraint(args.classification)}和“怕选错后承担后果”在拉扯。${answerText ? `你刚才给出的重点是：${answerText}。` : ""}`,
    immediateAction: "先把决定缩小成一次低风险试运行或明确止损线，不要直接做永久决定。"
  };
}

export async function generateQuickInsight(args: {
  rawText: string;
  classification: DecisionClassification;
  questions: ClarifyingQuestion[];
  answers: ClarifyingAnswer[];
  llmConfig?: DecisionLlmConfig;
}): Promise<{ data: QuickInsightCard; telemetry: DecisionTelemetry[] }> {
  const config = resolveDecisionLlmConfig(args.llmConfig);

  try {
    return await runStructuredTask({
      stage: "quick",
      provider: config.provider,
      model: config.fastModel,
      schema: QuickInsightCardSchema,
      messages: buildQuickCardPrompt(args),
      repairHint: '{ "quickTilt": "", "coreConflict": "", "immediateAction": "" }',
      temperature: 0.16,
      numPredict: 700,
      repairModel: config.fastModel
    });
  } catch (error) {
    const telemetry: DecisionTelemetry[] =
      error instanceof StructuredOutputError
        ? error.telemetry
        : [
            {
              stage: "quick",
              model: config.fastModel,
              durationMs: 0,
              success: false,
              fixAttempts: 0,
              failureReason: error instanceof Error ? error.message : "Unknown error",
              createdAt: nowIso()
            }
          ];

    return {
      data: fallbackQuickCard(args),
      telemetry: [
        ...telemetry,
        {
          stage: "fallback",
          model: "local-template",
          durationMs: 0,
          success: true,
          fixAttempts: 0,
          failureReason: "quick insight fallback",
          createdAt: nowIso()
        } satisfies DecisionTelemetry
      ]
    };
  }
}
