import { cn } from "@/lib/utils";

type ExampleChipsProps = {
  examples: string[];
  onPick: (value: string) => void;
};

export function ExampleChips({ examples, onPick }: ExampleChipsProps) {
  return (
    <div className="mt-6 grid gap-3 sm:grid-cols-2">
      {examples.map((example) => (
        <button
          key={example}
          type="button"
          onClick={() => onPick(example)}
          className={cn(
            "rounded-[24px] border border-black/8 bg-white/82 px-4 py-4 text-left text-sm font-semibold text-ink transition",
            "hover:-translate-y-0.5 hover:bg-white"
          )}
        >
          {example}
        </button>
      ))}
    </div>
  );
}
