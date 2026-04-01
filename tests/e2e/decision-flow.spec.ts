import { expect, test } from "@playwright/test";

const analyzeSession = {
  id: "session-1",
  rawText: "我要不要离职去做副业",
  preferredTone: "rational",
  classification: {
    decisionType: "quit_or_continue",
    domain: "career",
    urgency: "medium",
    emotions: ["焦虑"],
    goals: ["提升长期收益"],
    constraints: ["收入不能一下掉太多"],
    hiddenTensions: ["你表面在纠结辞不辞，实际更怕承担离职后的波动"],
    missingInfo: ["还能承受多久试错"],
    summary: "用户在继续打工和投入副业之间摇摆。"
  },
  questions: [
    {
      id: "goal",
      question: "你现在最想守住什么？",
      type: "single",
      options: ["现金流稳定", "更快成长", "更多自由"],
      required: true,
      purpose: "确认主要目标",
      helperText: "只选眼下最重要的一项。"
    },
    {
      id: "pressure",
      question: "现在最压着你的是什么？",
      type: "single",
      options: ["家里人的态度", "现金流风险", "怕错过机会"],
      required: true,
      purpose: "确认当前主导压力",
      helperText: "选让你最难动手的那个。"
    },
    {
      id: "timeline",
      question: "你最多还愿意试多久？",
      type: "single",
      options: ["2 周", "1 个月", "3 个月"],
      required: true,
      purpose: "确认止损线",
      helperText: "给自己一个明确边界。"
    }
  ],
  status: "questioned",
  createdAt: "2026-03-12T00:00:00.000Z",
  updatedAt: "2026-03-12T00:00:00.000Z",
  telemetry: []
};

const answeredSession = {
  ...analyzeSession,
  answers: [
    { questionId: "goal", answer: "现金流稳定" },
    { questionId: "pressure", answer: "现金流风险" },
    { questionId: "timeline", answer: "1 个月" }
  ],
  status: "answered",
  updatedAt: "2026-03-12T00:02:00.000Z"
};

const quickSession = {
  ...answeredSession,
  quickCard: {
    quickTilt: "先别直接离职，先做 7 天试运行。",
    coreConflict: "你更怕承担收入波动，而不是怕副业做不起来。",
    immediateAction: "把副业验证缩成 7 天，不做永久决定。"
  },
  status: "quick_ready",
  updatedAt: "2026-03-12T00:03:00.000Z"
};

const fullSession = {
  ...quickSession,
  fullReport: {
    headlineInsight: "你现在真正需要的不是辞职，而是一个可逆试验。",
    decisionTilt: {
      label: "先试运行，再决定要不要离职",
      confidence: 0.81,
      reason: "你当前的硬约束明显偏现金流稳定，但内心目标又偏长期成长。"
    },
    coreBlockers: ["收入波动边界没有量化", "还没有明确止损线", "容易用情绪替代判断"],
    futurePaths: [
      {
        lane: "high_risk",
        title: "立即离职版",
        outlook: "最快验证副业潜力",
        shortTerm: "自由度高，但压力也最大",
        longTermCost: "如果判断错了，现金流和心态都会被放大冲击。",
        risk: "现金流波动会立刻放大",
        bestFor: "储备充足的人",
        firstStep: "先写下你最多能承受多久没有稳定收入。"
      },
      {
        lane: "recommended",
        title: "试运行版",
        outlook: "最稳，也最适合你当前约束",
        shortTerm: "边工作边验证副业真实转化",
        longTermCost: "会慢一点，但能显著降低后悔和误判概率。",
        risk: "进度会慢一点",
        bestFor: "想降低后悔概率的人",
        firstStep: "把试运行周期、投入上限和退出条件写下来。"
      },
      {
        lane: "conservative",
        title: "暂缓版",
        outlook: "短期最安全",
        shortTerm: "先补齐成本和时间测算",
        longTermCost: "如果没有明确时间边界，很容易继续拖延。",
        risk: "如果没有边界，很容易继续拖",
        bestFor: "资源特别紧的人",
        firstStep: "先补一条最缺的事实，再定一个重新判断日期。"
      }
    ],
    nextAction: {
      within24h: "把最低生活成本和副业最小验证方案写下来。",
      within7d: "执行一轮 7 天试运行，并记录投入、转化和压力感。"
    },
    closingLine: "先做可逆的小决定，再决定要不要下更大的注。"
  },
  status: "full_ready",
  updatedAt: "2026-03-12T00:04:00.000Z"
};

