"use client";

import Link from "next/link";
import { Copy, MoveRight, Scale, Target } from "lucide-react";
import { useState } from "react";

type ResultActionCardProps = {
  primaryStep: string;
  within24h: string;
  within7d: string;
  reminderLine: string;
  recalibrateHref: string;
  futureHref: string;
};

export function ResultActionCard({
  primaryStep,
  within24h,
  within7d,
  reminderLine,
  recalibrateHref,
  futureHref
}: ResultActionCardProps) {
  const [message, setMessage] = useState<string | null>(null);

  const copyReminder = async () => {
    try {
      await navigator.clipboard.writeText(reminderLine);
      setMessage("已复制一句提醒。");
    } catch {
      setMessage("当前环境无法复制，请直接手动保存这句提醒。");
    }
  };

  return (
    <section className="panel p-6 md:p-7">
      <div className="eyebrow">Action</div>
      <h2 className="mt-4 text-3xl font-semibold text-ink">你现在最该做的第一步</h2>
      <p className="mt-3 text-sm leading-7 text-ink/68">如果一个判断不能改变你接下来 24 小时内的动作，它就还不够完成。</p>

      <div className="mt-6 rounded-[28px] bg-ink p-6 text-paper">
        <div className="flex items-center gap-3 text-paper/72">
          <Target className="h-5 w-5" />
          先做这一步
        </div>
        <p className="mt-4 text-2xl font-semibold leading-tight md:text-3xl">{primaryStep}</p>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="rounded-[24px] bg-[#fff8ee] p-5">
          <div className="text-xs font-semibold uppercase tracking-[0.16em] text-ink/50">今天之内</div>
          <p className="mt-3 text-sm leading-7 text-ink/74">{within24h}</p>
        </div>
        <div className="rounded-[24px] bg-white/84 p-5">
          <div className="text-xs font-semibold uppercase tracking-[0.16em] text-ink/50">这一周</div>
          <p className="mt-3 text-sm leading-7 text-ink/74">{within7d}</p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link href={recalibrateHref} className="button-secondary">
          <Scale className="mr-2 h-4 w-4" />
          重新校准判断
        </Link>
        <a href={futureHref} className="button-secondary">
          <MoveRight className="mr-2 h-4 w-4" />
          比较另一条路
        </a>
        <button type="button" className="button-secondary" onClick={() => void copyReminder()}>
          <Copy className="mr-2 h-4 w-4" />
          压缩成一句提醒
        </button>
      </div>

      {message ? <p className="mt-4 text-sm leading-7 text-ink/62">{message}</p> : null}
    </section>
  );
}
