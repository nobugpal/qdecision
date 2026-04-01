"use client";

import { AlertTriangle, ClockFading } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

import { AppHeader } from "@/components/common/app-header";
import { LoadingPulse } from "@/components/common/loading-pulse";
import { DetailAccordion } from "@/components/result/detail-accordion";
import { FeedbackBar } from "@/components/result/feedback-bar";
import { ClosingLineCard } from "@/components/result/closing-line-card";
import { FuturePathTree } from "@/components/result/future-path-tree";
import { JudgmentBoundaryCard } from "@/components/result/judgment-boundary-card";
import { ResultActionCard } from "@/components/result/result-action-card";
import { ResultHero } from "@/components/result/result-hero";
import { WhyThisJudgment } from "@/components/result/why-this-judgment";
import { deriveDecisionBiases } from "@/lib/decision/live-preview";
import { fetchJson } from "@/lib/http";
import type { FullDecisionResponse, QuickDecisionResponse, SessionResponse } from "@/types/api";
import type { DecisionSession } from "@/types/decision";

type ResultExperienceProps = {
  sessionId: string;
};

const domainLabels = {
  career: "职业决策",
  relationship: "关系决策",
  learning: "学习选择",
  purchase: "高成本选择",
  life_choice: "人生选择",
  project: "项目判断",
  other: "关键抉择"
} as const;

const urgencyLabels = {
  low: "低紧迫",
  medium: "中等紧迫",
  high: "高紧迫"
} as const;

function uniqueText(items: Array<string | undefined>) {
  const seen = new Set<string>();
  return items.filter((item): item is string => {
    if (!item) {
      return false;
    }

    const normalized = item.trim();
    if (!normalized || seen.has(normalized)) {
      return false;
    }

    seen.add(normalized);
    return true;
  });
}

function buildEvidenceChain(session: DecisionSession, quickConflict?: string) {
  const answeredPairs = (session.answers ?? [])
    .map((answer) => {
      const question = session.questions?.find((item) => item.id === answer.questionId)?.question;
      const rendered = Array.isArray(answer.answer) ? answer.answer.join(" / ") : answer.answer;
      return question && rendered ? `你把“${question}”回答成了“${rendered}”` : undefined;
    })
    .filter((item): item is string => Boolean(item));

  return uniqueText([quickConflict, session.classification?.summary, ...answeredPairs]).slice(0, 3);
}

function buildMissCases(session: DecisionSession, confidence: number) {
  const missCases = uniqueText([
    ...(session.classification?.missingInfo ?? []).slice(0, 2).map((item) => `如果“${item}”和真实情况差别很大，这个判断需要调整。`),
    confidence < 0.68 ? "当前信息更适合做初步收束，不适合直接当作最终定案。" : undefined,
    session.classification?.emotions.length ? "如果你现在的情绪强度远高于平时，结论里对风险的感受可能被放大了。" : undefined
  ]);

  return missCases.length > 0 ? missCases : ["如果你还没说出最关键的事实变化，这个判断需要重新校准。"];
}

