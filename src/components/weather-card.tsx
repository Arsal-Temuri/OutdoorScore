"use client";

import { motion } from "framer-motion";
import { Droplets, Wind, Cloud, Eye } from "lucide-react";
import type { CurrentWeather } from "@/types/weather";
import { CONDITION_ICONS } from "@/components/icon-map";
import { formatTime } from "@/lib/utils";

interface WeatherCardProps {
  weather: CurrentWeather;
}

export function WeatherCard({ weather }: WeatherCardProps) {
  const ConditionIcon = CONDITION_ICONS[weather.condition];

  const stats = [
    { icon: Droplets, label: "Humidity", value: `${Math.round(weather.humidityPct)}%` },
    { icon: Wind, label: "Wind", value: `${Math.round(weather.windSpeedKph)} km/h` },
    { icon: Cloud, label: "Cloud cover", value: `${Math.round(weather.cloudCoverPct)}%` },
    { icon: Eye, label: "Rain chance", value: `${Math.round(weather.rainProbabilityPct)}%` },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="rounded-3xl border border-[var(--border)] bg-[var(--background-elevated)] p-6 sm:p-7"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-[var(--muted)]">
            {weather.location.name}, {weather.location.country}
          </p>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="tabular text-5xl font-semibold tracking-tight">
              {Math.round(weather.tempC)}
            </span>
            <span className="tabular text-2xl text-[var(--muted)]">°C</span>
          </div>
          <p className="tabular mt-1 text-sm text-[var(--muted)]">
            Feels like {Math.round(weather.feelsLikeC)}°C
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <ConditionIcon className="h-10 w-10 text-[var(--accent-cool)]" strokeWidth={1.6} />
          <p className="tabular text-xs text-[var(--muted)]">
            Updated {formatTime(weather.timestamp)}
          </p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="flex flex-col gap-1.5 rounded-2xl bg-[var(--background)] p-3.5">
            <stat.icon className="h-4 w-4 text-[var(--muted)]" strokeWidth={1.6} />
            <span className="tabular text-lg font-medium">{stat.value}</span>
            <span className="text-xs text-[var(--muted)]">{stat.label}</span>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
