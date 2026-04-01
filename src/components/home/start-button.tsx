import { ArrowRight, LoaderCircle } from "lucide-react";

import { Button } from "@/components/ui/button";

type StartButtonProps = {
  disabled: boolean;
  pending: boolean;
  onClick: () => void;
  label?: string;
};

export function StartButton({ disabled, pending, onClick, label = "找出真正卡点" }: StartButtonProps) {
  return (
    <Button className="px-7 py-3.5 text-base" disabled={disabled || pending} onClick={onClick}>
      {pending ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <ArrowRight className="mr-2 h-4 w-4" />}
      {label}
    </Button>
  );
}
