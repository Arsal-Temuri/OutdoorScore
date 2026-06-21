"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { scoreBand } from "@/lib/utils";

interface ScoreRingProps {
  score: number; // 0-10
  size?: number;
  strokeWidth?: number;
  className?: string;
  children?: React.ReactNode;
  delay?: number;
}

const BAND_COLOR: Record<ReturnType<typeof scoreBand>, string> = {
  high: "var(--accent-flare)",
  mid: "var(--accent-signal)",
  low: "var(--accent-warn)",
};

/**
 * The recurring visual motif of OutdoorScore: a ring whose filled arc *is*
 * the score (9.2/10 -> 92% of the circle). Used large in the hero verdict
 * card and small on every activity card, so the same shape always means
 * "this number is a score out of 10."
 */
export function ScoreRing({
  score,
  size = 120,
  strokeWidth = 10,
  className,
  children,
  delay = 0,
}: ScoreRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.max(0, Math.min(1, score / 10));
  const color = BAND_COLOR[scoreBand(score)];

  return (
    <div
      className={cn("relative inline-flex items-center justify-center", className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--ring-track)"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - pct) }}
          transition={{ duration: 1.1, delay, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        {children}
      </div>
    </div>
  );
}