export function ResultExperience({ sessionId }: ResultExperienceProps) {
  const quickTriggered = useRef(false);
  const fullTriggered = useRef(false);
  const [session, setSession] = useState<DecisionSession | null>(null);
  const [loadingMessage, setLoadingMessage] = useState("我已经抓到你问题里的核心矛盾了，正在读取会话。");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const biasInsights = useMemo(() => (session ? deriveDecisionBiases(session) : []), [session]);

  useEffect(() => {
    if (!sessionId) {
      setLoadError("缺少会话编号。请从首页重新开始。");
      setIsLoading(false);
      return;
    }

    let cancelled = false;

    const loadSession = async () => {
      try {
        const payload = await fetchJson<SessionResponse>(`/api/decision/session/${sessionId}`, {
          cache: "no-store"
        });

        if (!payload.session) {
          throw new Error("没有找到这个会话。");
        }

        if (!cancelled) {
          setSession(payload.session);
        }
      } catch (nextError) {
        if (!cancelled) {
          setLoadError(nextError instanceof Error ? nextError.message : "加载失败");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadSession();

    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  useEffect(() => {
    if (!session || quickTriggered.current || session.quickCard || !(session.answers?.length)) {
      return;
    }

    quickTriggered.current = true;
    setGenerationError(null);
    setLoadingMessage("我已经抓到你现在最核心的矛盾了，正在生成快速判断卡。");

    void (async () => {
      try {
        const payload = await fetchJson<QuickDecisionResponse>("/api/decision/quick", {
          method: "POST",
          body: JSON.stringify({
            sessionId: session.id
          })
        });

        setSession(payload.session);
      } catch (nextError) {
        quickTriggered.current = false;
        setGenerationError(nextError instanceof Error ? nextError.message : "快速卡生成失败");
      }
    })();
  }, [session]);

  useEffect(() => {
    if (!session || fullTriggered.current || !session.quickCard || session.fullReport) {
      return;
    }

    fullTriggered.current = true;
    setGenerationError(null);
    setLoadingMessage("正在补全三条未来路径和最小行动建议。");

    void (async () => {
      try {
        const payload = await fetchJson<FullDecisionResponse>("/api/decision/full", {
          method: "POST",
          body: JSON.stringify({
            sessionId: session.id
          })
        });

        setSession(payload.session);
      } catch (nextError) {
        fullTriggered.current = false;
        setGenerationError(nextError instanceof Error ? nextError.message : "完整报告生成失败");
      }
    })();
  }, [session]);

  if (isLoading) {
    return (
      <main className="min-h-screen bg-hero-glow px-4 py-6 md:px-6 lg:px-10">
        <div className="mx-auto max-w-[1480px] animate-float-in">
          <AppHeader />
          <LoadingPulse className="skeleton-wave h-[260px]" />
        </div>
      </main>
    );
  }

  if (loadError || !session) {
    return (
      <main className="min-h-screen bg-hero-glow px-4 py-6 md:px-6 lg:px-10">
        <div className="mx-auto max-w-[1480px] animate-float-in">
          <AppHeader />
          <section className="panel p-8">
            <div className="flex items-center gap-3 text-ember">
              <AlertTriangle className="h-5 w-5" />
              <h1 className="text-2xl font-semibold">结果页暂时打不开</h1>
            </div>
            <p className="mt-4 text-sm leading-7 text-ink/72">{loadError ?? "会话不存在。请重新开始一次决策。"}</p>
            <Link href="/" className="button-primary mt-6 inline-flex">
              回到首页
            </Link>
          </section>
        </div>
      </main>
    );
  }

  const classification = session.classification;
  const quickCard = session.quickCard;
  const fullReport = session.fullReport;
  const heroTags = uniqueText([
    classification ? domainLabels[classification.domain] : undefined,
    classification ? urgencyLabels[classification.urgency] : undefined,
    biasInsights[0]?.label
  ]).slice(0, 3);
  const judgmentReasons = uniqueText([
    quickCard?.coreConflict,
    fullReport?.decisionTilt.reason,
    ...(fullReport?.coreBlockers ?? []),
    classification?.hiddenTensions?.[0],
    biasInsights[0]?.description
  ]).slice(0, 3);
  const evidenceChain = buildEvidenceChain(session, quickCard?.coreConflict);
  const missCases = buildMissCases(session, fullReport?.decisionTilt.confidence ?? 0.68);
  const basis = uniqueText([classification?.summary, ...(classification?.hiddenTensions ?? []).slice(0, 2)]);
  const answers = (session.answers ?? []).map((answer) => ({
    question: session.questions?.find((item) => item.id === answer.questionId)?.question ?? answer.questionId,
    answer: Array.isArray(answer.answer) ? answer.answer.join(" / ") : answer.answer
  }));
  const futureTreeBranches =
    fullReport?.futurePaths.map((path, index) => ({
      id: `path-${index + 1}`,
      lane: path.lane,
      title: path.title,
      shortOutcome: path.outlook,
      detail: {
        shortTerm: path.shortTerm,
        longTermCost: path.longTermCost,
        risk: path.risk,
        bestFor: path.bestFor,
        firstStep: path.firstStep
      }
    })) ?? [];

  return (
    <main className="min-h-screen bg-hero-glow px-4 py-6 md:px-6 lg:px-10">
      <div className="mx-auto max-w-[980px] animate-float-in">
        <AppHeader />

        <div className="space-y-6">
          {quickCard ? (
            <section id="result-judgment">
              <ResultHero
                title={fullReport?.headlineInsight ?? quickCard.quickTilt}
                summary={fullReport?.decisionTilt.reason ?? quickCard.coreConflict}
                tags={heroTags}
                stanceLabel={fullReport?.decisionTilt.label}
                confidence={fullReport?.decisionTilt.confidence}
                nextStep={fullReport?.nextAction.within24h}
              />
            </section>
          ) : (
            <LoadingPulse className="skeleton-wave h-[260px]" />
          )}

          {fullReport ? <ClosingLineCard closingLine={fullReport.closingLine} /> : null}

          {quickCard && !fullReport ? (
            <section className="panel p-6">
              <div className="flex items-center gap-3 text-ink/72">
                <ClockFading className="h-5 w-5 text-ember" />
                <p className="text-sm font-medium">{loadingMessage}</p>
              </div>
              <div className="mt-5 grid gap-4">
                <LoadingPulse className="skeleton-wave h-[140px]" />
                <LoadingPulse className="skeleton-wave h-[220px]" />
              </div>
            </section>
          ) : null}

          {generationError ? (
            <section className="panel p-6">
              <div className="flex items-center gap-3 text-ember">
                <AlertTriangle className="h-5 w-5" />
                <h3 className="text-xl font-semibold text-ink">生成过程遇到问题</h3>
              </div>
              <p className="mt-4 text-sm leading-7 text-ink/72">{generationError}</p>
              <button
                type="button"
                className="button-secondary mt-5"
                onClick={() => {
                  setGenerationError(null);
                  if (!session.quickCard) {
                    quickTriggered.current = false;
                  } else {
                    fullTriggered.current = false;
                  }
                  setSession((prev) => (prev ? { ...prev } : prev));
                }}
              >
                重试生成
              </button>
            </section>
          ) : null}

          {fullReport ? (
            <>
              <section className="flex flex-wrap gap-3 rounded-[24px] bg-white/72 px-4 py-4 text-sm text-ink/68">
                <a href="#result-judgment" className="rounded-full bg-[#fff8ee] px-4 py-2 font-semibold text-ink">
                  判断
                </a>
                <a href="#result-why" className="rounded-full bg-[#fff8ee] px-4 py-2 font-semibold text-ink">
                  依据
                </a>
                <a href="#result-action" className="rounded-full bg-[#fff8ee] px-4 py-2 font-semibold text-ink">
                  行动
                </a>
                <a href="#future-paths" className="rounded-full bg-[#fff8ee] px-4 py-2 font-semibold text-ink">
                  路径
                </a>
                <a href="#result-details" className="rounded-full bg-[#fff8ee] px-4 py-2 font-semibold text-ink">
                  细节
                </a>
              </section>
              <section id="result-why">
                <WhyThisJudgment reasons={judgmentReasons} />
              </section>
              <section id="result-action">
                <ResultActionCard
                  primaryStep={quickCard?.immediateAction ?? fullReport.nextAction.within24h}
                  within24h={fullReport.nextAction.within24h}
                  within7d={fullReport.nextAction.within7d}
                  reminderLine={fullReport.closingLine}
                  recalibrateHref={`/analyze?sessionId=${session.id}&mode=retry`}
                  futureHref="#future-paths"
                />
              </section>
              <JudgmentBoundaryCard
                confidence={fullReport.decisionTilt.confidence}
                basedOn={evidenceChain}
                missCases={missCases}
              />
              <FuturePathTree rootLabel={fullReport.decisionTilt.label} branches={futureTreeBranches} />
              <section id="result-details">
                <DetailAccordion
                  biasChecks={biasInsights.map((item) => ({
                    title: item.label,
                    level: item.severity,
                    description: item.description
                  }))}
                  blockers={fullReport.coreBlockers}
                  basis={basis}
                  rawText={session.rawText}
                  answers={answers}
                  nextAction={fullReport.nextAction}
                />
              </section>
              <FeedbackBar sessionId={session.id} />
            </>
          ) : null}
        </div>
      </div>
    </main>
  );
}
