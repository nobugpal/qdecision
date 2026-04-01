const valueProps = [
  {
    title: "2-4 个关键问题",
    description: "不是长问卷，只追问会改变判断方向的变量。"
  },
  {
    title: "双阶段判断",
    description: "先给一句当前倾向，再补完整理由、行动和未来路径。"
  },
  {
    title: "本地优先",
    description: "支持 Ollama / OpenAI 切换，适合本机直接跑通和继续扩展。"
  }
] as const;

export function ValueProps() {
  return (
    <section className="grid gap-3 md:grid-cols-3">
      {valueProps.map((item) => (
        <article key={item.title} className="rounded-[24px] border border-black/6 bg-white/78 p-4 shadow-soft backdrop-blur-sm">
          <div className="text-sm font-semibold text-ink">{item.title}</div>
          <p className="mt-2 text-sm leading-7 text-ink/66">{item.description}</p>
        </article>
      ))}
    </section>
  );
}
