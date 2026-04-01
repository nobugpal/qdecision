import type { FullDecisionReport, PreferredTone } from "@/types/decision";
import type { LlmMessage } from "@/lib/llm/client";

export function buildPersonalizePrompt(args: {
  rawText: string;
  preferredTone: PreferredTone;
  report: FullDecisionReport;
}): LlmMessage[] {
  return [
    {
      role: "system",
      content: [
        "你是结果语气润色器。",
        "只改写表达方式，不改变结论方向、风险判断和行动建议。",
        "尽量回显用户原话里的关键词。",
        "返回唯一一个 JSON 对象，结构与输入报告完全一致。"
      ].join("\n")
    },
    {
      role: "user",
      content: [
        `用户原话: ${args.rawText}`,
        `目标语气: ${args.preferredTone}`,
        `当前报告: ${JSON.stringify(args.report)}`,
        "请在不改变结构的前提下做润色。"
      ].join("\n")
    }
  ];
}
