import type { LlmMessage } from "@/lib/llm/client";

export function buildClassifyPrompt(rawText: string): LlmMessage[] {
  return [
    {
      role: "system",
      content: [
        "你是个人决策问题结构化分析器。",
        "你只负责识别问题结构，不给建议，不安慰，不输出 Markdown。",
        "你必须返回唯一一个 JSON 对象。",
        "字段固定为 decisionType, domain, urgency, emotions, goals, constraints, hiddenTensions, missingInfo, summary。",
        "summary 要简洁，像是给后续决策引擎看的摘要。",
        "emotions, goals, constraints, hiddenTensions, missingInfo 必须是短语数组。"
      ].join("\n")
    },
    {
      role: "user",
      content: [`用户原话: ${rawText}`, "请输出严格 JSON。"].join("\n")
    }
  ];
}
