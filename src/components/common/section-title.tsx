import type { ReactNode } from "react";

type SectionTitleProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  icon?: ReactNode;
};

export function SectionTitle({ eyebrow, title, description, icon }: SectionTitleProps) {
  return (
    <div>
      {eyebrow ? <div className="eyebrow">{eyebrow}</div> : null}
      <div className="mt-4 flex items-center gap-3">
        {icon ? <span className="flex h-10 w-10 items-center justify-center rounded-full bg-fog text-ember">{icon}</span> : null}
        <div>
          <h2 className="text-2xl font-semibold text-ink md:text-3xl">{title}</h2>
          {description ? <p className="mt-2 max-w-2xl text-sm leading-7 text-ink/70 md:text-base">{description}</p> : null}
        </div>
      </div>
    </div>
  );
}
