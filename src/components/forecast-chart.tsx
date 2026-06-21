"use client";

import {
  Area,
  AreaChart,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { WeatherSnapshot } from "@/types/weather";
import { formatHour } from "@/lib/utils";

interface ForecastChartProps {
  hourly: WeatherSnapshot[];
}

interface ChartPoint {
  time: string;
  tempC: number;
  rainPct: number;
  windKph: number;
}

function buildChartData(hourly: WeatherSnapshot[]): ChartPoint[] {
  return hourly.slice(0, 8).map((s) => ({
    time: formatHour(s.timestamp),
    tempC: Math.round(s.tempC * 10) / 10,
    rainPct: s.rainProbabilityPct,
    windKph: Math.round(s.windSpeedKph),
  }));
}

interface ChartTooltipProps {
  active?: boolean;
  label?: string;
  payload?: Array<{
    dataKey: keyof ChartPoint;
    name: string;
    value: number;
  }>;
}

function ChartTooltip({ active, payload, label }: ChartTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--background-elevated)] px-3 py-2 text-xs shadow-lg">
      <p className="tabular mb-1 font-medium">{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="tabular text-[var(--muted)]">
          {entry.name}: {entry.value}
          {entry.dataKey === "tempC" ? "°C" : entry.dataKey === "rainPct" ? "%" : " km/h"}
        </p>
      ))}
    </div>
  );
}

export function ForecastChart({ hourly }: ForecastChartProps) {
  const data = buildChartData(hourly);

  return (
    <div className="rounded-3xl border border-[var(--border)] bg-[var(--background-elevated)] p-6">
      <h3 className="text-base font-semibold">Next 24 hours</h3>
      <p className="mt-0.5 text-sm text-[var(--muted)]">
        Temperature, rain probability, and wind across upcoming forecast windows.
      </p>

      <div className="mt-6 h-[180px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ left: -16, right: 8, top: 8, bottom: 0 }}>
            <defs>
              <linearGradient id="tempGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--accent-flare)" stopOpacity={0.35} />
                <stop offset="100%" stopColor="var(--accent-flare)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis
              dataKey="time"
              tick={{ fontSize: 11, fill: "var(--muted)" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis tick={{ fontSize: 11, fill: "var(--muted)" }} axisLine={false} tickLine={false} width={32} />
            <Tooltip content={<ChartTooltip />} />
            <Area
              type="monotone"
              dataKey="tempC"
              name="Temp"
              stroke="var(--accent-flare)"
              fill="url(#tempGradient)"
              strokeWidth={2.5}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 h-[140px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ left: -16, right: 8, top: 8, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis
              dataKey="time"
              tick={{ fontSize: 11, fill: "var(--muted)" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis tick={{ fontSize: 11, fill: "var(--muted)" }} axisLine={false} tickLine={false} width={32} />
            <Tooltip content={<ChartTooltip />} />
            <Bar dataKey="rainPct" name="Rain" fill="var(--accent-cool)" radius={[4, 4, 0, 0]} opacity={0.85} />
            <Line
              type="monotone"
              dataKey="windKph"
              name="Wind"
              stroke="var(--accent-signal)"
              strokeWidth={2}
              dot={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-3 flex items-center gap-4 text-xs text-[var(--muted)]">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full" style={{ background: "var(--accent-flare)" }} />
          Temperature
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full" style={{ background: "var(--accent-cool)" }} />
          Rain probability
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full" style={{ background: "var(--accent-signal)" }} />
          Wind speed
        </span>
      </div>
    </div>
  );
}
