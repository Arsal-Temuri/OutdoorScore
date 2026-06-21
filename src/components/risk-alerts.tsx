"use client";

import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, Info, ShieldAlert } from "lucide-react";
import type { RiskAlert } from "@/types/weather";

interface RiskAlertsProps {
  alerts: RiskAlert[];
}

const SEVERITY_STYLE: Record<RiskAlert["severity"], { icon: typeof Info; color: string; bg: string }> = {
  info: { icon: Info, color: "var(--accent-cool)", bg: "color-mix(in srgb, var(--accent-cool) 12%, transparent)" },
  warning: { icon: AlertTriangle, color: "var(--accent-warn)", bg: "color-mix(in srgb, var(--accent-warn) 14%, transparent)" },
  severe: { icon: ShieldAlert, color: "var(--accent-danger)", bg: "color-mix(in srgb, var(--accent-danger) 14%, transparent)" },
};

export function RiskAlerts({ alerts }: RiskAlertsProps) {
  if (alerts.length === 0) return null;

  return (
    <div className="flex flex-col gap-2.5">
      <AnimatePresence>
        {alerts.map((alert, index) => {
          const style = SEVERITY_STYLE[alert.severity];
          const Icon = style.icon;
          return (
            <motion.div
              key={alert.id}
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
              className="flex items-start gap-3 rounded-2xl p-4"
              style={{ background: style.bg }}
            >
              <Icon className="mt-0.5 h-4.5 w-4.5 shrink-0" style={{ color: style.color }} strokeWidth={1.8} />
              <div>
                <p className="text-sm font-medium" style={{ color: style.color }}>
                  {alert.title}
                </p>
                <p className="mt-0.5 text-sm text-[var(--muted)]">{alert.description}</p>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
