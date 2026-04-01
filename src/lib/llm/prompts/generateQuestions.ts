import type { DecisionClassification } from "@/types/decision";
import type { LlmMessage } from "@/lib/llm/client";

export function buildQuestionsPrompt(rawText: string, classification: DecisionClassification): LlmMessage[] {
  return [
    {
      role: "system",
      content: [
        "你是决策追问生成器。",
        "只问会改变结论的关键问题，数量 2 到 4 个。",
        "强烈优先 single 或 multi，只有在无法用选项表达时才允许 1 个 text。",
        "问题要口语化、短，不要重复用户已经说过的信息。",
        "不要让用户像写作文，优先让用户 1 秒内可以点选作答。",
        "每个问题必须包含 id, question, type, options, required, purpose, helperText, placeholder, suggestedAnswer, allowUnknown。",
        "single 或 multi 类型必须给 options。",
        "返回唯一一个 JSON 数组。"
      ].join("\n")
    },
    {
      role: "user",
      content: [
        `原始问题: ${rawText}`,
        `分类结果: ${JSON.stringify(classification)}`,
        "请生成追问 JSON。"
      ].join("\n")
    }
  ];
}
