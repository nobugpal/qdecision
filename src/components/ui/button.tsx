"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

const variants = {
  primary: "button-primary",
  secondary: "button-secondary",
  ghost: "inline-flex items-center justify-center rounded-full px-4 py-2 text-sm font-semibold text-ink/75 transition hover:bg-white/70 hover:text-ink"
} as const;

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants;
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "primary", ...props },
  ref
) {
  return <button ref={ref} className={cn(variants[variant], className)} {...props} />;
});
