type WhyThisJudgmentProps = {
  reasons: string[];
};

export function WhyThisJudgment({ reasons }: WhyThisJudgmentProps) {
  return (
    <section className="panel p-6 md:p-7">
      <div className="eyebrow">Why</div>
      <h2 className="mt-4 text-3xl font-semibold text-ink">为什么会是这个判断</h2>

      <div className="mt-6 grid gap-3">
        {reasons.map((reason, index) => (
          <article key={`${index + 1}-${reason}`} className="rounded-[24px] bg-white/84 p-5">
            <div className="flex items-start gap-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-semibold text-paper">
                {index + 1}
              </div>
              <p className="text-sm leading-7 text-ink/74 md:text-base">{reason}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
