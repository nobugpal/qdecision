"use client";

import { Compass } from "lucide-react";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { ExampleChips } from "@/components/home/example-chips";
import { GuidedStarters } from "@/components/home/guided-starters";
import { LearnMoreCollapse } from "@/components/home/learn-more-collapse";
import { StartButton } from "@/components/home/start-button";
import { ValueProps } from "@/components/home/value-props";
import { rotatingPlaceholders, exampleQuestions, guidedStarters } from "@/lib/constants/examples";
import { assessDecisionInput } from "@/lib/decision/intake";
import { writeStartDraft } from "@/lib/start-draft";
import { cn } from "@/lib/utils";

const DRAFT_KEY = "qdecision.home_draft";

function readInitialDraft() {
  if (typeof window === "undefined") {
    return "";
  }

  return window.localStorage.getItem(DRAFT_KEY) ?? "";
}

export function HeroInput() {
  const router = useRouter();
  const [question, setQuestion] = useState(() => readInitialDraft());
  const [error, setError] = useState<string | null>(null);
  const [isFocused, setIsFocused] = useState(false);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    window.localStorage.setItem(DRAFT_KEY, question);
  }, [question]);

  useEffect(() => {
    if (question.trim().length > 0 || isFocused) {
      return;
    }

    const timer = window.setInterval(() => {
      setPlaceholderIndex((current) => (current + 1) % rotatingPlaceholders.length);
    }, 3000);

    return () => {
      window.clearInterval(timer);
    };
  }, [isFocused, question]);

  const inputAssessment = useMemo(() => assessDecisionInput(question), [question]);
  const canStart = question.trim().length >= 6 && inputAssessment.isDecisionLike;

  const submit = () => {
    if (question.trim().length < 6) {
      return;
    }

    if (!inputAssessment.isDecisionLike) {
      setError(`${inputAssessment.reason ?? "这段内容不像待决策问题。"}${inputAssessment.example ? ` ${inputAssessment.example}` : ""}`);
      return;
    }

    setError(null);
    startTransition(() => {
      try {
        writeStartDraft(question.trim());
        router.push("/analyze?mode=start");
      } catch (nextError) {
        setError(nextError instanceof Error ? nextError.message : "启动失败");
      }
    });
  };

  return (
    <section className="space-y-6 pb-8">
      <section className={cn("panel overflow-hidden p-7 md:p-9", isFocused ? "ring-1 ring-ember/30" : "")}>
        <div className="max-w-3xl">
          <div className="eyebrow">Start Here</div>
          <div className="mt-5 flex items-start gap-4">
            <div className="mt-1 flex h-12 w-12 items-center justify-center rounded-[18px] bg-fog text-ember">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-4xl font-semibold leading-tight text-ink md:text-5xl">你现在最难决定的一件事是什么？</h1>
              <p className="mt-4 max-w-2xl text-base leading-8 text-ink/70 md:text-lg">
                不用讲清楚，也不用先组织语言。Qdecision 会先帮你抓住真正卡住你的变量，再把纠结压成判断、行动和未来路径。
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6">
          <div className="text-sm font-semibold text-ink">如果你一下子不知道怎么开口，可以先选一种起手方式</div>
          <GuidedStarters starters={[...guidedStarters]} onPick={setQuestion} />
        </div>

        <div
          className={cn(
            "mt-8 rounded-[32px] border border-black/8 bg-[#fff8ee] p-4 shadow-soft transition duration-300 md:p-5",
            isFocused ? "translate-y-[-2px] shadow-panel" : ""
          )}
        >
          <textarea
            value={question}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder={rotatingPlaceholders[placeholderIndex]}
            className="min-h-[220px] w-full resize-none bg-transparent text-[clamp(1.05rem,1.7vw,1.35rem)] leading-8 text-ink placeholder:text-ink/34 md:min-h-[280px]"
          />

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-black/6 pt-4">
            <div className="flex flex-wrap items-center gap-3 text-sm text-ink/58">
              <span>
                <span className="font-semibold text-ink">{question.trim().length}</span> / 500 字
              </span>
              <span>直接写你最真实的处境。</span>
            </div>
            <StartButton disabled={!canStart} pending={isPending} onClick={submit} />
          </div>
        </div>

        {question.trim().length >= 6 && !inputAssessment.isDecisionLike ? (
          <div className="mt-6 rounded-[24px] border border-[#d7b78f] bg-[#fff1e4] p-5">
            <div className="text-sm font-semibold text-ink">这段内容更像聊天记录或命令片段</div>
            <p className="mt-3 text-sm leading-7 text-ink/74">{inputAssessment.reason}</p>
            {inputAssessment.example ? <p className="mt-3 text-sm font-medium leading-7 text-ink">{inputAssessment.example}</p> : null}
          </div>
        ) : null}

        {error ? <p className="mt-5 rounded-2xl bg-[#fff0e7] px-4 py-3 text-sm font-medium text-ember">{error}</p> : null}
      </section>

      <ValueProps />

      <section className="panel p-6 md:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-ink">直接从一个真实场景开始</div>
            <p className="mt-1 text-sm leading-7 text-ink/62">点一下就会填进输入框。</p>
          </div>
          <div className="text-xs uppercase tracking-[0.18em] text-ink/42">Examples</div>
        </div>
        <ExampleChips examples={exampleQuestions} onPick={setQuestion} />
      </section>

      <LearnMoreCollapse />
    </section>
  );
}
