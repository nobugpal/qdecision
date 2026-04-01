import { clamp } from "@/lib/utils";
import type {
  DecisionBiasInsight,
  DecisionFollowUpPlan,
  DecisionSession,
  DecisionSignalMeter,
  LiveDecisionPreview
} from "@/types/decision";

function includesAny(rawText: string, keywords: string[]) {
  return keywords.some((keyword) => rawText.includes(keyword));
}

function buildTags(rawText: string) {
  const tags: string[] = [];

  if (includesAny(rawText, ["离职", "跳槽", "副业", "offer", "工作"])) {
    tags.push("职业决策");
  }
  if (includesAny(rawText, ["分手", "关系", "伴侣", "恋爱"])) {
    tags.push("关系决策");
  }
  if (includesAny(rawText, ["买", "值不值", "预算", "课程"])) {
    tags.push("高成本选择");
  }
  if (includesAny(rawText, ["焦虑", "怕", "担心"])) {
    tags.push("情绪压力");
  }
  if (includesAny(rawText, ["家里", "家人", "父母", "别人"])) {
    tags.push("外部压力");
  }
  if (includesAny(rawText, ["时间", "来不及", "这周", "马上"])) {
    tags.push("时间窗口");
  }

  return tags.length > 0 ? tags.slice(0, 4) : ["关键变量待确认"];
}

function buildBiasAlert(rawText: string): LiveDecisionPreview["biasAlert"] {
  if (includesAny(rawText, ["已经投入", "投了很多", "做了很久", "舍不得", "半年", "几年"])) {
    return {
      id: "sunk_cost",
      label: "沉没成本",
      severity: "high",
      description: "你现在更像是舍不得过去的投入，而不是已经拿到了值得继续的证据。"
    };
  }

  if (includesAny(rawText, ["焦虑", "怕", "后悔", "损失", "稳定", "不敢"])) {
    return {
      id: "loss_aversion",
      label: "损失厌恶",
      severity: "medium",
      description: "你对可能失去的东西过度敏感，所以很难直接推进到行动。"
    };
  }

  if (includesAny(rawText, ["家里", "家人", "父母", "别人", "同事"])) {
    return {
      id: "external_pressure",
      label: "外部压力",
      severity: "medium",
      description: "你现在面对的不止是自己的判断，还有别人对后果的投射。"
    };
  }

  if (includesAny(rawText, ["完美", "确定", "准备好", "万无一失"])) {
    return {
      id: "perfectionism",
      label: "完美主义拖延",
      severity: "low",
      description: "你可能在等一个完全确定的时机，但这类决定通常只能靠小验证逼近。"
    };
  }

  return {
    id: "uncertainty",
    label: "不确定性放大",
    severity: "medium",
    description: "你现在更需要先压缩不确定性，而不是继续在脑子里反复模拟。"
  };
}

function buildTension(rawText: string) {
  if (includesAny(rawText, ["离职", "副业"])) {
    return "你表面在选去留，实际更怕的是切断稳定收入后要独自扛风险。";
  }
  if (includesAny(rawText, ["分手", "关系", "伴侣"])) {
    return "你表面在判断这段关系值不值得继续，实际更怕的是主动做决定后承担后果。";
  }
  if (includesAny(rawText, ["买", "课程", "贵"])) {
    return "你表面在判断值不值，实际更卡在‘花错钱之后会不会更后悔’。";
  }

  return "你现在最需要的不是更多信息，而是先把真正会影响结果的变量挖出来。";
}

function buildNextStep(rawText: string) {
  if (includesAny(rawText, ["离职", "副业", "offer", "跳槽"])) {
    return "接下来我会先确认你的现金流安全感、试错窗口和这次选择是不是可逆。";
  }

  if (includesAny(rawText, ["分手", "关系", "伴侣", "恋爱"])) {
    return "接下来我会先确认你继续留下的真实收益、主要消耗，以及你还愿不愿再给它一个明确期限。";
  }

  if (includesAny(rawText, ["项目", "止损", "坚持", "创业"])) {
    return "接下来我会先确认它还有没有新证据、你是在等结果还是在逃避停止的痛感。";
  }

  if (includesAny(rawText, ["买", "课程", "预算", "值不值"])) {
    return "接下来我会先确认你到底想买到什么结果，以及不买会不会真的错过关键机会。";
  }

  return "接下来我会只抓最会改变建议方向的变量，而不是让你重写一次完整背景。";
}

function buildTitle(rawText: string) {
  if (includesAny(rawText, ["焦虑", "怕", "担心"])) {
    return "我已经抓到你的焦虑来源了";
  }

  return "我已经开始抓你的核心矛盾";
}

export function deriveLiveDecisionPreview(rawText: string): LiveDecisionPreview | null {
  const trimmed = rawText.trim();
  if (trimmed.length < 3) {
    return null;
  }

  return {
    title: buildTitle(trimmed),
    subtitle: "不用讲完整，我会先把真正卡住你的点挖出来，再问最少的问题。",
    tension: buildTension(trimmed),
    tags: buildTags(trimmed),
    promiseBullets: ["不会问一堆废话", "不会给模糊建议", "3 分钟内给清晰倾向"],
    nextStep: buildNextStep(trimmed),
    biasAlert: buildBiasAlert(trimmed)
  };
}

