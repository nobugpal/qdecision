type ResultHeroProps = {
  title: string;
  summary: string;
  tags: string[];
  stanceLabel?: string;
  confidence?: number;
  nextStep?: string;
};

function formatConfidence(confidence: number) {
  return `${Math.round(confidence * 100)}%`;
}

export function ResultHero({ title, summary, tags, stanceLabel, confidence, nextStep }: ResultHeroProps) {
  const metrics = [
    stanceLabel
      ? {
          label: "当前倾向",
          value: stanceLabel
        }
      : null,
    typeof confidence === "number"
      ? {
          label: "判断把握",
          value: formatConfidence(confidence)
        }
      : null,
    nextStep
      ? {
          label: "24h 动作",
          value: nextStep
        }
      : null
  ].filter((item): item is { label: string; value: string } => Boolean(item));

  return (
    <section className="panel overflow-hidden p-7 md:p-8">
      <div className="eyebrow">Judgment</div>
      <h1 className="mt-5 text-4xl font-semibold leading-tight text-ink md:text-5xl">{title}</h1>
      <p className="mt-5 max-w-3xl text-base leading-8 text-ink/72 md:text-lg">{summary}</p>

      {tags.length > 0 ? (
        <div className="mt-6 flex flex-wrap gap-2">
          {tags.map((tag) => (
            <span key={tag} className="rounded-full bg-[#fff5e7] px-3 py-1 text-xs font-semibold text-ink/72">
              {tag}
            </span>
          ))}
        </div>
      ) : null}

      {metrics.length > 0 ? (
        <div className="mt-7 grid gap-3 md:grid-cols-3">
          {metrics.map((item) => (
            <div key={item.label} className="rounded-[22px] border border-black/6 bg-[#fff8ee] p-4">
              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-ink/48">{item.label}</div>
              <p className="mt-2 text-sm font-semibold leading-7 text-ink">{item.value}</p>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}
