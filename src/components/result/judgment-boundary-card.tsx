import { AlertTriangle, ShieldCheck } from "lucide-react";

type JudgmentBoundaryCardProps = {
  confidence: number;
  basedOn: string[];
  missCases: string[];
};

function formatConfidenceLabel(confidence: number) {
  if (confidence >= 0.8) {
    return "当前判断较稳";
  }
  if (confidence >= 0.65) {
    return "当前判断可用";
  }
  return "当前判断偏初步";
}

export function JudgmentBoundaryCard({ confidence, basedOn, missCases }: JudgmentBoundaryCardProps) {
  return (
    <section className="panel p-6 md:p-7">
      <div className="eyebrow">Boundary</div>
      <h2 className="mt-4 text-3xl font-semibold text-ink">这个判断为什么可信，也可能错在哪</h2>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="rounded-[24px] bg-[#fff8ee] p-5">
          <div className="flex items-center gap-3 text-ink">
            <ShieldCheck className="h-5 w-5 text-ember" />
            <div className="font-semibold">这个判断主要基于</div>
          </div>
          <div className="mt-3 inline-flex rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink/72">
            {formatConfidenceLabel(confidence)}
          </div>
          <div className="mt-4 grid gap-3">
            {basedOn.map((item) => (
              <div key={item} className="rounded-[20px] bg-white/88 px-4 py-3 text-sm leading-7 text-ink/72">
                {item}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[24px] bg-white/84 p-5">
          <div className="flex items-center gap-3 text-ink">
            <AlertTriangle className="h-5 w-5 text-ember" />
            <div className="font-semibold">这个判断可能失准的情况</div>
          </div>
          <div className="mt-4 grid gap-3">
            {missCases.map((item) => (
              <div key={item} className="rounded-[20px] bg-[#fff5ec] px-4 py-3 text-sm leading-7 text-ink/72">
                {item}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
