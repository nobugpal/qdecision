import { buildQuestionId } from "@/lib/decision/utils";
import { previewText } from "@/lib/logger";
import type {
  ClarifyingQuestion,
  DecisionClassification,
  DecisionDomain,
  DecisionPath,
  DecisionType,
  FullDecisionReport,
  UrgencyLevel
} from "@/types/decision";

function includesAny(rawText: string, keywords: string[]) {
  return keywords.some((keyword) => rawText.includes(keyword));
}

function fallbackDecisionType(rawText: string): DecisionType {
  if (includesAny(rawText, ["还是", "二选一", "哪个好", "选择哪个"])) {
    return "choose_between_options";
  }
  if (includesAny(rawText, ["继续", "坚持", "止损", "放弃", "退出", "离职", "分手"])) {
    return "quit_or_continue";
  }
  if (includesAny(rawText, ["现在", "时机", "等一等", "等等", "晚点"])) {
    return "act_now_or_wait";
  }
  if (includesAny(rawText, ["优先", "先做哪个", "排序", "哪个更重要"])) {
    return "priority_order";
  }
  return "start_or_not";
}

function fallbackDomain(rawText: string): DecisionDomain {
  if (includesAny(rawText, ["工作", "离职", "跳槽", "offer", "升职", "副业", "公司"])) {
    return "career";
  }
  if (includesAny(rawText, ["关系", "分手", "恋爱", "对象", "结婚", "伴侣"])) {
    return "relationship";
  }
  if (includesAny(rawText, ["学习", "课程", "考证", "读研", "训练营"])) {
    return "learning";
  }
  if (includesAny(rawText, ["买", "购买", "值不值", "贵", "预算", "产品"])) {
    return "purchase";
  }
  if (includesAny(rawText, ["项目", "创业", "开始做", "上线"])) {
    return "project";
  }
  if (includesAny(rawText, ["人生", "搬家", "城市", "长期"])) {
    return "life_choice";
  }
  return "other";
}

function fallbackUrgency(rawText: string): UrgencyLevel {
  if (includesAny(rawText, ["今天", "马上", "尽快", "这周", "月底", "明天"])) {
    return "high";
  }
  if (includesAny(rawText, ["最近", "这个月", "接下来"])) {
    return "medium";
  }
  return "low";
}

function toStringArray(value: unknown, max = 6): string[] {
  if (Array.isArray(value)) {
    return value
      .flatMap((item): string[] => toStringArray(item, max))
      .filter(Boolean)
      .slice(0, max);
  }

  if (typeof value === "string") {
    return value
      .split(/[\n,，;；。]/)
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, max);
  }

  if (value && typeof value === "object") {
    const candidate = [Reflect.get(value, "label"), Reflect.get(value, "value"), Reflect.get(value, "title")]
      .find((item) => typeof item === "string");

    return candidate ? [String(candidate).trim()].filter(Boolean) : [];
  }

  return [];
}

function normalizeDecisionType(rawValue: unknown, rawText: string): DecisionType {
  if (typeof rawValue === "string") {
    const value = rawValue.trim().toLowerCase();
    if (
      value === "start_or_not" ||
      value === "quit_or_continue" ||
      value === "choose_between_options" ||
      value === "act_now_or_wait" ||
      value === "priority_order"
    ) {
      return value;
    }

    if (includesAny(rawValue, ["继续", "离职", "去留", "要不要继续", "是否退出", "职业路径"])) {
      return "quit_or_continue";
    }
    if (includesAny(rawValue, ["选择", "选项", "二选一", "比较"])) {
      return "choose_between_options";
    }
    if (includesAny(rawValue, ["时机", "等待", "现在做", "要不要现在"])) {
      return "act_now_or_wait";
    }
    if (includesAny(rawValue, ["优先", "排序"])) {
      return "priority_order";
    }
  }

  return fallbackDecisionType(rawText);
}

