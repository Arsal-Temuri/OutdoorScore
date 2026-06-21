"use client";

import { motion } from "framer-motion";
import type { ActivityScore } from "@/types/weather";
import { ACTIVITY_ICONS } from "@/components/icon-map";
import { ACTIVITY_LABEL } from "@/lib/recommendations";
import { ScoreRing } from "@/components/ui/score-ring";

interface ActivityCardProps {
  scores: ActivityScore[]; // pre-sorted best-first
}

export function ActivityCardGrid({ scores }: ActivityCardProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {scores.map((score, index) => {
        const Icon = ACTIVITY_ICONS[score.activityId];
        return (
          <motion.div
            key={score.activityId}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: index * 0.06 }}
            whileHover={{ y: -3 }}
            className="group rounded-3xl border border-[var(--border)] bg-[var(--background-elevated)] p-5 transition-shadow hover:shadow-[0_12px_32px_-12px_rgba(0,0,0,0.15)]"
          >
            <div className="flex items-center justify-between">
              <span className="tabular text-xs text-[var(--muted)]">
                #{index + 1}
              </span>
              <ScoreRing score={score.score} size={56} strokeWidth={5} delay={index * 0.06}>
                <Icon className="h-5 w-5" strokeWidth={1.6} />
              </ScoreRing>
            </div>
            <h3 className="mt-3 text-base font-semibold">
              {ACTIVITY_LABEL[score.activityId]}
            </h3>
            <p className="tabular mt-0.5 text-sm text-[var(--muted)]">
              {score.score.toFixed(1)} / 10
            </p>
          </motion.div>
        );
      })}
    </div>
  );
}
