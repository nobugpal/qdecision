import { normalizeFullReportOutput } from "@/lib/decision/normalize";
import { runStructuredTask, StructuredOutputError } from "@/lib/llm/client";
import { resolveDecisionLlmConfig } from "@/lib/llm/config";
import { buildPersonalizePrompt } from "@/lib/llm/prompts/personalize";
import { FullDecisionReportSchema } from "@/lib/llm/schemas";
import { buildToneInstruction, nowIso } from "@/lib/decision/utils";
import type { DecisionLlmConfig, DecisionTelemetry, FullDecisionReport, PreferredTone } from "@/types/decision";

function applyLocalTone(report: FullDecisionReport, tone: PreferredTone): FullDecisionReport {
  if (tone === "direct") {
    return {
      ...report,
      headlineInsight: report.headlineInsight.replace("实际上", "本质上"),
      closingLine: "别继续空转。先做小验证，再决定要不要加码。"
    };
  }

  if (tone === "gentle") {
    return {
      ...report,
      closingLine: "先把决定缩小一点，你会更容易走出这一步。"
    };
  }

  if (tone === "friend") {
    return {
      ...report,
      closingLine: "别急着把所有压力都压在这一次选择上，先跑个小版本。"
    };
  }

  return {
    ...report,
    closingLine: "先用低风险动作验证假设，再决定是否继续投入。"
  };
}

export async function personalizeDecisionReport(args: {
  rawText: string;
  preferredTone?: PreferredTone;
  report: FullDecisionReport;
  llmConfig?: DecisionLlmConfig;
}): Promise<{ data: FullDecisionReport; telemetry: DecisionTelemetry[] }> {
  if (!args.preferredTone) {
    return {
      data: args.report,
      telemetry: []
    };
  }

  const config = resolveDecisionLlmConfig(args.llmConfig);

  try {
    return await runStructuredTask({
      stage: "personalize",
      provider: config.provider,
      model: config.deepModel,
      schema: FullDecisionReportSchema,
      messages: [
        ...buildPersonalizePrompt({
          rawText: `${args.rawText}\n语气要求: ${buildToneInstruction(args.preferredTone)}`,
          preferredTone: args.preferredTone,
          report: args.report
        })
      ],
      repairHint:
        '{ "headlineInsight": "", "decisionTilt": { "label": "", "confidence": 0.5, "reason": "" }, "coreBlockers": ["", ""], "futurePaths": [{ "title": "", "outlook": "", "shortTerm": "", "risk": "", "bestFor": "" }, { "title": "", "outlook": "", "shortTerm": "", "risk": "", "bestFor": "" }, { "title": "", "outlook": "", "shortTerm": "", "risk": "", "bestFor": "" }], "nextAction": { "within24h": "", "within7d": "" }, "closingLine": "" }',
      preprocess: (value) => normalizeFullReportOutput(value, args.report.decisionTilt.reason),
      temperature: 0.2,
      numPredict: 1200,
      repairModel: config.fastModel
    });
  } catch (error) {
    const telemetry: DecisionTelemetry[] =
      error instanceof StructuredOutputError
        ? error.telemetry
        : [
            {
              stage: "personalize",
              model: config.deepModel,
              durationMs: 0,
              success: false,
              fixAttempts: 0,
              failureReason: error instanceof Error ? error.message : "Unknown error",
              createdAt: nowIso()
            }
          ];

    return {
      data: applyLocalTone(args.report, args.preferredTone),
      telemetry: [
        ...telemetry,
        {
          stage: "fallback",
          model: "local-tone",
          durationMs: 0,
          success: true,
          fixAttempts: 0,
          failureReason: "personalize fallback",
          createdAt: nowIso()
        } satisfies DecisionTelemetry
      ]
    };
  }
}
