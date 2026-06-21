import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
  {
    variants: {
      variant: {
        neutral: "bg-[var(--border)]/50 text-[var(--foreground)]",
        signal: "bg-[var(--accent-signal-soft)] text-[var(--accent-signal)]",
        warn: "bg-[var(--accent-warn)]/15 text-[var(--accent-warn)]",
        danger: "bg-[var(--accent-danger)]/15 text-[var(--accent-danger)]",
        flare: "bg-[var(--accent-flare)]/15 text-[var(--accent-flare)]",
      },
    },
    defaultVariants: { variant: "neutral" },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
