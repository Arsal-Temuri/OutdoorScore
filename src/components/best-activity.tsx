"use client";

import { motion } from "framer-motion";
import type { ActivityScore } from "@/types/weather";
import { ACTIVITY_ICONS } from "@/components/icon-map";
import { ACTIVITY_LABEL, explainScore } from "@/lib/recommendations";
import { ScoreRing } from "@/components/ui/score-ring";

interface BestActivityProps {
  best: ActivityScore;
}

export function BestActivity({ best }: BestActivityProps) {
  const Icon = ACTIVITY_ICONS[best.activityId];
  const reason = explainScore(best);

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--background-elevated)] p-7 sm:p-10"
    >
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-[0.12]"
        style={{ background: "radial-gradient(circle, var(--accent-flare), transparent 70%)" }}
      />

      <p className="text-xs font-medium uppercase tracking-[0.18em] text-[var(--muted)]">
        Best activity today
      </p>

      <div className="mt-4 flex flex-col items-start gap-6 sm:flex-row sm:items-center">
        <ScoreRing score={best.score} size={132} strokeWidth={11}>
          <Icon className="h-12 w-12 text-[var(--foreground)]" strokeWidth={1.5} />
        </ScoreRing>

        <div className="flex-1">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {ACTIVITY_LABEL[best.activityId]}
          </h2>
          <div className="tabular mt-1 flex items-baseline gap-1.5">
            <span className="text-2xl font-medium text-[var(--accent-flare)]">
              {best.score.toFixed(1)}
            </span>
            <span className="text-sm text-[var(--muted)]">/ 10</span>
          </div>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-[var(--muted)]">
            {reason}
          </p>
        </div>
      </div>
    </motion.div>
  );
}
