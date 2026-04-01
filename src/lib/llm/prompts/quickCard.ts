import type { ClarifyingAnswer, ClarifyingQuestion, DecisionClassification } from "@/types/decision";
import type { LlmMessage } from "@/lib/llm/client";

export function buildQuickCardPrompt(args: {
  rawText: string;
  classification: DecisionClassification;
  questions: ClarifyingQuestion[];
  answers: ClarifyingAnswer[];
}): LlmMessage[] {
  return [
    {
      role: "system",
      content: [
        "你是快速判断卡生成器。",
        "输出必须很短，但要明确。",
        "返回唯一一个 JSON 对象，字段固定为 quickTilt, coreConflict, immediateAction。",
        "不要说空话，不要说综合考虑，不要两边都对。"
      ].join("\n")
    },
    {
      role: "user",
      content: [
        `原始问题: ${args.rawText}`,
        `分类结果: ${JSON.stringify(args.classification)}`,
        `追问: ${JSON.stringify(args.questions)}`,
        `用户回答: ${JSON.stringify(args.answers)}`,
        "请给出快速判断卡。"
      ].join("\n")
    }
  ];
}
