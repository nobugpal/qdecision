import { ValidationError } from "@/lib/errors";

export type DecisionInputAssessment = {
  isDecisionLike: boolean;
  reason?: string;
  example?: string;
};

const decisionMarkers = ["要不要", "该不该", "还是", "继续", "止损", "分手", "离职", "值不值", "是否", "选哪个", "犹豫"];
const transcriptPatterns = [/会话记录/i, /聊天记录/i, /翻译反馈/i, /回复\s+[^\s:：]+/i];
const commandPatterns = [
  /(^|\n)\s*(echo|ls|pwd|cd|cat|grep|rg|find|python|pip|npm|curl|git)\b/i,
  /"action"\s*:\s*"exec"/i,
  /"command"\s*:/i
];

function includesAny(rawText: string, keywords: string[]) {
  return keywords.some((keyword) => rawText.includes(keyword));
}

function countMatches(rawText: string, patterns: RegExp[]) {
  return patterns.filter((pattern) => pattern.test(rawText)).length;
}

function buildExample(rawText: string) {
  const replyTarget = rawText.match(/回复\s+([^\s:：]+)/)?.[1];
  if (replyTarget) {
    return `比如：我要不要继续和 ${replyTarget} 沟通？`;
  }

  return "比如：我要不要继续这个合作，还是及时止损？";
}

export function assessDecisionInput(rawText: string): DecisionInputAssessment {
  const trimmed = rawText.trim();
  if (trimmed.length === 0) {
    return {
      isDecisionLike: false,
      reason: "先直接写一句你正在犹豫什么。"
    };
  }

  const nonEmptyLines = trimmed
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const averageLineLength =
    nonEmptyLines.length > 0 ? nonEmptyLines.reduce((sum, line) => sum + line.length, 0) / nonEmptyLines.length : trimmed.length;
  const hasDecisionMarker = includesAny(trimmed, decisionMarkers);
  const transcriptHits = countMatches(trimmed, transcriptPatterns);
  const commandHits = countMatches(trimmed, commandPatterns);
  const looksLikeTranscript = transcriptHits + commandHits >= 2 || (nonEmptyLines.length >= 5 && averageLineLength <= 12);

  if (!hasDecisionMarker && looksLikeTranscript) {
    return {
      isDecisionLike: false,
      reason: "我读到的更像是一段聊天记录、命令回显或调试片段，不像一个待决策的问题。",
      example: buildExample(trimmed)
    };
  }

  return {
    isDecisionLike: true
  };
}

export function assertDecisionInput(rawText: string) {
  const assessment = assessDecisionInput(rawText);
  if (!assessment.isDecisionLike) {
    throw new ValidationError(
      `${assessment.reason ?? "这段内容不像一个待决策的问题。"}${assessment.example ? ` ${assessment.example}` : ""}`
    );
  }

  return assessment;
}