test.beforeEach(async ({ page }) => {
  await page.route("**/api/health", async (route) => {
    await route.fulfill({
      json: {
        ok: true,
        ollamaOnline: true,
        selectedModelsAvailable: true,
        fastModel: "glm-4.7-flash:latest",
        deepModel: "qwen3.5:35b",
        availableModels: ["glm-4.7-flash:latest", "qwen3.5:35b"],
        databaseConnected: true
      }
    });
  });
});

test("runs from home to full report and feedback", async ({ page }) => {
  let currentSession = analyzeSession;
  let answerRequestBody: unknown = null;

  await page.route("**/api/decision/start", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 250));
    await route.fulfill({
      json: {
        sessionId: "session-1",
        classification: analyzeSession.classification,
        questions: analyzeSession.questions,
        session: analyzeSession
      }
    });
  });

  await page.route("**/api/decision/session/session-1", async (route) => {
    await route.fulfill({
      json: {
        session: currentSession
      }
    });
  });

  await page.route("**/api/decision/answer", async (route) => {
    answerRequestBody = route.request().postDataJSON();
    currentSession = answeredSession;
    await route.fulfill({
      json: {
        success: true,
        session: answeredSession
      }
    });
  });

  await page.route("**/api/decision/quick", async (route) => {
    currentSession = quickSession;
    await route.fulfill({
      json: {
        session: quickSession,
        quickCard: quickSession.quickCard
      }
    });
  });

  await page.route("**/api/decision/full", async (route) => {
    currentSession = fullSession;
    await route.fulfill({
      json: {
        session: fullSession,
        fullReport: fullSession.fullReport
      }
    });
  });

  await page.route("**/api/decision/retone", async (route) => {
    await route.fulfill({
      json: {
        success: true,
        session: {
          ...fullSession,
          preferredTone: "direct"
        },
        fullReport: {
          ...fullSession.fullReport,
          closingLine: "别空转，先验证。"
        }
      }
    });
  });

  await page.route("**/api/feedback", async (route) => {
    await route.fulfill({
      json: {
        success: true,
        feedback: {
          id: "feedback-1",
          sessionId: "session-1",
          rating: "very_understood",
          createdAt: "2026-03-12T00:05:00.000Z"
        }
      }
    });
  });

  await page.route("**/api/decision/history", async (route) => {
    await route.fulfill({
      json: {
        sessions: [fullSession]
      }
    });
  });

  await page.goto("/");

  await page.getByRole("textbox").fill("我要不要离职去做副业");
  await page.getByRole("button", { name: "找出真正卡点" }).click();

  await expect(page.getByRole("heading", { name: "推演已经开始" })).toBeVisible();
  await expect(page.getByText("稳定 vs 试错")).toBeVisible();
  await expect(page.getByText("你表面在选去留，实际更怕的是切断稳定收入后要独自扛风险。")).toBeVisible();

  await expect(page.getByRole("heading", { name: "你现在最想守住什么？" })).toBeVisible();
  await page.getByRole("button", { name: "现金流稳定" }).click();

  await expect(page.getByRole("heading", { name: "现在最压着你的是什么？" })).toBeVisible();
  await page.getByRole("button", { name: "现金流风险" }).click();

  await expect(page.getByRole("heading", { name: "你最多还愿意试多久？" })).toBeVisible();
  await page.getByRole("button", { name: "1 个月" }).click();

  await expect(page.getByRole("heading", { name: "你现在真正需要的不是辞职，而是一个可逆试验。" })).toBeVisible();
  await expect(page.getByText("先做可逆的小决定，再决定要不要下更大的注。")).toBeVisible();
  await expect(page.getByRole("heading", { name: "为什么会是这个判断" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "未来路径" })).toBeVisible();
  expect(answerRequestBody).toEqual({
    sessionId: "session-1",
    answers: [
      { questionId: "goal", answer: "现金流稳定" },
      { questionId: "pressure", answer: "现金流风险" },
      { questionId: "timeline", answer: "1 个月" }
    ]
  });

  await page.getByRole("button", { name: "非常懂我" }).click();
  await expect(page.getByText("反馈已记录")).toBeVisible();

  await page.getByRole("navigation").getByRole("link", { name: "历史" }).click();
  await expect(page.getByRole("heading", { name: "我要不要离职去做副业" })).toBeVisible();
});
