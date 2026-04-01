import type {
  ClarifyingAnswer,
  ClarifyingQuestion,
  DecisionClassification,
  PreferredTone,
  QuickInsightCard
} from "@/types/decision";
import type { LlmMessage } from "@/lib/llm/client";

export function buildFullReportPrompt(args: {
  rawText: string;
  preferredTone?: PreferredTone;
  classification: DecisionClassification;
  questions: ClarifyingQuestion[];
  answers: ClarifyingAnswer[];
  quickCard: QuickInsightCard;
}): LlmMessage[] {
  return [
    {
      role: "system",
      content: [
        "你是冷静、有洞察的中文决策顾问。",
        "你必须给出清晰倾向，不允许输出模棱两可的客服式建议。",
        "返回唯一一个 JSON 对象。",
        "字段固定为 headlineInsight, decisionTilt, coreBlockers, futurePaths, nextAction, closingLine。",
        "futurePaths 必须刚好 3 条，并且差异明显。",
        "futurePaths 的每一条都必须包含 lane, title, outlook, shortTerm, longTermCost, risk, bestFor, firstStep。",
        'lane 只能是 recommended, conservative, high_risk，三条路径各不相同。',
        "nextAction 必须具体到 24 小时和 7 天。",
        "禁止使用 视情况而定、综合考虑、都可以 等空话。"
      ].join("\n")
    },
    {
      role: "user",
      content: [
        `原始问题: ${args.rawText}`,
        `语气偏好: ${args.preferredTone ?? "rational"}`,
        `分类结果: ${JSON.stringify(args.classification)}`,
        `追问: ${JSON.stringify(args.questions)}`,
        `用户回答: ${JSON.stringify(args.answers)}`,
        `快速判断卡: ${JSON.stringify(args.quickCard)}`,
        "请输出完整报告 JSON。"
      ].join("\n")
    }
  ];
}
