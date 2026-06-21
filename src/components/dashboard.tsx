"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import type { CurrentWeather, ForecastBundle, GeoLocation } from "@/types/weather";
import type { DataSourceStatus } from "@/lib/weather";
import { scoreAllActivities } from "@/lib/scoring";
import {
  findBestTimeWindows,
  generateRiskAlerts,
  buildActivityInsights,
} from "@/lib/recommendations";
import { WeatherCard } from "@/components/weather-card";
import { BestActivity } from "@/components/best-activity";
import { ActivityCardGrid } from "@/components/activity-card";
import { ForecastChart } from "@/components/forecast-chart";
import { BestTimePanel } from "@/components/best-time-panel";
import { RiskAlerts } from "@/components/risk-alerts";
import { ActivityInsights } from "@/components/activity-insights";
import { LocationSearch } from "@/components/location-search";
import { ThemeToggle } from "@/components/theme-toggle";
import { DataSourceBadge } from "@/components/data-source-badge";
import { AskOutdoorScore } from "@/components/ask-outdoorscore";

interface DashboardProps {
  initialCurrent: CurrentWeather;
  initialForecast: ForecastBundle;
  dataSourceStatus: DataSourceStatus;
  mistralEnabled: boolean;
}

export function Dashboard({
  initialCurrent,
  initialForecast,
  dataSourceStatus,
  mistralEnabled,
}: DashboardProps) {
  const [current, setCurrent] = useState(initialCurrent);
  const [forecast, setForecast] = useState(initialForecast);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadLocation(location: GeoLocation) {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/weather?lat=${location.lat}&lon=${location.lon}`);
      if (!res.ok) throw new Error("Failed to load weather for that location.");
      const data = await res.json();
      setCurrent(data.current);
      setForecast(data.forecast);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsLoading(false);
    }
  }

  const scores = scoreAllActivities(current);
  const best = scores[0];
  const bestTimeWindows = findBestTimeWindows(forecast.hourly);
  const riskAlerts = generateRiskAlerts(current);
  const insights = buildActivityInsights(current);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-[var(--accent-flare)]">
              OutdoorScore
            </p>
            <DataSourceBadge status={dataSourceStatus} />
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
            What should you do outside today?
          </h1>
        </div>
        <ThemeToggle />
      </div>

      <div className="mt-6">
        <LocationSearch
          currentLocationLabel={`${current.location.name}${current.location.country ? `, ${current.location.country}` : ""}`}
          onSelect={loadLocation}
        />
        {error && <p className="mt-2 text-sm text-[var(--accent-danger)]">{error}</p>}
      </div>

      <motion.div
        animate={{ opacity: isLoading ? 0.5 : 1 }}
        transition={{ duration: 0.2 }}
        className="mt-8 flex flex-col gap-8"
      >
        <BestActivity best={best} />

        <AskOutdoorScore current={current} forecast={forecast} enabled={mistralEnabled} />

        {riskAlerts.length > 0 && <RiskAlerts alerts={riskAlerts} />}

        <section>
          <h2 className="mb-4 text-base font-semibold">All activities, ranked</h2>
          <ActivityCardGrid scores={scores} />
        </section>

        <WeatherCard weather={current} />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <ForecastChart hourly={forecast.hourly} />
          <BestTimePanel windows={bestTimeWindows} />
        </div>

        <ActivityInsights insights={insights} />
      </motion.div>

      <footer className="mt-16 border-t border-[var(--border)] pt-6 text-center text-xs text-[var(--muted)]">
        Scores are computed from temperature, humidity, wind, rain probability, and cloud
        cover — weighted differently for each activity.
      </footer>
    </div>
  );
}
