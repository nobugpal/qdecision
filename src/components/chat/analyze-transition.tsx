import Link from "next/link";
import { BrainCircuit, PenSquare } from "lucide-react";

import { AppHeader } from "@/components/common/app-header";
import type { LiveDecisionPreview } from "@/types/decision";

type AnalyzeTransitionProps = {
  rawText?: string;
  stepIndex: number;
  preview?: LiveDecisionPreview | null;
};

const steps = [
  "已提取你的核心冲突",
  "已识别可能放大判断的情绪噪音",
  "正在筛选最影响结论的变量",
  "即将进入关键追问"
];

function buildDecomposeTags(rawText: string, preview?: LiveDecisionPreview | null) {
  const tags: string[] = [];
  const text = rawText.trim();

  if (/(继续|止损|放弃|坚持|项目|合作)/.test(text)) {
    tags.push("继续 vs 止损");
  } else if (/(离职|跳槽|副业|实习|offer|工作)/.test(text)) {
    tags.push("稳定 vs 试错");
  } else if (/(分手|关系|伴侣|恋爱)/.test(text)) {
    tags.push("留下 vs 离开");
  } else if (/(买|报|课程|花|预算)/.test(text)) {
    tags.push("投入 vs 放弃");
  }

  if (/(已经投入|投了很多|舍不得|很久|半年|几年)/.test(text)) {
    tags.push("沉没成本");
  }
  if (/(风险|怕|后悔|稳定|损失)/.test(text)) {
    tags.push("风险判断");
  }
  if (/(时间|这周|马上|尽快|窗口)/.test(text)) {
    tags.push("时间窗口");
  }
  if (/(家里|家人|父母|别人|评价)/.test(text)) {
    tags.push("外部压力");
  }

  for (const tag of preview?.tags ?? []) {
    if (tags.length >= 4) {
      break;
    }
    if (!tags.includes(tag)) {
      tags.push(tag);
    }
  }

  return tags.slice(0, 4);
}

export function AnalyzeTransition({ rawText, stepIndex, preview }: AnalyzeTransitionProps) {
  const decomposeTags = buildDecomposeTags(rawText ?? "", preview);

  return (
    <main className="min-h-screen bg-hero-glow px-4 py-6 md:px-6 lg:px-10">
      <div className="mx-auto max-w-[920px] animate-float-in">
        <AppHeader minimal />
        <section className="panel overflow-hidden p-7 md:p-10">
          <div className="eyebrow">Starting</div>
          <div className="mt-6 flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-[20px] bg-[#fff2dc] text-ember">
              <BrainCircuit className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-3xl font-semibold text-ink md:text-4xl">推演已经开始</h1>
              <p className="mt-2 text-sm leading-7 text-ink/68">这不是普通 loading。我先把你的原话压缩成真正会改变结论的几个变量。</p>
            </div>
          </div>

          <div className="mt-8 rounded-[30px] bg-[#fff8ee] p-5 md:p-6">
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-ink/46">Input Echo</div>
            <p className="mt-3 text-xl leading-9 text-ink md:text-2xl">{rawText ?? "正在读取问题..."}</p>
          </div>

          {decomposeTags.length > 0 ? (
            <div className="mt-6 flex flex-wrap gap-3">
              {decomposeTags.map((tag, index) => (
                <div
                  key={tag}
                  className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                    index <= stepIndex ? "border-[#d9b581] bg-white text-ink shadow-soft" : "border-black/6 bg-white/60 text-ink/56"
                  }`}
                >
                  {tag}
                </div>
              ))}
            </div>
          ) : null}

          {preview ? (
            <div className="mt-6 rounded-[26px] border border-[#dcc19b] bg-[#fff4e6] p-5">
              <h2 className="text-2xl font-semibold leading-tight text-ink">{preview.tension}</h2>
              <p className="mt-3 text-sm leading-7 text-ink/72">{preview.nextStep}</p>
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/" className="button-secondary">
              <PenSquare className="mr-2 h-4 w-4" />
              我想改一下问题
            </Link>
            <div className="rounded-full bg-white/78 px-4 py-3 text-sm text-ink/62">如果你现在发现切入点不对，可以立刻返回补充或重写。</div>
          </div>

          <div className="mt-8 grid gap-4">
            {steps.map((item, index) => {
              const active = index <= stepIndex;
              return (
                <div
                  key={item}
                  className={`rounded-[24px] border px-4 py-4 transition ${
                    active ? "border-[#d9b581] bg-white shadow-soft" : "border-black/6 bg-white/58"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${
                        active ? "bg-ink text-paper" : "bg-[#efe4d3] text-ink/55"
                      }`}
                    >
                      {index + 1}
                    </div>
                    <div className="text-sm font-semibold text-ink">{item}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
