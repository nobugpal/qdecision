import { cn } from "@/lib/utils";

type LoadingPulseProps = {
  className?: string;
};

export function LoadingPulse({ className }: LoadingPulseProps) {
  return <div className={cn("animate-pulse rounded-2xl bg-white/70", className)} />;
}
