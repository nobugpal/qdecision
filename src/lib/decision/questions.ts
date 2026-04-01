import { normalizeQuestionsOutput } from "@/lib/decision/normalize";
import { runStructuredTask, StructuredOutputError } from "@/lib/llm/client";
import { resolveDecisionLlmConfig } from "@/lib/llm/config";
import { buildQuestionsPrompt } from "@/lib/llm/prompts/generateQuestions";
import { ClarifyingQuestionSchema } from "@/lib/llm/schemas";
import { buildQuestionId, nowIso } from "@/lib/decision/utils";
import type { ClarifyingQuestion, DecisionClassification, DecisionLlmConfig, DecisionTelemetry } from "@/types/decision";
import { z } from "zod";

const ClarifyingQuestionsSchema = z.array(ClarifyingQuestionSchema).min(2).max(4);

const templateQuestions: Record<DecisionClassification["decisionType"], Omit<ClarifyingQuestion, "id">[]> = {
  start_or_not: [
    {
      question: "你最想从这件事里得到什么？",
      type: "single",
      options: ["更高回报", "更多成长", "更稳定", "先验证可行性"],
      required: true,
      purpose: "确认你真正追求的结果",
      helperText: "先抓最重要的目标，后面建议才不会跑偏。",
      suggestedAnswer: "先验证可行性",
      allowUnknown: false
    },
    {
      question: "你现在最卡的是哪种成本？",
      type: "single",
      options: ["时间成本", "金钱成本", "机会成本", "心理压力"],
      required: true,
      purpose: "识别最大阻力",
      helperText: "最大的阻力，往往决定第一步该怎么走。",
      suggestedAnswer: "时间成本",
      allowUnknown: false
    },
    {
      question: "这件事你愿意先试运行多久？",
      type: "single",
      options: ["7 天", "2 周", "1 个月", "3 个月"],
      required: true,
      purpose: "判断是否适合先做小规模验证",
      helperText: "先试运行，通常比直接永久决定更稳。",
      suggestedAnswer: "2 周",
      allowUnknown: false
    }
  ],
  quit_or_continue: [
    {
      question: "你继续做下去，最现实的收益是什么？",
      type: "single",
      options: ["收入或资源", "技能积累", "关系维持", "其实说不清"],
      required: true,
      purpose: "确认继续的真实价值",
      helperText: "把收益讲清楚，才知道值不值得继续扛。",
      suggestedAnswer: "技能积累",
      allowUnknown: true
    },
    {
      question: "如果现在停下来，你最舍不得的是什么？",
      type: "single",
      options: ["已经投入太多", "怕错过后续回报", "不想承认失败", "会影响别人"],
      required: true,
      purpose: "区分真实损失和沉没成本",
      helperText: "很多人停不下来，不是因为还值，而是因为舍不得。",
      suggestedAnswer: "已经投入太多",
      allowUnknown: false
    },
    {
      question: "你最多还愿意再给这件事多久？",
      type: "single",
      options: ["3 天", "2 周", "1 个月", "3 个月"],
      required: true,
      purpose: "判断是否适合设止损线",
      helperText: "不给时间边界，拖延会继续吃掉判断力。",
      suggestedAnswer: "2 周",
      allowUnknown: false
    }
  ],
  choose_between_options: [
    {
      question: "你这次最在意的标准是什么？",
      type: "single",
      options: ["长期收益", "当下稳定", "自由度", "风险更低"],
      required: true,
      purpose: "确认主排序标准",
      helperText: "没有排序标准，就只能在情绪里打转。",
      suggestedAnswer: "长期收益",
      allowUnknown: false
    },
    {
      question: "你最怕选错后失去什么？",
      type: "single",
      options: ["时间", "钱", "机会", "安全感"],
      required: true,
      purpose: "识别真实恐惧点",
      helperText: "你怕失去什么，往往比你想得到什么更能决定选择。",
      suggestedAnswer: "机会",
      allowUnknown: false
    },
    {
      question: "这两个选项更像哪种差异？",
      type: "single",
      options: ["一个更稳，一个上限更高", "一个更省资源，一个更耗资源", "一个更自由，一个更确定", "暂时还说不清"],
      required: true,
      purpose: "补足模型没有看到的具体差异",
      helperText: "先用最接近的一类差异回答，不用把两个选项完整展开。",
      suggestedAnswer: "一个更稳，一个上限更高",
      allowUnknown: true
    }
  ],
  act_now_or_wait: [
    {
      question: "你现在最担心的是哪种风险？",
      type: "single",
      options: ["现在做太早", "再等会错过时机", "资源不够", "自己状态不稳"],
      required: true,
      purpose: "判断主要风险来自行动还是拖延",
      helperText: "先认清怕什么，才知道该推进还是该缓一缓。",
      suggestedAnswer: "资源不够",
      allowUnknown: false
    },
    {
      question: "如果先等一段时间，你预计会获得什么？",
      type: "single",
      options: ["更多信息", "更多钱", "更稳定的安排", "其实不一定会多什么"],
      required: true,
      purpose: "检验等待是否真的有价值",
      helperText: "等待不是默认正确，得看能不能换来关键增益。",
      suggestedAnswer: "更多信息",
      allowUnknown: true
    },
    {
      question: "如果不做永久决定，你现在最能接受哪种试法？",
      type: "single",
      options: ["先试 1 次", "先试 7 天", "先补信息再动", "暂时说不清"],
      required: true,
      purpose: "寻找可执行的小步验证",
      helperText: "先选一个你最能接受的低风险版本，后面再把动作落细。",
      suggestedAnswer: "先试 7 天",
      allowUnknown: true
    }
  ],
  priority_order: [
    {
      question: "你当前最稀缺的资源是什么？",
      type: "single",
      options: ["时间", "精力", "钱", "专注度"],
      required: true,
      purpose: "确定排序依据",
      helperText: "资源最稀缺的地方，就是排序要围绕的地方。",
      suggestedAnswer: "时间",
      allowUnknown: false
    },
    {
      question: "哪件事如果再拖，会带来最大损失？",
      type: "single",
      options: ["机会损失", "现金流压力", "关系成本", "情绪负担"],
      required: true,
      purpose: "识别最高代价事项",
      helperText: "优先级不是看喜欢，而是看拖延代价。",
      suggestedAnswer: "机会损失",
      allowUnknown: false
    },
    {
      question: "接下来 7 天，你最多能推进几件大事？",
      type: "single",
      options: ["1 件", "2 件", "3 件", "4 件以上"],
      required: true,
      purpose: "限制目标数量，防止过载",
      helperText: "先收窄数量，排序才会有意义。",
      suggestedAnswer: "2 件",
      allowUnknown: false
    }
  ]
};

