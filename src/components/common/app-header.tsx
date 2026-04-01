"use client";

import { BrainCircuit, History, Home } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { ModelSettingsButton } from "@/components/common/model-settings-button";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "开始", icon: Home },
  { href: "/history", label: "历史", icon: History }
];

type AppHeaderProps = {
  minimal?: boolean;
};

export function AppHeader({ minimal = false }: AppHeaderProps) {
  const pathname = usePathname();
  const visibleNavItems = pathname === "/" ? navItems.filter((item) => item.href !== "/") : navItems;

  return (
    <header
      className={cn(
        "mb-8 flex items-center justify-between gap-4 rounded-[28px] border border-black/6 bg-white/82 px-5 py-4 shadow-panel backdrop-blur-sm",
        minimal ? "rounded-[24px] px-4 py-3 shadow-soft" : ""
      )}
    >
      <div className="flex items-center gap-4">
        <div
          className={cn(
            "flex items-center justify-center rounded-[18px] bg-ink text-paper shadow-soft",
            minimal ? "h-11 w-11" : "h-12 w-12"
          )}
        >
          <BrainCircuit className={cn(minimal ? "h-5 w-5" : "h-6 w-6")} />
        </div>
        <div>
          <div className="eyebrow">Qdecision</div>
          {!minimal ? <p className="mt-2 text-sm text-ink/68">不是陪聊，而是把纠结压缩成判断、行动和几条真正有差异的未来路径</p> : null}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <ModelSettingsButton compact={minimal} />
        <nav className="flex items-center gap-2" aria-label="主导航">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition",
                  active ? "bg-ink text-paper" : "bg-white/80 text-ink hover:-translate-y-0.5"
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
