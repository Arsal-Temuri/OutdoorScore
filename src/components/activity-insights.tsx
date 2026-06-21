"use client";

import { motion } from "framer-motion";
import { Check, X } from "lucide-react";
import { ACTIVITY_ICONS } from "@/components/icon-map";
import { ACTIVITY_LABEL, type ActivityInsight } from "@/lib/recommendations";

interface ActivityInsightsProps {
  insights: ActivityInsight[];
}

export function ActivityInsights({ insights }: ActivityInsightsProps) {
  return (
    <div>
      <h3 className="text-base font-semibold">Activity insights</h3>
      <p className="mt-0.5 text-sm text-[var(--muted)]">
        What&apos;s helping and hurting each activity right now.
      </p>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {insights.map((insight, index) => {
          const Icon = ACTIVITY_ICONS[insight.activityId];
          return (
            <motion.div
              key={insight.activityId}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: index * 0.05 }}
              className="rounded-3xl border border-[var(--border)] bg-[var(--background-elevated)] p-5"
            >
              <div className="flex items-center gap-2.5">
                <Icon className="h-4.5 w-4.5" strokeWidth={1.7} />
                <h4 className="text-sm font-semibold">{ACTIVITY_LABEL[insight.activityId]} insights</h4>
              </div>

              <div className="mt-3.5 space-y-1.5">
                {insight.pros.length === 0 && insight.cons.length === 0 && (
                  <p className="text-sm text-[var(--muted)]">No standout factors either way.</p>
                )}
                {insight.pros.map((pro) => (
                  <div key={pro} className="flex items-center gap-2 text-sm">
                    <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent-signal)]" strokeWidth={2.2} />
                    <span>{pro}</span>
                  </div>
                ))}
                {insight.cons.map((con) => (
                  <div key={con} className="flex items-center gap-2 text-sm text-[var(--muted)]">
                    <X className="h-3.5 w-3.5 shrink-0 text-[var(--accent-danger)]" strokeWidth={2.2} />
                    <span>{con}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
