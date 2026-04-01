import { Quote } from "lucide-react";

type ClosingLineCardProps = {
  closingLine: string;
};

export function ClosingLineCard({ closingLine }: ClosingLineCardProps) {
  return (
    <section className="rounded-[32px] bg-gradient-to-br from-ink via-[#302117] to-[#5f3a25] p-7 text-paper shadow-panel">
      <div className="flex items-center gap-3 text-paper/72">
        <Quote className="h-5 w-5" />
        一句收束
      </div>
      <p className="mt-4 text-2xl font-semibold leading-tight md:text-3xl">{closingLine}</p>
    </section>
  );
}
