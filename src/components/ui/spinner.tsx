import { LoaderCircle } from "lucide-react";

import { cn } from "@/lib/utils";

type SpinnerProps = {
  label?: string;
  className?: string;
  size?: "sm" | "md";
};

export function Spinner({ label = "Carregando", className, size = "md" }: SpinnerProps) {
  const iconSize = size === "sm" ? "size-4" : "size-5";
  return (
    <span
      role="status"
      aria-live="polite"
      className={cn("inline-flex items-center gap-2 text-sm text-[var(--muted)]", className)}
    >
      <LoaderCircle
        aria-hidden="true"
        className={cn(iconSize, "animate-spin motion-reduce:animate-none")}
      />
      <span>{label}</span>
    </span>
  );
}
