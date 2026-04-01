import { normalizeClassificationOutput } from "@/lib/decision/normalize";
import { runStructuredTask, StructuredOutputError } from "@/lib/llm/client";
import { resolveDecisionLlmConfig } from "@/lib/llm/config";
import { buildClassifyPrompt } from "@/lib/llm/prompts/classify";
import { DecisionClassificationSchema } from "@/lib/llm/schemas";
import { dedupeStrings, nowIso } from "@/lib/decision/utils";
import type { DecisionClassification, DecisionLlmConfig, DecisionTelemetry } from "@/types/decision";

function includesAny(rawText: string, keywords: string[]) {
  return keywords.some((keyword) => rawText.includes(keyword));
}

function classifyDomain(rawText: string): DecisionClassification["domain"] {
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

function classifyType(rawText: string): DecisionClassification["decisionType"] {
  if (includesAny(rawText, ["还是", "选 A 还是 B", "选a还是b", "二选一", "哪个好", "选择哪个"])) {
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

function classifyUrgency(rawText: string): DecisionClassification["urgency"] {
  if (includesAny(rawText, ["今天", "马上", "尽快", "这周", "月底", "明天"])) {
    return "high";
  }
  if (includesAny(rawText, ["最近", "这个月", "接下来"])) {
    return "medium";
  }
  return "low";
}

function extractSignals(rawText: string) {
  const emotions = dedupeStrings(
    [
      includesAny(rawText, ["纠结", "犹豫"]) ? "犹豫" : "",
      includesAny(rawText, ["怕", "担心", "焦虑"]) ? "焦虑" : "",
      includesAny(rawText, ["后悔"]) ? "怕后悔" : "",
      includesAny(rawText, ["累", "压抑"]) ? "疲惫" : ""
    ].filter(Boolean)
  );

  const constraints = dedupeStrings(
    [
      includesAny(rawText, ["钱", "预算", "贵"]) ? "预算有限" : "",
      includesAny(rawText, ["时间", "没空", "来不及"]) ? "时间有限" : "",
      includesAny(rawText, ["家里", "父母", "家人"]) ? "家人态度会影响决定" : "",
      includesAny(rawText, ["稳定", "风险"]) ? "在稳定和风险之间拉扯" : ""
    ].filter(Boolean)
  );

  const goals = dedupeStrings(
    [
      includesAny(rawText, ["成长", "长期", "以后"]) ? "争取长期收益" : "",
      includesAny(rawText, ["稳定", "安全"]) ? "保持稳定" : "",
      includesAny(rawText, ["赚钱", "收入"]) ? "提升收入" : "",
      includesAny(rawText, ["轻松", "舒服"]) ? "降低心理负担" : ""
    ].filter(Boolean)
  );

  return {
    emotions: emotions.length > 0 ? emotions : ["纠结"],
    constraints,
    goals: goals.length > 0 ? goals : ["做出更不后悔的决定"]
  };
}

function fallbackClassification(rawText: string): DecisionClassification {
  const type = classifyType(rawText);
  const domain = classifyDomain(rawText);
  const urgency = classifyUrgency(rawText);
  const signals = extractSignals(rawText);

  return {
    decisionType: type,
    domain,
    urgency,
    emotions: signals.emotions,
    goals: signals.goals,
    constraints: signals.constraints,
    hiddenTensions: dedupeStrings([
      "用户表面在选路径，实际在比较风险承受能力",
      type === "quit_or_continue" ? "继续投入的沉没成本在影响判断" : "",
      type === "choose_between_options" ? "用户更怕选错后的后果，而不只是选项本身" : ""
    ]),
    missingInfo: dedupeStrings([
      "最在意的结果是什么",
      "最不能承受的代价是什么",
      urgency === "high" ? "这次决定的真实时间窗口" : "是否可以先做低风险试运行"
    ]),
    summary: `用户在${type}类型问题上犹豫，重点受${signals.goals[0]}和${signals.constraints[0] || "不确定性"}影响。`
  };
}

export async function classifyDecision(rawText: string, llmConfig?: DecisionLlmConfig): Promise<{
  data: DecisionClassification;
  telemetry: DecisionTelemetry[];
}> {
  const config = resolveDecisionLlmConfig(llmConfig);

  try {
    return await runStructuredTask({
      stage: "classify",
      provider: config.provider,
      model: config.fastModel,
      schema: DecisionClassificationSchema,
      messages: buildClassifyPrompt(rawText),
      repairHint:
        '{ "decisionType": "start_or_not", "domain": "career", "urgency": "medium", "emotions": [], "goals": [], "constraints": [], "hiddenTensions": [], "missingInfo": [], "summary": "" }',
      preprocess: (value) => normalizeClassificationOutput(value, rawText),
      temperature: 0.1,
      numPredict: 900,
      repairModel: config.fastModel
    });
  } catch (error) {
    const telemetry: DecisionTelemetry[] =
      error instanceof StructuredOutputError
        ? error.telemetry
        : [
            {
              stage: "classify",
              model: config.fastModel,
              durationMs: 0,
              success: false,
              fixAttempts: 0,
              failureReason: error instanceof Error ? error.message : "Unknown error",
              createdAt: nowIso()
            }
          ];

    return {
      data: DecisionClassificationSchema.parse(fallbackClassification(rawText)),
      telemetry: [
        ...telemetry,
        {
          stage: "fallback",
          model: "local-rules",
          durationMs: 0,
          success: true,
          fixAttempts: 0,
          failureReason: "classification fallback",
          createdAt: nowIso()
        } satisfies DecisionTelemetry
      ]
    };
  }
}
