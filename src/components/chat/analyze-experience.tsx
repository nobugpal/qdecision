"use client";

import { AlertTriangle, ClipboardList, FilePenLine, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { AppHeader } from "@/components/common/app-header";
import { AnalyzeTransition } from "@/components/chat/analyze-transition";
import { LoadingPulse } from "@/components/common/loading-pulse";
import { SectionTitle } from "@/components/common/section-title";
import { ClarifyingQuestionCard } from "@/components/chat/clarifying-question-card";
import { ProgressHint } from "@/components/chat/progress-hint";
import { deriveLiveDecisionPreview } from "@/lib/decision/live-preview";
import { fetchJson } from "@/lib/http";
import { readModelPreferences } from "@/lib/model-preferences";
import { clearStartDraft, readStartDraft } from "@/lib/start-draft";
import type { AnswerDecisionResponse, SessionResponse, StartDecisionResponse } from "@/types/api";
import type { ClarifyingAnswer, DecisionSession } from "@/types/decision";

type AnalyzeExperienceProps = {
  sessionId: string;
  mode?: string;
};

type StoredDraft = {
  answers: Record<string, string | string[]>;
  currentIndex: number;
};

function draftKey(sessionId: string) {
  return `qdecision.analyze.${sessionId}`;
}

function answersToMap(answers: ClarifyingAnswer[]) {
  return Object.fromEntries(answers.map((answer) => [answer.questionId, answer.answer]));
}

function mapToAnswers(session: DecisionSession, answerMap: Record<string, string | string[]>) {
  return (session.questions ?? [])
    .filter((question) => {
      const value = answerMap[question.id];
      return Array.isArray(value) ? value.length > 0 : Boolean(value?.trim());
    })
    .map((question) => ({
      questionId: question.id,
      answer: answerMap[question.id]
    }));
}

function normalizeSuggested(value: string | string[] | undefined, isMulti: boolean) {
  if (Array.isArray(value)) {
    return value;
  }

  if (isMulti) {
    return value ? [value] : ["暂时不确定"];
  }

  return value || "暂时不确定";
}

async function prewarmDecision(sessionId: string) {
  try {
    await fetchJson("/api/decision/quick", {
      method: "POST",
      body: JSON.stringify({ sessionId })
    });

    await fetchJson("/api/decision/full", {
      method: "POST",
      body: JSON.stringify({ sessionId })
    });
  } catch {
    // Ignore prewarm failures and let the result page render its own recovery flow.
  }
}

export function AnalyzeExperience({ sessionId, mode }: AnalyzeExperienceProps) {
  const router = useRouter();
  const autoAdvanceTimerRef = useRef<number | null>(null);
  const submittingRef = useRef(false);
  const answersRef = useRef<Record<string, string | string[]>>({});
  const [session, setSession] = useState<DecisionSession | null>(null);
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [bootStepIndex, setBootStepIndex] = useState(0);
  const [pendingStartText, setPendingStartText] = useState<string | undefined>();
  const [isPending, startTransition] = useTransition();
  const pendingPreview = useMemo(() => deriveLiveDecisionPreview(pendingStartText ?? ""), [pendingStartText]);

  useEffect(() => {
    let cancelled = false;
    let stepTimer: number | null = null;

    const load = async () => {
      try {
        if (!sessionId && mode === "start") {
          const draft = readStartDraft();
          if (!draft?.rawText) {
            throw new Error("没有找到待开始的问题。请回到首页重新输入。");
          }

          setPendingStartText(draft.rawText);
          stepTimer = window.setInterval(() => {
            setBootStepIndex((current) => Math.min(current + 1, 3));
          }, 900);

          const payload = await fetchJson<StartDecisionResponse>("/api/decision/start", {
            method: "POST",
            body: JSON.stringify({
              rawText: draft.rawText,
              llmConfig: readModelPreferences() ?? undefined
            })
          });

          if (cancelled) {
            return;
          }

          if (stepTimer) {
            window.clearInterval(stepTimer);
            stepTimer = null;
          }
          clearStartDraft();
          setSession(payload.session);
          setAnswers({});
          answersRef.current = {};
          setCurrentIndex(0);
          setIsLoading(false);
          window.history.replaceState(window.history.state, "", `/analyze?sessionId=${payload.sessionId}`);
          return;
        }

        if (!sessionId) {
          throw new Error("缺少会话编号。请从首页重新开始。");
        }

        const payload = await fetchJson<SessionResponse>(`/api/decision/session/${sessionId}`, {
          cache: "no-store"
        });

        if (!payload.session) {
          throw new Error("没有找到这个决策会话。");
        }

        if (!cancelled) {
          const sessionData = payload.session;

          if ((sessionData.answers?.length ?? 0) > 0 && mode !== "retry") {
            router.replace(`/result/${sessionId}`);
            return;
          }

          const rawDraft = window.localStorage.getItem(draftKey(sessionId));
          const storedDraft = rawDraft ? (JSON.parse(rawDraft) as StoredDraft) : null;
          const sessionAnswers = answersToMap(sessionData.answers ?? []);
          const nextAnswers = mode === "retry" ? sessionAnswers : (storedDraft?.answers ?? sessionAnswers);

          setSession(sessionData);
          setAnswers(nextAnswers);
          answersRef.current = nextAnswers;
          setCurrentIndex(
            mode === "retry" ? 0 : Math.min(storedDraft?.currentIndex ?? Object.keys(sessionAnswers).length, (sessionData.questions?.length ?? 1) - 1)
          );
        }
      } catch (nextError) {
        if (stepTimer) {
          window.clearInterval(stepTimer);
          stepTimer = null;
        }
        if (!cancelled) {
          setError(nextError instanceof Error ? nextError.message : "加载失败");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
      if (stepTimer) {
        window.clearInterval(stepTimer);
      }
      if (autoAdvanceTimerRef.current) {
        window.clearTimeout(autoAdvanceTimerRef.current);
      }
    };
  }, [mode, router, sessionId]);

  useEffect(() => {
    if (!session) {
      return;
    }

    window.localStorage.setItem(
      draftKey(session.id),
      JSON.stringify({
        answers,
        currentIndex
      } satisfies StoredDraft)
    );
  }, [answers, currentIndex, session]);

  const updateAnswers = (questionId: string, value: string | string[]) => {
    const nextAnswers = {
      ...answersRef.current,
      [questionId]: value
    };

    answersRef.current = nextAnswers;
    setAnswers(nextAnswers);

    return nextAnswers;
  };

  const questions = session?.questions ?? [];
  const currentQuestion = questions[currentIndex];

  const submitAnswers = (answerMap = answersRef.current) => {
    if (!session || submittingRef.current) {
      return;
    }

    submittingRef.current = true;
    setError(null);
    startTransition(() => {
      void (async () => {
        try {
          const endpoint = mode === "retry" ? "/api/decision/retry" : "/api/decision/answer";
          const payload = await fetchJson<AnswerDecisionResponse>(endpoint, {
            method: "POST",
            body: JSON.stringify({
              sessionId: session.id,
              answers: mapToAnswers(session, answerMap)
            })
          });

          setSession(payload.session);
          window.localStorage.removeItem(draftKey(session.id));
          if (mode !== "retry") {
            void prewarmDecision(session.id);
          }
          router.push(`/result/${session.id}`);
        } catch (nextError) {
          setError(nextError instanceof Error ? nextError.message : "提交失败");
          submittingRef.current = false;
        }
      })();
    });
  };

  if (isLoading) {
    if (mode === "start" && !sessionId) {
      return <AnalyzeTransition rawText={pendingStartText} stepIndex={bootStepIndex} preview={pendingPreview} />;
    }

    return (
      <main className="min-h-screen bg-hero-glow px-4 py-6 md:px-6 lg:px-10">
        <div className="mx-auto max-w-[1480px] animate-float-in">
          <AppHeader />
          <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            <LoadingPulse className="skeleton-wave h-[520px]" />
            <LoadingPulse className="skeleton-wave h-[520px]" />
          </div>
        </div>
      </main>
    );
  }

  if (error || !session || !currentQuestion) {
    const inputGuardTriggered = Boolean(error?.includes("聊天记录") || error?.includes("命令回显") || error?.includes("待决策的问题"));

    return (
      <main className="min-h-screen bg-hero-glow px-4 py-6 md:px-6 lg:px-10">
        <div className="mx-auto max-w-[1480px] animate-float-in">
          <AppHeader />
          <section className="panel p-8">
            <div className="flex items-center gap-3 text-ember">
              <AlertTriangle className="h-5 w-5" />
              <h1 className="text-2xl font-semibold">{inputGuardTriggered ? "先把问题说成一个决定" : "追问页暂时打不开"}</h1>
            </div>
            <p className="mt-4 text-sm leading-7 text-ink/72">{error ?? "当前没有可用问题。请返回首页重新开始。"}</p>
            {inputGuardTriggered ? (
              <div className="mt-5 rounded-[24px] bg-[#fff8ee] px-5 py-4 text-sm leading-7 text-ink/72">
                直接写成一句你在犹豫什么，比如：我要不要继续和 bigone 沟通？ 或 我要不要继续这个合作，还是及时止损？
              </div>
            ) : null}
            <Link href="/" className="button-primary mt-6 inline-flex">
              回到首页
            </Link>
          </section>
        </div>
      </main>
    );
  }

  const currentAnswer = answers[currentQuestion.id];
  const answeredPairs = mapToAnswers(session, answers);
  const mobileSummary = session.classification?.hiddenTensions?.[0] ?? session.classification?.summary;
  const clarifyLabel =
    currentIndex >= questions.length - 1
      ? "答完这一题，我会直接收束成判断和行动。"
      : currentIndex >= Math.max(questions.length - 2, 0)
        ? "再确认这一层变量，主要分歧就能收窄。"
        : "先把最会改变结论的变量筛出来，再继续往下。";

  return (
    <main className="min-h-screen bg-hero-glow px-4 py-6 md:px-6 lg:px-10">
      <div className="mx-auto max-w-[1480px] animate-float-in">
        <AppHeader />
        <div className="grid gap-6 lg:grid-cols-[1.08fr_0.92fr]">
          <div className="space-y-5">
            <SectionTitle
              eyebrow="Analyze"
              title="我只问会改变结论的几个问题"
              description="不用答得漂亮。这里的每个问题都只为一件事服务：让最后的建议更像在说你的真实处境。"
              icon={<FilePenLine className="h-5 w-5" />}
            />
            <ProgressHint current={currentIndex + 1} total={questions.length} />
            <section className="panel p-5 lg:hidden">
              <div className="text-xs font-semibold uppercase tracking-[0.18em] text-ink/46">Instant Summary</div>
              <p className="mt-3 text-lg font-semibold leading-8 text-ink">
                {mobileSummary ?? "我会先抓住真正会改变建议方向的变量。"}
              </p>
              <p className="mt-3 text-sm leading-7 text-ink/68">{clarifyLabel}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-full bg-[#fff8ee] px-3 py-1 text-xs font-semibold text-ink/70">
                  已回答 {answeredPairs.length} / {questions.length}
                </span>
                <span className="rounded-full bg-white/84 px-3 py-1 text-xs font-semibold text-ink/70">单屏一问，选完直接前进</span>
              </div>
            </section>
            <ClarifyingQuestionCard
              question={currentQuestion}
              answer={currentAnswer}
              index={currentIndex}
              total={questions.length}
              onAnswerChange={(value) => {
                if (autoAdvanceTimerRef.current) {
                  window.clearTimeout(autoAdvanceTimerRef.current);
                }

                const nextAnswers = updateAnswers(currentQuestion.id, value);

                if (currentQuestion.type === "single") {
                  autoAdvanceTimerRef.current = window.setTimeout(() => {
                    if (currentIndex === questions.length - 1) {
                      submitAnswers(nextAnswers);
                    } else {
                      setCurrentIndex((prev) => Math.min(prev + 1, questions.length - 1));
                    }
                    autoAdvanceTimerRef.current = null;
                  }, 140);
                }
              }}
              onBack={() => {
                if (autoAdvanceTimerRef.current) {
                  window.clearTimeout(autoAdvanceTimerRef.current);
                  autoAdvanceTimerRef.current = null;
                }

                setCurrentIndex((prev) => Math.max(prev - 1, 0));
              }}
              onNext={() => {
                if (autoAdvanceTimerRef.current) {
                  window.clearTimeout(autoAdvanceTimerRef.current);
                  autoAdvanceTimerRef.current = null;
                }

                if (currentIndex === questions.length - 1) {
                  submitAnswers();
                  return;
                }

                setCurrentIndex((prev) => Math.min(prev + 1, questions.length - 1));
              }}
              onUseSuggested={() => {
                const fallback = normalizeSuggested(currentQuestion.suggestedAnswer, currentQuestion.type === "multi");
                updateAnswers(currentQuestion.id, fallback);
              }}
              canGoBack={currentIndex > 0}
              isSubmitting={isPending}
            />
          </div>

          <aside className="hidden space-y-6 lg:block">
            <section className="panel p-6">
              <SectionTitle
                eyebrow="Decision Summary"
                title="当前识别到的核心矛盾"
                description={session.classification?.summary}
                icon={<Sparkles className="h-5 w-5" />}
              />

              <div className="mt-6 grid gap-3">
                {(session.classification?.hiddenTensions ?? []).slice(0, 3).map((item) => (
                  <div key={item} className="rounded-[20px] bg-[#fff8ee] px-4 py-3 text-sm leading-7 text-ink/72">
                    {item}
                  </div>
                ))}
              </div>
            </section>

            <section className="panel p-6">
              <div className="flex items-center gap-3">
                <ClipboardList className="h-5 w-5 text-ember" />
                <h3 className="text-xl font-semibold text-ink">已回答条件</h3>
              </div>

              <p className="mt-3 text-sm leading-7 text-ink/68">{clarifyLabel}</p>

              <div className="mt-4 space-y-3">
                {answeredPairs.length > 0 ? (
                  answeredPairs.map((item) => {
                    const question = questions.find((entry) => entry.id === item.questionId);
                    const rendered = Array.isArray(item.answer) ? item.answer.join(" / ") : item.answer;

                    return (
                      <div key={item.questionId} className="rounded-[20px] bg-white/78 px-4 py-3 text-sm leading-7 text-ink/72">
                        <div className="font-semibold text-ink">{question?.question ?? item.questionId}</div>
                        <div className="mt-1">{rendered}</div>
                      </div>
                    );
                  })
                ) : (
                  <div className="rounded-[20px] bg-white/78 px-4 py-3 text-sm leading-7 text-ink/62">
                    你回答过的内容会汇总在这里，避免前面说完后面又忘。
                  </div>
                )}
              </div>
            </section>

            <section className="panel p-6">
              <div className="text-sm font-semibold text-ink">如果切入点不对</div>
              <p className="mt-3 text-sm leading-7 text-ink/68">
                决策类问题最怕一开始就框错。你可以随时回到首页重写问题，或者完成当前追问后再回结果页重新校准。
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href="/" className="button-secondary">
                  重新表述问题
                </Link>
                <Link href="/history" className="button-secondary">
                  看历史记录
                </Link>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
