import { cn } from "@/lib/utils";

type GuidedStarter = {
  id: string;
  label: string;
  template: string;
};

type GuidedStartersProps = {
  starters: GuidedStarter[];
  onPick: (value: string) => void;
};

export function GuidedStarters({ starters, onPick }: GuidedStartersProps) {
  return (
    <div className="mt-6 flex flex-wrap gap-3">
      {starters.map((starter) => (
        <button
          key={starter.id}
          type="button"
          onClick={() => onPick(starter.template)}
          className={cn(
            "rounded-full border border-black/8 bg-white/82 px-4 py-2.5 text-sm font-semibold text-ink transition",
            "hover:-translate-y-0.5 hover:bg-white"
          )}
        >
          {starter.label}
        </button>
      ))}
    </div>
  );
}
