import type {
  ClarifyingAnswer,
  ClarifyingQuestion,
  DecisionClassification,
  DecisionSessionStatus,
  PreferredTone
} from "@/types/decision";

export function nowIso() {
  return new Date().toISOString();
}

export function clampConfidence(value: number, fallback = 0.5) {
  if (!Number.isFinite(value)) {
    return fallback;
  }

  return Math.min(1, Math.max(0, value));
}

export function slugifyToken(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/_+/g, "_")
    .slice(0, 24);
}

export function buildQuestionId(question: string, index: number) {
  const slug = slugifyToken(question)
    .replace(/[^\x00-\x7f]/g, "")
    .replace(/^_+|_+$/g, "");

  return slug || `question_${index + 1}`;
}

export function dedupeStrings(values: string[]) {
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))];
}

export function summarizeAnswers(questions: ClarifyingQuestion[], answers: ClarifyingAnswer[]) {
  return answers
    .map((answer) => {
      const question = questions.find((item) => item.id === answer.questionId);
      const rendered = Array.isArray(answer.answer) ? answer.answer.join(" / ") : answer.answer;
      return question ? `${question.question}: ${rendered}` : `${answer.questionId}: ${rendered}`;
    })
    .join("\n");
}

export function buildToneInstruction(tone?: PreferredTone) {
  switch (tone) {
    case "direct":
      return "简短、直接、少铺垫。";
    case "gentle":
      return "温和、稳，不刺激用户。";
    case "friend":
      return "像靠谱朋友，不油腻。";
    case "rational":
    default:
      return "清晰、理性、结构化。";
  }
}

export function statusRank(status: DecisionSessionStatus) {
  const ranks: Record<DecisionSessionStatus, number> = {
    created: 0,
    classified: 1,
    questioned: 2,
    answered: 3,
    quick_ready: 4,
    full_ready: 5,
    failed: 6
  };

  return ranks[status];
}

export function pickPrimaryGoal(classification: DecisionClassification) {
  return classification.goals[0] || classification.summary;
}

export function pickPrimaryConstraint(classification: DecisionClassification) {
  return classification.constraints[0] || classification.hiddenTensions[0] || "不确定性";
}
