type ProgressHintProps = {
  current: number;
  total: number;
};

export function ProgressHint({ current, total }: ProgressHintProps) {
  const remaining = Math.max(total - current, 0);
  const progress = total > 0 ? Math.min(current / total, 1) : 0;
  const clarityLabel =
    progress >= 1 ? "判断信息已足够" : progress >= 0.66 ? "主要分歧已收窄" : progress >= 0.34 ? "关键变量正在成形" : "还在建立问题轮廓";
  const unlockText =
    remaining > 1
      ? "再补 1 到 2 个关键变量，我就能明显缩小路径分歧。"
      : remaining === 1
        ? "再确认最后这个变量，我就把结论收束成判断和行动。"
        : "条件已经够了，接下来直接进入结果。";

  return (
    <div className="rounded-[24px] bg-fog/82 px-4 py-4 text-sm font-medium text-ink/72">
      <div className="flex items-center justify-between gap-3">
        <div>
          {remaining > 1
            ? `再回答 ${remaining} 个问题，我就能更准确地推演。`
            : remaining === 1
              ? "再回答最后 1 个问题，我就给你明确建议。"
              : "条件已经够了，接下来直接生成结果。"}
        </div>
        <div className="text-xs font-semibold uppercase tracking-[0.16em] text-ink/46">{current} / {total}</div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-white/84 px-3 py-1 text-xs font-semibold text-ink/72">{clarityLabel}</span>
        <span className="text-xs leading-6 text-ink/58">{unlockText}</span>
      </div>
      <div className="mt-3 h-2 rounded-full bg-white/70">
        <div className="h-full rounded-full bg-ember/80 transition-all" style={{ width: `${Math.max(progress * 100, 12)}%` }} />
      </div>
    </div>
  );
}
