import { normalizeFullReportOutput } from "@/lib/decision/normalize";
import { runStructuredTask, StructuredOutputError } from "@/lib/llm/client";
import { resolveDecisionLlmConfig } from "@/lib/llm/config";
import { buildFullReportPrompt } from "@/lib/llm/prompts/fullReport";
import { FullDecisionReportSchema } from "@/lib/llm/schemas";
import { nowIso, pickPrimaryConstraint, pickPrimaryGoal } from "@/lib/decision/utils";
import type {
  ClarifyingAnswer,
  ClarifyingQuestion,
  DecisionClassification,
  DecisionLlmConfig,
  DecisionTelemetry,
  FullDecisionReport,
  PreferredTone,
  QuickInsightCard
} from "@/types/decision";

function fallbackReport(args: {
  rawText: string;
  preferredTone?: PreferredTone;
  classification: DecisionClassification;
  quickCard: QuickInsightCard;
}): FullDecisionReport {
  const goal = pickPrimaryGoal(args.classification);
  const constraint = pickPrimaryConstraint(args.classification);

  return {
    headlineInsight: `你表面在纠结怎么选，实际上更卡在“选了之后要不要承担 ${constraint} 的后果”。`,
    decisionTilt: {
      label: `先按 ${goal} 这个标准做一次低风险验证`,
      confidence: 0.66,
      reason: `${args.quickCard.quickTilt} 与其继续在脑内比较，不如先用可逆动作验证最关键假设。`
    },
    coreBlockers: [
      `${constraint} 还没有被量化`,
      "你对最坏结果的承受边界还不够清楚",
      "目前容易把短期情绪当成长期判断"
    ],
    futurePaths: [
      {
        lane: "high_risk",
        title: "立即推进版",
        outlook: "换来最快反馈，但心理波动会更大。",
        shortTerm: "24 小时内就能开始动作，决策速度最快。",
        longTermCost: "如果关键假设没被验证清楚，后续回撤成本会更高。",
        risk: "如果关键假设错了，回撤会更明显。",
        bestFor: "已经能承受试错成本的人",
        firstStep: "先写下你能承受的最大损失，再决定是否今天就推进。"
      },
      {
        lane: "recommended",
        title: "低风险试运行版",
        outlook: "速度稍慢，但最稳，也最适合当前状态。",
        shortTerm: "先验证一小段时间，再决定是否继续加码。",
        longTermCost: "会多花一点时间，但能显著降低后悔和误判概率。",
        risk: "需要克制住想一次性做完的冲动。",
        bestFor: "想减少后悔概率的人",
        firstStep: "今天就把试运行边界、周期和退出条件写下来。"
      },
      {
        lane: "conservative",
        title: "暂缓观察版",
        outlook: "短期更安全，但也容易继续拖延。",
        shortTerm: "先补关键信息，再定下一轮判断点。",
        longTermCost: "如果一直不设时间边界，问题会继续吞掉注意力。",
        risk: "如果没有明确时间边界，问题会原地循环。",
        bestFor: "当前资源明显不足的人",
        firstStep: "先补一条最缺的关键信息，并给自己定一个重新判断的日期。"
      }
    ],
    nextAction: {
      within24h: "把你最怕的损失写成 1 句话，再写出一个可逆的小实验，不做永久承诺。",
      within7d: "按低风险试运行方案执行 7 天，并记录结果、压力感和真实成本。"
    },
    closingLine: args.preferredTone === "gentle"
      ? "先把决定缩小，不用一次把人生判死。"
      : "先做可逆的小决定，再决定要不要下注更大。"
  };
}

export async function generateFullReport(args: {
  rawText: string;
  preferredTone?: PreferredTone;
  classification: DecisionClassification;
  questions: ClarifyingQuestion[];
  answers: ClarifyingAnswer[];
  quickCard: QuickInsightCard;
  llmConfig?: DecisionLlmConfig;
}): Promise<{ data: FullDecisionReport; telemetry: DecisionTelemetry[] }> {
  const config = resolveDecisionLlmConfig(args.llmConfig);

  try {
    return await runStructuredTask({
      stage: "full",
      provider: config.provider,
      model: config.deepModel,
      schema: FullDecisionReportSchema,
      messages: buildFullReportPrompt(args),
      repairHint:
        '{ "headlineInsight": "", "decisionTilt": { "label": "", "confidence": 0.5, "reason": "" }, "coreBlockers": ["", ""], "futurePaths": [{ "lane": "recommended", "title": "", "outlook": "", "shortTerm": "", "longTermCost": "", "risk": "", "bestFor": "", "firstStep": "" }, { "lane": "conservative", "title": "", "outlook": "", "shortTerm": "", "longTermCost": "", "risk": "", "bestFor": "", "firstStep": "" }, { "lane": "high_risk", "title": "", "outlook": "", "shortTerm": "", "longTermCost": "", "risk": "", "bestFor": "", "firstStep": "" }], "nextAction": { "within24h": "", "within7d": "" }, "closingLine": "" }',
      preprocess: (value) => normalizeFullReportOutput(value, args.quickCard.quickTilt),
      temperature: 0.2,
      numPredict: 1600,
      repairModel: config.fastModel
    });
  } catch (error) {
    const telemetry: DecisionTelemetry[] =
      error instanceof StructuredOutputError
        ? error.telemetry
        : [
            {
              stage: "full",
              model: config.deepModel,
              durationMs: 0,
              success: false,
              fixAttempts: 0,
              failureReason: error instanceof Error ? error.message : "Unknown error",
              createdAt: nowIso()
            }
          ];

    return {
      data: fallbackReport(args),
      telemetry: [
        ...telemetry,
        {
          stage: "fallback",
          model: "local-template",
          durationMs: 0,
          success: true,
          fixAttempts: 0,
          failureReason: "full report fallback",
          createdAt: nowIso()
        } satisfies DecisionTelemetry
      ]
    };
  }
}