function normalizeQuestions(questions: ClarifyingQuestion[]): ClarifyingQuestion[] {
  const limited: ClarifyingQuestion[] = questions.slice(0, 4).map((question, index) => ({
    id: question.id || buildQuestionId(question.question, index),
    question: question.question,
    type: question.type,
    options: question.options,
    required: question.required ?? true,
    purpose: question.purpose,
    helperText: question.helperText,
    placeholder: question.placeholder,
    suggestedAnswer: question.suggestedAnswer,
    allowUnknown: question.allowUnknown
  }));

  const textCount = limited.filter((question) => question.type === "text").length;
  if (textCount <= 1) {
    return limited;
  }

  let textSeen = false;
  return limited.map((question): ClarifyingQuestion => {
    if (question.type !== "text") {
      return question;
    }

    if (!textSeen) {
      textSeen = true;
      return question;
    }

    return {
      ...question,
      type: "single",
      options: ["偏长期收益", "偏当下稳定", "偏降低风险", "偏减轻压力"],
      suggestedAnswer: "偏降低风险",
      placeholder: undefined
    };
  });
}

function fallbackQuestions(classification: DecisionClassification) {
  return templateQuestions[classification.decisionType].map((question, index) => ({
    id: buildQuestionId(question.question, index),
    ...question
  }));
}

export async function generateClarifyingQuestions(args: {
  rawText: string;
  classification: DecisionClassification;
  llmConfig?: DecisionLlmConfig;
}): Promise<{ data: ClarifyingQuestion[]; telemetry: DecisionTelemetry[] }> {
  const config = resolveDecisionLlmConfig(args.llmConfig);

  try {
    const result = await runStructuredTask({
      stage: "questions",
      provider: config.provider,
      model: config.fastModel,
      schema: ClarifyingQuestionsSchema,
      messages: buildQuestionsPrompt(args.rawText, args.classification),
      repairHint:
        '[{ "id": "question_1", "question": "", "type": "single", "options": ["A", "B"], "required": true, "purpose": "", "helperText": "" }]',
      preprocess: normalizeQuestionsOutput,
      temperature: 0.12,
      numPredict: 1300,
      repairModel: config.fastModel
    });

    return {
      data: normalizeQuestions(result.data as ClarifyingQuestion[]),
      telemetry: result.telemetry
    };
  } catch (error) {
    const telemetry: DecisionTelemetry[] =
      error instanceof StructuredOutputError
        ? error.telemetry
        : [
            {
              stage: "questions",
              model: config.fastModel,
              durationMs: 0,
              success: false,
              fixAttempts: 0,
              failureReason: error instanceof Error ? error.message : "Unknown error",
              createdAt: nowIso()
            }
          ];

    return {
      data: fallbackQuestions(args.classification),
      telemetry: [
        ...telemetry,
        {
          stage: "fallback",
          model: "local-templates",
          durationMs: 0,
          success: true,
          fixAttempts: 0,
          failureReason: "question fallback",
          createdAt: nowIso()
        } satisfies DecisionTelemetry
      ]
    };
  }
}
