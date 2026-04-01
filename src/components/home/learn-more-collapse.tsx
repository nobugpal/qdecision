export function LearnMoreCollapse() {
  return (
    <details className="panel p-6">
      <summary className="cursor-pointer list-none text-base font-semibold text-ink">为什么它不像普通 AI 聊天页</summary>
      <div className="mt-5 grid gap-3 text-sm leading-7 text-ink/72 md:grid-cols-3">
        <div className="rounded-[22px] bg-[#fff8ee] px-4 py-4">
          <div className="font-semibold text-ink">把输入负担压到最低</div>
          <p className="mt-2">你先丢一句真实处境就够了。系统会把它拆成真正影响判断的变量，而不是让你先填一长串表单。</p>
        </div>
        <div className="rounded-[22px] bg-white/84 px-4 py-4">
          <div className="font-semibold text-ink">先给判断，再给解释</div>
          <p className="mt-2">结果页先把当前倾向说清楚，再展开依据、行动和未来路径，不会先堆一页分析术语。</p>
        </div>
        <div className="rounded-[22px] bg-white/84 px-4 py-4">
          <div className="font-semibold text-ink">本地优先，也保留模型弹性</div>
          <p className="mt-2">默认适合本地 Ollama 跑通，也支持切换到 OpenAI。既能自己长期用，也适合继续做成开源项目。</p>
        </div>
      </div>
    </details>
  );
}