function summaryText(session: DecisionSession) {
  return session.fullReport?.headlineInsight || session.quickCard?.coreConflict || session.classification?.summary || "这次决定还缺关键变量。";
}

function computePressureScore(session: DecisionSession) {
  const text = [session.rawText, session.classification?.summary, ...(session.classification?.emotions ?? [])].join(" ");
  let score = 0.36;

  if (includesAny(text, ["焦虑", "担心", "怕", "后悔"])) {
    score += 0.28;
  }
  if (includesAny(text, ["马上", "尽快", "这周", "明天"])) {
    score += 0.18;
  }

  return clamp(score, 0.18, 0.96);
}

function computeEvidenceScore(session: DecisionSession) {
  const answerDensity = (session.answers?.length ?? 0) / Math.max(session.questions?.length ?? 1, 1);
  const reportBonus = session.fullReport ? 0.2 : session.quickCard ? 0.1 : 0;
  return clamp(0.28 + answerDensity * 0.5 + reportBonus, 0.18, 0.96);
}

function computeExternalPressure(session: DecisionSession) {
  const text = [session.rawText, ...(session.classification?.constraints ?? []), ...(session.classification?.hiddenTensions ?? [])].join(" ");
  let score = 0.2;

  if (includesAny(text, ["家人", "父母", "别人", "关系", "会影响别人"])) {
    score += 0.4;
  }
  if (includesAny(text, ["社保", "现金流", "预算", "稳定"])) {
    score += 0.16;
  }

  return clamp(score, 0.12, 0.92);
}

function computeReversibility(session: DecisionSession) {
  const text = [session.quickCard?.immediateAction, session.fullReport?.decisionTilt.reason, session.fullReport?.nextAction.within24h]
    .filter(Boolean)
    .join(" ");

  let score = 0.32;
  if (includesAny(text, ["试运行", "小实验", "可逆", "先验证", "7 天"])) {
    score += 0.42;
  }

  return clamp(score, 0.14, 0.95);
}

export function deriveDecisionSignalMeters(session: DecisionSession): DecisionSignalMeter[] {
  return [
    {
      id: "emotion_pressure",
      label: "情绪推力",
      value: computePressureScore(session),
      description: "越高表示焦虑和时间压力越容易把判断推向冲动选择。",
      tone: "warm"
    },
    {
      id: "evidence_density",
      label: "证据密度",
      value: computeEvidenceScore(session),
      description: "越高表示这次建议建立在更具体的事实和答案上。",
      tone: "sage"
    },
    {
      id: "external_pressure",
      label: "外部压力",
      value: computeExternalPressure(session),
      description: "越高表示家人、现金流或外部评价正在强烈干扰判断。",
      tone: "amber"
    },
    {
      id: "reversibility",
      label: "可逆空间",
      value: computeReversibility(session),
      description: "越高表示你还能先做小实验，而不是一次性做永久决定。",
      tone: "sage"
    }
  ];
}

export function deriveDecisionBiases(session: DecisionSession): DecisionBiasInsight[] {
  const text = [session.rawText, ...(session.classification?.constraints ?? []), ...(session.classification?.hiddenTensions ?? []), summaryText(session)].join(" ");
  const insights: DecisionBiasInsight[] = [];

  if (includesAny(text, ["沉没成本", "已经投入", "舍不得"])) {
    insights.push({
      id: "sunk_cost",
      label: "沉没成本",
      severity: "high",
      description: "你可能不是还想继续，而是舍不得承认之前的投入不一定值得。"
    });
  }

  if (includesAny(text, ["怕", "后悔", "稳定", "损失"])) {
    insights.push({
      id: "loss_aversion",
      label: "损失厌恶",
      severity: "medium",
      description: "你对可能失去的东西比可能得到的东西更敏感，所以更难动手。"
    });
  }

  if (includesAny(text, ["家人", "父母", "别人", "会影响别人"])) {
    insights.push({
      id: "external_pressure",
      label: "外部压力",
      severity: "medium",
      description: "这次决策里不止有你的标准，还有别人对后果的投射。"
    });
  }

  if (includesAny(text, ["确定", "完美", "万无一失", "足够准备"])) {
    insights.push({
      id: "perfectionism",
      label: "完美主义拖延",
      severity: "low",
      description: "你可能在等待一个完全确定的时机，但这类决定通常只能靠小验证逼近。"
    });
  }

  return insights.length > 0
    ? insights
    : [
        {
          id: "uncertainty",
          label: "不确定性放大",
          severity: "medium",
          description: "你现在更需要一个小范围验证动作，而不是再空想一轮。"
        }
      ];
}

export function deriveFollowUpPlan(session: DecisionSession): DecisionFollowUpPlan {
  const baseDate = new Date(session.updatedAt || session.createdAt);
  const reviewDate = new Date(baseDate.getTime() + 7 * 24 * 60 * 60 * 1000);

  return {
    reviewAt: reviewDate.toISOString(),
    headline: "先做 7 天复盘，而不是把这次建议当终局。",
    actions: [
      "记录你这 7 天里最真实的压力来源和证据变化。",
      `在 ${reviewDate.toLocaleDateString("zh-CN")} 回来看：结论有没有变，还是只是情绪在波动。`
    ]
  };
}
