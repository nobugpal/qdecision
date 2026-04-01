"use client";

import { useState } from "react";

import { fetchJson } from "@/lib/http";
import { cn } from "@/lib/utils";
import type { FeedbackResponse } from "@/types/api";
import type { FeedbackRating } from "@/types/feedback";

const options: Array<{ value: FeedbackRating; label: string }> = [
  { value: "very_understood", label: "非常懂我" },
  { value: "somewhat_helpful", label: "有帮助" },
  { value: "too_generic", label: "有点泛" },
  { value: "missed_the_point", label: "没打中" }
];

type FeedbackBarProps = {
  sessionId: string;
};

export function FeedbackBar({ sessionId }: FeedbackBarProps) {
  const [selected, setSelected] = useState<FeedbackRating | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const submit = async (rating: FeedbackRating) => {
    setSelected(rating);
    setSubmitting(true);
    setMessage(null);

    try {
      await fetchJson<FeedbackResponse>("/api/feedback", {
        method: "POST",
        body: JSON.stringify({
          sessionId,
          rating
        })
      });
      setMessage("反馈已记录，后续会用来继续打磨命中感。");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "反馈失败");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="panel p-6">
      <div className="text-sm font-semibold uppercase tracking-[0.16em] text-ink/52">Feedback</div>
      <h3 className="mt-3 text-2xl font-semibold text-ink">这次分析像哪种情况</h3>

      <div className="mt-5 flex flex-wrap gap-3">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            disabled={submitting}
            onClick={() => void submit(option.value)}
            className={cn(
              "rounded-full border px-4 py-2 text-sm font-semibold transition",
              selected === option.value
                ? "border-ink bg-ink text-paper"
                : "border-black/8 bg-white/84 text-ink hover:-translate-y-0.5"
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      {message ? <p className="mt-4 text-sm leading-7 text-ink/68">{message}</p> : null}
    </section>
  );
}
