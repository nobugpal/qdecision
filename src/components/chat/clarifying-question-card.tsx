import { HelpCircle, LoaderCircle, MoveLeft, Sparkles } from "lucide-react";
import { useState } from "react";

import { OptionButtons } from "@/components/chat/option-buttons";
import { Button } from "@/components/ui/button";
import type { ClarifyingQuestion } from "@/types/decision";

type ClarifyingQuestionCardProps = {
  question: ClarifyingQuestion;
  answer: string | string[] | undefined;
  index: number;
  total: number;
  onAnswerChange: (answer: string | string[]) => void;
  onBack: () => void;
  onNext: () => void;
  onUseSuggested: () => void;
  canGoBack: boolean;
  isSubmitting: boolean;
};

function isAnswerReady(value: string | string[] | undefined) {
  if (Array.isArray(value)) {
    return value.length > 0;
  }

  return Boolean(value && value.trim().length > 0);
}

export function ClarifyingQuestionCard({
  question,
  answer,
  index,
  total,
  onAnswerChange,
  onBack,
  onNext,
  onUseSuggested,
  canGoBack,
  isSubmitting
}: ClarifyingQuestionCardProps) {
  const [showAssist, setShowAssist] = useState(false);
  const ready = isAnswerReady(answer);
  const isLast = index === total - 1;
  const canSkip = question.allowUnknown || question.type !== "text";

  return (
    <section className="panel flex min-h-[calc(100dvh-16rem)] flex-col p-6 md:min-h-0 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="eyebrow">Question {index + 1}</div>
        <div className="text-sm font-medium text-ink/56">
          {index + 1} / {total}
        </div>
      </div>

      <h2 className="mt-6 text-3xl font-semibold leading-tight text-ink md:text-4xl">{question.question}</h2>
      <p className="mt-4 text-sm leading-7 text-ink/72">{question.helperText}</p>

      <details className="mt-5 rounded-[24px] bg-[#fff8ee] p-4 text-sm leading-7 text-ink/72 md:hidden">
        <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold text-ink">
          <HelpCircle className="h-4 w-4 text-ember" />
          为什么要问这个
        </summary>
        <p className="mt-3">{question.purpose}</p>
      </details>

      <div className="mt-5 hidden rounded-[24px] bg-[#fff8ee] p-4 text-sm leading-7 text-ink/72 md:block">
        <div className="flex items-center gap-2 font-semibold text-ink">
          <HelpCircle className="h-4 w-4 text-ember" />
          为什么要问这个
        </div>
        <p className="mt-2">{question.purpose}</p>
      </div>

      <div className="mt-6 flex-1">
        {question.type === "text" ? (
          <textarea
            value={Array.isArray(answer) ? answer.join(" / ") : answer ?? ""}
            onChange={(event) => onAnswerChange(event.target.value)}
            placeholder={question.placeholder || "用最短的话说清楚就行"}
            className="min-h-[180px] w-full resize-none rounded-[24px] border border-black/8 bg-white/84 px-5 py-4 text-base leading-7 text-ink placeholder:text-ink/36"
          />
        ) : (
          <OptionButtons
            options={question.options ?? []}
            value={answer}
            multiple={question.type === "multi"}
            onSelect={onAnswerChange}
          />
        )}
      </div>

      {showAssist ? (
        <div className="mt-6 rounded-[24px] border border-[#d7b78f] bg-[#fff7ea] p-5 text-sm leading-7 text-ink/74">
          <div className="text-sm font-semibold text-ink">需要一点辅助也可以继续</div>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <button type="button" className="rounded-[18px] bg-white px-4 py-3 text-left font-semibold text-ink shadow-soft" onClick={onUseSuggested}>
              给我一个参考答案
            </button>
            <div className="rounded-[18px] bg-white px-4 py-3 text-left shadow-soft">
              <div className="font-semibold text-ink">这题其实在确认什么</div>
              <p className="mt-2 text-sm leading-7 text-ink/68">{question.purpose}</p>
            </div>
            {canSkip ? (
              <button
                type="button"
                className="rounded-[18px] bg-white px-4 py-3 text-left font-semibold text-ink shadow-soft"
                onClick={() => {
                  onAnswerChange(question.type === "multi" ? ["暂时不确定"] : "暂时不确定");
                  setShowAssist(false);
                }}
              >
                先跳过这一题
              </button>
            ) : null}
          </div>
          <p className="mt-4 text-sm leading-7 text-ink/68">{question.purpose}</p>
        </div>
      ) : null}

      <div className="mt-8 -mx-6 border-t border-black/6 bg-[#f7f2e8]/94 px-6 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-4 backdrop-blur md:mx-0 md:border-0 md:bg-transparent md:px-0 md:pb-0 md:pt-0">
        <div className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-ink/46 md:hidden">
          {question.type === "single" ? "选完会自动进入下一题" : "填好后继续"}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-3">
          {canGoBack ? (
            <Button variant="ghost" onClick={onBack}>
              <MoveLeft className="mr-2 h-4 w-4" />
              上一个
            </Button>
          ) : null}
          <Button variant="secondary" onClick={() => setShowAssist((current) => !current)}>
            <Sparkles className="mr-2 h-4 w-4" />
            不知道怎么答
          </Button>
          </div>

          <Button disabled={!ready || isSubmitting} onClick={onNext} className="w-full justify-center md:w-auto">
            {isSubmitting ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : null}
            {isLast ? "生成结果" : "下一题"}
          </Button>
        </div>
      </div>
    </section>
  );
}
