import { cn } from "@/lib/utils";

type OptionButtonsProps = {
  options: string[];
  value: string | string[] | undefined;
  multiple?: boolean;
  onSelect: (next: string | string[]) => void;
};

export function OptionButtons({ options, value, multiple = false, onSelect }: OptionButtonsProps) {
  const selectedValues = Array.isArray(value) ? value : value ? [value] : [];

  return (
    <div className="grid gap-3">
      {options.map((option) => {
        const selected = selectedValues.includes(option);

        return (
          <button
            key={option}
            type="button"
            onClick={() => {
              if (!multiple) {
                onSelect(option);
                return;
              }

              if (selected) {
                onSelect(selectedValues.filter((item) => item !== option));
                return;
              }

              onSelect([...selectedValues, option]);
            }}
            className={cn(
              "rounded-[22px] border px-4 py-4 text-left text-sm font-medium leading-6 transition",
              selected
                ? "border-ink bg-ink text-paper shadow-soft"
                : "border-black/8 bg-white/86 text-ink hover:-translate-y-0.5 hover:bg-white"
            )}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}
