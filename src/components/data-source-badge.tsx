import { CircleAlert, CircleCheck, CircleX, Sparkles } from "lucide-react";
import type { DataSourceStatus } from "@/lib/weather";

interface DataSourceBadgeProps {
  status: DataSourceStatus;
}

const STATUS_CONFIG: Record<
  DataSourceStatus,
  { label: string; icon: typeof CircleCheck; color: string; bg: string }
> = {
  live: {
    label: "Live data",
    icon: CircleCheck,
    color: "var(--accent-signal)",
    bg: "var(--accent-signal-soft)",
  },
  demo: {
    label: "Demo data",
    icon: Sparkles,
    color: "var(--accent-cool)",
    bg: "color-mix(in srgb, var(--accent-cool) 12%, transparent)",
  },
  key_invalid: {
    label: "Key invalid",
    icon: CircleX,
    color: "var(--accent-danger)",
    bg: "color-mix(in srgb, var(--accent-danger) 14%, transparent)",
  },
  error: {
    label: "API error",
    icon: CircleAlert,
    color: "var(--accent-warn)",
    bg: "color-mix(in srgb, var(--accent-warn) 14%, transparent)",
  },
};

/**
 * Tells you at a glance whether the numbers on screen are real OpenWeather
 * data or the built-in mock generator — and if a key is set but rejected,
 * says so explicitly instead of silently falling back.
 */
export function DataSourceBadge({ status }: DataSourceBadgeProps) {
  const config = STATUS_CONFIG[status];
  const Icon = config.icon;
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
      style={{ color: config.color, background: config.bg }}
      title={
        status === "live"
          ? "OpenWeather key verified — showing real conditions."
          : status === "demo"
            ? "No API key configured — showing realistic mock data."
            : status === "key_invalid"
              ? "OPENWEATHER_API_KEY is set but OpenWeather rejected it. Check /api/status for details."
              : "Could not verify the OpenWeather connection."
      }
    >
      <Icon className="h-3.5 w-3.5" strokeWidth={2} />
      {config.label}
    </span>
  );
}
