import { AppHeader } from "@/components/common/app-header";
import { HeroInput } from "@/components/home/hero-input";

export function HomeExperience() {
  return (
    <main className="min-h-screen bg-hero-glow px-4 py-6 text-ink md:px-6 lg:px-10">
      <div className="mx-auto max-w-[920px] animate-float-in">
        <AppHeader />
        <HeroInput />
      </div>
    </main>
  );
}