function normalizeDomain(rawValue: unknown, rawText: string): DecisionDomain {
  if (typeof rawValue === "string") {
    const value = rawValue.trim().toLowerCase();
    if (
      value === "career" ||
      value === "relationship" ||
      value === "learning" ||
      value === "purchase" ||
      value === "life_choice" ||
      value === "project" ||
      value === "other"
    ) {
      return value;
    }

    if (includesAny(rawValue, ["职业", "工作", "副业", "事业"])) {
      return "career";
    }
    if (includesAny(rawValue, ["关系", "感情", "婚姻"])) {
      return "relationship";
    }
    if (includesAny(rawValue, ["学习", "教育", "课程"])) {
      return "learning";
    }
    if (includesAny(rawValue, ["购买", "消费", "产品"])) {
      return "purchase";
    }
    if (includesAny(rawValue, ["人生", "城市", "长期"])) {
      return "life_choice";
    }
    if (includesAny(rawValue, ["项目", "创业"])) {
      return "project";
    }
  }

  return fallbackDomain(rawText);
}

function normalizeUrgency(rawValue: unknown, rawText: string): UrgencyLevel {
  if (typeof rawValue === "string") {
    const value = rawValue.trim().toLowerCase();
    if (value === "low" || value === "medium" || value === "high") {
      return value;
    }

    if (includesAny(rawValue, ["高", "紧急", "马上", "立刻"])) {
      return "high";
    }
    if (includesAny(rawValue, ["中", "近期", "尽快"])) {
      return "medium";
    }
    if (includesAny(rawValue, ["低", "不急", "稍后"])) {
      return "low";
    }
  }

  return fallbackUrgency(rawText);
}

function normalizeQuestionType(rawValue: unknown): ClarifyingQuestion["type"] {
  if (rawValue === "single" || rawValue === "multi" || rawValue === "text") {
    return rawValue;
  }

  if (typeof rawValue === "string") {
    if (includesAny(rawValue.toLowerCase(), ["multi", "multiple", "checkbox", "多选"])) {
      return "multi";
    }
    if (includesAny(rawValue.toLowerCase(), ["text", "input", "开放", "文本"])) {
      return "text";
    }
  }

  return "single";
}

function clampConfidence(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.max(0, Math.min(1, value));
  }

  if (typeof value === "string") {
    const numeric = Number(value.replace("%", "").trim());
    if (Number.isFinite(numeric)) {
      return numeric > 1 ? Math.max(0, Math.min(1, numeric / 100)) : Math.max(0, Math.min(1, numeric));
    }
  }

  return 0.68;
}

function inferDecisionPathLane(text: string, index: number): DecisionPath["lane"] {
  const normalized = text.toLowerCase();

  if (includesAny(normalized, ["recommended", "推荐", "最稳", "最适合", "当前更适合"])) {
    return "recommended";
  }
  if (includesAny(normalized, ["conservative", "保守", "暂缓", "观察", "更安全"])) {
    return "conservative";
  }
  if (includesAny(normalized, ["high_risk", "高风险", "立即", "最快", "压力最大"])) {
    return "high_risk";
  }

  return index === 0 ? "recommended" : index === 1 ? "conservative" : "high_risk";
}

