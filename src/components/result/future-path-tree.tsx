"use client";

import { useState } from "react";

type FuturePathTreeProps = {
  rootLabel: string;
  branches: {
    id: string;
    lane: "recommended" | "conservative" | "high_risk";
    title: string;
    shortOutcome: string;
    detail: {
      shortTerm: string;
      longTermCost: string;
      risk: string;
      bestFor: string;
      firstStep: string;
    };
  }[];
};

export function FuturePathTree({ rootLabel, branches }: FuturePathTreeProps) {
  const [openBranchId, setOpenBranchId] = useState<string | null>(
    branches.find((branch) => branch.lane === "recommended")?.id ?? branches[0]?.id ?? null
  );

  const laneMeta = {
    recommended: {
      label: "推荐路径",
      className: "bg-[#e8f2e8] text-[#28553d]",
      cardClassName: "border-[#8cb497] bg-[#f8fcf8] shadow-panel",
      detailClassName: "bg-[#f3fbf3]"
    },
    conservative: {
      label: "保守路径",
      className: "bg-[#fff3e2] text-[#9b5a15]",
      cardClassName: "border-black/6 bg-white/88 shadow-soft",
      detailClassName: "bg-[#fff8ee]"
    },
    high_risk: {
      label: "高风险路径",
      className: "bg-[#fdebe7] text-[#a0432a]",
      cardClassName: "border-black/6 bg-white/88 shadow-soft",
      detailClassName: "bg-[#fff4ef]"
    }
  } as const;

  return (
    <section id="future-paths" className="panel overflow-hidden p-6 md:p-7">
      <div className="eyebrow">Future</div>
      <h2 className="mt-4 text-3xl font-semibold text-ink">未来路径</h2>
      <p className="mt-3 text-sm leading-7 text-ink/68">不是把结论说完就结束。你真正要面对的是，接下来每条路各自会把你带到哪里。</p>

      <div className="relative mt-8">
        <div className="flex justify-center">
          <div className="rounded-full border border-black/8 bg-[#fff5e7] px-5 py-3 text-sm font-semibold text-ink shadow-soft">
            当前更偏向：{rootLabel}
          </div>
        </div>
        <div className="mx-auto h-10 w-px bg-[#dbc7a8]" />

        <div className="grid gap-4 md:grid-cols-3">
          {branches.map((branch) => {
            const open = openBranchId === branch.id;
            const meta = laneMeta[branch.lane];

            return (
              <article key={branch.id} className="relative">
                <div className="absolute left-1/2 top-0 h-6 w-px -translate-x-1/2 bg-[#dbc7a8] md:block" />
                <button
                  type="button"
                  onClick={() => setOpenBranchId((current) => (current === branch.id ? null : branch.id))}
                  className={`relative mt-6 flex w-full flex-col rounded-[26px] border p-5 text-left transition hover:-translate-y-0.5 hover:bg-white ${meta.cardClassName} ${
                    open ? "translate-y-[-2px]" : ""
                  }`}
                >
                  <span className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${meta.className}`}>{meta.label}</span>
                  <div className="text-lg font-semibold text-ink">{branch.title}</div>
                  <p className="mt-3 text-sm leading-7 text-ink/72">{branch.shortOutcome}</p>
                  <div className="mt-4 text-xs font-semibold uppercase tracking-[0.18em] text-ink/42">
                    {open ? "收起细节" : "展开细节"}
                  </div>
                </button>

                {open ? (
                  <div className={`mt-3 rounded-[24px] p-5 text-sm leading-7 text-ink/74 ${meta.detailClassName}`}>
                    <div>
                      <div className="font-semibold text-ink">短期会怎样</div>
                      <p className="mt-1">{branch.detail.shortTerm}</p>
                    </div>
                    <div className="mt-4">
                      <div className="font-semibold text-ink">长期代价</div>
                      <p className="mt-1">{branch.detail.longTermCost}</p>
                    </div>
                    <div className="mt-4">
                      <div className="font-semibold text-ink">主要风险</div>
                      <p className="mt-1">{branch.detail.risk}</p>
                    </div>
                    <div className="mt-4">
                      <div className="font-semibold text-ink">更适合谁</div>
                      <p className="mt-1">{branch.detail.bestFor}</p>
                    </div>
                    <div className="mt-4 rounded-[18px] bg-white/84 px-4 py-3">
                      <div className="font-semibold text-ink">如果走这条路，第一步是什么</div>
                      <p className="mt-1">{branch.detail.firstStep}</p>
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
