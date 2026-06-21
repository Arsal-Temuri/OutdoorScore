"use client";

import { motion } from "framer-motion";
import type { BestTimeWindow } from "@/types/weather";
import { ACTIVITY_ICONS } from "@/components/icon-map";
import { ACTIVITY_LABEL } from "@/lib/recommendations";
import { formatWindowLabel } from "@/lib/utils";

interface BestTimeProps {
  windows: BestTimeWindow[];
}

export function BestTimePanel({ windows }: BestTimeProps) {
  return (
    <div className="rounded-3xl border border-[var(--border)] bg-[var(--background-elevated)] p-6">
      <h3 className="text-base font-semibold">Best time, next 24 hours</h3>
      <p className="mt-0.5 text-sm text-[var(--muted)]">
        The forecast window with the highest score for each activity.
      </p>

      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {windows.map((window, index) => {
          const Icon = ACTIVITY_ICONS[window.activityId];
          return (
            <motion.div
              key={window.activityId}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4, delay: index * 0.05 }}
              className="flex items-center gap-3 rounded-2xl bg-[var(--background)] p-4"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--border)]/40">
                <Icon className="h-5 w-5" strokeWidth={1.6} />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium">{ACTIVITY_LABEL[window.activityId]}</p>
                <p className="tabular text-xs text-[var(--muted)]">
                  {formatWindowLabel(window.startTs, window.endTs)}
                </p>
              </div>
              <span className="tabular text-sm font-medium text-[var(--accent-signal)]">
                {window.score.toFixed(1)}
              </span>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
