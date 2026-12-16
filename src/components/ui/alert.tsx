import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";

import { cn } from "@/lib/utils";

const alertVariants = cva(
  "flex w-full gap-3 rounded-[var(--radius-md)] border px-4 py-3 text-sm",
  {
    variants: {
      variant: {
        default:
          "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--foreground)]",
        error:
          "border-[color:color-mix(in_srgb,var(--danger)_35%,var(--border))] bg-[color:color-mix(in_srgb,var(--danger)_8%,var(--surface))] text-[var(--foreground)]",
        success:
          "border-[color:color-mix(in_srgb,var(--accent)_40%,var(--border))] bg-[color:color-mix(in_srgb,var(--accent)_10%,var(--surface))] text-[var(--foreground)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export type AlertProps = React.HTMLAttributes<HTMLDivElement> &
  VariantProps<typeof alertVariants> & {
    title?: string;
  };

export function Alert({ className, variant, title, children, role, ...props }: AlertProps) {
  const resolvedRole = role ?? (variant === "error" ? "alert" : "status");
  return (
    <div role={resolvedRole} className={cn(alertVariants({ variant }), className)} {...props}>
      <div className="min-w-0 space-y-1">
        {title ? <p className="font-medium">{title}</p> : null}
        {children ? <div className="text-[var(--muted)] [&_a]:underline">{children}</div> : null}
      </div>
    </div>
  );
}