function normalizeDecisionPath(value: unknown, index: number): DecisionPath {
  if (value && typeof value === "object") {
    const title = previewText(String(Reflect.get(value, "title") ?? `路径 ${index + 1}`), 80) ?? `路径 ${index + 1}`;
    const outlook = previewText(String(Reflect.get(value, "outlook") ?? Reflect.get(value, "description") ?? title), 220) ?? title;
    const shortTerm = previewText(String(Reflect.get(value, "shortTerm") ?? outlook), 220) ?? outlook;
    const longTermCost =
      previewText(
        String(Reflect.get(value, "longTermCost") ?? Reflect.get(value, "longTerm") ?? "长期代价取决于你是否及时复盘这条路的真实成本。"),
        220
      ) ?? "长期代价取决于你是否及时复盘这条路的真实成本。";
    const risk = previewText(String(Reflect.get(value, "risk") ?? "需要先验证这条路的关键风险。"), 180) ?? "需要先验证这条路的关键风险。";
    const bestFor = previewText(String(Reflect.get(value, "bestFor") ?? "适合当前目标更明确的人"), 140) ?? "适合当前目标更明确的人";
    const firstStep =
      previewText(
        String(Reflect.get(value, "firstStep") ?? Reflect.get(value, "nextStep") ?? "先做一个最小可逆动作，再决定是否继续放大。"),
        180
      ) ?? "先做一个最小可逆动作，再决定是否继续放大。";
    const lane = inferDecisionPathLane(
      String(Reflect.get(value, "lane") ?? `${title} ${outlook} ${risk}`),
      index
    );

    return {
      lane,
      title,
      outlook,
      shortTerm,
      longTermCost,
      risk,
      bestFor,
      firstStep
    };
  }

  const text = previewText(String(value ?? `路径 ${index + 1}`), 220) ?? `路径 ${index + 1}`;
  const titleMatch = text.match(/^([^：:]+)[：:](.+)$/);
  const title = titleMatch?.[1]?.trim() || `路径 ${index + 1}`;
  const description = titleMatch?.[2]?.trim() || text;

  return {
    lane: inferDecisionPathLane(text, index),
    title: previewText(title, 80) ?? `路径 ${index + 1}`,
    outlook: description,
    shortTerm: description,
    longTermCost: "如果没有复盘边界，这条路的长期代价会被持续放大。",
    risk: "需要进一步量化执行成本和失败代价。",
    bestFor: "适合当前更偏向这类节奏的人",
    firstStep: "先做一个最小动作，验证这条路是不是真的值得继续。"
  };
}

function normalizeNextAction(value: unknown) {
  if (value && typeof value === "object") {
    const within24h = previewText(String(Reflect.get(value, "within24h") ?? Reflect.get(value, "today") ?? ""), 200);
    const within7d = previewText(String(Reflect.get(value, "within7d") ?? Reflect.get(value, "thisWeek") ?? ""), 220);

    return {
      within24h: within24h || "先把这次决定缩小成一个可逆的小动作。",
      within7d: within7d || "把这一步执行 7 天，再根据结果复盘。"
    };
  }

  const text = String(value ?? "").trim();
  const within24h = text.match(/24\s*小时内[:：]\s*([^；。\n]+)/)?.[1]?.trim();
  const within7d = text.match(/7\s*天内[:：]\s*([^；。\n]+)/)?.[1]?.trim();

  return {
    within24h: previewText(within24h || text || "先做一个低风险试运行。", 200) ?? "先做一个低风险试运行。",
    within7d: previewText(within7d || "把这一步连续执行 7 天并记录结果。", 220) ?? "把这一步连续执行 7 天并记录结果。"
  };
}

export function normalizeClassificationOutput(raw: unknown, rawText: string): DecisionClassification {
  const source = raw && typeof raw === "object" ? raw : {};
  const emotions = toStringArray(Reflect.get(source, "emotions"), 5).slice(0, 5);
  const goals = toStringArray(Reflect.get(source, "goals"), 5).slice(0, 5);

  return {
    decisionType: normalizeDecisionType(Reflect.get(source, "decisionType"), rawText),
    domain: normalizeDomain(Reflect.get(source, "domain"), rawText),
    urgency: normalizeUrgency(Reflect.get(source, "urgency"), rawText),
    emotions: emotions.length > 0 ? emotions : ["纠结"],
    goals: goals.length > 0 ? goals : ["做出更不后悔的决定"],
    constraints: toStringArray(Reflect.get(source, "constraints"), 5).slice(0, 5),
    hiddenTensions: toStringArray(Reflect.get(source, "hiddenTensions"), 4).slice(0, 4),
    missingInfo: toStringArray(Reflect.get(source, "missingInfo"), 6).slice(0, 6),
    summary:
      previewText(
        typeof Reflect.get(source, "summary") === "string"
          ? String(Reflect.get(source, "summary"))
          : `${rawText} 这类问题需要先抓关键约束和真正目标。`,
        280
      ) ?? `${rawText} 这类问题需要先抓关键约束和真正目标。`
  };
}

