import type { ReactNode } from "react";

const severityClassName = {
  low: "bg-[#eef3ee] text-[#2d5c49]",
  medium: "bg-[#fff3e2] text-[#9b5a15]",
  high: "bg-[#fdebe7] text-[#a0432a]"
} as const;

type DetailAccordionProps = {
  biasChecks: Array<{
    title: string;
    level: "low" | "medium" | "high";
    description: string;
  }>;
  blockers: string[];
  basis: string[];
  rawText: string;
  answers: Array<{
    question: string;
    answer: string;
  }>;
  nextAction?: {
    within24h: string;
    within7d: string;
  };
};

type DetailSectionProps = {
  title: string;
  summary: string;
  children: ReactNode;
};

function DetailSection({ title, summary, children }: DetailSectionProps) {
  return (
    <details className="rounded-[24px] border border-black/6 bg-white/72 px-5 py-4">
      <summary className="cursor-pointer list-none">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-lg font-semibold text-ink">{title}</div>
          <div className="text-sm text-ink/56">{summary}</div>
        </div>
      </summary>
      <div className="mt-5">{children}</div>
    </details>
  );
}

export function DetailAccordion({ biasChecks, blockers, basis, rawText, answers, nextAction }: DetailAccordionProps) {
  return (
    <section className="panel p-6 md:p-7">
      <div className="eyebrow">Details</div>
      <h2 className="mt-4 text-3xl font-semibold text-ink">可展开细节</h2>
      <p className="mt-3 text-sm leading-7 text-ink/68">主判断已经在前面。下面这些内容只给想继续深读的人看。</p>

      <div className="mt-6 space-y-3">
        <DetailSection title="认知偏差" summary={`${biasChecks.length} 条提示`}>
          <div className="grid gap-3">
            {biasChecks.map((item) => (
              <div key={item.title} className="rounded-[22px] bg-[#fff8ee] p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="font-semibold text-ink">{item.title}</div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${severityClassName[item.level]}`}>{item.level}</span>
                </div>
                <p className="mt-3 text-sm leading-7 text-ink/72">{item.description}</p>
              </div>
            ))}
          </div>
        </DetailSection>

        <DetailSection title="真正卡点" summary={`${blockers.length} 条判断依据`}>
          <div className="grid gap-3">
            {blockers.map((blocker) => (
              <div key={blocker} className="rounded-[22px] bg-[#fff5ec] px-4 py-4 text-sm leading-7 text-ink/72">
                {blocker}
              </div>
            ))}
          </div>
        </DetailSection>

        <DetailSection title="推演依据" summary={`${answers.length} 个已回答条件`}>
          <div className="space-y-3">
            <div className="rounded-[22px] bg-[#fff8ee] px-4 py-4">
              <div className="text-sm font-semibold text-ink">原始问题</div>
              <p className="mt-2 text-sm leading-7 text-ink/72">{rawText}</p>
            </div>

            {basis.map((item) => (
              <div key={item} className="rounded-[22px] bg-white/88 px-4 py-4 text-sm leading-7 text-ink/72">
                {item}
              </div>
            ))}

            {answers.map((item) => (
              <div key={`${item.question}-${item.answer}`} className="rounded-[22px] bg-white/88 px-4 py-4">
                <div className="text-sm font-semibold text-ink">{item.question}</div>
                <p className="mt-2 text-sm leading-7 text-ink/72">{item.answer}</p>
              </div>
            ))}
          </div>
        </DetailSection>

        {nextAction ? (
          <DetailSection title="如果你还是想要一个动作起点" summary="默认折叠">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-[24px] bg-ink p-5 text-paper">
                <div className="text-xs font-semibold uppercase tracking-[0.16em] text-paper/70">24 小时内</div>
                <p className="mt-3 text-sm leading-7">{nextAction.within24h}</p>
              </div>
              <div className="rounded-[24px] bg-[#fff8ee] p-5 text-ink">
                <div className="text-xs font-semibold uppercase tracking-[0.16em] text-ink/52">7 天内</div>
                <p className="mt-3 text-sm leading-7">{nextAction.within7d}</p>
              </div>
            </div>
          </DetailSection>
        ) : null}
      </div>
    </section>
  );
}