export function normalizeQuestionsOutput(raw: unknown): ClarifyingQuestion[] {
  const items = Array.isArray(raw) ? raw : [];

  return items.map((item, index) => {
    const source = item && typeof item === "object" ? item : {};
    const question = previewText(String(Reflect.get(source, "question") ?? `问题 ${index + 1}`), 120) ?? `问题 ${index + 1}`;
    const rawId = String(Reflect.get(source, "id") ?? "");
    const type = normalizeQuestionType(Reflect.get(source, "type"));
    const options = toStringArray(Reflect.get(source, "options"), 6);
    const normalizedOptions = type === "text" ? undefined : options.length >= 2 ? options : ["更偏收益", "更偏稳定", "暂时不确定"];
    const suggested = Reflect.get(source, "suggestedAnswer");
    const suggestedAnswer = Array.isArray(suggested) ? toStringArray(suggested, 6) : typeof suggested === "string" ? suggested : undefined;

    return {
      id: /^[a-z][a-z0-9_]*$/i.test(rawId) ? rawId : buildQuestionId(question, index),
      question,
      type,
      options: normalizedOptions,
      required: Reflect.get(source, "required") !== false,
      purpose: previewText(String(Reflect.get(source, "purpose") ?? "补足最影响建议的条件"), 160) ?? "补足最影响建议的条件",
      helperText: previewText(String(Reflect.get(source, "helperText") ?? "回答最接近你真实处境的选项即可。"), 160) ?? "回答最接近你真实处境的选项即可。",
      placeholder:
        type === "text"
          ? previewText(String(Reflect.get(source, "placeholder") ?? "直接写最关键的一点就行"), 120)
          : undefined,
      suggestedAnswer,
      allowUnknown: Boolean(Reflect.get(source, "allowUnknown"))
    };
  });
}

export function normalizeFullReportOutput(raw: unknown, fallbackTiltReason: string): FullDecisionReport {
  const source = raw && typeof raw === "object" ? raw : {};
  const futurePathsRaw = Reflect.get(source, "futurePaths");
  const futurePaths = Array.isArray(futurePathsRaw) ? futurePathsRaw : [];
  const decisionTiltRaw = Reflect.get(source, "decisionTilt");
  const decisionTiltText = typeof decisionTiltRaw === "string" ? decisionTiltRaw : undefined;
  const coreBlockers = toStringArray(Reflect.get(source, "coreBlockers"), 5);

  return {
    headlineInsight:
      previewText(String(Reflect.get(source, "headlineInsight") ?? "你真正卡住的不是信息不够，而是还没把风险和收益摆平。"), 220) ??
      "你真正卡住的不是信息不够，而是还没把风险和收益摆平。",
    decisionTilt: {
      label:
        previewText(
          typeof decisionTiltRaw === "object"
            ? String(Reflect.get(decisionTiltRaw, "label") ?? "先做一次低风险验证")
            : decisionTiltText || "先做一次低风险验证",
          80
        ) ?? "先做一次低风险验证",
      confidence:
        typeof decisionTiltRaw === "object" ? clampConfidence(Reflect.get(decisionTiltRaw, "confidence")) : 0.68,
      reason:
        previewText(
          typeof decisionTiltRaw === "object"
            ? String(Reflect.get(decisionTiltRaw, "reason") ?? fallbackTiltReason)
            : decisionTiltText || fallbackTiltReason,
          260
        ) ?? fallbackTiltReason
    },
    coreBlockers:
      coreBlockers.length >= 2 ? coreBlockers.slice(0, 5) : [coreBlockers[0] || "关键约束还没有被量化", "你对最坏结果的承受边界还不够清楚"],
    futurePaths:
      futurePaths.length >= 3
        ? futurePaths.slice(0, 3).map((item, index) => normalizeDecisionPath(item, index))
        : [0, 1, 2].map((index) => normalizeDecisionPath(futurePaths[index] ?? `路径 ${index + 1}`, index)),
    nextAction: normalizeNextAction(Reflect.get(source, "nextAction")),
    closingLine:
      previewText(String(Reflect.get(source, "closingLine") ?? "先做小验证，再决定要不要加码。"), 180) ??
      "先做小验证，再决定要不要加码。"
  };
}
